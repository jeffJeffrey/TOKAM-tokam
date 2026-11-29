import { CORS, json, lireJson } from '@/lib/api';
import { noterSync, verifierCle } from '@/lib/auth/appareils';
import { refusCle } from '@/lib/auth/api-appareils';
import { PaquetSync, resumerErreurs } from '@/lib/sync/schema';
import { enregistrerPaquet } from '@/lib/sync/stockage';

export const dynamic = 'force-dynamic';

/**
 * Reception d'un paquet delta de l'app relais (contrat v1, voir GET /api/sync/schema).
 * Exige `Authorization: Bearer <cle d'appareil>` (POST /api/appareils/connexion ou
 * /api/appareils/activer). Le paquet est range dans l'espace de la cle et rattache au relais
 * et a la commune du compte, quoi qu'il declare.
 * 200 {recu, doublons, serveurLe} ; 400 schema ; 401 cle absente/revoquee ; 403 compte desactive.
 */
export async function POST(requete: Request) {
  const acces = await verifierCle(requete.headers.get('authorization'));
  if (!acces.ok) return refusCle(acces.raison);
  const cle = acces.cle;
  const lu = await lireJson(requete);
  if (!lu.ok) return lu.reponse;
  const resultat = PaquetSync.safeParse(lu.valeur);
  if (!resultat.success) {
    return json({ erreur: 'schema invalide', details: resumerErreurs(resultat.error), schema: '/api/sync/schema' }, 400);
  }
  const paquet: PaquetSync = {
    ...resultat.data,
    relaisId: cle.relaisId ?? resultat.data.relaisId,
    commune: cle.commune ?? resultat.data.commune,
    departement: cle.departement ?? resultat.data.departement,
    region: cle.region ?? resultat.data.region,
  };
  const serveurLe = new Date().toISOString();
  try {
    const { recu, doublons } = await enregistrerPaquet(paquet, cle.espace, serveurLe);
    await noterSync(cle);
    return json({ recu, doublons, serveurLe, espace: cle.espace });
  } catch (e) {
    console.error('[sync] echec du stockage', e instanceof Error ? e.message : e);
    return json({ erreur: 'stockage indisponible, renvoyer plus tard' }, 503);
  }
}

export function GET() {
  return json({
    service: 'TOKAM — synchronisation Terrain -> Plateforme',
    version: 1,
    methode: 'POST',
    authentification: 'Authorization: Bearer <cle d’appareil> (POST /api/appareils/connexion ou /api/appareils/activer)',
    schema: '/api/sync/schema',
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
