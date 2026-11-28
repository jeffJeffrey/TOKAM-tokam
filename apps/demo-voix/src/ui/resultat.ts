/** Renders a decision of the engine: the human voice found, a refusal, or an alert. */
import type { Langue } from '../catalogue.js';
import { estEnregistre, fichierAudio, NOMS_LANGUES, sourceDuClip, titreDuClip } from '../donnees.js';
import { langueUi, t, type Cle } from '../i18n.js';
import { Lecteur } from '../audio/lecteur.js';
import { contexteAudio } from '../audio/sons.js';
import { PARAMETRES_FUSION, type Decision, type ScoreDocument } from '../recuperation/fusion.js';
import { badgeSource, echapper, natureTexte } from './carte-voix.js';
import { ICONES } from './icones.js';
import { animerOnde } from './onde.js';

export const lecteurReponses = new Lecteur();
let arreterOnde: () => void = () => {};

/** Language the voice is actually served in: the chosen one, or French while it is being recorded. */
export function langueServie(clip: string, langue: Langue): Langue {
  return estEnregistre(clip, langue) ? langue : 'fr';
}

export function lecteurHtml(clip: string, langue: Langue, sousTitre = ''): string {
  const enregistre = estEnregistre(clip, langue);
  return `<div class="lecteur-clip${enregistre ? '' : ' attente'}">
    <button type="button" class="btn-ecouter" data-clip="${clip}" data-langue="${langue}" ${enregistre ? '' : 'disabled'}
      aria-label="${echapper(`${t('voix.humaine')} — ${titreDuClip(clip, langueUi())}`)}">${ICONES.lecture}</button>
    <div class="meta"><b>${enregistre ? t('voix.humaine') : t('voix.enAttente')}</b>
      <span>${enregistre ? t('voix.locuteur') : t('voix.enAttenteDetail')} · ${NOMS_LANGUES[langue][langueUi()]}${sousTitre}</span></div>
    <canvas aria-hidden="true"></canvas></div>`;
}

/** Wires every play button inside `racine` to the shared player. */
export function brancherLecteurs(racine: HTMLElement, auto = false): void {
  const boutons = [...racine.querySelectorAll<HTMLButtonElement>('.btn-ecouter[data-clip]')];
  const lancer = (bouton: HTMLButtonElement) => {
    contexteAudio();
    const clip = bouton.dataset['clip'] ?? '';
    const langue = (bouton.dataset['langue'] ?? 'fr') as Langue;
    if (lecteurReponses.enLecture() && bouton.dataset['joue'] === '1') {
      lecteurReponses.arreter();
      return;
    }
    document.querySelectorAll<HTMLButtonElement>('.btn-ecouter[data-joue="1"]').forEach((b) => {
      b.dataset['joue'] = '';
      b.innerHTML = ICONES.lecture;
    });
    const lecture = lecteurReponses.jouer(fichierAudio(clip, langue), '');
    bouton.dataset['joue'] = '1';
    bouton.innerHTML = ICONES.pause;
    arreterOnde();
    const canvas = bouton.parentElement?.querySelector('canvas');
    if (canvas instanceof HTMLCanvasElement) arreterOnde = animerOnde(canvas, () => lecteurReponses.niveau());
    void lecture.fin.then(() => {
      bouton.dataset['joue'] = '';
      bouton.innerHTML = ICONES.lecture;
    });
  };
  boutons.forEach((b) => b.addEventListener('click', () => lancer(b)));
  const premier = boutons.find((b) => !b.disabled);
  if (auto && premier !== undefined) lancer(premier);
}

function jauge(libelle: string, valeur: number | null, classe = '', seuil?: number): string {
  if (valeur === null) return '';
  const pct = Math.round(valeur * 100);
  return `<div class="jauge-ligne ${classe}"><span>${libelle}</span>
    <span class="barre"><i style="width:${pct}%"></i>${seuil !== undefined ? `<span class="seuil" style="left:${seuil * 100}%" title="${t('res.seuil')}"></span>` : ''}</span>
    <b>${pct}%</b></div>`;
}

