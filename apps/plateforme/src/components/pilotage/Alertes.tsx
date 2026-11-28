import { BarresH } from '@/components/graphes';
import { t } from '@/lib/i18n';
import { libelleLieu } from '@/lib/territoire';
import type { PropsSection } from './types';

export function Alertes({ tb, d, f }: PropsSection) {
  const a = tb.alertes;
  const da = d.alertes;
  return (
    <section className="section" aria-labelledby="alertes">
      <div className="section__tete">
        <h2 id="alertes">{d.sections.alertes}</h2>
        <p>{d.sections.alertesAide}</p>
      </div>
      <div className="mini-stats" style={{ marginBottom: 16 }}>
        <div className="mini-stat mini-stat--alerte">
          <strong className="chiffre">{f.n(a.total)}</strong>
          <span>{da.total} · {da.danger} : {f.n(a.dangerImmediat)}</span>
        </div>
        <div className="mini-stat">
          <strong className="chiffre">{a.delaiMedianHeures === null ? '—' : t(da.heures, { h: f.n(a.delaiMedianHeures) })}</strong>
          <span>{da.delai}{a.delaiMedianDangerHeures !== null ? ` · ${t(da.delaiDanger, { h: f.n(a.delaiMedianDangerHeures) })}` : ''}</span>
        </div>
        <div className="mini-stat">
          <strong className="chiffre">{f.p(a.partSous24h)}</strong>
          <span>{da.sous24}</span>
        </div>
        <div className="mini-stat">
          <strong className="chiffre">{f.n(a.enAttente)}</strong>
          <span>{da.attente}</span>
        </div>
      </div>
      {a.total ? (
        <div className="grille-3">
          <div className="panneau">
            <h3>{d.colonnes.statut}</h3>
            <BarresH
              max={a.total}
              barres={a.parStatut.map((s) => ({
                cle: s.cle, libelle: (da.statuts as Record<string, string>)[s.cle] ?? s.cle, valeur: s.valeur,
                texte: f.n(s.valeur), ton: s.cle === 'transmise' ? 'alerte' : s.cle === 'close' ? 'ok' : 'attention',
              }))}
            />
          </div>
          <div className="panneau">
            <h3>{da.destinataire}</h3>
            <BarresH
              max={a.total}
              barres={a.parDestinataire.map((s) => ({
                cle: s.cle, libelle: (da.destinataires as Record<string, string>)[s.cle] ?? s.cle, valeur: s.valeur, texte: f.n(s.valeur), ton: 's1',
              }))}
            />
          </div>
          <div className="panneau">
            <h3>{da.parCommune}</h3>
            <BarresH
              max={a.total}
              barres={a.parCommune.map((s) => ({
                cle: s.cle, libelle: libelleLieu(s.cle), valeur: s.valeur ?? 0,
                texte: s.valeur === null ? da.masque : f.n(s.valeur), ton: 'neutre',
              }))}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
