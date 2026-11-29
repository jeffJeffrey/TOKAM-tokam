/**
 * Comptes : creation, authentification (avec limitation des tentatives), gestion par un
 * administrateur ou un superviseur dans sa portee.
 */
import { z } from 'zod/v4';
import { journaliser, masquer } from './audit';
import { empreinte, hacherMotDePasse, jeton, motDePasseProvisoire, verifierFactice, verifierMotDePasse } from './crypto';
import { depot } from './depot';
import { dansPortee, peut, peutGerer, ROLES, type Lieu, type Portee, type Role } from './roles';

export interface Utilisateur extends Lieu {
  id: string;
  email: string;
  /** Empreinte du numero (connexion par telephone) et ses 2 derniers chiffres pour l'affichage. */
  telephoneEmpreinte: string | null;
  telephoneFin: string | null;
  nom: string;
  role: Role;
  espaces: string[];
  hash: string;
  actif: boolean;
  /** Compte de demonstration : ni desactivable, ni modifiable, mot de passe fixe. */
  protege: boolean;
  creeLe: string;
  maj: string;
  derniereConnexion: string | null;
}

export type UtilisateurPublic = Omit<Utilisateur, 'hash' | 'telephoneEmpreinte'> & { lectureSeule?: boolean };

export function publier(u: Utilisateur): UtilisateurPublic {
  const { hash: _h, telephoneEmpreinte: _t, ...reste } = u;
  return reste;
}

export function porteeDe(u: Pick<Utilisateur, 'role' | 'region' | 'departement' | 'commune' | 'relaisId'>): Portee {
  return { role: u.role, region: u.region, departement: u.departement, commune: u.commune, relaisId: u.relaisId };
}

export const MDP_MIN = 8;

export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Numero camerounais : 9 chiffres (6xx xx xx xx) ou avec l'indicatif 237. */
export function normaliserTelephone(x: string): string | null {
  const chiffres = x.replace(/\D/g, '');
  if (/^6\d{8}$/.test(chiffres)) return `237${chiffres}`;
  if (/^2376\d{8}$/.test(chiffres)) return chiffres;
  if (/^\d{8,15}$/.test(chiffres) && !x.includes('@')) return chiffres;
  return null;
}
const empreinteTelephone = (t: string) => empreinte(`tel:${t}`);

export async function trouverParIdentifiant(identifiant: string): Promise<Utilisateur | null> {
  const d = depot();
  if (identifiant.includes('@')) {
    const [u] = await d.lister<Utilisateur>('utilisateurs', { champ: 'email', valeur: normaliserEmail(identifiant), limite: 1 });
    return u ?? null;
  }
  const tel = normaliserTelephone(identifiant);
  if (!tel) return null;
  const [u] = await d.lister<Utilisateur>('utilisateurs', { champ: 'telephoneEmpreinte', valeur: empreinteTelephone(tel), limite: 1 });
  return u ?? null;
}

export function lireUtilisateur(id: string): Promise<Utilisateur | null> {
  return depot().lire<Utilisateur>('utilisateurs', id);
}

/* ------------------------------------------------------------ connexion */

export const LIMITE_IDENTIFIANT = 5;
export const LIMITE_IP = 30;
export const FENETRE_MS = 15 * 60_000;

export type EchecConnexion = 'identifiants' | 'limite' | 'desactive' | 'invalide';

export async function authentifier(
  identifiant: string,
  motDePasse: string,
  ip: string,
): Promise<{ ok: true; utilisateur: Utilisateur } | { ok: false; raison: EchecConnexion }> {
  identifiant = identifiant.trim().slice(0, 200);
  if (!identifiant || !motDePasse || motDePasse.length > 200) return { ok: false, raison: 'invalide' };
  const d = depot();
  const cleId = `connexion:id:${empreinte(identifiant.toLowerCase())}`;
  const [nId, nIp] = await Promise.all([d.compter(cleId, FENETRE_MS), d.compter(`connexion:ip:${empreinte(ip)}`, FENETRE_MS)]);
  const u = await trouverParIdentifiant(identifiant);
  const espace = u?.espaces[0] ?? 'production';
  if (nId > LIMITE_IDENTIFIANT || nIp > LIMITE_IP) {
    await journaliser({ action: 'connexion_limitee', acteur: u?.email ?? masquer(identifiant), espace });
    return { ok: false, raison: 'limite' };
  }
  const bon = u ? await verifierMotDePasse(motDePasse, u.hash) : await verifierFactice(motDePasse);
  if (!u || !bon) {
    await journaliser({ action: 'connexion_refusee', acteur: u?.email ?? masquer(identifiant), espace });
    return { ok: false, raison: 'identifiants' };
  }
  if (!u.actif) {
    await journaliser({ action: 'connexion_refusee', acteur: u.email, espace, details: 'compte desactive' });
    return { ok: false, raison: 'desactive' };
  }
  await d.retirer('limites', cleId);
  const maj = { ...u, derniereConnexion: new Date().toISOString() };
  await d.ecrire('utilisateurs', u.id, maj);
  return { ok: true, utilisateur: maj };
}

