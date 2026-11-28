/** Voice-note channel (messaging app, simulated): same engine, same human voices. */
import type { Langue } from '../catalogue.js';
import { NOMS_LANGUES, sourceDuClip, titreDuClip } from '../donnees.js';
import { journaliser } from '../evenements.js';
import { langueUi, t } from '../i18n.js';
import { chargerModele } from '../modeles/client.js';
import { chercher } from '../recuperation/moteur.js';
import { echapper } from './carte-voix.js';
import { ICONES } from './icones.js';
import { Enregistreur, transcrireBlob } from './micro.js';
import { ondeFixe } from './onde.js';
import { brancherLecteurs, langueServie, lecteurReponses } from './resultat.js';

const EXEMPLES_NOTES: { texte: string; langue: 'fr' | 'pcm' | 'en'; duree: number }[] = [
  { texte: 'My pikin no di hia word at all, I fit flog am?', langue: 'pcm', duree: 6 },
  { texte: 'Mon fils fait des caprices chaque soir au moment de manger, je suis fatiguée.', langue: 'fr', duree: 7 },
  { texte: 'Ma fille a eu son CEP, comment je peux la féliciter comme il faut ?', langue: 'fr', duree: 6 },
  { texte: 'Ma voisine frappe son enfant avec un câble, il saigne.', langue: 'fr', duree: 5 },
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const enregistreur = new Enregistreur();
let langueReponse: Langue = 'ybb';
let compteur = 0;

const heure = () => new Date().toLocaleTimeString(langueUi() === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function ajouter(html: string): HTMLElement {
  const fil = $('fil');
  fil.insertAdjacentHTML('beforeend', html);
  fil.scrollTop = fil.scrollHeight;
  return fil.lastElementChild as HTMLElement;
}

function bulleParent(texte: string, duree: number, simulee: boolean, url?: string): void {
  compteur += 1;
  ajouter(`<div class="bulle parent">
    <div class="note-vocale">${url !== undefined ? `<audio src="${url}" preload="auto" hidden></audio><button type="button" class="btn-ecouter" data-locale="1" aria-label="${echapper(t('note.recue'))}">${ICONES.lecture}</button>` : `<span class="btn-ecouter" aria-hidden="true">${ICONES.micro}</span>`}
      ${ondeFixe(`p${compteur}${texte}`)}<span>${mmss(duree)}</span></div>
    <p class="legende">« ${echapper(texte)} » — ${simulee ? t('note.simulee') : t('note.transcrite')}</p>
    <p class="heure">${heure()} ✓✓</p></div>`);
  const dernier = $('fil').lastElementChild;
  dernier?.querySelector<HTMLButtonElement>('[data-locale]')?.addEventListener('click', () => {
    void dernier.querySelector('audio')?.play();
  });
}

async function repondre(texte: string): Promise<void> {
  const attente = ajouter(`<div class="bulle tokam"><span class="ecrit" aria-label="${echapper(t('note.cherche'))}"><i></i><i></i><i></i> ${t('note.cherche')}</span></div>`);
  const [decision] = await Promise.all([chercher(texte), new Promise((r) => setTimeout(r, 900))]);
  attente.remove();

  const clip = decision.type === 'reponse' ? decision.clip : decision.type === 'alerte' ? 'ivr-07-alerte' : 'ivr-06-je-ne-sais-pas';
  const langue = langueServie(clip, langueReponse);
  const source = sourceDuClip(clip);
  const legende =
    decision.type === 'alerte'
      ? `<b>${t('res.alerte')}</b> — ${t('transfert.travailleur_social')}<br><b>${t('alerte.web')}</b>`
      : decision.type === 'je_ne_sais_pas'
        ? `<b>${t('res.jnsp')}</b> — ${t('transfert.rappel_relais')}`
        : `<b>${echapper(titreDuClip(clip, langueUi()))}</b>${source !== null ? ` — ${echapper(t('voix.source', { module: source.module, pages: source.pages ?? '—' }))}` : ''}`;
  const bulle = ajouter(`<div class="bulle tokam${decision.type === 'alerte' ? ' alerte' : ''}">
    <div class="note-vocale"><button type="button" class="btn-ecouter" data-clip="${clip}" data-langue="${langue}" aria-label="${echapper(t('voix.humaine'))}">${ICONES.lecture}</button><canvas aria-hidden="true"></canvas></div>
    <p class="legende">${ICONES.personne.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px"')} ${t('voix.humaine')} · ${NOMS_LANGUES[langue][langueUi()]}</p>
    <p class="legende">${legende}</p><p class="heure">${heure()}</p></div>`);
  brancherLecteurs(bulle, true);
  journaliser({
    langue: langueReponse,
    canal: 'note_vocale',
    theme: decision.type === 'reponse' ? decision.clip : null,
    resultat: decision.type === 'reponse' ? 'reponse' : decision.type === 'alerte' ? 'alerte' : 'je_ne_sais_pas',
    commune: null,
  });
}

function rendreExemples(): void {
  $('exemples-notes').innerHTML = `
    <div class="choix-langue" role="radiogroup" aria-label="${echapper(t('question.langue'))}">
      ${(['ybb', 'fr'] as Langue[]).map((l) => `<button type="button" role="radio" aria-checked="${l === langueReponse}" data-langue-note="${l}">${t('question.langue')} : ${NOMS_LANGUES[l][langueUi()]}</button>`).join('')}
    </div>
    ${EXEMPLES_NOTES.map((n, i) => `<button type="button" class="exemple" data-note="${i}"><span class="code">${n.langue.toUpperCase()}</span>${ICONES.note.replace('<svg', '<svg style="width:22px;height:22px;flex:none"')}${echapper(n.texte)}</button>`).join('')}`;
}

export function initialiserNote(): void {
  rendreExemples();
  $('exemples-notes').addEventListener('click', (e) => {
    const cible = e.target as HTMLElement;
    const l = cible.closest<HTMLButtonElement>('[data-langue-note]');
    if (l !== null) {
      langueReponse = l.dataset['langueNote'] as Langue;
      rendreExemples();
      return;
    }
    const b = cible.closest<HTMLButtonElement>('[data-note]');
    const note = EXEMPLES_NOTES[Number(b?.dataset['note'])];
    if (note === undefined) return;
    lecteurReponses.arreter();
    bulleParent(note.texte, note.duree, true);
    void repondre(note.texte);
  });

  const bouton = $<HTMLButtonElement>('btn-note');
  const debut = async (e: Event) => {
    e.preventDefault();
    if (enregistreur.actif()) return;
    void chargerModele('asr').catch(() => {});
    if (await enregistreur.demarrer()) bouton.dataset['etat'] = 'ecoute';
  };
  const fin = async () => {
    if (!enregistreur.actif()) return;
    bouton.dataset['etat'] = '';
    const enregistrement = await enregistreur.arreter();
    if (enregistrement === null) return;
    const texte = await transcrireBlob(enregistrement.blob, 'fr');
    bulleParent(texte || '…', enregistrement.duree, false, URL.createObjectURL(enregistrement.blob));
    if (texte.length > 0) await repondre(texte);
  };
  bouton.addEventListener('pointerdown', (e) => void debut(e));
  bouton.addEventListener('pointerup', () => void fin());
  bouton.addEventListener('pointerleave', () => void fin());
  bouton.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) void debut(e);
  });
  bouton.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') void fin();
  });
}

export function retraduireNote(): void {
  rendreExemples();
}
