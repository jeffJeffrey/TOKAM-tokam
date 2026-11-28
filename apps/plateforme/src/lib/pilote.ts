/**
 * Parametres du pilote, repris du dossier de candidature (docs/06, docs/07, Q11).
 * Une seule source pour les chiffres cites dans l'interface.
 */

/** Budget total du pilote, en FCFA (docs/06 ; le PDF livrables/TOKAM-budget-pilote.pdf fait foi). */
export const BUDGET_TOTAL_FCFA = 5_024_000;
/** Cout marginal de replication dans une nouvelle region, par parent (docs/06). */
export const COUT_MARGINAL_FCFA = 600;
/** Cibles du dossier (Q11). */
export const CIBLE_RELAIS = 60;
export const CIBLE_PARENTS = 2_400;
export const CIBLE_CERTIFICATS = 1_700;
/** Le cycle complet : modules 1 a 10 + module de fin (numero 11 dans le contrat de sync). */
export const NOMBRE_MODULES = 11;
/** Taille maximale d'un groupe de parents selon le guide. */
export const TAILLE_MAX_GROUPE = 20;

/** Premier lundi du pilote simule et date de reference de la demonstration. */
export const PILOTE_DEBUT = '2026-09-07T00:00:00Z';
export const DATE_REFERENCE = '2026-11-27T18:00:00Z';
export const SEMAINES_PILOTE = 12;

const MS_JOUR = 86_400_000;

/** Numero de semaine du pilote (1 = semaine du 7 septembre 2026). */
export function semaineDuPilote(iso: string): number {
  const t = Date.parse(iso);
  return Math.floor((t - Date.parse(PILOTE_DEBUT)) / (7 * MS_JOUR)) + 1;
}

/** Date (lundi) de debut d'une semaine du pilote. */
export function debutSemaine(semaine: number): Date {
  return new Date(Date.parse(PILOTE_DEBUT) + (semaine - 1) * 7 * MS_JOUR);
}

export const MS_PAR_JOUR = MS_JOUR;
