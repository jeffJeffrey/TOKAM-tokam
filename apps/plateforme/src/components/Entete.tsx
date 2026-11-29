'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { choisirEspace, seDeconnecter } from '@/app/actions';
import { Icone } from './Icone';
import { Logo } from './Logo';

export interface ResumeSession {
  nom: string;
  role: string;
  espace: { id: string; nom: string; demonstration: boolean };
  espaces: { id: string; nom: string; demonstration: boolean }[];
  lectureSeule: boolean;
  appareils: boolean;
  admin: boolean;
}

interface Props {
  libelles: {
    accueil: string; cours: string; pilotage: string; voix: string; appli: string; langue: string; theme: string; clair: string; sombre: string; auto: string; plateforme: string; nouvelOnglet: string;
    appareils: string; admin: string; compte: string; connexion: string; deconnexion: string; espace: string; demonstration: string; changer: string; lectureSeule: string;
  };
  locale: string;
  locales: readonly string[];
  theme: 'auto' | 'clair' | 'sombre';
  liens: { voix: string; apk: string };
  session: ResumeSession | null;
}

export function Entete({ libelles, locale, locales, theme, liens, session }: Props) {
  const chemin = usePathname() ?? '/';
  const recherche = useSearchParams()?.toString();
  const ici = recherche ? `${chemin}?${recherche}` : chemin;
  const retour = encodeURIComponent(ici);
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
          {session ? <Link href="/pilotage" aria-current={actif('/pilotage')}>{libelles.pilotage}</Link> : null}
          {session?.appareils ? <Link href="/appareils" aria-current={actif('/appareils')}>{libelles.appareils}</Link> : null}
          {session?.admin ? <Link href="/admin/utilisateurs" aria-current={actif('/admin')}>{libelles.admin}</Link> : null}
          <a href={liens.voix} target="_blank" rel="noopener">
            {libelles.voix}<span className="sr-only"> {libelles.nouvelOnglet}</span>
          </a>
          {!session ? <a href={liens.apk}>{libelles.appli}</a> : null}
        </nav>
        <div className="reglages">
          {session ? (
            <details className="menu">
              <summary className="pastille pastille--large" aria-label={`${libelles.espace} : ${session.espace.nom}`}>
                <span>{session.espace.nom}</span>
                {session.espace.demonstration ? <span className="badge-demo">{libelles.demonstration}</span> : null}
              </summary>
              <div className="menu__panneau">
                <p className="menu__titre">{libelles.changer}</p>
                {session.espaces.map((e) => (
                  <form key={e.id} action={choisirEspace}>
                    <input type="hidden" name="espace" value={e.id} />
                    <input type="hidden" name="retour" value={chemin === '/pilotage' ? '/pilotage' : ici} />
                    <button type="submit" className="menu__item" aria-current={e.id === session.espace.id ? 'true' : undefined}>
                      <span>{e.nom}</span>
                      {e.demonstration ? <span className="badge-demo">{libelles.demonstration}</span> : null}
                      {e.id === session.espace.id ? <Icone nom="coche" taille={18} /> : null}
                    </button>
                  </form>
                ))}
              </div>
            </details>
          ) : null}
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
          {session ? (
            <details className="menu menu--droite">
              <summary className="pastille avatar" aria-label={`${session.nom} — ${session.role}`}>
                {session.nom.trim().charAt(0).toUpperCase()}
              </summary>
              <div className="menu__panneau">
                <p className="menu__nom">{session.nom}</p>
                <p className="menu__role">{session.role}{session.lectureSeule ? ` · ${libelles.lectureSeule}` : ''}</p>
                {!session.lectureSeule ? <Link className="menu__item" href="/compte">{libelles.compte}</Link> : null}
                <form action={seDeconnecter}>
                  <button type="submit" className="menu__item">{libelles.deconnexion}</button>
                </form>
              </div>
            </details>
          ) : chemin.startsWith('/connexion') ? null : (
            <Link className="bouton bouton--plein bouton--petit" href={`/connexion?retour=${retour}`}>{libelles.connexion}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
