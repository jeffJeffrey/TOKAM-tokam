import type { Portee } from './roles';

/** « Ouest › Dschang », ou le libelle national. */
export function libellePortee(p: Pick<Portee, 'role' | 'region' | 'departement' | 'commune'>, national: string): string {
  if (p.role === 'admin') return national;
  return [p.region, p.departement, p.commune].filter(Boolean).join(' › ') || national;
}
