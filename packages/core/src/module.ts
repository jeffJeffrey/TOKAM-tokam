import { z } from 'zod';
import { MARQUEUR_TODO } from './marqueurs.js';

/**
 * A text field whose content must come from the official MINPROFF guide.
 * Until transcribed it holds `TODO_CONTENU_MINPROFF`, optionally followed by a
 * note telling the operator what to extract.
 */
const TexteOfficielSchema = z.string().min(1);

/**
 * Sequence types, taken from the invariant session anatomy of the guide
 * (docs/01-PROGRAMME-PARENTALITE-POSITIVE.md). Every module follows the same
 * skeleton; only the pedagogical middle changes.
 */
export const TypeSequenceSchema = z.enum([
  'accueil',
  'evaluation_devoir',
  'objectifs',
  /**
   * Facilitator-led explanation, questions and answers. Module 8 opens with one
   * ("Science et discipline"), so the invariant skeleton described in
   * docs/01 is not the whole story: modules also carry taught content.
   */
  'expose',
  'brainstorming',
  'conte',
  'jeu_de_role',
  'travaux_groupe',
  'brise_glace',
  'evaluation_session',
  'devoir',
  'cloture',
]);
export type TypeSequence = z.infer<typeof TypeSequenceSchema>;

/** Who carries the sequence: the facilitator, the parents, or both. */
export const ResponsableSchema = z.enum(['animateur', 'participants', 'les_deux']);
export type Responsable = z.infer<typeof ResponsableSchema>;

/**
 * Visual support shown on the facilitator device (the physical "boite a images").
 * `chemin` is relative to the module asset pack, never a network URL: the app
 * must render it in airplane mode.
 */
export const SupportImageSchema = z.object({
  chemin: z.string().min(1),
  /** Alt text, read aloud by the screen reader and shown under the image. */
  description: TexteOfficielSchema,
});
export type SupportImage = z.infer<typeof SupportImageSchema>;

export const SequenceSchema = z
  .object({
    /** 1-based position in the session. Unique and contiguous within a module. */
    ordre: z.number().int().positive(),
    titre: TexteOfficielSchema,
    type: TypeSequenceSchema,
    /**
     * Duration in minutes as prescribed by the guide.
     * `null` means the official timing has not been transcribed yet — it is never
     * a guess. A module holding a `null` cannot be declared ready for the field.
     */
    dureeMinutes: z.number().int().positive().max(120).nullable(),
    /** Verbatim facilitation script the relay reads or paraphrases. */
    scriptAnimation: TexteOfficielSchema,
    responsable: ResponsableSchema,
    /** Optional picture-box support for this sequence. */
    image: SupportImageSchema.optional(),
    /**
     * Identifiers of the audio segments illustrating this sequence, one per
     * language. These reference human recordings only — nothing is synthesised.
     */
    segmentsAudio: z.array(z.string().min(1)).default([]),
    /** Free facilitation notes from the guide (materials, cautions). */
    notes: z.string().optional(),
  })
  .strict();
export type Sequence = z.infer<typeof SequenceSchema>;

export const ModuleSchema = z
  .object({
    /** Module number in the national curriculum. Module 4b is carried as 4.5. */
    numero: z.number().nonnegative(),
    titre: TexteOfficielSchema,
    objectifs: z.array(TexteOfficielSchema).min(1),
    /**
     * Total duration announced by the guide, in minutes.
     * Kept alongside the per-sequence timings on purpose: the gap between the two
     * is itself a finding to report, not something to silently reconcile.
     */
    dureeTotaleMinutes: z.number().int().positive(),
    /**
     * `null` when the module has no slogan. Not every module does — module 8
     * carries key messages but no slogan, and inventing one to fill the field
     * would put words in the ministry's mouth.
     */
    slogan: TexteOfficielSchema.nullable(),
    /** Homework assigned at the end of the session, evaluated at the next one. */
    devoirMaison: TexteOfficielSchema,
    messagesCles: z.array(TexteOfficielSchema).default([]),
    sequences: z.array(SequenceSchema).min(1),
  })
  .strict()
  .superRefine((module, ctx) => {
    const ordres = module.sequences.map((sequence) => sequence.ordre);
    const attendus = ordres.map((_, index) => index + 1);
    const trie = [...ordres].sort((a, b) => a - b);
    if (trie.join(',') !== attendus.join(',')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sequences'],
        message: `Les ordres de sequence doivent etre contigus a partir de 1 (recu : ${ordres.join(', ')}).`,
      });
    }
  });
export type Module = z.infer<typeof ModuleSchema>;

/** Placeholder helper used by packages/contenu when the official text is missing. */
export function aTranscrire(consigne: string): string {
  return `${MARQUEUR_TODO} — ${consigne}`;
}
