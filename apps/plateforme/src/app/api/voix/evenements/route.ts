import { CORS, json, lireJson } from '@/lib/api';
import { verifierCle } from '@/lib/auth/appareils';
import { refusCle } from '@/lib/auth/api-appareils';
import { ESPACE_DEMO } from '@/lib/espaces';
import { LotEvenementsVoix, resumerErreurs } from '@/lib/sync/schema';
import { enregistrerVoix } from '@/lib/sync/stockage';

export const dynamic = 'force-dynamic';

/**
 * Evenements anonymes de TOKAM Voix : un evenement, un tableau, ou {evenements: [...]}.
 * Avec une cle d'appareil (serveur vocal), ils vont dans l'espace de la cle ; sans cle
 * (simulateur web public), dans l'espace de demonstration.
 */
export async function POST(requete: Request) {
  let espace = ESPACE_DEMO;
  const entete = requete.headers.get('authorization');
  if (entete) {
    const acces = await verifierCle(entete);
    if (!acces.ok) return refusCle(acces.raison);
    espace = acces.cle.espace;
  }
  const lu = await lireJson(requete);
  if (!lu.ok) return lu.reponse;
  const resultat = LotEvenementsVoix.safeParse(lu.valeur);
  if (!resultat.success) return json({ erreur: 'schema invalide', details: resumerErreurs(resultat.error) }, 400);
  try {
    const recu = await enregistrerVoix(resultat.data, espace);
    return json({ recu, serveurLe: new Date().toISOString() });
  } catch {
    return json({ erreur: 'stockage indisponible' }, 503);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
