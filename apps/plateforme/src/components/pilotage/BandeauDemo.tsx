import { Icone } from '@/components/Icone';
import { t, type Dictionnaire, type Formateurs } from '@/lib/i18n';
import { lienPilotage, SOURCES, type Tableau } from '@/lib/tableau';

/** Bandeau toujours visible : ces chiffres sont simules. Bascule vers les donnees recues. */
export function BandeauDemo({ tb, d, f }: { tb: Tableau; d: Dictionnaire; f: Formateurs }) {
  const etat = tb.recues.seances
    ? t(d.demo.recuesEtat, { n: f.n(tb.recues.seances), a: f.n(tb.etat.appareils), d: tb.etat.dernierPaquet ? f.dateHeure(tb.etat.dernierPaquet) : '—' })
    : d.demo.recuesVide;
  return (
    <div className="bandeau-demo" role="region" aria-label={d.demo.sourceLibelle}>
      <div className="conteneur">
        <p className="bandeau-demo__texte">
          <Icone nom="bouclier" taille={20} />
          <span>{tb.p.source === 'recues' ? d.demo.sources.recues : d.demo.bandeau}</span>
        </p>
        <nav className="segmente" aria-label={d.demo.sourceLibelle}>
          {SOURCES.map((s) => (
            <a key={s} href={lienPilotage(tb.p, { source: s })} aria-current={tb.p.source === s ? 'true' : undefined}>
              {d.demo.sources[s]}
            </a>
          ))}
        </nav>
        {tb.p.source !== 'demo' ? (
          <p className="etat-recues">
            {etat} {tb.etat.mode === 'memoire' ? d.demo.stockageMemoire : t(d.demo.stockagePersistant, { m: tb.etat.mode === 'postgres' ? 'PostgreSQL Neon' : 'Redis' })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
