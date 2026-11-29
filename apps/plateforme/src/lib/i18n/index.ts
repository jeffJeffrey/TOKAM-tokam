/**
 * Internationalisation minimale, sans dependance : dictionnaires types, locale lue dans
 * un cookie (ou `?lang=`), interpolation `{cle}`.
 *
 * Langues : `fr` (defaut), `en`. La structure accepte `pcm` (pidgin camerounais) et `ybb`
 * (yemba) : tant que leurs libelles ne sont pas traduits et valides par un locuteur, ils
 * retombent sur le francais — on n'invente pas une traduction.
 */
import { en } from './en';
import { enCompte } from './en-compte';
import { enCours, type DictCours } from './en-cours';
import { enPilotage, type DictPilotage } from './en-pilotage';
import { fr, type DictionnaireBase } from './fr';
import { frCompte, type DictCompte } from './fr-compte';
import { frCours } from './fr-cours';
import { frPilotage } from './fr-pilotage';

export const LOCALES = ['fr', 'en', 'pcm', 'ybb'] as const;
export type Locale = (typeof LOCALES)[number];
/** Langues proposees dans le selecteur (les autres attendent une traduction validee). */
export const LOCALES_PROPOSEES: readonly Locale[] = ['fr', 'en'];
export const LOCALE_DEFAUT: Locale = 'fr';
export const COOKIE_LOCALE = 'tokam-lang';

export type Dictionnaire = DictionnaireBase & { pilotage: DictPilotage; cours: DictCours; compte: DictCompte };

const FR: Dictionnaire = { ...fr, pilotage: frPilotage, cours: frCours, compte: frCompte };
const EN: Dictionnaire = { ...en, pilotage: enPilotage, cours: enCours, compte: enCompte };

const DICTIONNAIRES: Record<Locale, Dictionnaire> = { fr: FR, en: EN, pcm: FR, ybb: FR };

export function estLocale(x: unknown): x is Locale {
  return typeof x === 'string' && (LOCALES as readonly string[]).includes(x);
}

export function dictionnaire(locale: Locale): Dictionnaire {
  return DICTIONNAIRES[locale];
}

/** Remplace `{cle}` par la valeur correspondante. */
export function t(modele: string, valeurs: Record<string, string | number> = {}): string {
  return modele.replace(/\{(\w+)\}/g, (_, cle: string) => (cle in valeurs ? String(valeurs[cle]) : `{${cle}}`));
}

/** Balise BCP 47 utilisee pour le formatage des nombres et des dates. */
export function balise(locale: Locale): string {
  return locale === 'en' ? 'en-GB' : 'fr-FR';
}

export function formateurs(locale: Locale) {
  const tag = balise(locale);
  const nombre = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  const pourcent = new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 0 });
  const pourcent1 = new Intl.NumberFormat(tag, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Douala' });
  const dateCourte = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', timeZone: 'Africa/Douala' });
  const dateHeure = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' });
  return {
    n: (x: number | null | undefined) => (x === null || x === undefined ? '—' : nombre.format(x)),
    p: (x: number | null | undefined) => (x === null || x === undefined ? '—' : pourcent.format(x)),
    p1: (x: number | null | undefined) => (x === null || x === undefined ? '—' : pourcent1.format(x)),
    date: (x: string | Date) => date.format(new Date(x)),
    dateCourte: (x: string | Date) => dateCourte.format(new Date(x)),
    dateHeure: (x: string | Date) => dateHeure.format(new Date(x)),
  };
}
export type Formateurs = ReturnType<typeof formateurs>;
