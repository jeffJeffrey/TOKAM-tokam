/**
 * End-to-end journeys of TOKAM Voix in headless Chrome, desktop and mobile,
 * with a PNG at each step and checks on what must (not) be on screen.
 *
 *   pnpm --filter @tokam/demo-voix build && pnpm --filter @tokam/demo-voix captures
 *   pnpm --filter @tokam/demo-voix captures -- --url https://tokam-voix.vercel.app   # production
 *
 * Output: livrables/captures/voix-v3/. Exits non-zero on a failed check or console error.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DOSSIER_DEMO, lancerNavigateur, naviguer, servir, type Page } from './navigateur.js';

const sortie = resolve(DOSSIER_DEMO, '../../livrables/captures/voix-v3');
mkdirSync(sortie, { recursive: true });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function capturer(page: Page, nom: string, pleinePage = false): Promise<void> {
  let clip: Record<string, number> | undefined;
  if (pleinePage) {
    await page.evaluer(`window.scrollTo({ top: 0, behavior: 'instant' })`);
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

const ecran = (page: Page) => page.evaluer<string>(`document.getElementById('telephone').dataset.ecran`);
const attendreEcran = (page: Page, nom: string, delai = 15_000) =>
  page.attendre(`document.getElementById('telephone').dataset.ecran === ${JSON.stringify(nom)}`, delai);
/** Skips the voice being played (the journey does not need to hear it whole). */
const passer = (page: Page) => cliquer(page, '#carte-voix .btn-passer');

const echecs: string[] = [];
async function verifier(page: Page, etape: string, doitContenir: string[], neDoitPasContenir: string[] = []): Promise<void> {
  const texte = await page.evaluer<string>(`document.body.innerText`);
  for (const m of doitContenir) if (!texte.includes(m)) echecs.push(`${etape} : « ${m} » absent`);
  for (const m of [...neDoitPasContenir, ...INTERDITS]) if (texte.toLowerCase().includes(m.toLowerCase())) echecs.push(`${etape} : « ${m} » present`);
}
/** Never on screen: jury wording, technical markers, invented Yemba text, an invented number. */
const INTERDITS = ['jury', 'prototype', 'concours', 'candidature', 'simul', 'démonstration', 'maquette', '8020', '%URL_', 'undefined', 'TODO', 'tchaui', 'mbonnbon', 'ou noh'];

