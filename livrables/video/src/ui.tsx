import React from 'react';
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';

export const C = {
  indigo: '#1f3a5f', encre: '#12233a', safran: '#f2a516', feuille: '#2e7d5b', brique: '#c2452d',
  papier: '#fdfcfa', trame: '#e7e3db', sable: '#f5efe4',
};
export const DISPLAY = 'Archivo, "Noto Sans", sans-serif';
export const BODY = '"Noto Sans", sans-serif';

loadFont({ family: 'Archivo', url: staticFile('polices/Archivo-800.woff2'), weight: '800' });
loadFont({ family: 'Noto Sans', url: staticFile('polices/NotoSans-400.woff2'), weight: '400' });

export const sortieExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 0→1 progress over [a, b] with expo-out easing. */
export const prog = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: sortieExpo });
/** Fade-out factor near the end of a block. */
export const fin = (f: number, b: number, d = 10) => interpolate(f, [b - d, b], [1, 0], clamp);

/** Kinetic words: each word rises from a mask with a staggered spring. */
export const Mots: React.FC<{
  texte: string; debut?: number; taille?: number; couleur?: string; police?: string; ecart?: number;
  style?: React.CSSProperties; accent?: string[]; couleurAccent?: string; jusqua?: number;
}> = ({ texte, debut = 0, taille = 96, couleur = C.encre, police = DISPLAY, ecart = 3, style, accent = [], couleurAccent = C.safran, jusqua }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mots = texte.split(' ');
  const o = jusqua !== undefined ? fin(f, jusqua, 12) : 1;
  return (
    <div style={{ fontFamily: police, fontSize: taille, fontWeight: police === DISPLAY ? 800 : 400, color: couleur, lineHeight: 1.08, letterSpacing: police === DISPLAY ? '-0.02em' : 0, display: 'flex', flexWrap: 'wrap', columnGap: taille * 0.26, opacity: o, transform: `translateY(${(1 - o) * -20}px)`, ...style }}>
      {mots.map((m, i) => {
        const s = spring({ frame: f - debut - i * ecart, fps, config: { damping: 200, mass: 0.7 } });
        const propre = m.replace(/[.,:;!?«»]/g, '');
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: taille * 0.12, marginBottom: -taille * 0.12 }}>
            <span style={{ display: 'inline-block', transform: `translateY(${(1 - s) * 110}%)`, opacity: s, color: accent.includes(propre) ? couleurAccent : undefined }}>{m}</span>
          </span>
        );
      })}
    </div>
  );
};

export const Kicker: React.FC<{ texte: string; debut?: number; couleur?: string; style?: React.CSSProperties }> = ({ texte, debut = 0, couleur = C.safran, style }) => {
  const f = useCurrentFrame();
  const p = prog(f, debut, debut + 18);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, opacity: p, ...style }}>
      <div style={{ width: 56 * p, height: 6, borderRadius: 3, background: couleur }} />
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 30, letterSpacing: '0.14em', textTransform: 'uppercase', color: couleur, transform: `translateX(${(1 - p) * 20}px)` }}>{texte}</div>
    </div>
  );
};

