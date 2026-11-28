import { Colonnes, Halteres, TableDonnees } from '@/components/graphes';
import { t } from '@/lib/i18n';
import { libelleModule, type PropsSection } from './types';

export function Qualite({ tb, d, f }: PropsSection) {
  const modules = tb.modules.filter((m) => m.seances > 0);
  const enquete = tb.enquete;
  return (
    <>
      <section className="section" aria-labelledby="qualite">
        <div className="section__tete">
          <h2 id="qualite">{d.sections.qualite}</h2>
          <p>{d.sections.qualiteAide}</p>
        </div>
        <div className="grille-2">
          <div className="panneau">
            <h3>{d.colonnes.fidelite}</h3>
            <Colonnes
              seuil={0.8}
              seuilLibelle={d.fideliteSeuil}
              colonnes={modules.map((m) => ({
                cle: String(m.module),
                libelle: libelleModule(m.module),
                valeur: m.fidelite,
                texte: f.p(m.fidelite),
                infobulle: `${libelleModule(m.module, false)} : ${d.colonnes.fidelite.toLowerCase()} ${f.p(m.fidelite)}, ${f.n(m.duree)} min`,
                ton: (m.fidelite ?? 0) < 0.88 ? 's2' : 's1',
              }))}
            />
          </div>
          <div className="panneau">
            <h3>{d.colonnes.score}</h3>
            <Colonnes
              colonnes={modules.map((m) => ({
                cle: String(m.module),
                libelle: libelleModule(m.module),
                valeur: m.score,
                texte: f.p(m.score),
                infobulle: `${libelleModule(m.module, false)} : ${f.p(m.score)}`,
                ton: 's3',
              }))}
            />
            <TableDonnees
              titre={d.sections.qualite}
              entetes={[d.colonnes.module, d.colonnes.seances, d.colonnes.fidelite, d.colonnes.score]}
              lignes={modules.map((m) => [libelleModule(m.module, false), f.n(m.seances), f.p(m.fidelite), f.p(m.score)])}
            />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="acquis">
        <div className="section__tete">
          <h2 id="acquis">{d.sections.acquis}</h2>
          <p>{d.sections.acquisAide}</p>
        </div>
        <div className="panneau">
          {enquete ? (
            <>
              <p className="panneau__note">{t(d.enquete.echantillon, { n: f.n(enquete.echantillon) })}</p>
              <Halteres
                legendes={{ avant: d.colonnes.avant, apres: d.colonnes.apres }}
                lignes={enquete.items.map((i) => {
                  const ecart = Math.round((i.apres - i.avant) * 100);
                  const bon = i.baisseSouhaitee ? ecart < 0 : ecart > 0;
                  return {
                    cle: i.cle,
                    libelle: (d.enquete.items as Record<string, string>)[i.cle] ?? i.cle,
                    sens: i.baisseSouhaitee ? d.enquete.baisse : d.enquete.hausse,
                    avant: i.avant,
                    apres: i.apres,
                    bon,
                    texte: `${f.p(i.avant)} → ${f.p(i.apres)} (${ecart > 0 ? '+' : ''}${ecart} pts)`,
                  };
                })}
              />
            </>
          ) : (
            <p className="panneau__note">{d.enquete.indisponible}</p>
          )}
        </div>
      </section>
    </>
  );
}
