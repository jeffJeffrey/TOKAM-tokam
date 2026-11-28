/**
 * TOKAM Voix — entry point.
 *
 * Three ways in (the line from the browser, open question, voice note), one engine, one rule:
 * the system never speaks for itself. It finds a human recording, validated
 * content from the MINPROFF guide, or hands over to a person.
 */
import { NOMS_LANGUES, chargerIndex, etatDuCorpus } from './donnees.js';
import { liens } from './liens.js';
import { configurerEvenements, evenementsActifs } from './evenements.js';
import { changerLangueUi, langueUi, t, traduirePage, type LangueUi } from './i18n.js';
import { chargerModele, etatModele, surEtatModele } from './modeles/client.js';
import { appeler, appuyer, initialiserAppel, ligneActive, raccrocher, retraduireAppel } from './ui/appel.js';
import { rendreComment, rendreConfidentialite } from './ui/pages.js';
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

function rendreLangues(): void {
  const { langues } = etatDuCorpus();
  $('langues').innerHTML =
    `<span class="langues-titre">${t('langues.titre')}</span>` +
    langues
      .map(({ langue, enregistres }) =>
        enregistres === 0
          ? `<span class="puce-langue bientot">${NOMS_LANGUES[langue][langueUi()]} <small>${t('langues.bientot')}</small></span>`
          : `<span class="puce-langue">${ICONES.valide}${NOMS_LANGUES[langue][langueUi()]}</span>`,
      )
      .join('');
}

/** Views: the service itself, "how it works", privacy & legal notice. Hash-routed (works from file:// too). */
const VUES = { '': 'service', '#comment-ca-marche': 'comment', '#confidentialite': 'confidentialite' } as const;
type Vue = (typeof VUES)[keyof typeof VUES];
let vue: Vue = 'service';

function vueDuHash(): Vue {
  return (VUES as Record<string, Vue>)[location.hash] ?? 'service';
}

function afficherVue(nouvelle: Vue, defiler = true): void {
  const changement = nouvelle !== vue;
  vue = nouvelle;
  for (const v of ['service', 'comment', 'confidentialite'] as const) $(`vue-${v}`).hidden = v !== nouvelle;
  document.querySelectorAll<HTMLAnchorElement>('[data-vue-lien]').forEach((a) => {
    if (a.dataset['vueLien'] === nouvelle) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (nouvelle !== 'service' && ligneActive()) raccrocher();
  const titres: Record<Vue, string> = { service: '', comment: t('nav.comment'), confidentialite: t('nav.confidentialite') };
  document.title = titres[nouvelle] === '' ? `${t('titre')} — ${t('hero.surtitre').toLowerCase()}` : `${titres[nouvelle]} · ${t('titre')}`;
  if (changement && defiler) window.scrollTo({ top: 0 });
  if (changement) $(`vue-${nouvelle}`).classList.add('entree');
}

function brancherLiens(): void {
  const l = liens();
  document.querySelectorAll<HTMLAnchorElement>('[data-lien]').forEach((a) => {
    const url = l[a.dataset['lien'] as keyof typeof l] ?? '';
    a.closest('li')?.toggleAttribute('hidden', url === '');
    if (url !== '') a.href = url;
  });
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
  $(`scene-${nouvelle}`).classList.remove('entree');
  void $(`scene-${nouvelle}`).offsetWidth;
  $(`scene-${nouvelle}`).classList.add('entree');
  const url = new URL(location.href);
  url.searchParams.set('scene', nouvelle);
  history.replaceState(null, '', url);
}

function retraduire(): void {
  traduirePage();
  rendreLangues();
  retraduireAppel();
  retraduireQuestion();
  retraduireNote();
  rendreComment();
  rendreConfidentialite();
  afficherVue(vue, false);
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

  $('bouton-essayer').addEventListener('click', () => {
    montrer('appel');
    $('service').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!ligneActive()) appeler();
  });
  brancherLiens();
  // Legacy link to the former "under the hood" panel.
  if (parametres.get('capot') === '1' && location.hash === '') history.replaceState(null, '', '#comment-ca-marche');
  afficherVue(vueDuHash(), false);
  window.addEventListener('hashchange', () => afficherVue(vueDuHash()));

  // Deep links: ?scene=question&q=...&langue=ybb opens the service on a given case.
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
  document.documentElement.dataset['pret'] = '1';
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => void navigator.serviceWorker.register('sw.js').catch(() => {}));
}

void demarrer().catch((erreur: unknown) => {
  console.error(erreur);
  const zone = document.getElementById('langues');
  if (zone !== null) zone.innerHTML = `<p class="erreur-chargement">${t('erreur.chargement')}</p>`;
});