/** Scene wrapper: circular / wipe reveal over the previous scene. */
export const Revele: React.FC<{ children: React.ReactNode; fond: string; type?: 'cercle' | 'volet' | 'fondu'; ox?: number; oy?: number }> = ({ children, fond, type = 'volet', ox = 50, oy = 50 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const clip = type === 'cercle' ? `circle(${p * 125}% at ${ox}% ${oy}%)` : type === 'volet' ? `inset(0 ${(1 - p) * 100}% 0 0)` : undefined;
  return (
    <AbsoluteFill style={{ background: fond, clipPath: clip, opacity: type === 'fondu' ? p : 1 }}>
      <AbsoluteFill style={{ transform: `scale(${1.04 - 0.04 * p})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Slow drifting soft shapes for depth. */
export const Ambiance: React.FC<{ couleurs: string[]; opacite?: number }> = ({ couleurs, opacite = 0.35 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {couleurs.map((c, i) => {
        const x = 20 + i * 35 + Math.sin(f / 90 + i * 2) * 8;
        const y = 30 + (i % 2) * 40 + Math.cos(f / 110 + i) * 8;
        return <div key={i} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: 900, height: 900, marginLeft: -450, marginTop: -450, borderRadius: '50%', background: c, opacity: opacite, filter: 'blur(140px)' }} />;
      })}
    </AbsoluteFill>
  );
};

/** Android phone frame with a screenshot. */
export const Telephone: React.FC<{ largeur?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ largeur = 420, children, style }) => {
  const h = largeur * 2.12;
  return (
    <div style={{ width: largeur, height: h, borderRadius: largeur * 0.13, background: '#0d1522', padding: largeur * 0.032, boxShadow: '0 50px 100px rgba(10,20,35,.45), inset 0 0 0 3px #2b3a52', position: 'relative', ...style }}>
      <div style={{ width: '100%', height: '100%', borderRadius: largeur * 0.1, overflow: 'hidden', position: 'relative', background: '#fff' }}>{children}</div>
      <div style={{ position: 'absolute', top: largeur * 0.055, left: '50%', width: 14, height: 14, marginLeft: -7, borderRadius: 7, background: '#0d1522' }} />
    </div>
  );
};

/** Browser window with a real screen recording. */
export const Navigateur: React.FC<{ src: string; debutSec: number; url: string; largeur?: number; style?: React.CSSProperties; zoom?: { s: number; x: number; y: number } }> = ({ src, debutSec, url, largeur = 1280, style, zoom }) => {
  const h = (largeur * 900) / 1440;
  return (
    <div style={{ width: largeur, borderRadius: 18, overflow: 'hidden', background: '#fff', boxShadow: '0 40px 90px rgba(10,20,35,.35), 0 0 0 1px rgba(18,35,58,.12)', ...style }}>
      <div style={{ height: 46, background: '#eceae6', display: 'flex', alignItems: 'center', padding: '0 18px', gap: 9 }}>
        {['#e0625a', '#e9b23f', '#5fb35a'].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
        <div style={{ marginLeft: 22, flex: 1, maxWidth: 560, height: 30, borderRadius: 15, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 16px', gap: 10, fontFamily: BODY, fontSize: 18, color: '#3b4656' }}>
          <svg width="14" height="16" viewBox="0 0 14 16"><rect x="1" y="7" width="12" height="8" rx="2" fill="#5a6577" /><path d="M4 7V5a3 3 0 0 1 6 0v2" stroke="#5a6577" strokeWidth="2" fill="none" /></svg>
          {url}
        </div>
      </div>
      <div style={{ width: largeur, height: h, overflow: 'hidden', position: 'relative' }}>
        <div style={{ width: largeur, height: h, transform: zoom ? `scale(${zoom.s})` : undefined, transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : undefined }}>
          <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(debutSec * 30)} muted style={{ width: largeur, height: h, display: 'block' }} />
        </div>
      </div>
    </div>
  );
};

export const Pastille: React.FC<{ children: React.ReactNode; fond?: string; couleur?: string; style?: React.CSSProperties }> = ({ children, fond = C.encre, couleur = C.papier, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, padding: '14px 26px', borderRadius: 999, background: fond, color: couleur, fontFamily: DISPLAY, fontWeight: 800, fontSize: 30, boxShadow: '0 14px 30px rgba(10,20,35,.25)', ...style }}>{children}</div>
);

export const Logo: React.FC<{ taille: number; style?: React.CSSProperties; disque?: boolean }> = ({ taille, style, disque }) => {
  const img = <Img src={staticFile('img/logo-tokam.svg')} style={{ width: taille, height: taille * 104 / 128, ...(disque ? {} : style) }} />;
  if (!disque) return img;
  const d = taille * 1.45;
  return <div style={{ width: d, height: d, borderRadius: d / 2, background: C.papier, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 12px rgba(242,165,22,.22)', ...style }}>{img}</div>;
};

/** Minimal line icons (stroke = currentColor). */
export const Icone: React.FC<{ nom: string; taille?: number; couleur?: string; epaisseur?: number }> = ({ nom, taille = 64, couleur = 'currentColor', epaisseur = 2.4 }) => {
  const p: Record<string, React.ReactNode> = {
    personne: <><circle cx="12" cy="7" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></>,
    avion: <path d="M10.2 20.5 12 15l-5 1.5-1.5 2-1.2-.4 1-3.6-3.3-1.7.6-1.2 2.2.2L9 10 6 3.6 7.8 3l6 6.2 4.7-1.4c1-.3 2.2.2 2.4 1 .3.8-.4 1.8-1.4 2.1L14.8 12l-2.3 8.8z" />,
    oreille: <><path d="M6 9a6 6 0 1 1 12 0c0 3-2 4-3 5.5S14 18 12 19.5 8 20 8 18" /><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-1.5 2-1.5 3" /></>,
    telephone: <><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M9 6h6M9 10h1M14 10h1M9 13h1M14 13h1M9 16h1M14 16h1M11.5 10h1M11.5 13h1M11.5 16h1" /></>,
    sansreseau: <><path d="M2 8.5a15 15 0 0 1 4-2.6M10 5a15 15 0 0 1 12 3.5M5 12a10 10 0 0 1 3.5-2M15 10.4a10 10 0 0 1 4 1.6M8.5 15.5a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r="1" /><path d="M3 3l18 18" /></>,
    langue: <><path d="M4 5h11a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H9l-4 4v-4H4a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" /><path d="M6 10.5h7" /></>,
    code: <><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></>,
    alerte: <><path d="M12 3 2 20h20L12 3z" /><path d="M12 10v4.5M12 17.5v.1" /></>,
    coche: <path d="M4 12.5l5 5L20 6.5" />,
    ecran: <><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  };
  return <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round">{p[nom]}</svg>;
};

export const nombreFr = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
