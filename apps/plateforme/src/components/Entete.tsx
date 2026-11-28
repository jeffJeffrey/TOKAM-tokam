'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Icone } from './Icone';
import { Logo } from './Logo';

interface Props {
  libelles: { accueil: string; cours: string; pilotage: string; voix: string; appli: string; langue: string; theme: string; clair: string; sombre: string; auto: string; plateforme: string; nouvelOnglet: string };
  locale: string;
  locales: readonly string[];
  theme: 'auto' | 'clair' | 'sombre';
  liens: { voix: string; apk: string };
}

export function Entete({ libelles, locale, locales, theme, liens }: Props) {
  const chemin = usePathname() ?? '/';
  const recherche = useSearchParams()?.toString();
  const retour = encodeURIComponent(recherche ? `${chemin}?${recherche}` : chemin);
  const actif = (prefixe: string) => (prefixe === '/' ? chemin === '/' : chemin.startsWith(prefixe)) ? 'page' : undefined;
  const themeSuivant = theme === 'sombre' ? 'clair' : 'sombre';

  return (
    <header className="entete">
      <div className="conteneur entete__ligne">
        <Link href="/" className="marque" aria-label={`TOKAM — ${libelles.accueil}`}>
          <Logo titre={null} />
          <span>
            <span className="marque__nom">TOKAM</span>
            <span className="marque__sous"> · {libelles.plateforme}</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Navigation principale">
          <Link href="/cours" aria-current={actif('/cours')}>{libelles.cours}</Link>
          <Link href="/pilotage" aria-current={actif('/pilotage')}>{libelles.pilotage}</Link>
          <a href={liens.voix} target="_blank" rel="noopener">
            {libelles.voix}<span className="sr-only"> {libelles.nouvelOnglet}</span>
          </a>
          <a href={liens.apk}>{libelles.appli}</a>
        </nav>
        <div className="reglages">
          <span className="sr-only">{libelles.langue}</span>
          {locales.map((l) => (
            <a key={l} className="pastille" href={`/langue/${l}?retour=${retour}`} hrefLang={l} lang={l}
              aria-current={l === locale ? 'true' : undefined} rel="nofollow">
              {l.toUpperCase()}
            </a>
          ))}
          <a className="pastille" href={`/theme/${themeSuivant}?retour=${retour}`} rel="nofollow"
            aria-label={`${libelles.theme} : ${themeSuivant === 'sombre' ? libelles.sombre : libelles.clair}`}>
            <Icone nom={themeSuivant === 'sombre' ? 'lune' : 'soleil'} />
          </a>
        </div>
      </div>
    </header>
  );
}
