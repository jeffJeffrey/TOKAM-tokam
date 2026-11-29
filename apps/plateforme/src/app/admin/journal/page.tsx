import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { lireJournal } from '@/lib/auth/audit';
import { exigerPermission } from '@/lib/auth/serveur';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { OngletsAdmin } from '../Onglets';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.journal.titre, robots: { index: false } };
}

export default async function PageJournal() {
  const c = await exigerPermission('journal', '/admin/journal');
  if (!c) forbidden();
  const { d, f } = await contexte();
  const x = d.compte.journal;
  const entrees = await lireJournal(c.espace.id);
  return (
    <div className="conteneur page">
      <header className="page__tete">
        <h1>{d.compte.nav.admin}</h1>
        <p>{t(x.intro, { e: c.espace.nom })}</p>
      </header>
      <OngletsAdmin actif="journal" libelles={d.compte.nav} />
      <section className="panneau" aria-labelledby="journal">
        <h2 id="journal">{x.titre}</h2>
        {entrees.length ? (
          <div className="defile">
            <table className="tableau tableau--cartes">
              <thead><tr><th>{x.colonnes.le}</th><th>{x.colonnes.action}</th><th>{x.colonnes.acteur}</th><th>{x.colonnes.cible}</th><th>{x.colonnes.details}</th></tr></thead>
              <tbody>
                {entrees.map((e, i) => (
                  <tr key={`${e.le}-${i}`}>
                    <td className="chiffre">{f.dateHeure(e.le)}</td>
                    <td data-libelle={x.colonnes.action}>{x.actions[e.action] ?? e.action}</td>
                    <td data-libelle={x.colonnes.acteur}>{e.acteur}</td>
                    <td data-libelle={x.colonnes.cible}>{e.cible ?? '—'}</td>
                    <td data-libelle={x.colonnes.details}>{e.details ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>{x.vide}</p>}
      </section>
    </div>
  );
}
