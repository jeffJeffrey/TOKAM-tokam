/**
 * Graphiques du tableau de bord, rendus cote serveur en HTML/CSS et SVG : zero JavaScript
 * envoye au navigateur, lisibles sur un Android d'entree de gamme en 3G. Chaque graphique a
 * une infobulle native (title) et une table de donnees equivalente pour les lecteurs d'ecran.
 */
import type { CSSProperties, ReactNode } from 'react';

export type Ton = 's1' | 's2' | 's3' | 's4' | 'ok' | 'alerte' | 'attention' | 'neutre';

const couleur = (ton: Ton) => (ton === 'neutre' ? 'var(--bord-fort)' : `var(--${ton})`);

export function Kpi({
  libelle, valeur, aide, icone, progression, ton = 's1', delai = 0,
}: { libelle: string; valeur: string; aide?: string; icone?: ReactNode; progression?: number | null; ton?: Ton; delai?: number }) {
  return (
    <div className="kpi apparait" style={{ animationDelay: `${delai}ms` }}>
      <div className="kpi__tete">
        {icone ? <span className="kpi__icone" style={{ color: couleur(ton) }}>{icone}</span> : null}
        <span className="kpi__libelle">{libelle}</span>
      </div>
      <p className="kpi__valeur chiffre">{valeur}</p>
      {progression !== undefined && progression !== null ? (
        <div className="jauge" aria-hidden="true">
          <span style={{ width: `${Math.min(100, progression * 100)}%`, background: couleur(ton) }} />
        </div>
      ) : null}
      {aide ? <p className="kpi__aide">{aide}</p> : null}
    </div>
  );
}

export interface Barre {
  cle: string;
  libelle: string;
  valeur: number;
  texte: string;
  sous?: string;
  ton?: Ton;
  href?: string;
}

/** Barres horizontales ; `max` fixe l'echelle (1 pour des taux). */
export function BarresH({ barres, max, legende }: { barres: Barre[]; max?: number; legende?: string }) {
  const m = max ?? Math.max(1, ...barres.map((b) => b.valeur));
  return (
    <ul className="barres" aria-label={legende}>
      {barres.map((b, i) => {
        const contenu = (
          <>
            <span className="barres__libelle">{b.libelle}{b.sous ? <small>{b.sous}</small> : null}</span>
            <span className="barres__piste" title={`${b.libelle} : ${b.texte}`}>
              <span className="barres__barre" style={{ width: `${(b.valeur / m) * 100}%`, background: couleur(b.ton ?? 's1'), animationDelay: `${i * 40}ms` }} />
            </span>
            <span className="barres__valeur chiffre">{b.texte}</span>
          </>
        );
        return <li key={b.cle}>{b.href ? <a href={b.href} className="barres__lien">{contenu}</a> : contenu}</li>;
      })}
    </ul>
  );
}

export interface Colonne {
  cle: string;
  libelle: string;
  valeur: number | null;
  texte: string;
  infobulle: string;
  ton?: Ton;
}

/** Colonnes verticales (taux par module). `seuil` trace une ligne de reference. */
export function Colonnes({ colonnes, max = 1, seuil, seuilLibelle, hauteur = 200 }: {
  colonnes: Colonne[]; max?: number; seuil?: number; seuilLibelle?: string; hauteur?: number;
}) {
  return (
    <div className="colonnes-bloc">
    <div className="colonnes" style={{ '--h': `${hauteur}px` } as CSSProperties} role="img"
      aria-label={colonnes.map((c) => `${c.libelle} ${c.texte}`).join(', ')}>
      {colonnes.map((c, i) => (
        <div key={c.cle} className="colonnes__col" title={c.infobulle}>
          <span className="colonnes__valeur chiffre">{c.texte}</span>
          <span className="colonnes__piste">
            <span className="colonnes__barre" style={{ height: `${((c.valeur ?? 0) / max) * 100}%`, background: couleur(c.ton ?? 's1'), animationDelay: `${i * 35}ms` }} />
            {seuil !== undefined ? <span className="colonnes__repere" style={{ bottom: `${(seuil / max) * 100}%` }} aria-hidden="true" /> : null}
          </span>
          <span className="colonnes__libelle">{c.libelle}</span>
        </div>
      ))}
    </div>
    {seuil !== undefined ? <p className="colonnes__legende-seuil"><i aria-hidden="true" /> {seuilLibelle}</p> : null}
    </div>
  );
}

export interface EtapeVue {
  cle: string;
  libelle: string;
  valeur: number;
  texte: string;
  part: string;
}

export function Entonnoir({ etapes }: { etapes: EtapeVue[] }) {
  const max = Math.max(1, ...etapes.map((e) => e.valeur));
  return (
    <ol className="entonnoir">
      {etapes.map((e, i) => (
        <li key={e.cle} title={`${e.libelle} : ${e.texte} (${e.part})`}>
          <span className="entonnoir__barre" style={{ width: `${Math.max(6, (e.valeur / max) * 100)}%`, opacity: 1 - i * 0.12, animationDelay: `${i * 70}ms` }} />
          <span className="entonnoir__texte">
            <strong className="chiffre">{e.texte}</strong> <span>{e.libelle}</span>
          </span>
          <span className="entonnoir__part chiffre">{e.part}</span>
        </li>
      ))}
    </ol>
  );
}

