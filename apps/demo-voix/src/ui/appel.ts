/** The line in the browser: keypad, handset screen, voice card, call path. */
import { LANGUES, type Langue } from '../catalogue.js';
import { estEnregistre, fichierAudio, languesDisponibles, NOMS_LANGUES, texteDuClip } from '../donnees.js';
import { journaliser } from '../evenements.js';
import { langueUi, t, type Cle } from '../i18n.js';
import { Lecteur } from '../audio/lecteur.js';
import { contexteAudio, jouerBip, jouerDtmf, jouerRaccroche, jouerSonnerie, jouerTransfert } from '../audio/sons.js';
import { chercher } from '../recuperation/moteur.js';
import { ETAT_INITIAL, touchesDisponibles, transition, type Effet, type EtatSvi, type EvenementSvi, type OptionsSvi } from '../svi/machine.js';
import { carteClip, carteMessage, carteVide, echapper } from './carte-voix.js';
import { animerOnde } from './onde.js';
import { questionVocale } from './micro.js';

const LETTRES: Record<string, string> = { '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ', '0': '+', '1': '', '*': '', '#': '' };
const ORDRE_TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export const lecteur = new Lecteur();
let etat: EtatSvi = ETAT_INITIAL;
let options: OptionsSvi = {};
let jeton = 0;
let arreterOnde: () => void = () => {};
let minuterieProgression = 0;
let debutAppel = 0;
let minuterieChrono = 0;
let parcours: string[] = [];
let message: { classe: string; texte: string } | null = null;
let micro: ReturnType<typeof questionVocale> | null = null;

function libelleTouche(touche: string): string | null {
  const e = etat.ecran;
  if (touche === '9') return t('t.menu.9');
  if (e === 'accueil' || e === 'langue') {
    const l = ({ '1': 'fr', '2': 'en', '3': 'pcm', '4': 'ybb' } as Record<string, Langue>)[touche];
    return l === undefined ? null : NOMS_LANGUES[l].natif;
  }
  if (e === 'menu') return t(`t.menu.${touche}` as Cle);
  if (touche === '*') return t('t.*');
  if (touche === '0') return t('t.menu.0');
  if (touche === '#') return e === 'question' ? t('t.#') : t('t.menu.#');
  if (e === 'themes' || e === 'question') return t(`t.themes.${touche}` as Cle);
  return null;
}

function rendreTouches(): void {
  const dispo = touchesDisponibles(etat, options);
  document.querySelectorAll<HTMLButtonElement>('.touche').forEach((b) => {
    b.classList.toggle('suggeree', dispo.includes(b.dataset['touche'] ?? ''));
  });
  const liste = $('liste-touches');
  const puces = dispo
    .map((k) => {
      const l = libelleTouche(k);
      return l === null ? '' : `<button type="button" class="puce-touche${k === '9' ? ' danger' : ''}" data-touche="${k}"><kbd>${k}</kbd>${echapper(l)}</button>`;
    })
    .join('');
  const msg = message === null ? '' : `<p class="message-tel ${message.classe}">${echapper(message.texte)}</p>`;
  const zoneQuestion = etat.ecran === 'question' && micro !== null ? micro.html() : '';
  liste.innerHTML = msg + zoneQuestion + (puces || `<span style="color:var(--gris)">—</span>`);
  micro?.brancher(liste);
}

function rendreEcran(sousTitre?: string): void {
  const tel = $('telephone');
  tel.dataset['ecran'] = etat.ecran;
  tel.dataset['transfert'] = etat.transfert ?? '';
  const actif = etat.ecran !== 'repos' && etat.ecran !== 'termine';
  $('ecran-numero').textContent = actif || etat.ecran === 'termine' ? t('tel.numero') : t('tel.pret');
  $('ecran-etat').textContent = etat.ecran === 'repos' ? '' : t(`ecran.${etat.ecran}` as Cle);
  if (sousTitre !== undefined) $('ecran-sous-titre').textContent = sousTitre;
  if (!actif) $('ecran-sous-titre').textContent = etat.ecran === 'termine' ? t('tel.termine') : '';
  $('ecran-touches').textContent = etat.touches.slice(-8) || ' ';
  $<HTMLButtonElement>('btn-appel').disabled = actif;
  $<HTMLButtonElement>('btn-raccrocher').disabled = !actif;
  rendreTouches();
  rendreParcours();
}

function rendreParcours(): void {
  const ol = $('etapes');
  ol.innerHTML = parcours
    .map((e, i) => {
      const courante = i === parcours.length - 1 && etat.ecran !== 'termine';
      const danger = e === 'alerte' || (e === 'transfert' && etat.transfert === 'travailleur_social');
      return `<li class="${danger ? 'danger' : courante ? 'courante' : 'faite'}">${echapper(t(`ecran.${e}` as Cle))}</li>`;
    })
    .join('');
}

