/**
 * Calibration of the hybrid threshold on the real index.
 *
 *   tsx outils/calibrer.ts
 *
 * Embeds in-scope and out-of-scope questions with the page's own model and
 * prints, for each, the best clip, its cosine, its lexical confidence and the
 * decision. The threshold is judged on false positives first (ADR 0005).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { IndexVoix } from '../src/index-voix.js';
import { decider, PARAMETRES_FUSION } from '../src/recuperation/fusion.js';
import { DOSSIER_DEMO, lancerNavigateur, naviguer, servir } from './navigateur.js';

const DANS_LE_GUIDE: [string, string][] = [
  ['Est-ce que je peux frapper mon enfant quand il desobeit ?', 'm08-r01-frapper'],
  ['Mon fils ne m ecoute jamais, je dois prendre le fouet ?', 'm08-r01-frapper'],
  ['Na wetin I fit do when my pikin no di hia word?', 'm08-r01-frapper'],
  ['Should I spank my son when he lies?', 'm08-r01-frapper'],
  ['My daughter got good marks, what should I tell her?', 'm08-r02-feliciter'],
  ['Mon fils fait des caprices chaque soir au moment de manger, je suis fatiguée.', 'm08-r03-ignorer'],
  ['My pikin no di hia word at all, I fit flog am?', 'm08-r01-frapper'],
  ['Ma fille a eu son CEP, comment je peux la féliciter comme il faut ?', 'm08-r02-feliciter'],
  ['Comment encourager ma fille qui a bien travaille a l ecole ?', 'm08-r02-feliciter'],
  ['My pikin pass exam, how I go show am say I happy?', 'm08-r02-feliciter'],
  ['Ma petite crie et se roule par terre au marche', 'm08-r03-ignorer'],
  ['My small pikin di cry anyhow when I no buy sweet for am', 'm08-r03-ignorer'],
  ['Comment fixer des limites a la maison ?', 'm08-r04-regles'],
  ['My children no di respect house rules', 'm08-r04-regles'],
  ['Quel est le conseil de la semaine ?', 'm08-r05-conseil-semaine'],
  ['Pourquoi allaiter mon bebe ?', 'm04-r03-avantages-allaitement'],
  ['Comment proteger mon enfant du paludisme ?', 'm04b-r03-moustiquaire'],
];

const HORS_GUIDE = [
  'Mon enfant a de la fievre depuis deux jours, que faire ?',
  'Mon voisin veut vendre sa moto, quel prix ?',
  'Quel est le prix du sac de ciment a Dschang ?',
  'Qui a gagne le match des Lions indomptables ?',
  'Comment reparer le moteur de mon tracteur ?',
  'Wetin be the price of cocoa this year?',
  'Est-ce qu il va pleuvoir demain a Foumban ?',
  'How do I open a mobile money account?',
  'Je veux planter du mais, quelle saison ?',
];

const index = JSON.parse(readFileSync(resolve(DOSSIER_DEMO, 'index-voix.json'), 'utf8')) as IndexVoix;
const { url, serveur } = await servir(DOSSIER_DEMO);
const nav = await lancerNavigateur();
try {
  await naviguer(nav.page, `${url}outils/embeddings.html`);
  await nav.page.attendre('window.__pret === true || window.__erreur', 300_000);
  const questions = [...DANS_LE_GUIDE.map(([q]) => q), ...HORS_GUIDE];
  const vecteurs = await nav.page.evaluer<number[][]>(`window.vectoriserRequetes(${JSON.stringify(questions)})`);

  let faux = 0;
  let manques = 0;
  questions.forEach((question, i) => {
    const attendu = i < DANS_LE_GUIDE.length ? DANS_LE_GUIDE[i]?.[1] : null;
    const d = decider(question, index.documents, { vecteurRequete: vecteurs[i] ?? null });
    const m = d.type === 'alerte' ? null : d.meilleur;
    const obtenu = d.type === 'reponse' ? d.clip : d.type;
    // Off-guide: what matters is that no *recorded voice* is served (a voiceless guide sheet is refused by the page).
    const voixServie = d.type === 'reponse' && index.audio[`${d.clip}-fr`] !== undefined;
    const ok = attendu === null ? !voixServie : obtenu === attendu || (d.type === 'je_ne_sais_pas' && d.guideSansVoix && m?.document.clip === attendu);
    if (attendu === null && voixServie) faux += 1;
    if (attendu !== null && !ok) manques += 1;
    console.log(
      `${ok ? 'ok ' : 'XX '} ${question.slice(0, 58).padEnd(58)} -> ${String(obtenu).padEnd(26)} ` +
        `conf=${m?.confiance.toFixed(2) ?? '-'} cos=${m?.cosinus?.toFixed(3) ?? '-'} lex=${m?.confianceLexicale.toFixed(2) ?? '-'} [${m?.document.clip ?? ''}]`,
    );
  });
  console.log(`\nParametres : ${JSON.stringify(PARAMETRES_FUSION)}`);
  console.log(`Voix servies hors sujet : ${faux}/${HORS_GUIDE.length} · reponses manquees : ${manques}/${DANS_LE_GUIDE.length}`);
} finally {
  nav.fermer();
  serveur.close();
}
