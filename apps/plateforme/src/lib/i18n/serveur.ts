import { cookies } from 'next/headers';
import { COOKIE_LOCALE, dictionnaire, estLocale, formateurs, LOCALE_DEFAUT, type Locale } from './index';

export const COOKIE_THEME = 'tokam-theme';
export type Theme = 'auto' | 'clair' | 'sombre';

export async function localeCourante(): Promise<Locale> {
  const valeur = (await cookies()).get(COOKIE_LOCALE)?.value;
  return estLocale(valeur) ? valeur : LOCALE_DEFAUT;
}

export async function themeCourant(): Promise<Theme> {
  const valeur = (await cookies()).get(COOKIE_THEME)?.value;
  return valeur === 'clair' || valeur === 'sombre' ? valeur : 'auto';
}

/** Locale, dictionnaire et formateurs de la requete en cours. */
export async function contexte() {
  const locale = await localeCourante();
  return { locale, d: dictionnaire(locale), f: formateurs(locale) };
}