function chrono(): void {
  const s = Math.floor((performance.now() - debutAppel) / 1000);
  $('ecran-chrono').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function jouer(clip: string, langue: Langue): void {
  const monJeton = ++jeton;
  const enregistre = estEnregistre(clip, langue);
  const { texte, nature } = texteDuClip(clip, langue);
  const lecture = lecteur.jouer(fichierAudio(clip, langue), texte);
  const elements = carteClip($('carte-voix'), clip, langue, enregistre);
  // The handset shows the words, or their French meaning for another language.
  rendreEcran(nature === 'sens' ? `(FR) ${texte}` : texte);
  arreterOnde();
  if (elements.canvas !== null) {
    arreterOnde = animerOnde(elements.canvas, enregistre ? () => lecteur.niveau() : () => 0.04, enregistre ? '#2e7d5b' : '#f2a516');
  }
  clearInterval(minuterieProgression);
  minuterieProgression = window.setInterval(() => {
    if (elements.barre !== null) elements.barre.style.width = `${Math.round(lecteur.progression() * 100)}%`;
  }, 150);
  elements.passer?.addEventListener('click', () => lecteur.arreter());
  void lecture.fin.then((naturel) => {
    if (monJeton !== jeton) return;
    clearInterval(minuterieProgression);
    if (naturel || etat.enCours !== null) envoyer({ type: 'finClip' });
  });
}

async function traiterQuestion(): Promise<void> {
  const question = micro !== null ? await micro.terminer() : '';
  const decision = question.trim().length === 0 ? null : await chercher(question);
  if (decision !== null) $('ecran-sous-titre').textContent = `« ${question} »`;
  const resultat =
    decision === null || decision.type === 'je_ne_sais_pas'
      ? ({ type: 'je_ne_sais_pas' } as const)
      : decision.type === 'alerte'
        ? ({ type: 'alerte' } as const)
        : ({ type: 'reponse', clip: decision.clip } as const);
  envoyer({ type: 'questionTraitee', resultat });
}

function executer(effet: Effet): void {
  switch (effet.type) {
    case 'sonnerie':
      parcours = ['sonnerie'];
      void jouerSonnerie(2).then(() => {
        if (etat.ecran === 'sonnerie') {
          debutAppel = performance.now();
          clearInterval(minuterieChrono);
          minuterieChrono = window.setInterval(chrono, 500);
          envoyer({ type: 'decrocher' });
        }
      });
      break;
    case 'jouer':
      message = null;
      jouer(effet.clip.clip, effet.clip.langue);
      break;
    case 'arreter':
      jeton += 1;
      lecteur.arreter();
      break;
    case 'bip':
      jouerBip();
      break;
    case 'ecouter':
      micro = questionVocale(effet.langue as 'fr' | 'en' | 'pcm', true);
      break;
    case 'traiterQuestion':
      void traiterQuestion();
      break;
    case 'transferer':
      jouerTransfert();
      if (effet.vers !== 'rappel_relais') {
        carteMessage($('carte-voix'), effet.vers === 'travailleur_social' ? 'alerte' : 'transfert', t('ecran.transfert'), t(`transfert.${effet.vers}`));
      }
      message = { classe: effet.vers === 'travailleur_social' ? 'humain' : 'relais', texte: t(`transfert.${effet.vers}`) };
      break;
    case 'journal':
      journaliser({ ...effet.entree, commune: null });
      break;
    case 'langueIndisponible':
      message = { classe: '', texte: t('langue.indisponible', { langue: NOMS_LANGUES[effet.langue][langueUi()] }) };
      break;
    case 'raccroche':
      jouerRaccroche();
      clearInterval(minuterieChrono);
      arreterOnde();
      micro?.annuler();
      micro = null;
      break;
  }
}

export function envoyer(evenement: EvenementSvi): void {
  const precedent = etat.ecran;
  const suite = transition(etat, evenement, options);
  etat = suite.etat;
  if (etat.ecran !== precedent && parcours.at(-1) !== etat.ecran && etat.ecran !== 'repos') parcours.push(etat.ecran);
  for (const effet of suite.effets) executer(effet);
  rendreEcran();
}

export function appuyer(touche: string): void {
  contexteAudio();
  jouerDtmf(touche);
  const bouton = document.querySelector<HTMLButtonElement>(`.touche[data-touche="${CSS.escape(touche)}"]`);
  bouton?.classList.add('enfoncee');
  setTimeout(() => bouton?.classList.remove('enfoncee'), 140);
  envoyer({ type: 'touche', touche });
}

export function appeler(): void {
  contexteAudio();
  // On a phone, bring the handset into view: the call is played on its keypad.
  if (window.innerWidth < 920) $('telephone').scrollIntoView({ behavior: 'smooth', block: 'start' });
  options = {
    languesDisponibles: languesDisponibles(),
    languesAvecQuestion: LANGUES.filter((l) => l !== 'ybb' && estEnregistre('ivr-05-question', l)),
  };
  envoyer({ type: 'appeler' });
}

export function raccrocher(): void {
  envoyer({ type: 'raccrocher' });
}

export function ligneActive(): boolean {
  return etat.ecran !== 'repos' && etat.ecran !== 'termine';
}

export function initialiserAppel(): void {
  $('clavier').innerHTML = ORDRE_TOUCHES.map(
    (k) => `<button type="button" class="touche${k === '9' ? ' alerte' : ''}" data-touche="${k}" aria-label="${k}"><b>${k}</b><small aria-hidden="true">${LETTRES[k] ?? ''}</small></button>`,
  ).join('');
  $('clavier').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.touche');
    if (b?.dataset['touche'] !== undefined) appuyer(b.dataset['touche']);
  });
  $('liste-touches').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.puce-touche');
    if (b?.dataset['touche'] !== undefined) appuyer(b.dataset['touche']);
  });
  $('btn-appel').addEventListener('click', appeler);
  $('btn-raccrocher').addEventListener('click', raccrocher);
  carteVide($('carte-voix'));
  rendreEcran();
}

export function retraduireAppel(): void {
  if (etat.ecran === 'repos') carteVide($('carte-voix'));
  rendreEcran();
}
