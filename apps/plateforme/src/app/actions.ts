'use server';

/**
 * Actions serveur (formulaires). Next verifie l'origine de chaque action (protection CSRF) ;
 * chaque action reverifie la session et les droits.
 */
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { genererCode, revoquerAppareil } from '@/lib/auth/appareils';
import { journaliser } from '@/lib/auth/audit';
import {
  authentifier,
  changerActivation,
  changerMotDePasse,
  changerRole,
  creerCompte,
  ErreurCompte,
  reinitialiserMotDePasse,
} from '@/lib/auth/comptes';
import { depot } from '@/lib/auth/depot';
import { empreinte } from '@/lib/auth/crypto';
import { estRole, peut } from '@/lib/auth/roles';
import { effacerCookieSession, ipClient, jetonSession, poserCookieSession, retourSur, sessionCourante } from '@/lib/auth/serveur';
import { creerSession, DECOUVERTE, supprimerSession } from '@/lib/auth/sessions';
import { COOKIE_ESPACE, ESPACE_DEMO } from '@/lib/espaces';

export interface EtatFormulaire {
  erreur?: string;
  ok?: Record<string, string>;
}

const champ = (fd: FormData, nom: string) => {
  const v = fd.get(nom);
  return typeof v === 'string' ? v : '';
};

const codeErreur = (e: unknown) => (e instanceof ErreurCompte ? e.code : e instanceof Error && ['refuse', 'introuvable'].includes(e.message) ? e.message : 'technique');

/* ------------------------------------------------------------ connexion */

export async function seConnecter(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const retour = retourSur(champ(fd, 'retour'));
  let resultat: Awaited<ReturnType<typeof authentifier>>;
  try {
    resultat = await authentifier(champ(fd, 'identifiant'), champ(fd, 'motDePasse'), await ipClient());
  } catch (e) {
    console.error('[connexion]', e instanceof Error ? e.message : e);
    return { erreur: 'technique' };
  }
  if (!resultat.ok) return { erreur: resultat.raison };
  const u = resultat.utilisateur;
  const { jeton, session } = await creerSession(u.id);
  await poserCookieSession(jeton, session.absolu);
  (await cookies()).delete(COOKIE_ESPACE);
  await journaliser({ action: 'connexion', acteur: u.email, espace: u.espaces[0] ?? ESPACE_DEMO, details: 'web' });
  redirect(retour);
}

/** Decouverte en consultation seule de l'espace de demonstration (sans mot de passe). */
export async function decouvrir(): Promise<void> {
  const ip = await ipClient();
  if ((await depot().compter(`decouverte:ip:${empreinte(ip)}`, 3_600_000)) > 30) redirect('/connexion?erreur=limite');
  const { jeton, session } = await creerSession(DECOUVERTE.id, true);
  await poserCookieSession(jeton, session.absolu);
  (await cookies()).delete(COOKIE_ESPACE);
  await journaliser({ action: 'decouverte', acteur: DECOUVERTE.email, espace: ESPACE_DEMO });
  redirect('/pilotage');
}

export async function seDeconnecter(): Promise<void> {
  const c = await sessionCourante();
  await supprimerSession(await jetonSession());
  await effacerCookieSession();
  (await cookies()).delete(COOKIE_ESPACE);
  if (c) await journaliser({ action: 'deconnexion', acteur: c.utilisateur.email, espace: c.espace.id });
  redirect('/connexion?deconnecte=1');
}

export async function choisirEspace(fd: FormData): Promise<void> {
  const c = await sessionCourante();
  const id = champ(fd, 'espace');
  if (c?.espaces.some((e) => e.id === id)) {
    (await cookies()).set(COOKIE_ESPACE, id, { path: '/', sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 });
  }
  redirect(retourSur(champ(fd, 'retour')));
}

/* --------------------------------------------------------------- compte */

