import type { Metadata } from 'next';
import { Avis } from '@/components/compte/Formulaires';
import { FormMotDePasse } from '@/components/compte/FormsGestion';
import { exigerSession } from '@/lib/auth/serveur';
import { contexte } from '@/lib/i18n/serveur';
import { libellePortee } from '@/lib/auth/libelles';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.compte.titre, robots: { index: false } };
}

export default async function PageCompte() {
  const c = await exigerSession('/compte');
  const { d, f } = await contexte();
  const x = d.compte.compte;
  const u = c.utilisateur;
  return (
    <div className="conteneur page">
      <header className="page__tete">
        <h1>{x.titre}</h1>
        <p>{u.nom} · {u.email}</p>
      </header>
      <div className="colonnes-gestion">
        <section className="panneau" aria-labelledby="infos">
          <h2 id="infos" className="sr-only">{x.titre}</h2>
          <dl className="definitions">
            <div><dt>{x.role}</dt><dd>{d.compte.roles[u.role]}</dd></div>
            <div><dt>{x.perimetre}</dt><dd>{libellePortee(c.portee, x.national)}</dd></div>
            <div><dt>{x.espaces}</dt><dd>{c.espaces.map((e) => e.nom).join(', ')}</dd></div>
            <div><dt>{x.derniere}</dt><dd>{u.derniereConnexion ? f.dateHeure(u.derniereConnexion) : '—'}</dd></div>
          </dl>
        </section>
        <section className="panneau" aria-labelledby="mdp">
          <h2 id="mdp">{x.changerMdp}</h2>
          {u.protege || c.lectureSeule ? <Avis ton="info">{x.protege}</Avis> : <FormMotDePasse d={d.compte} />}
        </section>
      </div>
    </div>
  );
}