/** Courbe unique (un seul axe), avec bandes d'annotation optionnelles. */
export function Courbe({ points, min = 0, max = 1, format, bandes = [], libelleX }: {
  points: { x: number; y: number | null; infobulle: string }[];
  min?: number; max?: number; format: (y: number) => string;
  bandes?: { de: number; a: number; libelle: string; ton: Ton }[];
  libelleX: (x: number) => string;
}) {
  const L = 640, H = 220, g = 44, d = 16, h = 16, b = 30;
  const valides = points.filter((p) => p.y !== null) as { x: number; y: number; infobulle: string }[];
  if (!valides.length) return null;
  const xs = points.map((p) => p.x);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const X = (x: number) => g + ((x - x0) / Math.max(1, x1 - x0)) * (L - g - d);
  const Y = (y: number) => h + (1 - (y - min) / (max - min)) * (H - h - b);
  const graduations = [0, 0.25, 0.5, 0.75, 1].map((k) => min + k * (max - min));
  const chemin = valides.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const aire = `${chemin} L${X(valides.at(-1)!.x).toFixed(1)},${Y(min)} L${X(valides[0]!.x).toFixed(1)},${Y(min)} Z`;
  return (
    <svg viewBox={`0 0 ${L} ${H}`} className="courbe" role="img" aria-label={valides.map((p) => p.infobulle).join(' ; ')}>
      {bandes.map((bd) => (
        <g key={bd.libelle}>
          <rect x={X(bd.de - 0.5)} y={h} width={X(bd.a + 0.5) - X(bd.de - 0.5)} height={H - h - b} fill={couleur(bd.ton)} opacity="0.12" rx="6" />
          <text x={X((bd.de + bd.a) / 2)} y={h + 14} textAnchor="middle" className="courbe__annotation">{bd.libelle}</text>
        </g>
      ))}
      {graduations.map((v) => (
        <g key={v}>
          <line x1={g} x2={L - d} y1={Y(v)} y2={Y(v)} className="courbe__grille" />
          <text x={g - 8} y={Y(v) + 4} textAnchor="end" className="courbe__axe">{format(v)}</text>
        </g>
      ))}
      {points.map((p) => (
        <text key={p.x} x={X(p.x)} y={H - 10} textAnchor="middle" className="courbe__axe">{libelleX(p.x)}</text>
      ))}
      <path d={aire} className="courbe__aire" />
      <path d={chemin} className="courbe__ligne" />
      {valides.map((p) => (
        <g key={p.x} className="courbe__point">
          <title>{p.infobulle}</title>
          <rect x={X(p.x) - 14} y={h} width="28" height={H - h - b} fill="transparent" />
          <circle cx={X(p.x)} cy={Y(p.y)} r="5" />
        </g>
      ))}
    </svg>
  );
}

/** Avant / apres sur une meme ligne (haltere). */
export function Halteres({ lignes, legendes }: {
  lignes: { cle: string; libelle: string; avant: number; apres: number; texte: string; bon: boolean; sens: string }[];
  legendes: { avant: string; apres: string };
}) {
  return (
    <div className="halteres">
      <div className="legende" aria-hidden="true">
        <span><i className="pastille-legende pastille-legende--creux" /> {legendes.avant}</span>
        <span><i className="pastille-legende" style={{ background: 'var(--s1)' }} /> {legendes.apres}</span>
      </div>
      <ul>
        {lignes.map((l) => {
          const a = l.avant * 100, p = l.apres * 100;
          return (
            <li key={l.cle} title={`${l.libelle} : ${l.texte}`}>
              <span className="halteres__libelle">{l.libelle}<small>{l.sens}</small></span>
              <span className="halteres__piste">
                <span className="halteres__lien" style={{ left: `${Math.min(a, p)}%`, width: `${Math.abs(p - a)}%`, background: l.bon ? 'var(--ok)' : 'var(--alerte)' }} />
                <span className="halteres__point halteres__point--avant" style={{ left: `${a}%` }} />
                <span className="halteres__point" style={{ left: `${p}%` }} />
              </span>
              <span className="halteres__valeur chiffre">{l.texte}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Table de donnees repliable : l'equivalent accessible de chaque graphique. */
export function TableDonnees({ titre, entetes, lignes }: { titre: string; entetes: string[]; lignes: (string | number)[][] }) {
  return (
    <details className="donnees">
      <summary>{titre}</summary>
      <div className="table-defile">
        <table>
          <thead><tr>{entetes.map((e) => <th key={e} scope="col">{e}</th>)}</tr></thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} className="chiffre">{c}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
