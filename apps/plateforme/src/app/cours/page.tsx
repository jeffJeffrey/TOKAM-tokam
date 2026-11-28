import type { Metadata } from 'next';
import Link from 'next/link';
import { Icone } from '@/components/Icone';
import { catalogue, etiquetteModule, minutages, moduleAAudio, pagesModule } from '@/lib/cours';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.cours.titre, description: d.cours.sousTitre };
}

export default async function PageCours() {
  const { d } = await contexte();
  const c = d.cours;
  const entrees = catalogue();
  const integres = entrees.filter((e) => e.module).length;

  return (
    <div className="conteneur">
      <header className="tete-page" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <p className="surtitre">{t(c.disponibles, { n: integres, t: entrees.length })}</p>
          <h1>{c.titre}</h1>
          <p>{c.sousTitre}</p>
        </div>
      </header>
      <ol className="modules">
        {entrees.map((e, i) => {
          const m = e.module;
          const total = m ? m.dureeTotaleMinutes : null;
          return (
            <li key={e.slug} className="apparait" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <article className={m ? 'module-carte' : 'module-carte module-carte--attente'}>
                <div className="module-carte__tete">
                  <span className="module-carte__numero" aria-hidden="true">{etiquetteModule(e.numero)}</span>
                  <span className="module-carte__meta">
                    {e.numero === 11 ? c.moduleFin : `${c.module} ${etiquetteModule(e.numero)}`}
                    {m ? ` · ${total} ${d.commun.min}` : ''}
                    {pagesModule(m) ? ` · ${pagesModule(m)}` : ''}
                  </span>
                </div>
                <h2 className="module-carte__titre">
                  {m ? <Link href={`/cours/${e.slug}`}>{e.titreOfficiel}</Link> : e.titreOfficiel}
                </h2>
                {m ? (
                  <>
                    <div className="frise frise--mini" aria-hidden="true">
                      {minutages(m).map(({ sequence, duree }) => (
                        <span key={sequence.ordre} className={`frise__bloc type-${sequence.type}`} style={{ flexGrow: Math.max(duree, 3) }} />
                      ))}
                    </div>
                    <div className="module-carte__pied">
                      <span className="puce">{t(c.sequences, { n: m.sequences.length })}</span>
                      {moduleAAudio(m) ? <span className="puce puce--ok"><Icone nom="ecouter" taille={14} /> {c.avecVoix}</span> : null}
                      <span className="module-carte__fleche" aria-hidden="true"><Icone nom="fleche" taille={20} /></span>
                    </div>
                  </>
                ) : (
                  <p className="module-carte__attente"><span className="puce puce--attention">{c.enIntegration}</span> {c.enIntegrationAide}</p>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
