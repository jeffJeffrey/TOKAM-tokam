/**
 * Renders the PNG visuals of TOKAM Voix with headless Chrome:
 * icone-180/192/512.png (full-bleed, maskable) and og.png (1200 x 630 share card).
 *
 *   tsx outils/visuels.ts
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOSSIER_DEMO, lancerNavigateur, naviguer, servir } from './navigateur.js';

const LOGO = `<svg viewBox="0 0 128 104"><path d="M23 6H71A17 17 0 0 1 88 23V47A17 17 0 0 1 71 64H46L26 84L30 64H23A17 17 0 0 1 6 47V23A17 17 0 0 1 23 6Z" fill="#FDFCFA"/><path d="M79 44H107A15 15 0 0 1 122 59V71A15 15 0 0 1 107 86H104L104 99L92 86H79A15 15 0 0 1 64 71V59A15 15 0 0 1 79 44Z" fill="#F2A516" stroke="#1F3A5F" stroke-width="7" stroke-linejoin="round"/></svg>`;
const FONTES = `@font-face{font-family:A;font-weight:800;src:url(/polices/Archivo-800.woff2)}@font-face{font-family:N;font-weight:400;src:url(/polices/NotoSans-400.woff2)}@font-face{font-family:N;font-weight:700;src:url(/polices/NotoSans-700.woff2)}`;

const icone = (taille: number) => `<!doctype html><style>html,body{margin:0}body{width:${taille}px;height:${taille}px;background:#1f3a5f;display:grid;place-items:center}svg{width:62%}</style>${LOGO}`;

const og = `<!doctype html><meta charset="utf-8"><style>${FONTES}
html,body{margin:0}body{width:1200px;height:630px;overflow:hidden;color:#fdfcfa;font-family:N;
background:radial-gradient(800px 420px at 92% -10%,rgb(242 165 22/.3),transparent 60%),radial-gradient(900px 500px at -5% 120%,#2c5486,transparent 65%),#1f3a5f;position:relative}
.m{position:absolute;left:80px;top:70px;display:flex;align-items:center;gap:20px;font:800 46px/1 A}.m svg{width:92px}.m span{color:#f2a516}
h1{position:absolute;left:80px;top:200px;width:820px;margin:0;font:800 64px/1.06 A;letter-spacing:-.02em}
p{position:absolute;left:80px;bottom:74px;margin:0;font:700 28px/1.3 N;color:#ffe6b3;display:flex;gap:14px;align-items:center}
p i{width:16px;height:16px;border-radius:50%;background:#f2a516;display:inline-block}
.f{position:absolute;right:-40px;bottom:-60px;width:420px;opacity:.09}</style>
<div class="m">${LOGO}<div>TOKAM <span>Voix</span></div></div>
<h1>Des conseils pour les parents, dits par une vraie voix de chez nous.</h1>
<p><i></i>Voix humaines enregistrées · français et yemba · aucune voix de synthèse</p>
<div class="f">${LOGO}</div>`;

const { url, serveur } = await servir(DOSSIER_DEMO);
try {
  const cibles: [string, string, number, number][] = [
    ['icone-180.png', icone(180), 180, 180],
    ['icone-192.png', icone(192), 192, 192],
    ['icone-512.png', icone(512), 512, 512],
    ['og.png', og, 1200, 630],
  ];
  for (const [nom, html, l, h] of cibles) {
    const nav = await lancerNavigateur(l, h);
    try {
      await naviguer(nav.page, `${url}/outils/vide.html`);
      await nav.page.evaluer(`(async () => { document.open(); document.write(${JSON.stringify(html)}); document.close(); await document.fonts.ready; await new Promise(r => setTimeout(r, 300)); })()`);
      const r = await nav.page.envoyer<{ data: string }>('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: l, height: h, scale: 1 } });
      writeFileSync(join(DOSSIER_DEMO, nom), Buffer.from(r.data, 'base64'));
      console.log(`  ${nom}`);
    } finally {
      nav.fermer();
    }
  }
} finally {
  serveur.close();
}
