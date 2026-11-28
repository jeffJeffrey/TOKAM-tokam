import { z } from 'zod';
import { LangueSchema } from './langue.js';

/**
 * Consent recorded before a voice enters the corpus. No recording may be served,
 * indexed or shipped without it. Speakers are adults only, identified by a
 * pseudonym — never a child, never a full civil identity.
 */
export const ConsentementSchema = z
  .object({
    obtenu: z.literal(true),
    /** ISO 8601 date of collection. */
    date: z.string().date(),
    modalite: z.enum(['ecrit', 'oral_enregistre']),
    /** Where the signed form or the consent recording is filed. */
    reference: z.string().min(1),
  })
  .strict();
export type Consentement = z.infer<typeof ConsentementSchema>;

export const LocuteurSchema = z
  .object({
    /** Pseudonym or initials. Never a full civil identity. */
    pseudonyme: z.string().min(1),
    commune: z.string().min(1),
    genre: z.enum(['femme', 'homme', 'non_precise']).default('non_precise'),
    /** Adult speakers only — the corpus never carries a child's voice. */
    adulte: z.literal(true),
  })
  .strict();
export type Locuteur = z.infer<typeof LocuteurSchema>;

/**
 * Validation pipeline of the corpus: recorded, reviewed by a second native
 * speaker, then approved. Only `valide` segments may reach a parent.
 */
export const StatutValidationSchema = z.enum(['brouillon', 'en_revue', 'valide', 'rejete']);
export type StatutValidation = z.infer<typeof StatutValidationSchema>;

/**
 * A human audio recording of one guide sentence, in one language.
 *
 * This is the object the whole product rests on: the retrieval engine selects
 * one of these and plays it back verbatim. Nothing is ever generated — there is
 * deliberately no field here for synthesised audio.
 */
export const SegmentAudioSchema = z
  .object({
    /** Stable identifier, e.g. `m08-s04-conte-ybb`. Also the recording script id. */
    id: z.string().regex(/^m\d{2}b?-s\d{2}-[a-z0-9-]+-(fr|en|pcm|ybb)$/, {
      message: 'Format attendu : m08-s04-nom-court-ybb',
    }),
    moduleNumero: z.number().nonnegative(),
    /** Sequence this segment illustrates; `null` for module-level segments. */
    sequenceOrdre: z.number().int().positive().nullable(),
    langue: LangueSchema,
    /**
     * What the speaker actually says, in their language. This is the text that
     * gets embedded and indexed — the retrieval works on transcriptions, and
     * returns the audio file.
     */
    transcription: z.string().min(1),
    /** French reference wording from the guide, for cross-language search. */
    referenceFrancais: z.string().min(1),
    /** Path inside the module audio pack. Relative: the app runs offline. */
    cheminFichier: z.string().min(1),
    dureeSecondes: z.number().positive().nullable(),
    locuteur: LocuteurSchema,
    consentement: ConsentementSchema,
    statutValidation: StatutValidationSchema,
    /** Pseudonym of the second native speaker who approved it. */
    valideePar: z.string().min(1).nullable(),
  })
  .strict();
export type SegmentAudio = z.infer<typeof SegmentAudioSchema>;

/** A segment may be served to a parent only once a human has approved it. */
export function estServable(segment: SegmentAudio): boolean {
  return segment.statutValidation === 'valide' && segment.consentement.obtenu;
}
