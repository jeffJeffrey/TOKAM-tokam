import { CORS, json, lireJson } from '@/lib/api';
import { LotEvenementsVoix, resumerErreurs } from '@/lib/sync/schema';
import { enregistrerVoix } from '@/lib/sync/stockage';

export const dynamic = 'force-dynamic';

/** Evenements anonymes de TOKAM Voix : un evenement, un tableau, ou {evenements: [...]}. */
export async function POST(requete: Request) {
  const lu = await lireJson(requete);
  if (!lu.ok) return lu.reponse;
  const resultat = LotEvenementsVoix.safeParse(lu.valeur);
  if (!resultat.success) return json({ erreur: 'schema invalide', details: resumerErreurs(resultat.error) }, 400);
  try {
    const recu = await enregistrerVoix(resultat.data);
    return json({ recu, serveurLe: new Date().toISOString() });
  } catch {
    return json({ erreur: 'stockage indisponible' }, 503);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
