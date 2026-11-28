/**
 * Contrat de synchronisation Terrain -> Plateforme, version 1.
 *
 * Source : CONTRAT-SYNC.md (partage entre l'app Android `apps/terrain` et cette plateforme).
 * Les objets sont "strippes" : tout champ non prevu par le contrat (un nom, une photo,
 * une date de naissance...) est ignore et n'est jamais stocke. Aucune donnee n'identifie
 * un enfant ; les parents ne sont connus que par un hash sale de leur numero.
 */
import { z } from 'zod/v4';

const LIMITE_LISTE = 5000;

/** Identifiant opaque genere sur l'appareil (UUID en pratique). */
const Identifiant = z
  .string()
  .min(6)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/, 'identifiant opaque attendu (UUID ou hash)');

/** Hash (SHA-256 sale) : jamais un numero de telephone en clair. */
const Hash = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, 'hash attendu')
  .refine((v) => !/^\+?\d{8,15}$/.test(v), 'un numero de telephone en clair est refuse : envoyer son hash');

/** Date ISO 8601, avec ou sans fuseau (DateTime.toIso8601String() de Dart). */
const DateIso = z.iso.datetime({ offset: true, local: true });

const Texte = (max: number) => z.string().trim().min(1).max(max);

export const LangueSync = z.enum(['fr', 'en', 'pcm', 'ybb']);
export const SexeSync = z.enum(['F', 'M']).nullable();
export const RoleSync = z.enum(['mere', 'pere', 'grand_parent', 'tuteur', 'autre']);
export const TrancheAgeSync = z.enum(['0-2', '3-5', '6-11', '12-17']);
export const NiveauAlerte = z.enum(['danger_immediat', 'preoccupation']);
export const DestinataireAlerte = z.enum(['centre_social', 'police', 'sante']);
export const StatutAlerte = z.enum(['transmise', 'prise_en_charge', 'close']);

export const GroupeSync = z.object({
  id: Identifiant,
  nom: Texte(80),
  langue: LangueSync,
  creeLe: DateIso,
});

export const ParticipantSync = z.object({
  idHache: Hash,
  groupeId: Identifiant,
  sexe: SexeSync,
  role: RoleSync,
  trancheAgeEnfant: TrancheAgeSync,
  langue: LangueSync,
  handicapDeclare: z.boolean().nullable(),
  inscritLe: DateIso,
});

export const EvaluationSync = z.object({
  questions: z.number().int().min(0).max(20),
  reponsesCorrectesMoyenne: z.number().min(0).max(1),
});

export const SeanceSync = z
  .object({
    id: Identifiant,
    groupeId: Identifiant,
    moduleNumero: z.number().refine((n) => (Number.isInteger(n) && n >= 0 && n <= 11) || n === 4.5, { message: "moduleNumero : 0 à 11, ou 4.5 (session 4b)" }),
    debut: DateIso,
    fin: DateIso,
    dureeMinutes: z.number().int().min(0).max(600),
    sequencesPrevues: z.number().int().min(1).max(40),
    sequencesRealisees: z.number().int().min(0).max(40),
    fidelite: z.number().min(0).max(1),
    presents: z.array(Hash).max(60),
    devoirRevu: z.boolean(),
    evaluation: EvaluationSync.nullable(),
    audioJoue: z.array(Texte(80)).max(200).default([]),
  })
  .refine((s) => s.sequencesRealisees <= s.sequencesPrevues, {
    message: 'sequencesRealisees ne peut pas depasser sequencesPrevues',
    path: ['sequencesRealisees'],
  });

export const CertificatSync = z.object({
  idHache: Hash,
  delivreLe: DateIso,
  modulesSuivis: z.number().int().min(1).max(11),
});

export const AlerteSync = z.object({
  id: Identifiant,
  leve: DateIso,
  niveau: NiveauAlerte,
  commune: Texte(80),
  transmiseA: DestinataireAlerte,
  statut: StatutAlerte,
  delaiPriseEnChargeHeures: z.number().min(0).max(24 * 90).nullable(),
});

export const PaquetSync = z.object({
  version: z.literal(1),
  appareilId: Identifiant,
  relaisId: Hash,
  commune: Texte(80),
  departement: Texte(80),
  region: Texte(80),
  envoyeLe: DateIso,
  groupes: z.array(GroupeSync).max(LIMITE_LISTE).default([]),
  participants: z.array(ParticipantSync).max(LIMITE_LISTE).default([]),
  seances: z.array(SeanceSync).max(LIMITE_LISTE).default([]),
  certificats: z.array(CertificatSync).max(LIMITE_LISTE).default([]),
  alertes: z.array(AlerteSync).max(LIMITE_LISTE).default([]),
});

export type PaquetSync = z.infer<typeof PaquetSync>;
export type GroupeSync = z.infer<typeof GroupeSync>;
export type ParticipantSync = z.infer<typeof ParticipantSync>;
export type SeanceSync = z.infer<typeof SeanceSync>;
export type CertificatSync = z.infer<typeof CertificatSync>;
export type AlerteSync = z.infer<typeof AlerteSync>;

/** Evenement anonyme du canal TOKAM Voix (SVI, note vocale, web). */
export const EvenementVoix = z.object({
  langue: LangueSync,
  canal: z.enum(['svi', 'note_vocale', 'web']),
  theme: Texte(80).nullable().default(null),
  resultat: z.enum(['reponse', 'je_ne_sais_pas', 'alerte']),
  commune: Texte(80).nullable().default(null),
  le: DateIso,
});
export type EvenementVoix = z.infer<typeof EvenementVoix>;

/** Accepte un evenement seul ou un lot `{ evenements: [...] }` / `[...]`. */
export const LotEvenementsVoix = z.union([
  EvenementVoix.transform((e) => [e]),
  z.array(EvenementVoix).min(1).max(1000),
  z.object({ evenements: z.array(EvenementVoix).min(1).max(1000) }).transform((l) => l.evenements),
]);

export function schemaJson(): Record<string, unknown> {
  return {
    ...(z.toJSONSchema(PaquetSync, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>),
    title: 'TOKAM — paquet de synchronisation Terrain -> Plateforme (v1)',
    description:
      "POST /api/sync. Idempotent : chaque seance.id et alerte.id est un UUID genere sur l'appareil ; un renvoi ne double rien. Aucune donnee identifiant un enfant ; les champs hors contrat sont ignores.",
  };
}

export function schemaJsonVoix(): Record<string, unknown> {
  return z.toJSONSchema(EvenementVoix, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>;
}

/** Messages d'erreur lisibles, sans renvoyer les valeurs recues. */
export function resumerErreurs(erreur: z.ZodError, max = 20): { chemin: string; message: string }[] {
  return erreur.issues.slice(0, max).map((i) => ({
    chemin: i.path.map(String).join('.') || '(racine)',
    message: i.message,
  }));
}
