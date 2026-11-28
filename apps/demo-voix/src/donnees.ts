/**
 * The loaded index and the questions the interface asks of it.
 */
import { CLIPS, CONSENTEMENT, FICHIER_CONSENTEMENT, LANGUES, clipParId, fichiersAttendus, type Langue } from './catalogue.js';
import type { FichierAudio, IndexVoix, SourceDocument } from './index-voix.js';

let index: IndexVoix = {
  version: 2,
  genereLe: '',
  modeleEmbeddings: null,
  documents: [],
  audio: {},
  transcriptions: {},
  fiches: {},
};

export async function chargerIndex(): Promise<IndexVoix> {
  const reponse = await fetch('index-voix.json');
  index = (await reponse.json()) as IndexVoix;
  index.fiches ??= {};
  return index;
}

export function indexVoix(): IndexVoix {
  return index;
}

export function fichierAudio(clip: string, langue: Langue): FichierAudio | undefined {
  return index.audio[clip === CONSENTEMENT.id ? FICHIER_CONSENTEMENT : `${clip}-${langue}`];
}

export function estEnregistre(clip: string, langue: Langue): boolean {
  return fichierAudio(clip, langue) !== undefined;
}

/** A language is offered on the line once its main menu is recorded. */
export function languesDisponibles(): Langue[] {
  return LANGUES.filter((langue) => estEnregistre('ivr-03-menu', langue));
}

export interface TexteClip {
  texte: string;
  /** `exact` = wording fixed by the sheet, `transcription` = what the speaker said, `sens` = French reference. */
  nature: 'exact' | 'transcription' | 'sens';
}

export function texteDuClip(clip: string, langue: Langue): TexteClip {
  const transcription = index.transcriptions[`${clip}-${langue}`];
  if (transcription !== undefined && langue !== 'fr') return { texte: transcription, nature: 'transcription' };
  const c = clipParId(clip);
  const exact = c?.texteParLangue?.[langue];
  if (exact !== undefined) return { texte: exact, nature: 'exact' };
  const fiche = index.fiches[clip];
  if (c === undefined && fiche !== undefined) return { texte: fiche.reponse, nature: 'sens' };
  return { texte: c?.reference ?? clip, nature: langue === 'fr' ? 'exact' : 'sens' };
}

export function titreDuClip(clip: string, langueUi: 'fr' | 'en'): string {
  const c = clipParId(clip);
  if (c !== undefined) return c.titre[langueUi];
  return index.fiches[clip]?.question ?? clip;
}

export function sourceDuClip(clip: string): SourceDocument | null {
  const c = clipParId(clip);
  if (c?.source !== undefined) return { ...c.source };
  return index.fiches[clip]?.source ?? null;
}

export interface EtatLangue {
  langue: Langue;
  enregistres: number;
  attendus: number;
}

export function etatDuCorpus(): { langues: EtatLangue[]; consentement: boolean } {
  return {
    consentement: index.audio[FICHIER_CONSENTEMENT] !== undefined,
    langues: LANGUES.map((langue) => {
      const attendus = fichiersAttendus(langue);
      return { langue, attendus: attendus.length, enregistres: attendus.filter((cle) => index.audio[cle] !== undefined).length };
    }),
  };
}

export const NOMS_LANGUES: Record<Langue, { fr: string; en: string; natif: string }> = {
  fr: { fr: 'Français', en: 'French', natif: 'Français' },
  ybb: { fr: 'Yemba', en: 'Yemba', natif: 'Yemba' },
  pcm: { fr: 'Pidgin', en: 'Pidgin', natif: 'Pidgin' },
  en: { fr: 'Anglais', en: 'English', natif: 'English' },
};

export { CLIPS };