export async function changerMonMotDePasse(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await sessionCourante();
  if (!c) redirect('/connexion?retour=/compte');
  if (champ(fd, 'nouveau') !== champ(fd, 'confirmation')) return { erreur: 'confirmation' };
  try {
    await changerMotDePasse(c.utilisateur, c.espace.id, champ(fd, 'ancien'), champ(fd, 'nouveau'));
    return { ok: { fait: '1' } };
  } catch (e) {
    return { erreur: codeErreur(e) };
  }
}

/* ------------------------------------------------------- administration */

async function administrateur(permission: 'utilisateurs' | 'appareils') {
  const c = await sessionCourante();
  if (!c) redirect('/connexion');
  if (!peut(c.utilisateur.role, permission)) return null;
  return c;
}

export async function creerCompteAction(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await administrateur('appareils');
  if (!c) return { erreur: 'refuse' };
  if (c.lectureSeule) return { erreur: 'lecture' };
  const role = champ(fd, 'role');
  if (!estRole(role)) return { erreur: 'invalide' };
  try {
    const { utilisateur, motDePasse } = await creerCompte(c.utilisateur, c.espace.id, {
      email: champ(fd, 'email'),
      nom: champ(fd, 'nom'),
      telephone: champ(fd, 'telephone'),
      role,
      region: champ(fd, 'region') || c.utilisateur.region || undefined,
      departement: champ(fd, 'departement') || c.utilisateur.departement || undefined,
      commune: champ(fd, 'commune') || c.utilisateur.commune || undefined,
    });
    return { ok: { email: utilisateur.email, motDePasse, nom: utilisateur.nom } };
  } catch (e) {
    return { erreur: codeErreur(e) };
  }
}

export async function reinitialiserAction(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await administrateur('utilisateurs');
  if (!c) return { erreur: 'refuse' };
  if (c.lectureSeule) return { erreur: 'lecture' };
  try {
    const motDePasse = await reinitialiserMotDePasse(c.utilisateur, c.espace.id, champ(fd, 'id'));
    return { ok: { motDePasse, email: champ(fd, 'email') } };
  } catch (e) {
    return { erreur: codeErreur(e) };
  }
}

export async function modifierCompteAction(fd: FormData): Promise<void> {
  const c = await administrateur('utilisateurs');
  if (!c) redirect('/admin/utilisateurs?msg=refuse');
  if (c.lectureSeule) redirect('/admin/utilisateurs?msg=lecture');
  const id = champ(fd, 'id');
  let msg = 'enregistre';
  try {
    const operation = champ(fd, 'operation');
    if (operation === 'role') {
      const role = champ(fd, 'role');
      if (!estRole(role)) throw new ErreurCompte('invalide');
      await changerRole(c.utilisateur, c.espace.id, id, role);
    } else if (operation === 'desactiver' || operation === 'reactiver') {
      await changerActivation(c.utilisateur, c.espace.id, id, operation === 'reactiver');
      msg = operation === 'reactiver' ? 'reactive' : 'desactive';
    }
  } catch (e) {
    msg = codeErreur(e);
  }
  redirect(`/admin/utilisateurs?msg=${msg}`);
}

/* ------------------------------------------------------------ appareils */

export async function genererCodeAction(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await administrateur('appareils');
  if (!c) return { erreur: 'refuse' };
  if (c.lectureSeule) return { erreur: 'lecture' };
  try {
    const r = await genererCode(c.utilisateur, c.espace.id, champ(fd, 'relais'));
    return { ok: r };
  } catch (e) {
    return { erreur: codeErreur(e) };
  }
}

export async function revoquerAppareilAction(fd: FormData): Promise<void> {
  const c = await administrateur('appareils');
  if (!c) redirect('/appareils?msg=refuse');
  if (c.lectureSeule) redirect('/appareils?msg=lecture');
  let msg = 'revoque';
  try {
    await revoquerAppareil(c.utilisateur, c.espace.id, champ(fd, 'id'));
  } catch (e) {
    msg = codeErreur(e);
  }
  redirect(`/appareils?msg=${msg}`);
}
