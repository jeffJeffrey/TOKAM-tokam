import type { Module } from '@tokam/core';
import { minutages } from '@/lib/cours';
import type { Dictionnaire } from '@/lib/i18n';

/** Frise minutee : chaque sequence occupe une largeur proportionnelle a sa duree. */
export function Frise({ module, d }: { module: Module; d: Dictionnaire['cours'] }) {
  const lignes = minutages(module);
  const total = Math.max(1, lignes.reduce((s, l) => s + l.duree, 0));
  return (
    <div className="frise" role="list" aria-label={d.deroule}>
      {lignes.map(({ sequence, debut, duree }) => (
        <a key={sequence.ordre} role="listitem" href={`#sequence-${sequence.ordre}`} className={`frise__bloc type-${sequence.type}`}
          style={{ flexGrow: Math.max(duree, 4), flexBasis: `${(Math.max(duree, 4) / total) * 100}%` }}
          title={`${sequence.titre} — ${duree} min (${debut}-${debut + duree})`}>
          <span className="frise__min chiffre">{debut}′</span>
          <span className="frise__nom">{d.types[sequence.type]}</span>
          <span className="frise__duree chiffre">{duree} min</span>
        </a>
      ))}
    </div>
  );
}
