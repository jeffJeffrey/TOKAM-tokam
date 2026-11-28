/**
 * TOKAM Voix — entry point.
 *
 * Three ways in (phone line, open question, voice note), one engine, one rule:
 * the system never speaks for itself. It finds a human recording, validated
 * content from the MINPROFF guide, or hands over to a person.
 */
import { NOMS_LANGUES, chargerIndex, etatDuCorpus } from './donnees.js';
import { configurerEvenements, evenementsActifs } from './evenements.js';
import { changerLangueUi, langueUi, t, traduirePage, type LangueUi } from './i18n.js';
import { chargerModele, etatModele, surEtatModele } from './modeles/client.js';
import { appeler, appuyer, initialiserAppel, ligneActive, raccrocher, retraduireAppel } from './ui/appel.js';
import { rendreCapot } from './ui/capot.js';
import { ICONES, poserIcones } from './ui/icones.js';
import { initialiserNote, retraduireNote } from './ui/note.js';
import { initialiserQuestion, poser, retraduireQuestion } from './ui/question.js';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SCENES = ['appel', 'question', 'note'] as const;
type Scene = (typeof SCENES)[number];
let scene: Scene = 'appel';

function lireStockage(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}
function ecrireStockage(cle: string, valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    /* per-viewer convenience only */
  }
}

function rendreCorpus(): void {
  const { langues, consentement } = etatDuCorpus();
  $('corpus').innerHTML =
    `<span class="corpus-titre">${t('corpus.titre')}</span>` +
    langues
      .map(({ langue, enregistres, attendus }) =>
        enregistres === 0
          ? `<span class="puce-corpus bientot">${NOMS_LANGUES[langue][langueUi()]} · ${t('corpus.bientot')}</span>`
          : `<span class="puce-corpus">${NOMS_LANGUES[langue][langueUi()]} <b>${enregistres}/${attendus}</b><span class="jauge"><i style="width:${(100 * enregistres) / attendus}%"></i></span></span>`,
      )
      .join('') +
    (consentement ? `<span class="puce-corpus ok">${ICONES.valide}${t('corpus.consentement')}</span>` : '');
}

function chargerModelesDuTexte(): void {
  const economie = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (!economie && etatModele('embeddings').etat === 'absent') void chargerModele('embeddings').catch(() => {});
}

function montrer(nouvelle: Scene, focus = false): void {
  scene = nouvelle;
  for (const s of SCENES) {
    const onglet = $(`onglet-${s}`);
    onglet.setAttribute('aria-selected', String(s === nouvelle));
    onglet.tabIndex = s === nouvelle ? 0 : -1;
    $(`scene-${s}`).hidden = s !== nouvelle;
  }
  if (focus) $(`onglet-${nouvelle}`).focus();
  if (nouvelle !== 'appel') chargerModelesDuTexte();
  const url = new URL(location.href);
  url.searchParams.set('scene', nouvelle);
  history.replaceState(null, '', url);
}

function retraduire(): void {
  traduirePage();
  rendreCorpus();
  retraduireAppel();
  retraduireQuestion();
  retraduireNote();
  rendreCapot();
  rendreHorsLigne();
  $('etat-evenements').textContent = evenementsActifs() ? t('evenements.actifs') : t('evenements.inactifs');
}

async function horsLignePret(): Promise<boolean> {
  if (!('caches' in window)) return false;
  try {
    const a = await caches.match('vendor/modeles/Xenova/multilingual-e5-small/onnx/model_quantized.onnx');
    const b = await caches.match('vendor/modeles/onnx-community/whisper-tiny/onnx/decoder_model_merged_quantized.onnx');
    return a !== undefined && b !== undefined;
  } catch {
    return false;
  }
}

