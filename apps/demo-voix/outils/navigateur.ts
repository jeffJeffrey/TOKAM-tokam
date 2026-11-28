/**
 * Headless Chrome, driven over the DevTools protocol with Node's own WebSocket.
 *
 * Used for two build chores, without adding any npm dependency:
 *   - computing the corpus embeddings with *the same* transformers.js build the
 *     page runs, so passages and questions share one vector space;
 *   - taking the PNG screenshots of the demo (outils/captures.ts).
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
export const DOSSIER_DEMO = resolve(ici, '..');

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/** Static server with the same isolation headers as the deployment. */
export function servir(dossier: string, port = 0): Promise<{ url: string; serveur: Server }> {
  const serveur = createServer((requete, reponse) => {
    const chemin = decodeURIComponent(new URL(requete.url ?? '/', 'http://x').pathname);
    let fichier = resolve(dossier, `.${chemin}`);
    if (!fichier.startsWith(dossier)) {
      reponse.writeHead(403).end();
      return;
    }
    if (existsSync(fichier) && statSync(fichier).isDirectory()) fichier = join(fichier, 'index.html');
    if (!existsSync(fichier)) {
      const page404 = join(dossier, '404.html');
      if (existsSync(page404)) createReadStream(page404).pipe(reponse.writeHead(404, { 'Content-Type': TYPES['.html'] }));
      else reponse.writeHead(404).end('introuvable');
      return;
    }
    reponse.writeHead(200, {
      'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
      'Content-Length': statSync(fichier).size,
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    });
    createReadStream(fichier).pipe(reponse);
  });
  return new Promise((ok) => {
    serveur.listen(port, '127.0.0.1', () => {
      const adresse = serveur.address();
      const p = typeof adresse === 'object' && adresse !== null ? adresse.port : port;
      ok({ url: `http://127.0.0.1:${p}/`, serveur });
    });
  });
}

export class Page {
  private prochain = 1;
  private readonly attente = new Map<number, { ok: (v: any) => void; ko: (e: Error) => void }>();
  readonly evenements: { method: string; params: any }[] = [];

  private constructor(private readonly socket: WebSocket) {
    socket.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data)) as { id?: number; result?: any; error?: { message: string }; method?: string; params?: any };
      if (m.id !== undefined) {
        const a = this.attente.get(m.id);
        this.attente.delete(m.id);
        if (m.error !== undefined) a?.ko(new Error(m.error.message));
        else a?.ok(m.result);
      } else if (m.method !== undefined) {
        this.evenements.push({ method: m.method, params: m.params });
      }
    });
  }

  static ouvrir(urlWs: string): Promise<Page> {
    return new Promise((ok, ko) => {
      const socket = new WebSocket(urlWs);
      socket.addEventListener('open', () => ok(new Page(socket)));
      socket.addEventListener('error', () => ko(new Error(`connexion CDP impossible : ${urlWs}`)));
    });
  }

  envoyer<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = this.prochain++;
    return new Promise((ok, ko) => {
      this.attente.set(id, { ok, ko });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluer<T = unknown>(expression: string): Promise<T> {
    const r = await this.envoyer<{ result: { value: T }; exceptionDetails?: { text: string; exception?: { description?: string } } }>(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
    );
    if (r.exceptionDetails !== undefined) {
      throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    }
    return r.result.value;
  }

  /** Polls an expression until it is truthy. */
  async attendre(expression: string, delaiMs = 120_000): Promise<void> {
    const fin = Date.now() + delaiMs;
    while (Date.now() < fin) {
      if (await this.evaluer<boolean>(`Boolean(${expression})`).catch(() => false)) return;
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error(`delai depasse en attendant : ${expression}`);
  }

  fermer(): void {
    this.socket.close();
  }
}

export interface Navigateur {
  page: Page;
  fermer: () => void;
}

const CHROMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];

export async function lancerNavigateur(largeur = 1440, hauteur = 900, mobile = false): Promise<Navigateur> {
  const profil = mkdtempSync(join(tmpdir(), 'tokam-chrome-'));
  const executable = process.env['CHROME'] ?? CHROMES.find((c) => existsSync(`/usr/bin/${c}`)) ?? 'google-chrome';
  const chrome: ChildProcess = spawn(
    executable,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profil}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--autoplay-policy=no-user-gesture-required',
      '--hide-scrollbars',
      '--mute-audio',
      `--window-size=${largeur},${hauteur}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const urlNavigateur = await new Promise<string>((ok, ko) => {
    let tampon = '';
    chrome.stderr?.on('data', (d: Buffer) => {
      tampon += d.toString();
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(tampon);
      if (m?.[1] !== undefined) ok(m[1]);
    });
    chrome.on('exit', () => ko(new Error(`Chrome s'est arrete : ${tampon.slice(-400)}`)));
  });
  const port = new URL(urlNavigateur).port;
  const cibles = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
  const cible = cibles.find((c) => c.type === 'page');
  if (cible === undefined) throw new Error('aucun onglet Chrome');
  const page = await Page.ouvrir(cible.webSocketDebuggerUrl);
  await page.envoyer('Page.enable');
  await page.envoyer('Runtime.enable');
  await page.envoyer('Emulation.setDeviceMetricsOverride', {
    width: largeur,
    height: hauteur,
    deviceScaleFactor: mobile ? 3 : 1,
    mobile,
  });
  return {
    page,
    fermer: () => {
      page.fermer();
      chrome.kill('SIGTERM');
      setTimeout(() => rmSync(profil, { recursive: true, force: true }), 500);
    },
  };
}

export async function naviguer(page: Page, url: string): Promise<void> {
  await page.envoyer('Page.navigate', { url });
  await page.attendre(`document.readyState === 'complete'`, 60_000);
}

/** Embeds passages ("passage: " prefix) with the page's own transformers.js build. */
export async function calculerEmbeddings(textes: string[]): Promise<number[][]> {
  const { url, serveur } = await servir(DOSSIER_DEMO);
  const navigateur = await lancerNavigateur();
  try {
    await naviguer(navigateur.page, `${url}outils/embeddings.html`);
    await navigateur.page.attendre('window.__pret === true || window.__erreur', 600_000);
    const erreur = await navigateur.page.evaluer<string | null>('window.__erreur ?? null');
    if (erreur !== null) throw new Error(erreur);
    const vecteurs: number[][] = [];
    for (let i = 0; i < textes.length; i += 16) {
      const lot = textes.slice(i, i + 16);
      const r = await navigateur.page.evaluer<number[][]>(`window.vectoriser(${JSON.stringify(lot)})`);
      vecteurs.push(...r);
      process.stdout.write(`\r  ${vecteurs.length}/${textes.length}`);
    }
    process.stdout.write('\n');
    return vecteurs;
  } finally {
    navigateur.fermer();
    serveur.close();
  }
}
