import { CORS, json } from '@/lib/api';
import { profil, revoquerParLaCle, verifierCle } from '@/lib/auth/appareils';
import { refusCle } from '@/lib/auth/api-appareils';
import { journaliser } from '@/lib/auth/audit';
import { lireUtilisateur } from '@/lib/auth/comptes';

export const dynamic = 'force-dynamic';

/** Profil lie a la cle d'appareil (l'application verifie qu'elle est toujours valide). */
export async function GET(requete: Request) {
  const v = await verifierCle(requete.headers.get('authorization'));
  if (!v.ok) return refusCle(v.raison);
  const u = await lireUtilisateur(v.cle.utilisateurId);
  if (!u) return refusCle('invalide');
  return json({ profil: profil(u, v.cle.espace), appareil: { id: v.cle.id, creeLe: v.cle.creeLe, derniereSync: v.cle.derniereSync } });
}

/** Deconnexion de l'application : la cle est revoquee. */
export async function DELETE(requete: Request) {
  const v = await verifierCle(requete.headers.get('authorization'));
  if (!v.ok) return refusCle(v.raison);
  await revoquerParLaCle(v.cle);
  await journaliser({ action: 'deconnexion', acteur: v.cle.nomRelais, espace: v.cle.espace, cible: v.cle.id, details: 'application' });
  return json({ revoque: true });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
