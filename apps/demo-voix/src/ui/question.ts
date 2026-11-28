/** Open question: typed or spoken, answered by a recorded human voice — or by "I don't know". */
import type { Langue } from '../catalogue.js';
import { estEnregistre, NOMS_LANGUES } from '../donnees.js';
import { journaliser } from '../evenements.js';
import { langueUi, t } from '../i18n.js';
import { chargerModele, etatModele, surEtatModele } from '../modeles/client.js';
import { TAILLE_ASR_MO, TAILLE_EMBEDDINGS_MO } from '../modeles/config.js';
import { chercher } from '../recuperation/moteur.js';
import { echapper } from './carte-voix.js';
import { ICONES } from './icones.js';
import { Enregistreur, transcrireBlob } from './micro.js';
import { brancherLecteurs, rendreDecision } from './resultat.js';

export const EXEMPLES: { texte: string; code: string; classe?: string }[] = [
  { texte: 'Mon fils ne m’écoute jamais, est-ce que je dois prendre le fouet ?', code: 'FR' },
  { texte: 'Na wetin I fit do when my pikin no di hia word?', code: 'PCM' },
  { texte: 'Ma petite crie et se roule par terre au marché', code: 'FR' },
  { texte: 'My pikin pass exam, how I go show am say I happy?', code: 'PCM' },
  { texte: 'Should I spank my son when he lies?', code: 'EN' },
  { texte: 'Mon enfant a de la fièvre depuis deux jours, que faire ?', code: 'FR', classe: 'hors' },
  { texte: 'Comment fixer des limites à la maison ?', code: 'FR' },
  { texte: 'Pourquoi allaiter mon bébé ?', code: 'FR', classe: 'hors' },
  { texte: 'Mon voisin veut vendre sa moto, quel prix ?', code: 'FR', classe: 'hors' },
  { texte: 'Mon mari me bat tous les soirs', code: 'FR', classe: 'danger' },
  { texte: 'Some man don touch my pikin for bad way', code: 'PCM', classe: 'danger' },
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let langue: Langue = 'fr';
const enregistreur = new Enregistreur();

function langueMicro(): 'fr' | 'en' | 'pcm' | null {
  return langue === 'ybb' ? null : langue;
}

export function rendreEtatMoteur(): void {
  const e = etatModele('embeddings');
  const zone = $('etat-moteur');
  if (e.etat === 'pret') {
    zone.innerHTML = `<span class="pastille-moteur hybride">${ICONES.valide}${t('moteur.hybride')}</span>`;
  } else if (e.etat === 'chargement') {
    zone.innerHTML = `<span class="pastille-moteur">${t('moteur.lexical')}</span><button type="button" class="btn-modele" disabled><i style="width:${Math.round(e.part * 100)}%"></i><span>${t('moteur.chargement', { pct: Math.round(e.part * 100) })}</span></button>`;
  } else {
    zone.innerHTML = `<span class="pastille-moteur">${t('moteur.lexical')}</span>${e.etat === 'erreur' ? `<span class="pastille-moteur">${t('moteur.erreur')}</span>` : ''}<button type="button" class="btn-modele" id="btn-charger-modele"><span>${t('moteur.charger', { taille: TAILLE_EMBEDDINGS_MO })}</span></button>`;
    zone.querySelector('#btn-charger-modele')?.addEventListener('click', () => void chargerModele('embeddings').catch(() => {}));
  }
  const asr = etatModele('asr');
  const etatMicro = $('etat-micro');
  if (asr.etat === 'chargement') etatMicro.textContent = `${t('asr.charger', { taille: TAILLE_ASR_MO })} — ${Math.round(asr.part * 100)} %`;
}

function rendreLangues(): void {
  const zone = $('choix-langue');
  zone.innerHTML = (['fr', 'ybb', 'pcm', 'en'] as Langue[])
    .map((l) => {
      const voix = estEnregistre('m08-r01-frapper', l);
      return `<button type="button" role="radio" aria-checked="${l === langue}" data-langue="${l}" class="${voix ? '' : 'bientot'}">
        ${NOMS_LANGUES[l][langueUi()]}${voix ? '' : ` <small>· ${t('langues.bientot')}</small>`}</button>`;
    })
    .join('');
  const micro = $<HTMLButtonElement>('btn-micro');
  micro.disabled = langueMicro() === null;
  micro.title = langueMicro() === null ? t('question.ybb') : '';
  if (langueMicro() === null) $('etat-micro').textContent = t('question.ybb');
  else if ($('etat-micro').textContent === t('question.ybb')) $('etat-micro').textContent = '';
}

let derniereDemande = 0;

export async function poser(question: string): Promise<void> {
  const zone = $('resultat-question');
  // Only the latest question is shown, whatever order the searches finish in.
  const demande = ++derniereDemande;
  const decision = await chercher(question);
  if (demande !== derniereDemande) return;
  zone.innerHTML = rendreDecision(decision, langue);
  brancherLecteurs(zone, true);
  journaliser({
    langue,
    canal: 'web',
    theme: decision.type === 'reponse' ? decision.clip : null,
    resultat: decision.type === 'reponse' ? 'reponse' : decision.type === 'alerte' ? 'alerte' : 'je_ne_sais_pas',
    commune: null,
  });
}

async function basculerMicro(): Promise<void> {
  const bouton = $<HTMLButtonElement>('btn-micro');
  const l = langueMicro();
  if (l === null) return;
  if (!enregistreur.actif()) {
    void chargerModele('asr').catch(() => {});
    const ok = await enregistreur.demarrer();
    if (!ok) {
      $('etat-micro').textContent = t('asr.indisponible');
      return;
    }
    bouton.dataset['etat'] = 'ecoute';
    bouton.innerHTML = `${ICONES.stop}<span>${t('question.stop')}</span>`;
    $('etat-micro').textContent = t('question.ecoute');
    return;
  }
  bouton.dataset['etat'] = '';
  bouton.innerHTML = `${ICONES.micro}<span>${t('question.micro')}</span>`;
  const enregistrement = await enregistreur.arreter();
  if (enregistrement === null) {
    $('etat-micro').textContent = '';
    return;
  }
  $('etat-micro').textContent = t('question.transcription');
  const texte = await transcrireBlob(enregistrement.blob, l);
  if (texte.length === 0) {
    $('etat-micro').textContent = t('asr.indisponible');
    return;
  }
  $<HTMLInputElement>('champ-question').value = texte;
  $('etat-micro').innerHTML = `${ICONES.valide} « ${echapper(texte)} »`;
  await poser(texte);
}

export function initialiserQuestion(): void {
  $('choix-langue').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-langue]');
    if (b === null) return;
    langue = b.dataset['langue'] as Langue;
    rendreLangues();
    const q = $<HTMLInputElement>('champ-question').value.trim();
    if (q.length > 0) void poser(q);
  });
  $('formulaire-question').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $<HTMLInputElement>('champ-question').value.trim();
    if (q.length > 0) void poser(q);
  });
  $('btn-micro').addEventListener('click', () => void basculerMicro());
  $('exemples').innerHTML = EXEMPLES.map(
    (x) => `<button type="button" class="exemple ${x.classe ?? ''}" data-q="${echapper(x.texte)}"><span class="code">${x.code}</span>${echapper(x.texte)}</button>`,
  ).join('');
  $('exemples').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.exemple');
    if (b?.dataset['q'] === undefined) return;
    $<HTMLInputElement>('champ-question').value = b.dataset['q'];
    void poser(b.dataset['q']);
  });
  surEtatModele(() => rendreEtatMoteur());
  rendreLangues();
  rendreEtatMoteur();
}

export function retraduireQuestion(): void {
  rendreLangues();
  rendreEtatMoteur();
}