/* -------------------------------------------------------------- gestion */

const Texte = (max: number) => z.string().trim().max(max);
export const NouveauCompte = z.object({
  email: z.email().max(200).transform(normaliserEmail),
  nom: Texte(80).min(2),
  telephone: Texte(30).optional().transform((t) => (t ? normaliserTelephone(t) : null)),
  role: z.enum(ROLES),
  region: Texte(80).optional().transform((x) => x || null),
  departement: Texte(80).optional().transform((x) => x || null),
  commune: Texte(80).optional().transform((x) => x || null),
});
export type NouveauCompte = z.input<typeof NouveauCompte>;

export class ErreurCompte extends Error {
  constructor(public code: 'refuse' | 'existe' | 'invalide' | 'protege' | 'introuvable' | 'lieu' | 'mdp' | 'mdp_court', message?: string) {
    super(message ?? code);
  }
}

/** Les champs de lieu requis par chaque role. */
function verifierLieu(c: { role: Role; region: string | null; commune: string | null }): void {
  if (c.role === 'region' && !c.region) throw new ErreurCompte('lieu');
  if ((c.role === 'commune' || c.role === 'relais') && (!c.region || !c.commune)) throw new ErreurCompte('lieu');
}

export async function creerCompte(
  acteur: UtilisateurPublic,
  espace: string,
  donnees: NouveauCompte,
): Promise<{ utilisateur: Utilisateur; motDePasse: string }> {
  if (acteur.lectureSeule || !acteur.espaces.includes(espace)) throw new ErreurCompte('refuse');
  const lu = NouveauCompte.safeParse(donnees);
  if (!lu.success) throw new ErreurCompte('invalide');
  const c = lu.data;
  if (c.role === 'admin') Object.assign(c, { region: null, departement: null, commune: null });
  if (c.role === 'region') c.commune = null;
  verifierLieu(c);
  const cible: Portee = { role: c.role, region: c.region, departement: c.departement, commune: c.commune, relaisId: null };
  const acteurPortee = porteeDe(acteur);
  if (!peut(acteur.role, 'utilisateurs') && !(peutGerer(acteurPortee, cible) && c.role === 'relais')) throw new ErreurCompte('refuse');
  if (await trouverParIdentifiant(c.email)) throw new ErreurCompte('existe');
  if (c.telephone && (await trouverParIdentifiant(c.telephone))) throw new ErreurCompte('existe');
  const motDePasse = motDePasseProvisoire();
  const maintenant = new Date().toISOString();
  const u: Utilisateur = {
    id: `u_${jeton(12)}`,
    email: c.email,
    telephoneEmpreinte: c.telephone ? empreinteTelephone(c.telephone) : null,
    telephoneFin: c.telephone ? c.telephone.slice(-2) : null,
    nom: c.nom,
    role: c.role,
    espaces: [espace],
    region: c.region,
    departement: c.departement,
    commune: c.commune,
    relaisId: c.role === 'relais' ? `rl${jeton(12)}` : null,
    hash: await hacherMotDePasse(motDePasse),
    actif: true,
    protege: false,
    creeLe: maintenant,
    maj: maintenant,
    derniereConnexion: null,
  };
  await depot().ecrire('utilisateurs', u.id, u);
  await journaliser({ action: 'compte_cree', acteur: acteur.email, espace, cible: u.email, details: u.role });
  return { utilisateur: u, motDePasse };
}

