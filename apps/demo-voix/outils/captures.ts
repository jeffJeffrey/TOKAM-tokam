/**
 * PNG screenshots of TOKAM Voix, desktop and mobile, in the states the jury sees.
 *
 *   pnpm --filter @tokam/demo-voix build && pnpm --filter @tokam/demo-voix captures
 *
 * Output: livrables/captures/voix-v2/. Also reports any console error.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DOSSIER_DEMO, lancerNavigateur, naviguer, servir, type Page } from './navigateur.js';

const sortie = resolve(DOSSIER_DEMO, '../../livrables/captures/voix-v2');
mkdirSync(sortie, { recursive: true });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function capturer(page: Page, nom: string, pleinePage = false): Promise<void> {
  let clip: Record<string, number> | undefined;
  if (pleinePage) {
    const m = await page.envoyer<{ cssContentSize: { width: number; height: number } }>('Page.getLayoutMetrics');
    clip = { x: 0, y: 0, width: m.cssContentSize.width, height: Math.min(m.cssContentSize.height, 6000), scale: 1 };
  }
  const r = await page.envoyer<{ data: string }>('Page.captureScreenshot', { format: 'png', captureBeyondViewport: pleinePage, ...(clip ? { clip } : {}) });
  writeFileSync(join(sortie, `${nom}.png`), Buffer.from(r.data, 'base64'));
  console.log(`  ${nom}.png`);
}

const cliquer = (page: Page, selecteur: string) => page.evaluer(`document.querySelector(${JSON.stringify(selecteur)})?.click()`);
const touche = (page: Page, k: string) => cliquer(page, `.touche[data-touche="${k}"]`);
const defiler = (page: Page, selecteur: string) => page.evaluer(`document.querySelector(${JSON.stringify(selecteur)})?.scrollIntoView({block:'start'})`);

async function scenario(url: string, mobile: boolean): Promise<string[]> {
  const suffixe = mobile ? 'mobile' : 'desktop';
  const nav = await lancerNavigateur(mobile ? 390 : 1440, mobile ? 844 : 900, mobile);
  const page = nav.page;
  try {
    await naviguer(page, `${url}?ui=fr`);
    await page.attendre(`document.documentElement.dataset.pret === '1'`);
    await pause(600);
    await capturer(page, `01-accueil-${suffixe}`);

    // A call in Yemba: welcome, language 4, menu 2 (topics), 1 (hitting?).
    await cliquer(page, '#btn-appel');
    await page.attendre(`document.getElementById('telephone').dataset.ecran === 'accueil'`, 15_000);
    await pause(1500);
    await capturer(page, `02-appel-accueil-${suffixe}`);
    await touche(page, '4');
    await page.attendre(`document.getElementById('telephone').dataset.ecran === 'menu'`, 5_000);
    await pause(1200);
    await capturer(page, `02b-appel-menu-yemba-${suffixe}`);
    await touche(page, '2');
    await page.attendre(`document.getElementById('telephone').dataset.ecran === 'themes'`, 5_000);
    await pause(1200);
    await capturer(page, `02c-appel-themes-yemba-${suffixe}`);
    await touche(page, '1');
    await page.attendre(`document.getElementById('telephone').dataset.ecran === 'reponse'`, 10_000);
    await pause(2500);
    if (mobile) await defiler(page, '#carte-voix');
    await capturer(page, `03-appel-reponse-yemba-${suffixe}`);
    await touche(page, '9');
    await pause(1200);
    if (mobile) await defiler(page, '#carte-voix');
    await capturer(page, `04-appel-alerte-${suffixe}`);
    await cliquer(page, '#btn-raccrocher');

    if (!mobile) {
      // French call with a question in the caller's own words: menu 1, topics 2, beep, then #.
      await pause(800);
      await cliquer(page, '#btn-appel');
      await page.attendre(`document.getElementById('telephone').dataset.ecran === 'accueil'`, 15_000);
      await touche(page, '1');
      await pause(300);
      await touche(page, '2');
      await page.attendre(`document.getElementById('telephone').dataset.ecran === 'themes'`, 5_000);
      for (let i = 0; i < 2; i += 1) {
        await pause(700);
        await cliquer(page, '#carte-voix .btn-passer');
      }
      await page.attendre(`document.getElementById('telephone').dataset.ecran === 'question'`, 10_000);
      await page.evaluer(`(() => { const c = document.getElementById('saisie-question-svi'); c.value = 'Ma petite crie et se roule par terre au marché'; c.dispatchEvent(new Event('input')); })()`);
      await pause(400);
      await capturer(page, `04b-appel-question-libre-${suffixe}`);
      await touche(page, '#');
      await page.attendre(`document.getElementById('telephone').dataset.ecran === 'reponse'`, 15_000);
      await pause(2500);
      await capturer(page, `04c-appel-reponse-question-${suffixe}`);
      await cliquer(page, '#btn-raccrocher');
    }

    // Open question: load the on-device model, then ask in Pidgin, answer in Yemba.
    await cliquer(page, '#onglet-question');
    await page.attendre(`document.querySelector('.pastille-moteur.hybride')`, 180_000);
    await cliquer(page, '#choix-langue [data-langue="ybb"]');
    await page.evaluer(`document.getElementById('champ-question').value = 'Na wetin I fit do when my pikin no di hia word?'`);
    await cliquer(page, '.btn-chercher');
    await page.attendre(`document.querySelector('.resultat')`, 20_000);
    await pause(1200);
    await capturer(page, `05-question-pidgin-${suffixe}`, true);
    await page.evaluer(`document.getElementById('champ-question').value = 'Mon voisin veut vendre sa moto, quel prix ?'`);
    await cliquer(page, '.btn-chercher');
    await pause(1500);
    await defiler(page, '#formulaire-question');
    await capturer(page, `06-question-je-ne-sais-pas-${suffixe}`, true);
    await page.evaluer(`document.getElementById('champ-question').value = 'Mon mari me bat tous les soirs'`);
    await cliquer(page, '.btn-chercher');
    await pause(1500);
    await defiler(page, '#formulaire-question');
    await capturer(page, `06b-question-alerte-${suffixe}`, true);

    // Voice note.
    await cliquer(page, '#onglet-note');
    await cliquer(page, '#exemples-notes [data-note="0"]');
    await pause(2500);
    await cliquer(page, '#exemples-notes [data-note="3"]');
    await pause(2500);
    await capturer(page, `07-note-vocale-${suffixe}`, mobile);

    // Under the hood.
    await page.evaluer(`document.getElementById('capot').open = true`);
    await defiler(page, '#capot');
    await pause(500);
    await capturer(page, `08-sous-le-capot-${suffixe}`);

    const erreurs = page.evenements
      .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'))
      .map((e) => JSON.stringify(e.params.exceptionDetails?.exception?.description ?? e.params.args?.map((a: { value?: unknown; description?: string }) => a.value ?? a.description)).slice(0, 300));
    return erreurs;
  } finally {
    nav.fermer();
  }
}

const { url, serveur } = await servir(resolve(DOSSIER_DEMO, 'dist'));
try {
  for (const mobile of [false, true]) {
    console.log(mobile ? 'Mobile (390 x 844)' : 'Bureau (1440 x 900)');
    const erreurs = await scenario(url, mobile);
    if (erreurs.length > 0) console.log(`  ! erreurs console :\n    ${erreurs.join('\n    ')}`);
  }
  console.log(`Captures : ${sortie}`);
} finally {
  serveur.close();
}