async function scenario(url: string, mobile: boolean): Promise<string[]> {
  const suffixe = mobile ? 'mobile' : 'desktop';
  const nav = await lancerNavigateur(mobile ? 390 : 1440, mobile ? 844 : 900, mobile);
  const page = nav.page;
  try {
    await naviguer(page, `${url}/?ui=fr`);
    await page.attendre(`document.documentElement.dataset.pret === '1'`, 60_000);
    await pause(900);
    await capturer(page, `01-accueil-${suffixe}`);
    await verifier(page, 'accueil', ['Appelez TOKAM depuis n’importe quel téléphone', 'Numéro court en cours d’attribution', 'Appeler depuis le navigateur']);

    // 1. A full call in Yemba: welcome, 4, menu, 2 (topics), 1 (hitting?), answer, # goodbye.
    await cliquer(page, '#bouton-essayer');
    await attendreEcran(page, 'accueil');
    await pause(1200);
    await capturer(page, `02-appel-yemba-accueil-${suffixe}`);
    await touche(page, '4');
    await attendreEcran(page, 'menu', 5_000);
    await pause(1000);
    await capturer(page, `03-appel-yemba-menu-${suffixe}`);
    await verifier(page, 'menu yemba', ['Ce que dit la voix (en français)', 'Pour écouter le conseil de la semaine, tapez 1.']);
    await touche(page, '2');
    await attendreEcran(page, 'themes', 5_000);
    await pause(800);
    await capturer(page, `04-appel-yemba-sujets-${suffixe}`);
    await touche(page, '1');
    await attendreEcran(page, 'reponse', 10_000);
    await pause(2200);
    if (mobile) await defiler(page, '#carte-voix');
    await capturer(page, `05-appel-yemba-reponse-${suffixe}`);
    await verifier(page, 'reponse yemba', ['Ce que dit la voix (en français)', 'Faut-il frapper', 'Voix humaine enregistrée']);
    await passer(page);
    await pause(600);
    if ((await ecran(page)) !== 'termine') {
      await touche(page, '#');
      await page.attendre(`['au-revoir','termine'].includes(document.getElementById('telephone').dataset.ecran)`, 10_000);
    }
    await pause(800);
    await capturer(page, `06-appel-yemba-fin-${suffixe}`);
    await cliquer(page, '#btn-raccrocher');
    await pause(500);

    // 2. Alert with key 9 during a French call.
    await cliquer(page, '#btn-appel');
    await attendreEcran(page, 'accueil');
    await touche(page, '1');
    await attendreEcran(page, 'menu', 5_000);
    await touche(page, '9');
    await pause(1500);
    if (mobile) await defiler(page, '#carte-voix');
    await capturer(page, `07-appel-alerte-touche-9-${suffixe}`);
    await verifier(page, 'alerte 9', ['travailleur social']);
    await cliquer(page, '#btn-raccrocher');
    await pause(500);

    // 3. French call, question in the caller's own words: menu 2, then speak (typed) and #.
    await cliquer(page, '#btn-appel');
    await attendreEcran(page, 'accueil');
    await touche(page, '1');
    await pause(300);
    await touche(page, '2');
    await attendreEcran(page, 'themes', 5_000);
    for (let i = 0; i < 3 && (await ecran(page)) !== 'question'; i += 1) {
      await pause(700);
      await passer(page);
    }
    await attendreEcran(page, 'question', 10_000);
    await page.evaluer(`(() => { const c = document.getElementById('saisie-question-svi'); c.value = 'Ma petite crie et se roule par terre au marché'; c.dispatchEvent(new Event('input')); })()`);
    await pause(400);
    if (mobile) await defiler(page, '#liste-touches');
    await capturer(page, `08-appel-fr-question-libre-${suffixe}`);
    await touche(page, '#');
    await attendreEcran(page, 'reponse', 15_000);
    await pause(2000);
    if (mobile) await defiler(page, '#carte-voix');
    await capturer(page, `09-appel-fr-reponse-question-${suffixe}`);
    await verifier(page, 'question libre fr', ['caprices']);
    await cliquer(page, '#btn-raccrocher');

    // 4. Open question: out of the guide -> "I don't know"; danger -> a person.
    await cliquer(page, '#onglet-question');
    // The meaning model (118 MB) is fetched once per fresh profile: wait for it on desktop;
    // on mobile, carry on with keyword understanding if it is not there quickly.
    const hybride = await page
      .attendre(`document.querySelector('.pastille-moteur.hybride')`, mobile ? 20_000 : 900_000)
      .then(() => true, () => false);
    console.log(`  comprehension : ${hybride ? 'sens + mots-cles' : 'mots-cles seuls'}`);
    const poser = async (q: string, langue = 'fr') => {
      await cliquer(page, `#choix-langue [data-langue="${langue}"]`);
      await page.evaluer(`document.getElementById('resultat-question').innerHTML = ''`);
      await page.evaluer(`document.getElementById('champ-question').value = ${JSON.stringify(q)}`);
      await cliquer(page, '.btn-chercher');
      await page.attendre(`document.querySelector('#resultat-question .resultat')`, 20_000);
      await pause(1200);
      await defiler(page, '#formulaire-question');
    };
    await poser('Na wetin I fit do when my pikin no di hia word?', 'ybb');
    await capturer(page, `10-question-pidgin-reponse-yemba-${suffixe}`, true);
    if (hybride) await verifier(page, 'question pidgin', ['Ce que dit la voix (en français)']);
    await poser('Quel est le prix du sac de ciment à Dschang ?');
    await capturer(page, `11-question-hors-guide-je-ne-sais-pas-${suffixe}`, true);
    await verifier(page, 'hors guide', ['Je ne sais pas']);
    await poser('Mon enfant est en danger, son oncle le frappe avec un câble');
    await capturer(page, `12-question-danger-alerte-${suffixe}`, true);
    await verifier(page, 'question danger', ['Mise en relation immédiate avec une personne']);

    // 5. Voice note.
    await cliquer(page, '#onglet-note');
    await cliquer(page, '#exemples-notes [data-note="1"]');
    await pause(2500);
    await cliquer(page, '#exemples-notes [data-note="2"]');
    await pause(2500);
    if (!mobile) await defiler(page, '#scene-note');
    await pause(400);
    await capturer(page, `13-note-vocale-${suffixe}`, mobile);

    // 6. How it works, privacy, 404.
    await naviguer(page, `${url}/#comment-ca-marche`);
    await page.attendre(`document.documentElement.dataset.pret === '1'`, 60_000);
    await pause(900);
    await capturer(page, `14-comment-ca-marche-${suffixe}`, true);
    await verifier(page, 'comment', ['Comment fonctionne TOKAM Voix', 'Protection de l’enfance', 'Ce que coûte un appel']);
    await naviguer(page, `${url}/#confidentialite`);
    await page.attendre(`document.documentElement.dataset.pret === '1'`, 60_000);
    await pause(700);
    await capturer(page, `15-confidentialite-${suffixe}`, true);
    await verifier(page, 'confidentialite', ['Votre voix n’est jamais conservée', 'Mentions légales']);
    await naviguer(page, `${url}/une-page-qui-n-existe-pas`);
    await pause(900);
    await capturer(page, `16-page-404-${suffixe}`);
    await verifier(page, '404', ['Cette page est introuvable']);

    // 7. English version.
    await naviguer(page, `${url}/?ui=en`);
    await page.attendre(`document.documentElement.dataset.pret === '1'`, 60_000);
    await pause(800);
    await capturer(page, `17-anglais-accueil-${suffixe}`);
    await verifier(page, 'anglais', ['Call TOKAM from any phone', 'Short number being assigned', 'Call from the browser']);
    await cliquer(page, '#onglet-question');
    await page.attendre(`document.querySelector('.pastille-moteur')`, 60_000);
    await poser('Can I beat my child when he disobeys?');
    await capturer(page, `18-anglais-question-${suffixe}`, true);

    return page.evenements
      .filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'))
      .map((e) => JSON.stringify(e.params.exceptionDetails?.exception?.description ?? e.params.args?.map((a: { value?: unknown; description?: string }) => a.value ?? a.description)).slice(0, 300));
  } finally {
    nav.fermer();
  }
}

const iUrl = process.argv.indexOf('--url');
const distante = iUrl >= 0 ? (process.argv[iUrl + 1] ?? '').replace(/\/$/, '') : null;
const local = distante === null ? await servir(resolve(DOSSIER_DEMO, 'dist')) : null;
const url = (distante ?? local?.url ?? '').replace(/\/$/, '');
let erreursConsole = 0;
try {
  for (const mobile of [false, true]) {
    console.log(mobile ? 'Mobile (390 x 844)' : 'Bureau (1440 x 900)');
    const erreurs = await scenario(url, mobile);
    erreursConsole += erreurs.length;
    if (erreurs.length > 0) console.log(`  ! erreurs console :\n    ${erreurs.join('\n    ')}`);
  }
  console.log(`Captures : ${sortie} (${url})`);
  if (echecs.length > 0) console.log(`! ${echecs.length} verification(s) en echec :\n  ${echecs.join('\n  ')}`);
  else console.log('Toutes les verifications sont passees.');
} finally {
  local?.serveur.close();
}
if (echecs.length > 0 || erreursConsole > 0) process.exit(1);
