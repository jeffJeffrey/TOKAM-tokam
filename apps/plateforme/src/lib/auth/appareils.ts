/**
 * Appareils relais. L'application obtient une cle d'appareil (Bearer, 256 bits, stockee en
 * empreinte) de deux facons :
 *  - connexion avec le compte relais (e-mail ou telephone + mot de passe) ;
 *  - code d'activation a usage unique genere par un superviseur (relais sans e-mail).
 * La cle porte l'espace et la portee du relais : un paquet recu est range dans cet espace,
 * rattache a ce relais et a sa commune, quoi que dise le paquet.
 */
import { espace as lireEspace } from '../espaces';
import { journaliser } from './audit';
import { authentifier, lireUtilisateur, porteeDe, trouverParIdentifiant, type EchecConnexion, type Utilisateur, type UtilisateurPublic } from './comptes';
import { codeLisible, empreinte, jeton, normaliserCode } from './crypto';
import { depot } from './depot';
import { peut, peutGerer } from './roles';

export const DUREE_CODE = 48 * 3_600_000;
/** Code d'activation de demonstration, reutilisable : relie l'appareil au relais de demonstration. */
export const CODE_DEMO = 'TOKAM-DEMO';
export const EMAIL_RELAIS_DEMO = 'relais.foto@demo.tokam.app';

export interface CleAppareil {
  id: string;
  empreinte: string;
  espace: string;
  utilisateurId: string;
  nomRelais: string;
  appareilId: string;
  region: string | null;
  departement: string | null;
  commune: string | null;
  relaisId: string | null;
  via: 'connexion' | 'code';
  creeLe: string;
  creePar: string;
  revoqueLe: string | null;
  derniereSync: string | null;
  paquets: number;
}

export interface Activation {
  utilisateurId: string;
  espace: string;
  creePar: string;
  creeLe: string;
  expire: string;
}

/** Ce que l'application recoit et garde en local (aucun secret hormis la cle). */
export interface ProfilAppareil {
  nom: string;
  email: string;
  role: string;
  region: string | null;
  departement: string | null;
  commune: string | null;
  relaisId: string | null;
  espace: string;
  espaceNom: string;
  demonstration: boolean;
}

export function profil(u: Pick<Utilisateur, 'nom' | 'email' | 'role' | 'region' | 'departement' | 'commune' | 'relaisId'>, espaceId: string): ProfilAppareil {
  const e = lireEspace(espaceId);
  return {
    nom: u.nom,
    email: u.email,
    role: u.role,
    region: u.region,
    departement: u.departement,
    commune: u.commune,
    relaisId: u.relaisId,
    espace: espaceId,
    espaceNom: e?.nom ?? espaceId,
    demonstration: e?.demonstration ?? false,
  };
}

export type EchecAppareil = EchecConnexion | 'role' | 'code' | 'appareil';

const IdAppareil = /^[A-Za-z0-9._:-]{6,128}$/;

async function emettre(u: Utilisateur, espace: string, appareilId: string, via: CleAppareil['via'], creePar: string): Promise<{ cle: string; profil: ProfilAppareil }> {
  const d = depot();
  // Une seule cle active par appareil et par relais : la nouvelle remplace l'ancienne.
  const anciennes = await d.lister<CleAppareil>('cles', { champ: 'appareilId', valeur: appareilId });
  const maintenant = new Date().toISOString();
  for (const a of anciennes) {
    if (!a.revoqueLe && a.utilisateurId === u.id) await d.ecrire('cles', a.empreinte, { ...a, revoqueLe: maintenant });
  }
  const brut = `tkd_${jeton(32)}`;
  const cle: CleAppareil = {
    id: `ap_${jeton(9)}`,
    empreinte: empreinte(brut),
    espace,
    utilisateurId: u.id,
    nomRelais: u.nom,
    appareilId,
    region: u.region,
    departement: u.departement,
    commune: u.commune,
    relaisId: u.relaisId,
    via,
    creeLe: maintenant,
    creePar,
    revoqueLe: null,
    derniereSync: null,
    paquets: 0,
  };
  // Cle de tri : date de creation (liste la plus recente d'abord).
  await d.ecrire('cles', cle.empreinte, cle);
  await journaliser({ action: 'appareil_active', acteur: u.email, espace, cible: cle.id, details: via });
  return { cle: brut, profil: profil(u, espace) };
}

type Resultat = { ok: true; cle: string; profil: ProfilAppareil } | { ok: false; raison: EchecAppareil };

/** Connexion de l'application avec le compte relais. */
export async function connecterAppareil(identifiant: string, motDePasse: string, appareilId: string, ip: string): Promise<Resultat> {
  if (!IdAppareil.test(appareilId)) return { ok: false, raison: 'appareil' };
  const a = await authentifier(identifiant, motDePasse, ip);
  if (!a.ok) return a;
  if (a.utilisateur.role !== 'relais' || !a.utilisateur.espaces[0]) return { ok: false, raison: 'role' };
  await journaliser({ action: 'connexion', acteur: a.utilisateur.email, espace: a.utilisateur.espaces[0], details: 'application' });
  return { ok: true, ...(await emettre(a.utilisateur, a.utilisateur.espaces[0], appareilId, 'connexion', a.utilisateur.email)) };
}

