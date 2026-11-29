/**
 * Espaces de travail. Chaque espace a ses propres donnees recues (tokam_donnees.espace) ;
 * l'espace de demonstration y ajoute un jeu d'exemple deterministe (lib/demo/generateur.ts).
 */
export interface Espace {
  id: string;
  nom: string;
  demonstration: boolean;
}

export const ESPACES: readonly Espace[] = [
  { id: 'production', nom: 'Production', demonstration: false },
  { id: 'menoua', nom: 'Menoua', demonstration: true },
];

export const ESPACE_DEMO = 'menoua';
export const COOKIE_ESPACE = 'tokam-espace';

export function espace(id: string | null | undefined): Espace | null {
  return ESPACES.find((e) => e.id === id) ?? null;
}
