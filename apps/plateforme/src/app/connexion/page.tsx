import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { decouvrir, seConnecter } from '@/app/actions';
import { Avis, Formulaire } from '@/components/compte/Formulaires';
import { Logo } from '@/components/Logo';
import { retourSur, sessionCourante } from '@/lib/auth/serveur';
import { contexte } from '@/lib/i18n/serveur';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.connexion.titre, robots: { index: false } };
}

export default async function PageConnexion({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const retour = retourSur(sp.retour);
  if (await sessionCourante()) redirect(retour);
  const { d } = await contexte();
  const c = d.compte.connexion;

  return (
    <div className="conteneur connexion">
      <div>
        <section className="carte connexion__carte apparait" aria-labelledby="titre-connexion">
          <header>
            <Logo titre={null} />
            <h1 id="titre-connexion">{c.titre}</h1>
            <p>{c.intro}</p>
          </header>
          {sp.deconnecte ? <Avis ton="info">{c.deconnecte}</Avis> : null}
          {sp.erreur === 'limite' ? <Avis ton="erreur">{c.erreurs.limite}</Avis> : null}
          <Formulaire action={seConnecter} erreurs={c.erreurs} libelle={c.valider} enCours={c.enCours} classeBouton="bouton bouton--plein bouton--large" reinitialiser={false}>
            <input type="hidden" name="retour" value={retour} />
            <div className="champ">
              <label htmlFor="identifiant">{c.identifiant}</label>
              <input id="identifiant" name="identifiant" type="text" inputMode="email" autoComplete="username" required autoCapitalize="none" spellCheck={false} maxLength={200} />
            </div>
            <div className="champ">
              <label htmlFor="motDePasse">{c.motDePasse}</label>
              <input id="motDePasse" name="motDePasse" type="password" autoComplete="current-password" required maxLength={200} />
            </div>
          </Formulaire>
          <div className="connexion__liens">
            <Link href="/mot-de-passe-oublie">{c.oublie}</Link>
          </div>
          <hr className="connexion__separateur" />
          <form action={decouvrir} className="decouvrir">
            <button type="submit" className="bouton--discret">{c.decouvrir}</button>
            <small>{c.decouvrirAide}</small>
          </form>
        </section>
        <p className="concours">
          <span className="concours__logos">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/partenaires/unicef.svg" alt="UNICEF" height={28} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/partenaires/minproff.webp" alt="MINPROFF" height={28} />
          </span>
          <span>{c.concours}</span>
        </p>
      </div>
    </div>
  );
}
