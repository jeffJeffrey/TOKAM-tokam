// Records real screen videos of the live TOKAM sites with headless Chrome (CDP screencast).
// Usage: node outils/enregistrer.mjs <scenario> ; output public/captures/<scenario>.mp4
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, '..');
const nom = process.argv[2];
const W = 1440, H = 900;
const port = 9300 + Math.floor(Math.random() * 500);
const profil = join(racine, '.cache', `profil-${nom}`);
rmSync(profil, { recursive: true, force: true });
mkdirSync(profil, { recursive: true });

const chrome = spawn('google-chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`,
  `--window-size=${W},${H}`, '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required',
  '--no-first-run', '--mute-audio', '--force-device-scale-factor=1', 'about:blank',
], { stdio: 'ignore' });

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0;
const attente = new Map();
const ecouteurs = [];
function cdp(method, params = {}, sessionId) {
  return new Promise((res, rej) => {
    const n = ++id;
    attente.set(n, { res, rej });
    ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });
}

async function main() {
  let info;
  for (let i = 0; i < 50; i++) {
    try { info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await pause(200); }
  }
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && attente.has(m.id)) {
      const p = attente.get(m.id); attente.delete(m.id);
      m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result);
    } else if (m.method) ecouteurs.forEach((f) => f(m));
  };
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const c = (m, p) => cdp(m, p, s);
  await c('Page.enable'); await c('Runtime.enable');
  await c('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

  const dossier = join(racine, '.cache', `img-${nom}`);
  rmSync(dossier, { recursive: true, force: true }); mkdirSync(dossier, { recursive: true });
  const images = [];
  ecouteurs.push((m) => {
    if (m.method === 'Page.screencastFrame' && m.sessionId === s) {
      const f = join(dossier, `${String(images.length).padStart(5, '0')}.jpg`);
      writeFileSync(f, Buffer.from(m.params.data, 'base64'));
      images.push({ f, t: m.params.metadata.timestamp });
      c('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
    }
  });

  const evalue = async (expr) => (await c('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
  const charger = async (url, ms = 2500) => {
    await c('Page.navigate', { url });
    await pause(ms);
    await curseur();
  };
  let pos = { x: W / 2, y: H / 2 };
  async function curseur() {
    await evalue(`(()=>{if(document.getElementById('__c'))return;const d=document.createElement('div');d.id='__c';
      d.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(242,165,22,.55);border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.35);transition:transform .15s;left:${pos.x}px;top:${pos.y}px';
      document.documentElement.appendChild(d);
      addEventListener('mousemove',e=>{d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'},true);
      addEventListener('mousedown',()=>d.style.transform='scale(.7)',true);addEventListener('mouseup',()=>d.style.transform='',true);})()`);
  }
  async function bouger(x, y, ms = 700) {
    const n = Math.max(8, Math.round(ms / 16));
    const a = { ...pos };
    for (let i = 1; i <= n; i++) {
      const t = i / n, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      await c('Input.dispatchMouseEvent', { type: 'mouseMoved', x: a.x + (x - a.x) * e, y: a.y + (y - a.y) * e });
      await pause(16);
    }
    pos = { x, y };
  }
  async function cliquer(x, y) {
    await bouger(x, y);
    await pause(120);
    await c('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await pause(90);
    await c('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  async function cliquerTexte(sel, texte) {
    const r = await evalue(`(()=>{const els=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.offsetParent&&e.textContent.trim().includes(${JSON.stringify(texte)}));
      const e=els[0]; if(!e) return null; e.scrollIntoView({block:'nearest'}); const b=e.getBoundingClientRect(); return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);
    if (!r) throw new Error(`introuvable: ${sel} ${texte}`);
    await cliquer(r.x, r.y);
  }
  async function touche(k) {
    const code = /\d/.test(k) ? `Digit${k}` : k;
    await c('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, text: k });
    await pause(80);
    await c('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code });
  }
  async function taper(texte) {
    for (const ch of texte) { await c('Input.insertText', { text: ch }); await pause(55); }
  }
  async function defiler(total, ms) {
    const n = Math.round(ms / 16);
    await evalue(`document.documentElement.style.scrollBehavior='auto'`);
    const y0 = await evalue('scrollY');
    for (let i = 1; i <= n; i++) {
      const t = i / n, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      await evalue(`scrollTo(0, ${y0 + total * e})`);
      await pause(16);
    }
  }

  await c('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const marques = [];
  const t0 = Date.now();
  const marque = (n) => { marques.push([n, (Date.now() - t0) / 1000]); console.log('marque', n, (Date.now() - t0) / 1000); };

  if (nom === 'voix') {
    await charger('https://tokam-voix.vercel.app/', 3000);
    marque('pret');
    await cliquerTexte('button', 'Appeler');
    marque('appel');
    await pause(6000);
    await bouger(201, 696, 500); await touche('4'); marque('yemba');
    await pause(6000);
    await touche('2'); marque('sujets');
    await pause(7000);
    await touche('1'); marque('reponse');
    await pause(14000);
    await touche('9'); marque('alerte');
    await pause(7000);
  } else if (nom === 'site') {
    await charger('https://tokam-site.vercel.app/', 4500);
    marque('heros');
    await pause(2500);
    await defiler(2600, 9000);
    await pause(1500);
  } else if (nom === 'plateforme') {
    await charger('https://tokam-plateforme.vercel.app/connexion?retour=%2Fpilotage', 3000);
    marque('connexion');
    await cliquerTexte('input#identifiant', '').catch(async () => {
      const r = await evalue(`(()=>{const b=document.querySelector('#identifiant').getBoundingClientRect();return {x:b.x+40,y:b.y+b.height/2}})()`);
      await cliquer(r.x, r.y);
    });
    await taper(process.env.ID_DEMO);
    const r2 = await evalue(`(()=>{const b=document.querySelector('#motDePasse').getBoundingClientRect();return {x:b.x+40,y:b.y+b.height/2}})()`);
    await cliquer(r2.x, r2.y);
    await taper(process.env.TOKAM_MDP_DEMO);
    await pause(300);
    await cliquerTexte('button[type=submit], form button', '');
    await pause(4500);
    await curseur();
    marque('pilotage');
    await pause(1500);
    await defiler(1800, 7000);
    await pause(1200);
    await charger('https://tokam-plateforme.vercel.app/cours', 3500);
    marque('cours');
    await defiler(700, 3500);
    await pause(800);
    await charger('https://tokam-plateforme.vercel.app/cours/8', 3500);
    marque('cours8');
    await defiler(900, 4500);
    await pause(1200);
  }
  marque('fin');
  const fin = Date.now() / 1000;
  await c('Page.stopScreencast');
  await pause(300);

  // Constant 30 fps video from timestamped frames.
  const liste = images.map((im, i) => {
    const d = i + 1 < images.length ? images[i + 1].t - im.t : fin - im.t;
    return `file '${im.f}'\nduration ${Math.max(d, 0.001).toFixed(4)}`;
  }).join('\n') + `\nfile '${images.at(-1).f}'\n`;
  const lst = join(dossier, 'liste.txt');
  writeFileSync(lst, liste);
  mkdirSync(join(racine, 'public', 'captures'), { recursive: true });
  const sortie = join(racine, 'public', 'captures', `${nom}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', sortie]);
  const debut = images[0].t;
  writeFileSync(join(racine, 'public', 'captures', `${nom}.json`), JSON.stringify({ premiereImage: debut, marques, images: images.length }, null, 1));
  console.log('ok', sortie, images.length, 'images');
  chrome.kill();
  process.exit(0);
}
main().catch((e) => { console.error(e); chrome.kill(); process.exit(1); });
