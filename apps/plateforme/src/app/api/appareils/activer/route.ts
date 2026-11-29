import { CORS, json, lireJson } from '@/lib/api';
import { activerParCode } from '@/lib/auth/appareils';
import { refus } from '@/lib/auth/api-appareils';
import { ipDeRequete } from '@/lib/auth/serveur';

export const dynamic = 'force-dynamic';

/** Activation par code (relais sans e-mail) : {code, appareilId} -> {cle, profil}. */
export async function POST(requete: Request) {
  const lu = await lireJson(requete);
  if (!lu.ok) return lu.reponse;
  const v = (lu.valeur ?? {}) as Record<string, unknown>;
  const texte = (x: unknown) => (typeof x === 'string' ? x : '');
  try {
    const r = await activerParCode(texte(v.code), texte(v.appareilId), ipDeRequete(requete));
    return r.ok ? json({ cle: r.cle, profil: r.profil }) : refus(r.raison);
  } catch (e) {
    console.error('[appareils/activer]', e instanceof Error ? e.message : e);
    return json({ erreur: 'technique', message: 'Service momentanément indisponible. Réessayez plus tard.' }, 503);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
