/**
 * Shape of `index-voix.json`, produced by scripts/generer-index-voix.ts.
 *
 * The index carries texts to *match against* and pointers to human recordings.
 * Matching texts are: the reference wording of each answer clip, the guide
 * passage it is faithful to, the parent sheets of the guide (when present), the
 * native-speaker transcriptions, and a few parent phrasings. The answer served
 * is always a recording, never one of these texts read out by a machine.
 */
import type { Langue } from './catalogue.js';

export type TypeDocument = 'clip' | 'transcription' | 'guide' | 'fiche' | 'formulation';

export interface SourceDocument {
  module: number;
  moduleTitre: string;
  sequenceOrdre: number | null;
  sequenceTitre: string | null;
  pages: string | null;
}

export interface DocumentVoix {
  id: string;
  /** Answer clip this text leads to; `null` when the guide covers it but no voice exists yet. */
  clip: string | null;
  type: TypeDocument;
  /** Language of the text (most guide texts are French). */
  langue: Langue;
  texte: string;
  source: SourceDocument | null;
  /** Normalised embedding (multilingual-e5-small, "passage: " prefix), rounded. */
  vecteur?: number[];
}

export interface FichierAudio {
  opus: string | null;
  mp3: string | null;
  dureeSecondes: number | null;
}

export interface IndexVoix {
  version: 2;
  genereLe: string;
  modeleEmbeddings: string | null;
  documents: DocumentVoix[];
  /** Recorded clips, keyed `m08-r01-frapper-ybb`. Absent key = not recorded yet. */
  audio: Record<string, FichierAudio>;
  /** Native-speaker transcriptions, same keys as `audio`. */
  transcriptions: Record<string, string>;
  /**
   * Parent sheets of the other modules (packages/contenu `fichesParent`), keyed
   * by their future recording id. Shown as "the guide answers this, the voice is
   * being recorded" — never read out by a machine.
   */
  fiches: Record<string, { question: string; reponse: string; source: SourceDocument }>;
}
