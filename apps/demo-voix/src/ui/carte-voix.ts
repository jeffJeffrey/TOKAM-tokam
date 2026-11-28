/** The "what the voice says" card: transcript, provenance, recording state. */
import type { Langue } from '../catalogue.js';
import { NOMS_LANGUES, sourceDuClip, texteDuClip, titreDuClip } from '../donnees.js';
import { langueUi, t } from '../i18n.js';
import { ICONES, logo } from './icones.js';

export function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function badgeSource(clip: string): string {
  const source = sourceDuClip(clip);
  if (source === null) return '';
  return `<span class="badge source">${ICONES.livre}${echapper(t('voix.source', { module: source.module, pages: source.pages ?? '—' }))}</span>`;
}

export function natureTexte(clip: string, langue: Langue): { html: string; sens: boolean } {
  const { texte, nature } = texteDuClip(clip, langue);
  if (nature === 'transcription') {
    return { html: `<p class="texte-voix">« ${echapper(texte)} »</p><p class="nature-texte">${t('voix.transcription')} (${NOMS_LANGUES[langue][langueUi()]})</p>`, sens: false };
  }
  if (nature === 'sens') {
    return { html: `<p class="nature-texte">${t('voix.sens')}</p><p class="texte-voix sens">« ${echapper(texte)} »</p>`, sens: true };
  }
  return { html: `<p class="texte-voix">« ${echapper(texte)} »</p>`, sens: false };
}

export interface ElementsCarte {
  canvas: HTMLCanvasElement | null;
  barre: HTMLElement | null;
  passer: HTMLButtonElement | null;
}

export function carteVide(el: HTMLElement): void {
  el.dataset['etat'] = 'vide';
  el.innerHTML = `
    <div class="entete-voix"><span class="avatar-voix">${logo()}</span>
      <div><h3>${t('voix.titre')}</h3><p>${t('voix.attente')}</p></div></div>
    <div class="badges"><span class="badge humain">${ICONES.personne}${t('voix.humaine')}</span><span class="badge">${ICONES.bouclier}${t('principe').split('.')[0]}.</span></div>`;
}

export function carteClip(el: HTMLElement, clip: string, langue: Langue, enregistre: boolean): ElementsCarte {
  el.dataset['etat'] = enregistre ? 'lecture' : 'attente-clip';
  const texte = natureTexte(clip, langue);
  el.innerHTML = `
    <div class="entete-voix">
      <span class="avatar-voix">${logo()}</span>
      <div><h3>${echapper(titreDuClip(clip, langueUi()))}</h3><p>${enregistre ? t('voix.locuteur') : t('voix.enAttente')}</p></div>
      <span class="langue-voix" title="${NOMS_LANGUES[langue][langueUi()]}">${langue.toUpperCase()}</span>
    </div>
    <div class="badges">
      ${enregistre ? `<span class="badge humain">${ICONES.personne}${t('voix.humaine')}</span>` : `<span class="badge attente">${ICONES.horloge}${t('voix.enAttente')}</span>`}
      ${badgeSource(clip)}
    </div>
    <canvas class="onde-voix" aria-hidden="true"></canvas>
    <div class="progression-clip" aria-hidden="true"><i></i></div>
    ${texte.html}
    ${enregistre ? '' : `<div class="bandeau-attente">${ICONES.horloge}<span>${t('voix.enAttenteDetail')}</span></div>`}
    <p class="circuit">${ICONES.valide}<span>${t('voix.circuit')}</span><button type="button" class="btn-passer">${t('voix.passer')}</button></p>`;
  return {
    canvas: el.querySelector('canvas'),
    barre: el.querySelector('.progression-clip i'),
    passer: el.querySelector('.btn-passer'),
  };
}

export function carteMessage(el: HTMLElement, etat: 'alerte' | 'transfert' | 'info', titre: string, message: string): void {
  el.dataset['etat'] = etat === 'alerte' ? 'alerte' : 'vide';
  el.innerHTML = `
    <div class="entete-voix"><span class="avatar-voix">${logo()}</span><div><h3>${echapper(titre)}</h3></div></div>
    <p class="message-tel ${etat === 'alerte' ? 'humain' : 'relais'}" style="margin-top:16px">${echapper(message)}</p>`;
}
