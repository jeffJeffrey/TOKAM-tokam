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
  /**
   * `exact` = the very words of the recording (French, or the fixed sheet wording);
   * `sens` = the French reference the speaker was given, shown as the *meaning*
   * of a clip recorded in another language. Yemba text is never displayed:
   * nobody can transcribe it reliably, so none is invented.
   */
  nature: 'exact' | 'sens';
}

export function texteDuClip(clip: string, langue: Langue): TexteClip {
  const c = clipParId(clip);
  const fiche = index.fiches[clip];
  if (c === undefined && fiche !== undefined) return { texte: fiche.reponse, nature: 'sens' };
  const fixe = c?.texteParLangue?.[langue];
  if (langue === 'ybb') return { texte: fixe ?? c?.reference ?? clip, nature: 'sens' };
  if (fixe !== undefined) return { texte: fixe, nature: 'exact' };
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
