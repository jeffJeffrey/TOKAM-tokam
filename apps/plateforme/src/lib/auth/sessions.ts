/**
 * Sessions web en base : jeton aleatoire de 256 bits dans un cookie HttpOnly, seule son
 * empreinte SHA-256 est stockee. Expiration glissante (7 jours d'inactivite, 30 jours au
 * plus) ; les comptes de decouverte expirent apres 2 heures.
 */
import { ESPACE_DEMO } from '../espaces';
import { lireUtilisateur, publier, type UtilisateurPublic } from './comptes';
import { empreinte, jeton } from './crypto';
import { depot } from './depot';

export interface Session {
  id: string;
  utilisateurId: string;
  creeLe: string;
  expire: string;
  absolu: string;
  lectureSeule: boolean;
}

const JOUR = 86_400_000;
export const DUREE_INACTIVITE = 7 * JOUR;
export const DUREE_ABSOLUE = 30 * JOUR;
export const DUREE_DECOUVERTE = 2 * 3_600_000;

/** Compte virtuel de decouverte : consultation seule de l'espace de demonstration. */
export const DECOUVERTE: UtilisateurPublic = {
  id: 'decouverte',
  email: 'decouverte@demo.tokam.app',
  telephoneFin: null,
  nom: 'Visiteur',
  role: 'admin',
  espaces: [ESPACE_DEMO],
  region: null,
  departement: null,
  commune: null,
  relaisId: null,
  actif: true,
  protege: true,
  creeLe: '2026-11-28T00:00:00.000Z',
  maj: '2026-11-28T00:00:00.000Z',
  derniereConnexion: null,
  lectureSeule: true,
};

export async function creerSession(utilisateurId: string, lectureSeule = false, maintenant = Date.now()): Promise<{ jeton: string; session: Session }> {
  const brut = jeton(32);
  const id = empreinte(brut);
  const absolu = maintenant + (lectureSeule ? DUREE_DECOUVERTE : DUREE_ABSOLUE);
  const session: Session = {
    id,
    utilisateurId,
    creeLe: new Date(maintenant).toISOString(),
    expire: new Date(Math.min(absolu, maintenant + (lectureSeule ? DUREE_DECOUVERTE : DUREE_INACTIVITE))).toISOString(),
    absolu: new Date(absolu).toISOString(),
    lectureSeule,
  };
  const d = depot();
  await d.ecrire('sessions', id, session);
  // Menage opportuniste des sessions expirees (une fois sur vingt).
  if (Math.random() < 0.05) await d.purgerExpires('sessions').catch(() => undefined);
  return { jeton: brut, session };
}

/** Session valide et compte actif associe, ou `null`. Prolonge la session si besoin. */
export async function validerSession(brut: string | undefined, maintenant = Date.now()): Promise<{ session: Session; utilisateur: UtilisateurPublic } | null> {
  if (!brut || brut.length < 32 || brut.length > 64) return null;
  const d = depot();
  const id = empreinte(brut);
  const session = await d.lire<Session>('sessions', id);
  if (!session) return null;
  if (Date.parse(session.expire) <= maintenant) {
    await d.retirer('sessions', id);
    return null;
  }
  let utilisateur: UtilisateurPublic | null;
  if (session.utilisateurId === DECOUVERTE.id) utilisateur = DECOUVERTE;
  else {
    const u = await lireUtilisateur(session.utilisateurId);
    utilisateur = u?.actif ? publier(u) : null;
  }
  if (!utilisateur) {
    await d.retirer('sessions', id);
    return null;
  }
  if (!session.lectureSeule && Date.parse(session.expire) - maintenant < DUREE_INACTIVITE - JOUR) {
    session.expire = new Date(Math.min(Date.parse(session.absolu), maintenant + DUREE_INACTIVITE)).toISOString();
    await d.ecrire('sessions', id, session);
  }
  return { session, utilisateur };
}

export async function supprimerSession(brut: string | undefined): Promise<void> {
  if (brut) await depot().retirer('sessions', empreinte(brut));
}
