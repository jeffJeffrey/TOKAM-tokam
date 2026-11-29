/**
 * Journal d'audit minimal : connexions, echecs, exports, gestion des comptes et des
 * appareils. Jamais de mot de passe, de jeton ni d'adresse IP en clair.
 */
import { randomBytes } from 'node:crypto';
import { depot } from './depot';

export type ActionAudit =
  | 'connexion'
  | 'connexion_refusee'
  | 'connexion_limitee'
  | 'deconnexion'
  | 'decouverte'
  | 'export'
  | 'compte_cree'
  | 'compte_modifie'
  | 'compte_desactive'
  | 'compte_reactive'
  | 'mdp_reinitialise'
  | 'mdp_change'
  | 'code_genere'
  | 'appareil_active'
  | 'appareil_revoque';

export interface EntreeAudit {
  le: string;
  action: ActionAudit;
  acteur: string;
  espace: string;
  cible: string | null;
  details: string | null;
}

/** Masque une adresse inconnue : « j***@exemple.cm ». */
export function masquer(identifiant: string): string {
  const [local, domaine] = identifiant.split('@');
  if (!domaine) return identifiant.length > 4 ? `${'*'.repeat(identifiant.length - 2)}${identifiant.slice(-2)}` : '***';
  return `${local?.slice(0, 1) ?? ''}***@${domaine}`;
}

export async function journaliser(e: Omit<EntreeAudit, 'le' | 'cible' | 'details'> & { cible?: string | null; details?: string | null }): Promise<void> {
  const le = new Date().toISOString();
  const entree: EntreeAudit = { le, cible: null, details: null, ...e };
  try {
    await depot().ecrire('audit', `${le}|${randomBytes(4).toString('hex')}`, entree);
  } catch (err) {
    console.error('[audit] ecriture impossible', err instanceof Error ? err.message : err);
  }
}

export async function lireJournal(espace: string, limite = 200): Promise<EntreeAudit[]> {
  return depot().lister<EntreeAudit>('audit', { champ: 'espace', valeur: espace, limite });
}
