import Link from 'next/link';
import { contexte } from '@/lib/i18n/serveur';

export default async function Introuvable() {
  const { d } = await contexte();
  const x = d.compte.introuvable;
  return (
    <div className="conteneur message-page">
      <p className="message-page__code" aria-hidden="true">404</p>
      <h1>{x.titre}</h1>
      <p>{x.texte}</p>
      <div className="actions">
        <Link className="bouton bouton--plein" href="/">{x.accueil}</Link>
        <Link className="bouton bouton--contour" href="/cours">{x.cours}</Link>
      </div>
    </div>
  );
}
