import type { NextRequest } from 'next/server';

/** Chemin de retour sur, toujours interne au site (pas de redirection ouverte). */
export function cheminRetour(requete: NextRequest): string {
  const retour = requete.nextUrl.searchParams.get('retour') ?? '/';
  return retour.startsWith('/') && !retour.startsWith('//') ? retour : '/';
}
