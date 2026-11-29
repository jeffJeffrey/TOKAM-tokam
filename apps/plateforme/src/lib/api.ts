import { NextResponse } from 'next/server';

/** CORS ouvert mais sans cookies : l'authentification des API passe par une cle Bearer. */
export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

export const TAILLE_MAX_OCTETS = 4 * 1024 * 1024;

export function json(corps: unknown, status = 200): NextResponse {
  return NextResponse.json(corps, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });
}

/** Lit un corps JSON borne en taille ; renvoie une reponse d'erreur si illisible. */
export async function lireJson(requete: Request): Promise<{ ok: true; valeur: unknown } | { ok: false; reponse: NextResponse }> {
  const longueur = Number(requete.headers.get('content-length') ?? 0);
  if (longueur > TAILLE_MAX_OCTETS) return { ok: false, reponse: json({ erreur: 'paquet trop volumineux', maxOctets: TAILLE_MAX_OCTETS }, 413) };
  const texte = await requete.text();
  if (texte.length > TAILLE_MAX_OCTETS) return { ok: false, reponse: json({ erreur: 'paquet trop volumineux', maxOctets: TAILLE_MAX_OCTETS }, 413) };
  try {
    return { ok: true, valeur: JSON.parse(texte) };
  } catch {
    return { ok: false, reponse: json({ erreur: 'JSON invalide' }, 400) };
  }
}