/** Comptes visibles par l'acteur dans un espace. */
export async function listerComptes(acteur: UtilisateurPublic, espace: string): Promise<UtilisateurPublic[]> {
  const tous = await depot().lister<Utilisateur>('utilisateurs');
  const p = porteeDe(acteur);
  return tous
    .filter((u) => u.espaces[0] === espace && (acteur.role === 'admin' || u.id === acteur.id || dansPortee(p, u)))
    .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.nom.localeCompare(b.nom, 'fr'))
    .map(publier);
}

/** Un compte n'est gere que depuis son espace d'origine (le premier de sa liste). */
async function cibleGerable(acteur: UtilisateurPublic, espace: string, id: string): Promise<Utilisateur> {
  if (acteur.lectureSeule) throw new ErreurCompte('refuse');
  const u = await lireUtilisateur(id);
  if (!u || u.espaces[0] !== espace || !acteur.espaces.includes(espace)) throw new ErreurCompte('introuvable');
  if (u.protege) throw new ErreurCompte('protege');
  if (u.id === acteur.id) throw new ErreurCompte('refuse');
  if (!peut(acteur.role, 'utilisateurs') && !peutGerer(porteeDe(acteur), porteeDe(u))) throw new ErreurCompte('refuse');
  return u;
}

export async function changerRole(acteur: UtilisateurPublic, espace: string, id: string, role: Role): Promise<void> {
  if (!peut(acteur.role, 'utilisateurs')) throw new ErreurCompte('refuse');
  const u = await cibleGerable(acteur, espace, id);
  const maj = { ...u, role, maj: new Date().toISOString() };
  if (role === 'admin') Object.assign(maj, { region: null, departement: null, commune: null });
  if (role === 'region') maj.commune = null;
  verifierLieu(maj);
  if (role === 'relais' && !maj.relaisId) maj.relaisId = `rl${jeton(12)}`;
  await depot().ecrire('utilisateurs', id, maj);
  await revoquerSessionsDe(id);
  await journaliser({ action: 'compte_modifie', acteur: acteur.email, espace, cible: u.email, details: `${u.role} -> ${role}` });
}

export async function changerActivation(acteur: UtilisateurPublic, espace: string, id: string, actif: boolean): Promise<void> {
  const u = await cibleGerable(acteur, espace, id);
  await depot().ecrire('utilisateurs', id, { ...u, actif, maj: new Date().toISOString() });
  if (!actif) await revoquerSessionsDe(id);
  await journaliser({ action: actif ? 'compte_reactive' : 'compte_desactive', acteur: acteur.email, espace, cible: u.email });
}

export async function reinitialiserMotDePasse(acteur: UtilisateurPublic, espace: string, id: string): Promise<string> {
  const u = await cibleGerable(acteur, espace, id);
  const motDePasse = motDePasseProvisoire();
  await depot().ecrire('utilisateurs', id, { ...u, hash: await hacherMotDePasse(motDePasse), maj: new Date().toISOString() });
  await revoquerSessionsDe(id);
  await journaliser({ action: 'mdp_reinitialise', acteur: acteur.email, espace, cible: u.email });
  return motDePasse;
}

export async function changerMotDePasse(acteur: UtilisateurPublic, espace: string, ancien: string, nouveau: string): Promise<void> {
  if (acteur.lectureSeule) throw new ErreurCompte('refuse');
  const u = await lireUtilisateur(acteur.id);
  if (!u) throw new ErreurCompte('introuvable');
  if (u.protege) throw new ErreurCompte('protege');
  if (nouveau.length < MDP_MIN || nouveau.length > 200) throw new ErreurCompte('mdp_court');
  if (!(await verifierMotDePasse(ancien, u.hash))) throw new ErreurCompte('mdp');
  await depot().ecrire('utilisateurs', u.id, { ...u, hash: await hacherMotDePasse(nouveau), maj: new Date().toISOString() });
  await journaliser({ action: 'mdp_change', acteur: u.email, espace });
}

/** Ferme toutes les sessions web d'un compte (role change, desactivation, nouveau mot de passe). */
export async function revoquerSessionsDe(utilisateurId: string): Promise<void> {
  const d = depot();
  const sessions = await d.lister<{ id: string }>('sessions', { champ: 'utilisateurId', valeur: utilisateurId });
  await Promise.all(sessions.map((s) => d.retirer('sessions', s.id)));
}
