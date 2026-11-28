import type { Dictionnaire, Formateurs } from '@/lib/i18n';
import type { Tableau } from '@/lib/tableau';

export interface PropsSection {
  tb: Tableau;
  d: Dictionnaire['pilotage'];
  f: Formateurs;
}

/** Libelle court d'un module du cycle : 1 a 10, puis « Fin » (module 11 du contrat de sync). */
export function libelleModule(m: number, court = true): string {
  if (m === 11) return court ? 'Fin' : 'Module de fin';
  return court ? `M${m}` : `Module ${m}`;
}
