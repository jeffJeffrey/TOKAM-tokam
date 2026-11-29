import type { Metadata } from 'next';
import Link from 'next/link';
import { forbidden, notFound } from 'next/navigation';
import { peut } from '@/lib/auth/roles';
import { exigerSession } from '@/lib/auth/serveur';
import { Ecouter } from '@/components/Ecouter';
import { Icone } from '@/components/Icone';
import { NOMS_LANGUES } from '@/components/cours/FichesParent';
import { ModeCours } from '@/components/cours/ModeCours';
import { catalogue, etiquetteModule, LANGUES_AUDIO, numeroDepuisSlug, sourcesAudio, texteOfficiel } from '@/lib/cours';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { LIENS } from '@/lib/liens';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = catalogue().find((x) => x.slug === slug);
  return { title: e ? `${e.titreOfficiel} — parent` : 'Parent' };
}

/**
 * Mode parent : une question = un gros bouton qui fait entendre une voix humaine.
 * Texte >= 20 px, cibles >= 64 px, icone + audio en complement de chaque libelle.
 */
export default async function PageParent({ params }: Props) {
  const { slug } = await params;
  const session = await exigerSession(`/cours/${slug}/parent`);
  if (!peut(session.utilisateur.role, 'seance')) forbidden();
  const { d } = await contexte();
  const c = d.cours;
  const entree = catalogue().find((e) => e.numero === numeroDepuisSlug(slug));
  if (!entree?.module) notFound();
  const m = entree.module;
  const fiches = m.fichesParent ?? [];

  return (
    <div className="conteneur parent">
      <ModeCours slug={slug} actif="parent" d={c} />
      <header className="parent__tete">
        <span className="cours__numero" aria-hidden="true">{etiquetteModule(m.numero)}</span>
        <h1>{entree.titreOfficiel}</h1>
      </header>
      <p className="parent__consigne"><Icone nom="ecouter" taille={32} /> {c.parent.bonjour}</p>

      <ul className="parent__questions">
        {fiches.map((f) => {
          const langues = LANGUES_AUDIO.filter((l) => sourcesAudio(f.id, l).length);
          return (
            <li key={f.id} className="parent__question">
              <p className="parent__intitule">{texteOfficiel(f.question) ?? c.nonDetaille}</p>
              {langues.length ? (
                <div className="parent__boutons">
                  {langues.map((l) => (
                    <Ecouter key={l} grand sources={sourcesAudio(f.id, l)} libelle={NOMS_LANGUES[l] ?? l} sousTitre={c.ecouter} />
                  ))}
                </div>
              ) : (
                <p className="parent__absent">{c.parent.pasEncore}</p>
              )}
            </li>
          );
        })}
      </ul>

      {texteOfficiel(m.devoirMaison) ? (
        <section className="parent__defi" aria-labelledby="defi">
          <h2 id="defi"><Icone nom="etoile" taille={32} /> {c.parent.defi}</h2>
          <p>{m.devoirMaison}</p>
        </section>
      ) : null}

      {m.messagesCles.length ? (
        <section aria-labelledby="retenir">
          <h2 id="retenir" className="parent__h2"><Icone nom="coche" taille={32} /> {c.parent.retenir}</h2>
          <ul className="parent__messages">
            {m.messagesCles.flatMap((x, i) => (texteOfficiel(x) ? [<li key={i}>{x}</li>] : []))}
          </ul>
        </section>
      ) : null}

      <p className="parent__aide">
        <Icone nom="telephone" taille={28} />
        <span>{c.parent.aide} <a href={LIENS.voix}>{d.commun.voix}</a></span>
      </p>
      <p className="citation">{t(c.source, { p: m.pages ? `p. ${m.pages.debut}-${m.pages.fin}` : '—' })}</p>
      <p><Link href={`/cours/${slug}`}>← {c.modes.relais}</Link></p>
    </div>
  );
}
