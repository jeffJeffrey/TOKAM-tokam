/**
 * Couche d'acces cote serveur (pages, actions, routes) : lecture du cookie de session,
 * espace courant, garde des pages. Toute decision d'acces passe par ici, jamais par le
 * client.
 */
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { COOKIE_ESPACE, espace as lireEspace, type Espace } from '../espaces';
import { porteeDe, type UtilisateurPublic } from './comptes';
import { peut, type Permission, type Portee } from './roles';
import { validerSession, type Session } from './sessions';

const securise = process.env.NODE_ENV === 'production';
export const COOKIE_SESSION = securise ? '__Host-tokam-session' : 'tokam-session';

export interface Contexte {
  utilisateur: UtilisateurPublic;
  session: Session;
  espace: Espace;
  espaces: Espace[];
  portee: Portee;
  lectureSeule: boolean;
}

export async function poserCookieSession(valeur: string, expire: string): Promise<void> {
  (await cookies()).set(COOKIE_SESSION, valeur, {
    httpOnly: true,
    secure: securise,
    sameSite: 'lax',
    path: '/',
    expires: new Date(expire),
    priority: 'high',
  });
}

export async function effacerCookieSession(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSION);
}

export async function jetonSession(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_SESSION)?.value;
}

/** Session de la requete (memorisee le temps du rendu). */
export const sessionCourante = cache(async (): Promise<Contexte | null> => {
  const jar = await cookies();
  let v: Awaited<ReturnType<typeof validerSession>>;
  try {
    v = await validerSession(jar.get(COOKIE_SESSION)?.value);
  } catch (e) {
    console.error('[session] lecture impossible', e instanceof Error ? e.message : e);
    return null;
  }
  if (!v) return null;
  const espaces = v.utilisateur.espaces.map(lireEspace).filter((e): e is Espace => !!e);
  if (!espaces.length) return null;
  const choisi = espaces.find((e) => e.id === jar.get(COOKIE_ESPACE)?.value) ?? espaces[0]!;
  return {
    utilisateur: v.utilisateur,
    session: v.session,
    espace: choisi,
    espaces,
    portee: porteeDe(v.utilisateur),
    lectureSeule: !!v.session.lectureSeule,
  };
});

/** Exige une session ; sinon renvoie vers la connexion, puis vers `retour`. */
export async function exigerSession(retour: string): Promise<Contexte> {
  const c = await sessionCourante();
  if (!c) redirect(`/connexion?retour=${encodeURIComponent(retour)}`);
  return c;
}

/** Exige une permission ; `null` si la session ne l'a pas (la page affiche « acces refuse »). */
export async function exigerPermission(permission: Permission, retour: string): Promise<Contexte | null> {
  const c = await exigerSession(retour);
  return peut(c.utilisateur.role, permission) ? c : null;
}

/** Adresse du client, uniquement pour la limitation des tentatives (jamais stockee en clair). */
export async function ipClient(): Promise<string> {
  const h = await headers();
  return h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'inconnue';
}

export function ipDeRequete(requete: Request): string {
  return requete.headers.get('x-real-ip') ?? requete.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'inconnue';
}

/** Chemin de retour interne (pas de redirection ouverte). */
export function retourSur(x: unknown, defaut = '/pilotage'): string {
  return typeof x === 'string' && x.startsWith('/') && !x.startsWith('//') && !x.startsWith('/\\') ? x.slice(0, 300) : defaut;
}
