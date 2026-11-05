import type { Module, Sequence } from './module.js';
import type { ControleFidelite, Presence, RefParent } from './suivi.js';

/**
 * Session engine.
 *
 * This is the critical piece: it drives what the facilitator sees minute by
 * minute, and it decides who gets a certificate. It is deliberately pure — no
 * I/O, no clock, no database — so `apps/terrain` can run it offline and the
 * tests can cover every rule.
 */

/** Sequences in prescribed order. Never trust array order from storage. */
export function sequencesOrdonnees(module: Module): Sequence[] {
  return [...module.sequences].sort((a, b) => a.ordre - b.ordre);
}

export function sequenceAt(module: Module, ordre: number): Sequence | undefined {
  return module.sequences.find((sequence) => sequence.ordre === ordre);
}

export function sequenceSuivante(module: Module, ordreCourant: number): Sequence | undefined {
  return sequenceAt(module, ordreCourant + 1);
}

export function sequencePrecedente(module: Module, ordreCourant: number): Sequence | undefined {
  return ordreCourant <= 1 ? undefined : sequenceAt(module, ordreCourant - 1);
}

export function estDerniereSequence(module: Module, ordreCourant: number): boolean {
  return sequenceSuivante(module, ordreCourant) === undefined;
}

export interface Minutage {
  /** Sum of the transcribed sequence durations, in minutes. */
  cumulMinutes: number;
  /** Total announced by the guide at module level. */
  totalAnnonceMinutes: number;
  /** Orders of the sequences whose official timing is still missing. */
  sequencesSansDuree: number[];
  /** True when every timing is transcribed and the sum matches the announced total. */
  coherent: boolean;
}

/**
 * Compares the sum of sequence timings against the total announced by the guide.
 * A mismatch is surfaced, never silently corrected: it means the transcription
 * of the official document needs checking.
 */
export function verifierMinutage(module: Module): Minutage {
  const sequencesSansDuree = module.sequences
    .filter((sequence) => sequence.dureeMinutes === null)
    .map((sequence) => sequence.ordre)
    .sort((a, b) => a - b);

  const cumulMinutes = module.sequences.reduce(
    (total, sequence) => total + (sequence.dureeMinutes ?? 0),
    0,
  );

  return {
    cumulMinutes,
    totalAnnonceMinutes: module.dureeTotaleMinutes,
    sequencesSansDuree,
    coherent: sequencesSansDuree.length === 0 && cumulMinutes === module.dureeTotaleMinutes,
  };
}

/** Minutes elapsed from the start of the session to the start of a sequence. */
export function minuteDeDebut(module: Module, ordre: number): number | null {
  const precedentes = sequencesOrdonnees(module).filter((sequence) => sequence.ordre < ordre);
  if (precedentes.some((sequence) => sequence.dureeMinutes === null)) return null;
  return precedentes.reduce((total, sequence) => total + (sequence.dureeMinutes ?? 0), 0);
}

/**
 * Fidelity rate: share of prescribed sequences the facilitator actually ran.
 * Returns a value in [0, 1]. Lines referring to sequences absent from the module
 * are ignored — they cannot count towards fidelity to that module.
 */
export function tauxFidelite(module: Module, controle: ControleFidelite): number {
  const ordresDuModule = new Set(module.sequences.map((sequence) => sequence.ordre));
  const lignesRetenues = controle.lignes.filter((ligne) => ordresDuModule.has(ligne.sequenceOrdre));
  const realisees = new Set(
    lignesRetenues.filter((ligne) => ligne.realisee).map((ligne) => ligne.sequenceOrdre),
  );
  return realisees.size / ordresDuModule.size;
}

/** Sequences prescribed by the module but not carried out. */
export function sequencesOmises(module: Module, controle: ControleFidelite): number[] {
  const realisees = new Set(
    controle.lignes.filter((ligne) => ligne.realisee).map((ligne) => ligne.sequenceOrdre),
  );
  return sequencesOrdonnees(module)
    .filter((sequence) => !realisees.has(sequence.ordre))
    .map((sequence) => sequence.ordre);
}

function memeParent(a: RefParent, b: RefParent): boolean {
  return a.telephoneHache === b.telephoneHache;
}

export interface EligibiliteCertificat {
  eligible: boolean;
  modulesSuivis: number[];
  modulesManques: number[];
}

/**
 * Certificate rule, straight from the guide: a parent is eligible only if they
 * attended *every* session of the cycle. There is no partial certificate and no
 * threshold to tune.
 */
export function evaluerEligibiliteCertificat(
  parent: RefParent,
  modulesDuCycle: readonly number[],
  presences: readonly Presence[],
): EligibiliteCertificat {
  const suivis = new Set(
    presences
      .filter((presence) => presence.present && memeParent(presence.parent, parent))
      .map((presence) => presence.moduleNumero),
  );

  const modulesSuivis = modulesDuCycle.filter((numero) => suivis.has(numero));
  const modulesManques = modulesDuCycle.filter((numero) => !suivis.has(numero));

  return {
    eligible: modulesDuCycle.length > 0 && modulesManques.length === 0,
    modulesSuivis,
    modulesManques,
  };
}

export function estEligibleAuCertificat(
  parent: RefParent,
  modulesDuCycle: readonly number[],
  presences: readonly Presence[],
): boolean {
  return evaluerEligibiliteCertificat(parent, modulesDuCycle, presences).eligible;
}