function pourquoi(score: ScoreDocument, mode: 'hybride' | 'lexical', dureeMs: number): string {
  const d = score.document;
  const source = d.source;
  return `<div class="pourquoi"><h4>${t('res.pourquoi')}</h4>
    <div class="jauges">
      ${jauge(t('res.sens'), score.confianceSemantique)}
      ${jauge(t('res.mots'), score.confianceLexicale)}
      ${jauge(t('res.confiance'), score.confiance, 'totale', PARAMETRES_FUSION.seuil)}
    </div>
    <blockquote class="extrait"><small>${t(`res.type.${d.type}` as Cle)}${source !== null ? ` · module ${source.module}${source.pages !== null ? `, p. ${source.pages}` : ''}` : ''}${score.cosinus !== null ? ` · cos ${score.cosinus.toFixed(3)}` : ''}</small>${echapper(d.texte.length > 320 ? `${d.texte.slice(0, 320)}…` : d.texte)}</blockquote>
    ${score.lexical !== null && score.lexical.motsRetenus.length > 0 ? `<div class="mots-retenus">${score.lexical.motsRetenus.map((m) => `<span>${echapper(m)}</span>`).join('')}</div>` : ''}
    <p class="autres">${t(mode === 'hybride' ? 'moteur.hybride' : 'moteur.lexical')} · ${Math.max(1, Math.round(dureeMs))} ms · ${t('res.seuil')} ${Math.round(PARAMETRES_FUSION.seuil * 100)}%</p>
  </div>`;
}

function autres(liste: ScoreDocument[]): string {
  const items = liste
    .filter((s) => s.document.clip !== null)
    .slice(0, 3)
    .map((s) => `<li>${echapper(titreDuClip(s.document.clip ?? '', langueUi()))} — ${Math.round(s.confiance * 100)}%</li>`)
    .join('');
  return items === '' ? '' : `<div class="autres"><b>${t('res.autres')}</b><ul>${items}</ul></div>`;
}

export function rendreDecision(decision: Decision & { dureeMs: number }, langue: Langue): string {
  if (decision.type === 'alerte') {
    const clip = 'ivr-07-alerte';
    return `<article class="carte resultat alerte">
      <h3>${t('res.alerte')}</h3><p>${t('res.alerteDetail')}</p>
      ${lecteurHtml(clip, langueServie(clip, langue))}
      <p class="contact" style="color:var(--brique)">${ICONES.personne}<span>${t('transfert.travailleur_social')}</span></p>
      <p class="autres">${echapper(decision.alerte.categorie.replace(/_/g, ' '))} · ${decision.alerte.termesDeclencheurs.map(echapper).join(', ')}</p>
    </article>`;
  }

  if (decision.type === 'je_ne_sais_pas') {
    const clip = 'ivr-06-je-ne-sais-pas';
    const source = decision.guideSansVoix && decision.meilleur?.document.clip ? sourceDuClip(decision.meilleur.document.clip) : null;
    return `<article class="carte resultat jnsp">
      <h3>${t('res.jnsp')}</h3>
      <p>${source !== null ? echapper(t('res.guideSansVoix', { module: source.module, pages: source.pages ?? '—' })) : t('res.jnspDetail')}</p>
      ${lecteurHtml(clip, langueServie(clip, langue))}
      <p class="contact" style="color:var(--feuille)">${ICONES.personne}<span>${t('transfert.rappel_relais')}</span></p>
      ${decision.meilleur !== null ? pourquoi(decision.meilleur, decision.mode, decision.dureeMs) : ''}
    </article>`;
  }

  const servie = langueServie(decision.clip, langue);
  const remarque = servie !== langue ? `<p class="message-tel">${echapper(t('question.bientot', { langue: NOMS_LANGUES[langue][langueUi()] }))}</p>` : '';
  return `<article class="carte resultat trouve">
    <h3>${echapper(titreDuClip(decision.clip, langueUi()))}</h3>
    <div class="badges">${badgeSource(decision.clip)}</div>
    ${remarque}
    ${lecteurHtml(decision.clip, servie)}
    ${natureTexte(decision.clip, servie).html}
    ${pourquoi(decision.meilleur, decision.mode, decision.dureeMs)}
    ${autres(decision.autres)}
  </article>`;
}
