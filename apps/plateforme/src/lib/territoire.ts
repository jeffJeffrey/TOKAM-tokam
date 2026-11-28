/**
 * Decoupage administratif utilise par le tableau de bord : region -> departement ->
 * commune -> groupe. Le pilote couvre trois communes de la Menoua (docs/06, Q11 du
 * dossier) ; les trois autres communes du departement sont affichees comme extension
 * prevue, pour montrer le chemin de mise a l'echelle sans inventer de resultats.
 */

export const REGION_PILOTE = 'Ouest';
export const DEPARTEMENT_PILOTE = 'Menoua';

/** Les 8 departements de la region de l'Ouest. */
export const DEPARTEMENTS_OUEST = [
  'Bamboutos',
  'Haut-Nkam',
  'Hauts-Plateaux',
  'Koung-Khi',
  'Menoua',
  'Mifi',
  'Nde',
  'Noun',
] as const;

export interface CommuneInfo {
  nom: string;
  pilote: boolean;
  /** Position schematique (colonne, ligne) dans le cartogramme hexagonal. */
  q: number;
  r: number;
}

/**
 * Les six communes de la Menoua, placees de facon schematique (nord en haut) :
 * Nkong-Ni au nord, Fongo-Tongo a l'ouest, Dschang au centre, Penka-Michel a l'est,
 * Santchou au sud-ouest, Fokoue au sud-est.
 */
export const COMMUNES_MENOUA: readonly CommuneInfo[] = [
  { nom: 'Nkong-Ni', pilote: false, q: 2, r: 0 },
  { nom: 'Fongo-Tongo', pilote: false, q: 0, r: 1 },
  { nom: 'Dschang', pilote: true, q: 1, r: 1 },
  { nom: 'Penka-Michel', pilote: true, q: 2, r: 1 },
  { nom: 'Santchou', pilote: true, q: 0, r: 2 },
  { nom: 'Fokoue', pilote: false, q: 2, r: 2 },
];

export const COMMUNES_PILOTE = COMMUNES_MENOUA.filter((c) => c.pilote).map((c) => c.nom);

/** Libelle affiche (avec accents) d'un nom technique. */
export function libelleLieu(nom: string): string {
  const accents: Record<string, string> = { Fokoue: 'Fokoué', Nde: 'Ndé' };
  return accents[nom] ?? nom;
}

/** Normalise un nom de commune recu (accents, casse) vers le nom technique. */
export function normaliserCommune(nom: string): string {
  const simple = nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
  const connue = COMMUNES_MENOUA.find((c) => c.nom.toLowerCase() === simple);
  return connue ? connue.nom : nom.trim();
}
