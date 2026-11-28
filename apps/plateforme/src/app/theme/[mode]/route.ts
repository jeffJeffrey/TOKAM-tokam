import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_THEME } from '@/lib/i18n/serveur';
import { cheminRetour } from '@/lib/retour';

/** Bascule clair / sombre / automatique sans JavaScript. */
export async function GET(requete: NextRequest, { params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  const reponse = NextResponse.redirect(new URL(cheminRetour(requete), requete.url), 303);
  if (mode === 'clair' || mode === 'sombre') {
    reponse.cookies.set(COOKIE_THEME, mode, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  } else {
    reponse.cookies.delete(COOKIE_THEME);
  }
  return reponse;
}
