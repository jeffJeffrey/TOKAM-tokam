import { z } from 'zod';
import { LangueSchema } from './langue.js';

/**
 * Pseudonymous reference to a participating parent.
 *
 * Hash of the phone number, never the number itself, never a name. No child is
 * ever represented in this model: the only child-related datum the programme
 * collects is an age bracket attached to the parent, and it lives nowhere near
 * an identifier. See CLAUDE.md, "Donnees et protection".
 */
export const RefParentSchema = z
  .object({
    /** SHA-256 of the phone number, salted per deployment. */
    telephoneHache: z.string().length(64),
    commune: z.string().min(1),
    trancheAgeEnfant: z.enum(['0-2', '3-5', '6-9', '10-13', '14-17']),
    langue: LangueSchema,
  })
  .strict();
export type RefParent = z.infer<typeof RefParentSchema>;

export const GroupeSoutienParentalSchema = z
  .object({
    id: z.string().min(1),
    nom: z.string().min(1),
    commune: z.string().min(1),
    /**
     * The guide mandates mutual-support groups of five parents. Five is the
     * prescribed size, not a soft target.
     */
    membres: z.array(RefParentSchema).max(5),
    facilitateurRef: z.string().min(1),
    dateCreation: z.string().date(),
  })
  .strict();
export type GroupeSoutienParental = z.infer<typeof GroupeSoutienParentalSchema>;

/** Maximum parents per facilitator per cycle, per the guide. */
export const TAILLE_MAX_GROUPE_PARENTS = 20;
/** Prescribed size of a parental support group. */
export const TAILLE_GROUPE_SOUTIEN = 5;

export const PresenceSchema = z
  .object({
    sessionId: z.string().min(1),
    moduleNumero: z.number().nonnegative(),
    parent: RefParentSchema,
    present: z.boolean(),
    /** ISO 8601 date of the session. */
    date: z.string().date(),
    /** Locally generated timestamp, used for offline delta sync ordering. */
    horodatageLocal: z.string().datetime(),
  })
  .strict();
export type Presence = z.infer<typeof PresenceSchema>;

/**
 * Per-sequence fidelity record, signed by the facilitator at each session.
 * On paper today; this is the datum the ministry has no way to aggregate.
 */
export const LigneFideliteSchema = z
  .object({
    sequenceOrdre: z.number().int().positive(),
    realisee: z.boolean(),
    dureeReelleMinutes: z.number().int().nonnegative().nullable(),
    commentaire: z.string().optional(),
  })
  .strict();
export type LigneFidelite = z.infer<typeof LigneFideliteSchema>;

export const ControleFideliteSchema = z
  .object({
    sessionId: z.string().min(1),
    moduleNumero: z.number().nonnegative(),
    facilitateurRef: z.string().min(1),
    date: z.string().date(),
    lignes: z.array(LigneFideliteSchema).min(1),
    horodatageLocal: z.string().datetime(),
  })
  .strict();
export type ControleFidelite = z.infer<typeof ControleFideliteSchema>;

/**
 * Certificate of participation.
 *
 * The guide grants it only to a parent who attended *every* session of the
 * cycle. That rule is enforced in `moteur-session.ts` and is not configurable.
 */
export const CertificatSchema = z
  .object({
    id: z.string().min(1),
    parent: RefParentSchema,
    /** Modules of the cycle, all of which must have been attended. */
    modulesSuivis: z.array(z.number().nonnegative()).min(1),
    dateDelivrance: z.string().date(),
    facilitateurRef: z.string().min(1),
    groupeId: z.string().min(1).nullable(),
  })
  .strict();
export type Certificat = z.infer<typeof CertificatSchema>;
