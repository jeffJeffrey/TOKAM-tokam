import { CORS, json, lireJson } from '@/lib/api';
import { PaquetSync, resumerErreurs } from '@/lib/sync/schema';
import { enregistrerPaquet } from '@/lib/sync/stockage';

export const dynamic = 'force-dynamic';

/**
 * Reception d'un paquet delta de l'app relais (contrat v1, voir GET /api/sync/schema).
 * 200 {recu, doublons, serveurLe} ; 400 si le schema n'est pas respecte. Idempotent.
 */
export async function POST(requete: Request) {
  const lu = await lireJson(requete);
  if (!lu.ok) return lu.reponse;
  const resultat = PaquetSync.safeParse(lu.valeur);
  if (!resultat.success) {
    return json({ erreur: 'schema invalide', details: resumerErreurs(resultat.error), schema: '/api/sync/schema' }, 400);
  }
  const serveurLe = new Date().toISOString();
  try {
    const { recu, doublons } = await enregistrerPaquet(resultat.data, serveurLe);
    return json({ recu, doublons, serveurLe });
  } catch (e) {
    console.error('[sync] echec du stockage', e instanceof Error ? e.message : e);
    return json({ erreur: 'stockage indisponible, renvoyer plus tard' }, 503);
  }
}

export function GET() {
  return json({ service: 'TOKAM — synchronisation Terrain -> Plateforme', version: 1, methode: 'POST', schema: '/api/sync/schema' });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