function rendreHorsLigne(): void {
  const bouton = $('bouton-hl');
  const e = etatModele('embeddings');
  const a = etatModele('asr');
  const span = bouton.querySelector('span');
  if (span === null) return;
  if (e.etat === 'chargement' || a.etat === 'chargement') {
    const part = ((e.etat === 'chargement' ? e.part : e.etat === 'pret' ? 1 : 0) * 118 + (a.etat === 'chargement' ? a.part : a.etat === 'pret' ? 1 : 0) * 41) / 159;
    span.textContent = `${t('hl')} · ${Math.round(part * 100)} %`;
    bouton.dataset['etat'] = 'chargement';
  } else if (e.etat === 'pret' && a.etat === 'pret') {
    span.textContent = t('hl.pret');
    bouton.dataset['etat'] = 'pret';
  } else {
    void horsLignePret().then((pret) => {
      span.textContent = pret ? t('hl.pret') : t('hl.preparer');
      bouton.dataset['etat'] = pret ? 'pret' : '';
    });
  }
}

function clavierPhysique(e: KeyboardEvent): void {
  if (scene !== 'appel' || e.ctrlKey || e.metaKey || e.altKey) return;
  const cible = e.target as HTMLElement;
  if (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA') return;
  if (/^[0-9*#]$/.test(e.key)) {
    e.preventDefault();
    if (ligneActive()) appuyer(e.key);
  } else if (e.key === 'Enter' && !ligneActive() && cible.tagName !== 'BUTTON') {
    appeler();
  } else if (e.key === 'Escape' && ligneActive()) {
    raccrocher();
  }
}

async function demarrer(): Promise<void> {
  const langueSauvee = lireStockage('tokam-voix-langue-ui');
  const parametres = new URLSearchParams(location.search);
  const langueDemandee = (parametres.get('ui') ?? langueSauvee ?? (navigator.language.startsWith('fr') ? 'fr' : 'en')) as LangueUi;
  changerLangueUi(langueDemandee === 'en' ? 'en' : 'fr');
  poserIcones();
  traduirePage();

  await Promise.all([chargerIndex(), configurerEvenements()]);
  initialiserAppel();
  initialiserQuestion();
  initialiserNote();
  retraduire();

  $('bouton-langue-ui').addEventListener('click', () => {
    changerLangueUi(langueUi() === 'fr' ? 'en' : 'fr');
    ecrireStockage('tokam-voix-langue-ui', langueUi());
    retraduire();
  });
  $('bouton-hl').addEventListener('click', () => {
    void chargerModele('embeddings').catch(() => {});
    void chargerModele('asr').catch(() => {});
  });
  surEtatModele(() => rendreHorsLigne());

  const onglets = SCENES.map((s) => $(`onglet-${s}`));
  onglets.forEach((onglet, i) => {
    onglet.addEventListener('click', () => montrer(SCENES[i] ?? 'appel'));
    onglet.addEventListener('keydown', (e) => {
      const pas = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (pas !== 0) montrer(SCENES[(i + pas + SCENES.length) % SCENES.length] ?? 'appel', true);
    });
  });
  document.addEventListener('keydown', clavierPhysique);

  // Deep links: ?scene=question&q=...&langue=ybb lands the jury straight on a case.
  const sceneUrl = parametres.get('scene');
  if (sceneUrl !== null && (SCENES as readonly string[]).includes(sceneUrl)) montrer(sceneUrl as Scene);
  const q = parametres.get('q');
  if (q !== null && q.trim().length > 0) {
    montrer('question');
    const l = parametres.get('langue');
    if (l !== null) document.querySelector<HTMLButtonElement>(`#choix-langue [data-langue="${CSS.escape(l)}"]`)?.click();
    $<HTMLInputElement>('champ-question').value = q;
    await poser(q);
  }
  if (parametres.get('capot') === '1') $<HTMLDetailsElement>('capot').open = true;
  document.documentElement.dataset['pret'] = '1';
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => void navigator.serviceWorker.register('sw.js').catch(() => {}));
}

void demarrer().catch((erreur: unknown) => {
  $('corpus').textContent = `Erreur de chargement : ${String(erreur)}`;
});
