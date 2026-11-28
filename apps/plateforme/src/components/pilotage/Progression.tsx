import { Colonnes, Courbe, Entonnoir, TableDonnees } from '@/components/graphes';
import { libelleModule, type PropsSection } from './types';

export function Progression({ tb, d, f }: PropsSection) {
  const semaines = tb.semaines;
  const assiduites = semaines.flatMap((s) => (s.assiduite === null ? [] : [s.assiduite]));
  const minY = assiduites.length ? Math.max(0, Math.floor((Math.min(...assiduites) - 0.08) * 10) / 10) : 0;
  const demoVisible = tb.p.source !== 'recues';
  const maxSeances = Math.max(1, ...semaines.map((s) => s.seances));

  return (
    <>
      <section className="section" aria-labelledby="progression">
        <div className="section__tete">
          <h2 id="progression">{d.sections.progression}</h2>
          <p>{d.sections.progressionAide}</p>
        </div>
        <div className="grille-2">
          <div className="panneau">
            <h3>{d.sections.entonnoir}</h3>
            <Entonnoir
              etapes={tb.entonnoir.map((e) => ({ cle: e.cle, libelle: d.entonnoir[e.cle], valeur: e.valeur, texte: f.n(e.valeur), part: f.p(e.part) }))}
            />
            <TableDonnees titre={d.sections.entonnoir} entetes={['', d.colonnes.valeur, d.colonnes.part]}
              lignes={tb.entonnoir.map((e) => [d.entonnoir[e.cle], f.n(e.valeur), f.p(e.part)])} />
          </div>
          <div className="panneau">
            <h3>{d.sections.completion}</h3>
            <p className="panneau__note">{d.sections.completionAide}</p>
            <Colonnes
              colonnes={tb.modules.map((m) => ({
                cle: String(m.module),
                libelle: libelleModule(m.module),
                valeur: m.completion,
                texte: f.p(m.completion),
                infobulle: `${libelleModule(m.module, false)} : ${f.p(m.completion)} · ${f.n(m.presents)} / ${f.n(tb.synthese.parentsInscrits)} · ${f.n(m.seances)} ${d.colonnes.seances.toLowerCase()}`,
                ton: m.module === 11 ? 's2' : 's1',
              }))}
            />
            <TableDonnees titre={d.sections.completion} entetes={[d.colonnes.module, d.colonnes.seances, d.colonnes.atteints, d.colonnes.part]}
              lignes={tb.modules.map((m) => [libelleModule(m.module, false), f.n(m.seances), f.n(m.presents), f.p(m.completion)])} />
          </div>
        </div>
      </section>

      {semaines.length > 1 ? (
        <section className="section" aria-labelledby="temps">
          <div className="section__tete">
            <h2 id="temps">{d.sections.temps}</h2>
            {demoVisible ? <p>{d.sections.tempsAide}</p> : null}
          </div>
          <div className="grille-2-1">
            <div className="panneau">
              <h3>{d.sections.assiduiteSemaine}</h3>
              <Courbe
                min={minY}
                max={1}
                format={(y) => f.p(y)}
                libelleX={(x) => `S${x}`}
                bandes={demoVisible ? [
                  { de: 5, a: 7, libelle: d.sections.creux, ton: 'alerte' },
                  { de: 8, a: 8, libelle: d.sections.relance, ton: 'ok' },
                ] : []}
                points={semaines.map((s) => ({
                  x: s.semaine,
                  y: s.assiduite,
                  infobulle: `${d.colonnes.semaine} ${s.semaine} : ${f.p1(s.assiduite)} · ${f.n(s.seances)} ${d.colonnes.seances.toLowerCase()}`,
                }))}
              />
            </div>
            <div className="panneau">
              <h3>{d.sections.seancesSemaine}</h3>
              <Colonnes
                max={maxSeances}
                hauteur={170}
                colonnes={semaines.map((s) => ({
                  cle: String(s.semaine),
                  libelle: `S${s.semaine}`,
                  valeur: s.seances,
                  texte: f.n(s.seances),
                  infobulle: `${d.colonnes.semaine} ${s.semaine} : ${f.n(s.seances)} ${d.colonnes.seances.toLowerCase()}, ${f.n(s.presences)} présences`,
                  ton: 's3',
                }))}
              />
              <TableDonnees titre={d.sections.temps} entetes={[d.colonnes.semaine, d.colonnes.seances, d.colonnes.assiduite]}
                lignes={semaines.map((s) => [`S${s.semaine}`, f.n(s.seances), f.p1(s.assiduite)])} />
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
