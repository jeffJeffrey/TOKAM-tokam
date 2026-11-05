/**
 * Content sourcing markers.
 *
 * Every user-facing string in TOKAM must come from the official MINPROFF
 * facilitator guide. Where the official wording is not yet transcribed into the
 * repository, the field carries this exact marker instead of invented content.
 * Nothing carrying a marker may ship to a facilitator or a parent.
 */
export const MARQUEUR_TODO = 'TODO_CONTENU_MINPROFF' as const;
export type MarqueurTodo = typeof MARQUEUR_TODO;

/** True when the value is missing official content (marker, or marker + a note). */
export function estATranscrire(valeur: string | null | undefined): boolean {
  return typeof valeur === 'string' && valeur.startsWith(MARQUEUR_TODO);
}

/** Recursively collects the JSON paths of every field still awaiting official content. */
export function reperterLesTrous(valeur: unknown, chemin = '$'): string[] {
  if (typeof valeur === 'string') {
    return estATranscrire(valeur) ? [chemin] : [];
  }
  if (Array.isArray(valeur)) {
    return valeur.flatMap((element, index) => reperterLesTrous(element, `${chemin}[${index}]`));
  }
  if (valeur !== null && typeof valeur === 'object') {
    return Object.entries(valeur).flatMap(([cle, sousValeur]) =>
      reperterLesTrous(sousValeur, `${chemin}.${cle}`),
    );
  }
  return [];
}
