import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icone } from '@/components/Icone';
import { FichesParent } from '@/components/cours/FichesParent';
import { Frise } from '@/components/cours/Frise';
import { ModeCours } from '@/components/cours/ModeCours';
import { catalogue, dureeSequences, etiquetteModule, minutages, numeroDepuisSlug, pagesModule, texteOfficiel } from '@/lib/cours';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { peut } from '@/lib/auth/roles';
import { sessionCourante } from '@/lib/auth/serveur';

interface Props { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return catalogue().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = catalogue().find((x) => x.slug === slug);
  return { title: e ? `${etiquetteModule(e.numero)} — ${e.titreOfficiel}` : 'Module' };
}

export default async function PageModule({ params }: Props) {
  const { slug } = await params;
  const { d, locale } = await contexte();
  const session = await sessionCourante();
  const outils = !!session && peut(session.utilisateur.role, 'seance');
  const c = d.cours;
  const entrees = catalogue();
  const numero = numeroDepuisSlug(slug);
  const index = entrees.findIndex((e) => e.numero === numero);
  const entree = entrees[index];
  if (!entree) notFound();
  const m = entree.module;
  const precedent = entrees[index - 1];
  const suivant = entrees[index + 1];
  const pages = pagesModule(m);
  const libelleModule = entree.numero === 11 ? c.moduleFin : `${c.module} ${etiquetteModule(entree.numero)}`;

  return (
    <div className="conteneur cours">
      <nav aria-label="Fil d’Ariane" style={{ marginTop: 24 }}>
        <ol className="fil">
          <li><Link href="/cours">{c.titre}</Link></li>
          <li><span aria-current="page">{libelleModule}</span></li>
        </ol>
      </nav>
      <header className="cours__tete">
        <span className="cours__numero" aria-hidden="true">{etiquetteModule(entree.numero)}</span>
        <div>
          <p className="surtitre">{libelleModule}{m ? ` · ${m.dureeTotaleMinutes} ${d.commun.min}` : ''}{pages ? ` · ${pages}` : ''}</p>
          <h1>{entree.titreOfficiel}</h1>
          {locale !== 'fr' ? <p className="cours__langue">{c.sousTitre.split('. ').at(-1)}</p> : null}
        </div>
      </header>

      {!m ? (
        <div className="panneau"><p><span className="puce puce--attention">{c.enIntegration}</span> {c.enIntegrationAide}</p></div>
      ) : (
        <>
          {outils ? <ModeCours slug={slug} actif="relais" d={c} /> : (
            <p className="avis avis--info" style={{ marginBottom: 20 }}>
              <span>{d.compte.cours.public} <Link href={`/connexion?retour=/cours/${slug}`}>{d.compte.cours.seConnecter}</Link></span>
            </p>
          )}
          <div className="cours__grille">
            <div className="cours__principal">
              <section className="panneau" aria-labelledby="deroule">
                <h2 id="deroule">{c.deroule}</h2>
                <p className="panneau__note">{t(c.derouleAide, { t: m.dureeTotaleMinutes, s: dureeSequences(m) })}</p>
                <Frise module={m} d={c} />
                <ol className="sequences">
                  {minutages(m).map(({ sequence: s, debut, duree }) => {
                    const script = texteOfficiel(s.scriptAnimation);
                    return (
                      <li key={s.ordre} id={`sequence-${s.ordre}`}>
                        <details className="sequence" open={s.ordre === 2}>
                          <summary>
                            <span className={`sequence__type type-${s.type}`}>{c.types[s.type]}</span>
                            <span className="sequence__titre">{s.titre}</span>
                            <span className="sequence__duree chiffre">{duree ? `${duree} ${d.commun.min}` : '—'}<small>{t(c.minuteDebut, { m: debut })}</small></span>
                          </summary>
                          <div className="sequence__corps">
                            <p className="sequence__resp"><Icone nom="personnes" taille={16} /> {c.responsables[s.responsable]}</p>
                            <h3>{c.script}</h3>
                            {script ? (
                              script.split(/\n\n+/).map((para, i) => <p key={i} className="script">{para}</p>)
                            ) : (
                              <p className="script script--absent">{c.nonDetaille}</p>
                            )}
                            {texteOfficiel(s.notes) ? <p className="sequence__note"><strong>{c.notes} :</strong> {s.notes}</p> : null}
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ol>
              </section>
              <FichesParent module={m} d={c} pages={pages} />
            </div>

            <aside className="cours__cote">
              <section className="panneau" aria-labelledby="objectifs">
                <h2 id="objectifs"><Icone nom="cible" /> {c.objectifs}</h2>
                <ul className="liste">{m.objectifs.map((o, i) => <li key={i}>{texteOfficiel(o) ?? c.nonDetaille}</li>)}</ul>
              </section>
              {m.messagesCles.length ? (
                <section className="panneau panneau--accent" aria-labelledby="messages">
                  <h2 id="messages"><Icone nom="etoile" /> {c.messagesCles}</h2>
                  <ul className="liste">{m.messagesCles.map((o, i) => <li key={i}>{texteOfficiel(o) ?? c.nonDetaille}</li>)}</ul>
                  {texteOfficiel(m.slogan) ? <p className="slogan">« {m.slogan} »</p> : null}
                </section>
              ) : null}
              {m.materiel?.length ? (
                <section className="panneau" aria-labelledby="materiel">
                  <h2 id="materiel"><Icone nom="outils" /> {c.materiel}</h2>
                  <ul className="liste">{m.materiel.map((o, i) => <li key={i}>{texteOfficiel(o) ?? c.nonDetaille}</li>)}</ul>
                </section>
              ) : null}
              <section className="panneau" aria-labelledby="devoir">
                <h2 id="devoir"><Icone nom="maison" /> {c.devoir}</h2>
                <p>{texteOfficiel(m.devoirMaison) ?? c.nonDetaille}</p>
              </section>
              {m.questionsEvaluation?.length ? (
                <section className="panneau" aria-labelledby="evaluation">
                  <h2 id="evaluation"><Icone nom="question" /> {c.evaluation}</h2>
                  <ol className="liste">
                    {m.questionsEvaluation.map((q, i) => (
                      <li key={i}>
                        {texteOfficiel(q.question) ?? c.nonDetaille}
                        {outils && q.reponsesAttendues?.length ? <><br /><small>{c.reponsesAttendues} : {q.reponsesAttendues.map((r) => texteOfficiel(r) ?? c.nonDetaille).join(' ; ')}</small></> : null}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
              {outils ? <section className="panneau" aria-labelledby="checklist">
                <h2 id="checklist"><Icone nom="coche" /> {c.checklist}</h2>
                <ul className="cases">
                  {c.checklistItems.map((x, i) => (
                    <li key={i}><label><input type="checkbox" /> <span>{x}</span></label></li>
                  ))}
                </ul>
              </section> : null}
              {pages ? <p className="citation">{t(c.source, { p: pages })}</p> : null}
            </aside>
          </div>
        </>
      )}

      <nav className="cours__nav" aria-label={c.retour}>
        {precedent ? <Link className="bouton bouton--contour" href={`/cours/${precedent.slug}`}>← {c.precedent}</Link> : <span />}
        <Link className="bouton bouton--contour" href="/cours">{c.retour}</Link>
        {suivant ? <Link className="bouton bouton--contour" href={`/cours/${suivant.slug}`}>{c.suivant} →</Link> : <span />}
      </nav>
    </div>
  );
}
