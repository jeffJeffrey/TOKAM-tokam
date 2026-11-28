import type { Module } from '@tokam/core';
import { Ecouter } from '@/components/Ecouter';
import { LANGUES_AUDIO, sourcesAudio, texteOfficiel } from '@/lib/cours';
import { t, type Dictionnaire } from '@/lib/i18n';

export const NOMS_LANGUES: Record<string, string> = { ybb: 'Yemba', fr: 'Français', pcm: 'Pidgin', en: 'English' };

/** Questions des parents et reponses du guide, avec les voix humaines quand elles existent. */
export function FichesParent({ module, d, pages }: { module: Module; d: Dictionnaire['cours']; pages: string | null }) {
  const fiches = module.fichesParent ?? [];
  if (!fiches.length) return null;
  return (
    <section className="panneau" aria-labelledby="fiches">
      <h2 id="fiches">{d.fiches}</h2>
      <p className="panneau__note">{d.fichesAide}</p>
      <ul className="fiches">
        {fiches.map((f) => {
          const reponse = texteOfficiel(f.reponse);
          const langues = LANGUES_AUDIO.filter((l) => sourcesAudio(f.id, l).length);
          return (
            <li key={f.id} className="fiche">
              <h3>{texteOfficiel(f.question) ?? d.nonDetaille}</h3>
              {reponse ? <p>{reponse}</p> : null}
              <div className="fiche__audios">
                {langues.map((l) => (
                  <Ecouter key={l} sources={sourcesAudio(f.id, l)} libelle={t(d.ecouterEn, { l: NOMS_LANGUES[l] ?? l })} />
                ))}
                {!langues.length ? <span className="puce">{d.aEnregistrer}</span> : null}
              </div>
              <p className="fiche__source">
                {t(d.source, { p: `p. ${f.sourcePages.join(', ')}, ${t(d.sourceSequence, { n: f.sequenceOrdre })}` })}
                {langues.length ? ` · ${d.voixHumaine}` : ''}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
