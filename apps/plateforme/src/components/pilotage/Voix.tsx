import { BarresH, Colonnes, type Ton } from '@/components/graphes';
import { t, type Locale } from '@/lib/i18n';
import { themeVoix } from '@/lib/voix';
import type { PropsSection } from './types';

const TON_LANGUE: Record<string, Ton> = { ybb: 's1', fr: 's2', pcm: 's3', en: 's4' };

export function Voix({ tb, d, f, locale }: PropsSection & { locale: Locale }) {
  const v = tb.voix;
  if (!v.total) return null;
  const titre = (id: string) => {
    const th = themeVoix(id);
    return th ? (locale === 'en' ? th.titre.en : th.titre.fr) : id === 'non_classe' ? d.voix.nonClasse : id;
  };
  const maxTheme = Math.max(1, ...v.themes.map((x) => x.valeur));
  const maxBesoin = Math.max(1, ...v.besoins.map((x) => x.valeur));
  const canaux = v.parCanal.map((c) => `${(d.voix.canaux as Record<string, string>)[c.cle] ?? c.cle} ${f.p(c.valeur / v.total)}`).join(' · ');

  return (
    <section className="section" aria-labelledby="voix">
      <div className="section__tete">
        <h2 id="voix">{d.sections.voix}</h2>
        <p>{d.sections.voixAide}</p>
      </div>
      <div className="mini-stats" style={{ marginBottom: 16 }}>
        <div className="mini-stat"><strong className="chiffre">{f.n(v.total)}</strong><span>{d.voix.appels} · {canaux}</span></div>
        <div className="mini-stat"><strong className="chiffre">{f.p(v.tauxJeNeSaisPas)}</strong><span>{d.voix.jeNeSaisPas} — {d.voix.jeNeSaisPasAide}</span></div>
        <div className="mini-stat mini-stat--alerte"><strong className="chiffre">{f.n(v.alertes)}</strong><span>{d.voix.alertesVoix}</span></div>
      </div>
      <div className="grille-3">
        <div className="panneau">
          <h3>{d.voix.parLangue}</h3>
          <BarresH
            legende={d.voix.parLangue}
            max={Math.max(1, ...v.parLangue.map((x) => x.valeur))}
            barres={v.parLangue.map((x) => ({
              cle: x.cle,
              libelle: (d.modalites as Record<string, string>)[x.cle] ?? x.cle,
              valeur: x.valeur,
              texte: f.p(x.valeur / v.total),
              sous: f.n(x.valeur),
              ton: TON_LANGUE[x.cle] ?? 's1',
            }))}
          />
          {v.parSemaineInconnu.length > 1 ? (
            <>
              <h3 style={{ marginTop: 8 }}>{d.voix.jeNeSaisPas}</h3>
              <Colonnes
                hauteur={90}
                max={Math.max(0.3, ...v.parSemaineInconnu.map((x) => x.taux ?? 0))}
                colonnes={v.parSemaineInconnu.map((x) => ({
                  cle: String(x.semaine), libelle: `S${x.semaine}`, valeur: x.taux, texte: '', ton: 's2',
                  infobulle: `S${x.semaine} : ${f.p(x.taux)}`,
                }))}
              />
            </>
          ) : null}
        </div>
        <div className="panneau">
          <h3>{d.voix.themes}</h3>
          <BarresH
            legende={d.voix.themes}
            max={maxTheme}
            barres={v.themes.slice(0, 6).map((x) => ({
              cle: x.cle, libelle: titre(x.cle), valeur: x.valeur, texte: f.n(x.valeur),
              sous: themeVoix(x.cle)?.pages ? `Module 8 · p. ${themeVoix(x.cle)!.pages}` : undefined, ton: 's1',
            }))}
          />
        </div>
        <div className="panneau">
          <h3>{d.voix.besoins}</h3>
          <p className="panneau__note">{d.voix.besoinsAide}</p>
          <BarresH
            legende={d.voix.besoins}
            max={maxBesoin}
            barres={v.besoins.slice(0, 7).map((x) => {
              const th = themeVoix(x.cle);
              return {
                cle: x.cle, libelle: titre(x.cle), valeur: x.valeur, texte: f.n(x.valeur),
                sous: th?.module ? t(d.voix.module, { n: th.module }) : undefined, ton: 's2',
              };
            })}
          />
        </div>
      </div>
    </section>
  );
}
