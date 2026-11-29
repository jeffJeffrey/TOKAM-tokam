/**
 * Comptes de demonstration (un par role, espace Menoua) et compte d'administration de
 * l'espace Production. Les mots de passe ne sont jamais dans le depot : ils sont fournis
 * a l'amorcage (scripts/amorcer-comptes.ts, variables d'environnement).
 */
import { demo } from '../demo/generateur';
import { ESPACE_DEMO } from '../espaces';
import { trouverParIdentifiant, type Utilisateur } from './comptes';
import { hacherMotDePasse, jeton } from './crypto';
import { depot } from './depot';
import type { Lieu, Role } from './roles';

export interface CompteAmorce extends Lieu {
  email: string;
  nom: string;
  role: Role;
  espaces: string[];
  protege: boolean;
}

/** Le relais de demonstration anime les groupes du quartier Foto (Dschang). */
export function relaisDemoFoto(): string {
  const g = demo().groupes.find((x) => x.nom.startsWith('GSP Foto'));
  if (!g) throw new Error('groupe Foto introuvable dans le jeu de demonstration');
  return g.relaisId;
}

export function comptesDemo(): CompteAmorce[] {
  const base = { espaces: [ESPACE_DEMO], protege: true, departement: null, relaisId: null };
  return [
    { ...base, email: 'admin@demo.tokam.app', nom: 'Administration nationale (démo)', role: 'admin', region: null, commune: null },
    { ...base, email: 'region.ouest@demo.tokam.app', nom: 'Coordination régionale Ouest (démo)', role: 'region', region: 'Ouest', commune: null },
    { ...base, email: 'dschang@demo.tokam.app', nom: 'Supervision communale Dschang (démo)', role: 'commune', region: 'Ouest', departement: 'Menoua', commune: 'Dschang' },
    { ...base, email: 'relais.foto@demo.tokam.app', nom: 'Relais de Foto (démo)', role: 'relais', region: 'Ouest', departement: 'Menoua', commune: 'Dschang', relaisId: relaisDemoFoto() },
  ];
}

/** Cree ou met a jour un compte (mot de passe compris). Idempotent. */
export async function amorcerCompte(c: CompteAmorce, motDePasse: string, cout?: number): Promise<Utilisateur> {
  const existant = await trouverParIdentifiant(c.email);
  const maintenant = new Date().toISOString();
  const u: Utilisateur = {
    id: existant?.id ?? `u_${jeton(12)}`,
    telephoneEmpreinte: existant?.telephoneEmpreinte ?? null,
    telephoneFin: existant?.telephoneFin ?? null,
    hash: await hacherMotDePasse(motDePasse, cout),
    actif: true,
    creeLe: existant?.creeLe ?? maintenant,
    maj: maintenant,
    derniereConnexion: existant?.derniereConnexion ?? null,
    ...c,
  };
  await depot().ecrire('utilisateurs', u.id, u);
  return u;
}

/**
 * Un jeu de comptes nominatif (un par role) a partir d'une seule boite e-mail, par alias
 * « +role » : nom@domaine (national), nom+region@, nom+dschang@, nom+relais@. Rattaches a
 * l'espace de demonstration Menoua (l'administration nationale voit aussi Production).
 */
export function comptesAlias(email: string): CompteAmorce[] {
  const [local, domaine] = email.trim().toLowerCase().split('@');
  if (!local || !domaine) throw new Error('adresse invalide');
  const alias = (x: string) => `${local}+${x}@${domaine}`;
  const base = { espaces: [ESPACE_DEMO], protege: false, departement: null, relaisId: null };
  return [
    { ...base, espaces: [ESPACE_DEMO, 'production'], email: `${local}@${domaine}`, nom: 'Administration nationale', role: 'admin', region: null, commune: null },
    { ...base, email: alias('region'), nom: 'Coordination régionale Ouest', role: 'region', region: 'Ouest', commune: null },
    { ...base, email: alias('dschang'), nom: 'Supervision communale Dschang', role: 'commune', region: 'Ouest', departement: 'Menoua', commune: 'Dschang' },
    { ...base, email: alias('relais'), nom: 'Relais de Foto', role: 'relais', region: 'Ouest', departement: 'Menoua', commune: 'Dschang', relaisId: relaisDemoFoto() },
  ];
}

export async function amorcer(options: {
  motDePasseDemo: string;
  admin?: { email: string; nom: string; motDePasse: string } | undefined;
  alias?: { email: string; motDePasse: string } | undefined;
  cout?: number;
}): Promise<string[]> {
  const faits: string[] = [];
  for (const c of comptesDemo()) {
    await amorcerCompte(c, options.motDePasseDemo, options.cout);
    faits.push(c.email);
  }
  if (options.admin) {
    await amorcerCompte(
      { email: options.admin.email, nom: options.admin.nom, role: 'admin', espaces: ['production', ESPACE_DEMO], protege: false, region: null, departement: null, commune: null, relaisId: null },
      options.admin.motDePasse,
      options.cout,
    );
    faits.push(options.admin.email);
  }
  if (options.alias) {
    for (const c of comptesAlias(options.alias.email)) {
      await amorcerCompte(c, options.alias.motDePasse, options.cout);
      faits.push(c.email);
    }
  }
  return faits;
}
