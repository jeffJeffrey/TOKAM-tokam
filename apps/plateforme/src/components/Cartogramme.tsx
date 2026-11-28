/**
 * Cartogramme hexagonal des six communes de la Menoua. Positions schematiques (nord en
 * haut), pas une carte : on evite de charger un fond de carte en 3G. Chaque commune est un
 * lien qui descend au niveau des groupes.
 */
import { COMMUNES_MENOUA, libelleLieu } from '@/lib/territoire';

interface Props {
  valeurs: Record<string, { valeur: number; texte: string; detail: string } | undefined>;
  selection?: string | undefined;
  lien: (commune: string) => string;
  libelleExtension: string;
  legende: string;
}

const R = 64;
const W = Math.sqrt(3) * R;

function hexagone(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

export function Cartogramme({ valeurs, selection, lien, libelleExtension, legende }: Props) {
  const max = Math.max(1, ...Object.values(valeurs).map((v) => v?.valeur ?? 0));
  const centres = COMMUNES_MENOUA.map((c) => ({
    ...c,
    cx: W / 2 + 8 + c.q * W + (c.r % 2) * (W / 2),
    cy: R + 8 + c.r * R * 1.5,
  }));
  const largeur = Math.max(...centres.map((c) => c.cx)) + W / 2 + 8;
  const hauteur = Math.max(...centres.map((c) => c.cy)) + R + 8;
  const niveau = (v: number) => Math.min(5, 1 + Math.floor((v / max) * 4.999));

  return (
    <figure className="cartogramme">
      <svg viewBox={`0 0 ${largeur.toFixed(0)} ${hauteur.toFixed(0)}`} role="group" aria-label={legende}>
        <defs>
          <pattern id="hachures" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="var(--surface-2)" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--bord-fort)" strokeWidth="2" />
          </pattern>
        </defs>
        {centres.map((c) => {
          const v = valeurs[c.nom];
          const actif = c.pilote && v;
          const choisi = selection === c.nom;
          const fond = actif ? `var(--seq-${niveau(v.valeur)})` : 'url(#hachures)';
          const clair = actif && niveau(v.valeur) >= 3;
          const contenu = (
            <>
              <title>{`${libelleLieu(c.nom)} — ${actif ? v.detail : libelleExtension}`}</title>
              <polygon points={hexagone(c.cx, c.cy, R - 3)} fill={fond} className={choisi ? 'hex hex--choisi' : 'hex'} />
              <text x={c.cx} y={c.cy - 4} textAnchor="middle" className={clair ? 'hex__nom hex__nom--clair' : 'hex__nom'}>{libelleLieu(c.nom)}</text>
              <text x={c.cx} y={c.cy + 16} textAnchor="middle" className={clair ? 'hex__valeur hex__nom--clair' : 'hex__valeur'}>
                {actif ? v.texte : libelleExtension}
              </text>
            </>
          );
          return actif ? (
            <a key={c.nom} href={lien(c.nom)} aria-label={`${libelleLieu(c.nom)} : ${v.detail}`} aria-current={choisi ? 'true' : undefined}>
              {contenu}
            </a>
          ) : (
            <g key={c.nom}>{contenu}</g>
          );
        })}
      </svg>
      <figcaption className="legende">
        <span>{legende}</span>
        <span className="rampe" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((k) => <i key={k} style={{ background: `var(--seq-${k})` }} />)}
        </span>
        <span><i className="pastille-legende pastille-legende--hachure" aria-hidden="true" /> {libelleExtension}</span>
      </figcaption>
    </figure>
  );
}
