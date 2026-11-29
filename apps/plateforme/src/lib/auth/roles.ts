/**
 * Roles et perimetres (RBAC). Fonctions pures, sans acces reseau : testees seules.
 *
 *  admin    administration nationale (MINPROFF) : tout le pays, gestion des comptes, journal
 *  region   coordination regionale : sa region
 *  commune  supervision communale : sa commune, appareils de ses relais
 *  relais   relais communautaire : ses propres groupes
 */
import type { JeuDeDonnees } from '../donnees';

export const ROLES = ['admin', 'region', 'commune', 'relais'] as const;
export type Role = (typeof ROLES)[number];

export type Permission = 'pilotage' | 'export' | 'utilisateurs' | 'appareils' | 'journal' | 'seance' | 'alertes';

const MATRICE: Record<Role, readonly Permission[]> = {
  admin: ['pilotage', 'export', 'utilisateurs', 'appareils', 'journal', 'seance', 'alertes'],
  region: ['pilotage', 'export', 'appareils', 'seance', 'alertes'],
  commune: ['pilotage', 'export', 'appareils', 'seance', 'alertes'],
  relais: ['pilotage', 'seance'],
};

export function estRole(x: unknown): x is Role {
  return typeof x === 'string' && (ROLES as readonly string[]).includes(x);
}

export function peut(role: Role, permission: Permission): boolean {
  return MATRICE[role].includes(permission);
}

export interface Lieu {
  region: string | null;
  departement: string | null;
  commune: string | null;
  relaisId: string | null;
}

export interface Portee extends Lieu {
  role: Role;
}

/** Comparaison tolerante (casse, accents, espaces). */
export function memeLieu(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const n = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  return n(a) === n(b);
}

/** `true` si le lieu (d'un groupe, d'un compte) est dans la portee. */
export function dansPortee(p: Portee, lieu: Partial<Lieu>): boolean {
  switch (p.role) {
    case 'admin':
      return true;
    case 'region':
      return memeLieu(p.region, lieu.region);
    case 'commune':
      return memeLieu(p.commune, lieu.commune);
    case 'relais':
      return !!p.relaisId && p.relaisId === lieu.relaisId;
  }
}

/** Un acteur ne gere que des comptes de rang inferieur dans sa portee (l'admin : tous). */
export function peutGerer(acteur: Portee, cible: Portee): boolean {
  if (acteur.role === 'admin') return true;
  if (!peut(acteur.role, 'appareils')) return false;
  return ROLES.indexOf(cible.role) > ROLES.indexOf(acteur.role) && dansPortee(acteur, cible);
}

/** Restreint un jeu de donnees a la portee d'un compte. */
export function filtrerJeu(jeu: JeuDeDonnees, p: Portee): JeuDeDonnees {
  if (p.role === 'admin') return jeu;
  const groupes = jeu.groupes.filter((g) => dansPortee(p, g));
  const ids = new Set(groupes.map((g) => g.id));
  const participants = jeu.participants.filter((x) => ids.has(x.groupeId));
  const hashes = new Set(participants.map((x) => x.idHache));
  const communes = new Set(groupes.map((g) => g.commune.toLowerCase()));
  if (p.role === 'commune' && p.commune) communes.add(p.commune.toLowerCase());
  const voitCommune = (c: string | null) => !!c && communes.has(c.toLowerCase());
  // Les alertes et les appels ne sont rattaches qu'a une commune : un relais ne les voit pas.
  const protege = p.role === 'relais';
  return {
    relaisFormes: new Set(groupes.map((g) => g.relaisId)).size,
    groupes,
    participants,
    seances: jeu.seances.filter((s) => ids.has(s.groupeId)),
    certificats: jeu.certificats.filter((c) => hashes.has(c.idHache)),
    alertes: protege ? [] : jeu.alertes.filter((a) => voitCommune(a.commune)),
    voix: protege ? [] : jeu.voix.filter((v) => voitCommune(v.commune)),
    enquete: p.role === 'region' ? jeu.enquete : null,
  };
}
