import { BarresH, TableDonnees, type Ton } from '@/components/graphes';
import { t } from '@/lib/i18n';
import type { PropsSection } from './types';

/** Couleur stable par modalite de langue (l'entite garde sa couleur, quel que soit le rang). */
const TON_LANGUE: Record<string, Ton> = { ybb: 's1', fr: 's2', pcm: 's3', en: 's4' };

export function Equite({ tb, d, f }: PropsSection) {
  const global = tb.synthese.tauxCertification;
  return (
    <section className="section" aria-labelledby="equite">
      <div className="section__tete">
        <h2 id="equite">{d.sections.equite}</h2>
        <p>{d.sections.equiteAide}</p>
      </div>
      <div className="grille-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))' }}>
        {tb.desagregation.map(({ dimension, lignes }) => (
          <div className="panneau" key={dimension}>
            <h3>{d.dimensions[dimension]}</h3>
            <BarresH
              max={1}
              legende={`${d.dimensions[dimension]} — ${d.certificatsLegende}`}
              barres={lignes.map((l) => {
                const libelle = (d.modalites as Record<string, string>)[l.modalite] ?? l.modalite;
                const ecart = global !== null && l.tauxCertification !== null ? l.tauxCertification - global : 0;
                return {
                  cle: l.modalite,
                  libelle,
                  sous: `${f.n(l.inscrits)} · ${f.p(l.part)}`,
                  valeur: l.tauxCertification ?? 0,
                  texte: f.p(l.tauxCertification),
                  ton: dimension === 'langue' ? TON_LANGUE[l.modalite] ?? 's1' : ecart < -0.05 ? 'attention' : 's1',
                };
              })}
            />
            <TableDonnees
              titre={d.dimensions[dimension]}
              entetes={['', d.colonnes.inscrits, d.colonnes.part, d.colonnes.atteints, d.colonnes.certificats, d.certificatsLegende]}
              lignes={lignes.map((l) => [
                (d.modalites as Record<string, string>)[l.modalite] ?? l.modalite,
                f.n(l.inscrits), f.p(l.part), f.n(l.atteints), f.n(l.certifies), f.p(l.tauxCertification),
              ])}
            />
          </div>
        ))}
      </div>
      <p className="panneau__note" style={{ marginTop: 10 }}>
        {t(d.equiteNote, { m: f.p(global) })}
      </p>
    </section>
  );
}
