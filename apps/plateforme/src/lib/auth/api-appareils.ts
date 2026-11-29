/**
 * Reponses HTTP communes des API de l'application relais. Les messages sont des codes
 * stables (`erreur`) que l'application traduit ; `message` est un libelle francais lisible.
 */
import { json } from '../api';
import type { EchecAppareil } from './appareils';

const MESSAGES: Record<EchecAppareil | 'absente' | 'invalide_cle', { statut: number; message: string }> = {
  identifiants: { statut: 401, message: 'Identifiant ou mot de passe incorrect.' },
  invalide: { statut: 400, message: 'Identifiant et mot de passe requis.' },
  limite: { statut: 429, message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
  desactive: { statut: 403, message: 'Ce compte est désactivé. Contactez votre superviseur.' },
  role: { statut: 403, message: 'Ce compte n’est pas un compte relais.' },
  code: { statut: 401, message: 'Code d’activation inconnu ou expiré.' },
  appareil: { statut: 400, message: 'Identifiant d’appareil invalide.' },
  absente: { statut: 401, message: 'Clé d’appareil requise : connectez l’application.' },
  invalide_cle: { statut: 401, message: 'Clé d’appareil révoquée ou inconnue : reconnectez l’application.' },
};

export function refus(raison: keyof typeof MESSAGES) {
  const m = MESSAGES[raison];
  const r = json({ erreur: raison, message: m.message }, m.statut);
  if (m.statut === 401) r.headers.set('WWW-Authenticate', 'Bearer realm="tokam"');
  if (raison === 'limite') r.headers.set('Retry-After', '900');
  return r;
}

export function refusCle(raison: 'absente' | 'invalide' | 'desactive') {
  return refus(raison === 'invalide' ? 'invalide_cle' : raison);
}