/** Echange d'un code d'activation contre une cle. */
export async function activerParCode(code: string, appareilId: string, ip: string): Promise<Resultat> {
  if (!IdAppareil.test(appareilId)) return { ok: false, raison: 'appareil' };
  const d = depot();
  if ((await d.compter(`activation:ip:${empreinte(ip)}`, 3_600_000)) > 20) return { ok: false, raison: 'limite' };
  const norme = normaliserCode(code.slice(0, 40));
  if (norme === normaliserCode(CODE_DEMO)) {
    const u = await trouverParIdentifiant(EMAIL_RELAIS_DEMO);
    if (!u?.actif || !u.espaces[0]) return { ok: false, raison: 'code' };
    return { ok: true, ...(await emettre(u, u.espaces[0], appareilId, 'code', 'code de demonstration')) };
  }
  if (norme.length < 8) return { ok: false, raison: 'code' };
  const activation = await d.retirer<Activation>('activations', empreinte(norme));
  if (!activation || Date.parse(activation.expire) < Date.now()) return { ok: false, raison: 'code' };
  const u = await lireUtilisateur(activation.utilisateurId);
  if (!u) return { ok: false, raison: 'code' };
  if (!u.actif) return { ok: false, raison: 'desactive' };
  return { ok: true, ...(await emettre(u, activation.espace, appareilId, 'code', activation.creePar)) };
}

/** Genere un code d'activation pour un relais de la portee de l'acteur. */
export async function genererCode(acteur: UtilisateurPublic, espace: string, relaisUtilisateurId: string): Promise<{ code: string; expire: string; relais: string }> {
  if (acteur.lectureSeule || !peut(acteur.role, 'appareils')) throw new Error('refuse');
  const u = await lireUtilisateur(relaisUtilisateurId);
  if (!u || u.role !== 'relais' || !u.actif || u.espaces[0] !== espace || !acteur.espaces.includes(espace)) throw new Error('introuvable');
  if (!peutGerer(porteeDe(acteur), porteeDe(u))) throw new Error('refuse');
  const code = codeLisible(3, 4);
  const maintenant = Date.now();
  const activation: Activation = {
    utilisateurId: u.id,
    espace,
    creePar: acteur.email,
    creeLe: new Date(maintenant).toISOString(),
    expire: new Date(maintenant + DUREE_CODE).toISOString(),
  };
  const d = depot();
  await d.ecrire('activations', empreinte(normaliserCode(code)), activation);
  if (Math.random() < 0.1) await d.purgerExpires('activations').catch(() => undefined);
  await journaliser({ action: 'code_genere', acteur: acteur.email, espace, cible: u.email });
  return { code, expire: activation.expire, relais: u.nom };
}

/** Verifie une cle (en-tete Authorization). Refuse une cle revoquee ou un compte desactive. */
export async function verifierCle(entete: string | null): Promise<{ ok: true; cle: CleAppareil } | { ok: false; raison: 'absente' | 'invalide' | 'desactive' }> {
  const m = /^Bearer\s+(tkd_[A-Za-z0-9_-]{40,60})$/.exec(entete?.trim() ?? '');
  if (!m) return { ok: false, raison: entete ? 'invalide' : 'absente' };
  const cle = await depot().lire<CleAppareil>('cles', empreinte(m[1]!));
  if (!cle || cle.revoqueLe) return { ok: false, raison: 'invalide' };
  const u = await lireUtilisateur(cle.utilisateurId);
  if (!u?.actif) return { ok: false, raison: 'desactive' };
  return { ok: true, cle };
}

export async function noterSync(cle: CleAppareil): Promise<void> {
  await depot().ecrire('cles', cle.empreinte, { ...cle, derniereSync: new Date().toISOString(), paquets: cle.paquets + 1 });
}

export async function revoquerParLaCle(cle: CleAppareil): Promise<void> {
  await depot().ecrire('cles', cle.empreinte, { ...cle, revoqueLe: new Date().toISOString() });
}

/** Cles actives de l'espace, dans la portee de l'acteur. */
export async function listerAppareils(acteur: UtilisateurPublic, espace: string): Promise<CleAppareil[]> {
  const toutes = await depot().lister<CleAppareil>('cles', { champ: 'espace', valeur: espace });
  const p = porteeDe(acteur);
  return toutes
    .filter((c) => !c.revoqueLe && (acteur.role === 'admin' || peutGerer(p, { role: 'relais', ...c })))
    .sort((a, b) => (b.creeLe > a.creeLe ? 1 : -1));
}

export async function revoquerAppareil(acteur: UtilisateurPublic, espace: string, id: string): Promise<void> {
  if (acteur.lectureSeule || !peut(acteur.role, 'appareils')) throw new Error('refuse');
  const cle = (await listerAppareils(acteur, espace)).find((c) => c.id === id);
  if (!cle) throw new Error('introuvable');
  await revoquerParLaCle(cle);
  await journaliser({ action: 'appareil_revoque', acteur: acteur.email, espace, cible: id, details: cle.nomRelais });
}
