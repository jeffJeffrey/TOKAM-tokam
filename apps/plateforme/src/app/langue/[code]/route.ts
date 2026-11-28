import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_LOCALE, estLocale } from '@/lib/i18n';
import { cheminRetour } from '@/lib/retour';

/** Change la langue sans JavaScript : pose un cookie puis revient a la page d'origine. */
export async function GET(requete: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const reponse = NextResponse.redirect(new URL(cheminRetour(requete), requete.url), 303);
  if (estLocale(code)) {
    reponse.cookies.set(COOKIE_LOCALE, code, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  }
  return reponse;
}
