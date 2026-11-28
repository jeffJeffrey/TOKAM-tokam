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

/**
 * End-of-session evaluation question as printed in the guide. `reponsesAttendues`
 * is filled only when the guide itself gives the expected answers — never inferred.
 */
export const QuestionEvaluationSchema = z
  .object({
    question: TexteOfficielSchema,
    reponsesAttendues: z.array(TexteOfficielSchema).optional(),
  })
  .strict();
export type QuestionEvaluation = z.infer<typeof QuestionEvaluationSchema>;

/**
 * A question a parent asks, and the answer as close as possible to the guide's
 * own wording. These are the scripts native speakers record for the voice line:
 * the answer is retrieved and played back, never generated.
 * Identifier: `m08-r01-frapper` (module 4 part 2 uses `m04b-`).
 */
export const FicheParentSchema = z
  .object({
    id: z.string().regex(/^m\d{2}b?-r\d{2}-[a-z0-9-]+$/, {
      message: 'Format attendu : m08-r01-nom-court',
    }),
    question: TexteOfficielSchema,
    reponse: TexteOfficielSchema,
    /** Guide pages (PDF numbering) the answer is drawn from. */
    sourcePages: z.array(z.number().int().positive()).min(1),
    /** Sequence of the module the answer comes from. */
    sequenceOrdre: z.number().int().positive(),
  })
  .strict();
export type FicheParent = z.infer<typeof FicheParentSchema>;

/** Page range of the module in the guide PDF (PDF page numbering). */
export const PagesGuideSchema = z
  .object({
    debut: z.number().int().positive(),
    fin: z.number().int().positive(),
  })
  .strict();
export type PagesGuide = z.infer<typeof PagesGuideSchema>;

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
    /** Where the module sits in the guide PDF. */
    pages: PagesGuideSchema.optional(),
    /** Materials listed by the guide for the session. */
    materiel: z.array(TexteOfficielSchema).optional(),
    /** End-of-session evaluation questions printed in the guide. */
    questionsEvaluation: z.array(QuestionEvaluationSchema).optional(),
    /** Parent questions answered in the guide's words, for the voice line. */
    fichesParent: z.array(FicheParentSchema).optional(),
    /**
     * Extraction notes: gaps and inconsistencies of the guide for this module,
     * to be settled by the MINPROFF. Never shown to a parent.
     */
    notes: z.string().optional(),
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
    const prefixe = prefixeModule(module.numero);
    const fiches = module.fichesParent ?? [];
    fiches.forEach((fiche, index) => {
      if (!fiche.id.startsWith(`${prefixe}-r`)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fichesParent', index, 'id'],
          message: `L'identifiant ${fiche.id} doit commencer par ${prefixe}-r.`,
        });
      }
      if (!ordres.includes(fiche.sequenceOrdre)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fichesParent', index, 'sequenceOrdre'],
          message: `La sequence ${fiche.sequenceOrdre} n'existe pas dans le module.`,
        });
      }
    });
    if (new Set(fiches.map((fiche) => fiche.id)).size !== fiches.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fichesParent'],
        message: 'Identifiants de fiches parent en double.',
      });
    }
  });
export type Module = z.infer<typeof ModuleSchema>;

/**
 * Identifier prefix of a module: `m08` for module 8, `m00` for the introductory
 * session, `m04b` for the second part of module 4 (carried as 4.5).
 */
export function prefixeModule(numero: number): string {
  const entier = Math.floor(numero);
  const suffixe = numero === entier ? '' : 'b';
  return `m${String(entier).padStart(2, '0')}${suffixe}`;
}

/** Placeholder helper used by packages/contenu when the official text is missing. */
export function aTranscrire(consigne: string): string {
  return `${MARQUEUR_TODO} — ${consigne}`;
}
