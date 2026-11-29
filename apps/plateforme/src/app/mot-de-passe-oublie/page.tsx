import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { contexte } from '@/lib/i18n/serveur';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.oublie.titre, robots: { index: false } };
}

export default async function PageOublie() {
  const { d } = await contexte();
  const o = d.compte.oublie;
  return (
    <div className="conteneur connexion">
      <section className="carte connexion__carte" aria-labelledby="titre-oublie">
        <header>
          <Logo titre={null} />
          <h1 id="titre-oublie">{o.titre}</h1>
        </header>
        <p>{o.texte}</p>
        <p>{o.relais}</p>
        <Link className="bouton bouton--contour" href="/connexion">← {o.retour}</Link>
      </section>
    </div>
  );
}
