import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useAudioData } from '@remotion/media-utils';
import { Ambiance, BODY, C, DISPLAY, Icone, Kicker, Logo, Mots, Navigateur, Pastille, Revele, Telephone, clamp, fin, nombreFr, prog } from './ui';

export const DUREE = 4500;
// Scene starts (frames, 30 fps) — aligned on the soundtrack's bars (104 BPM, 69.23 frames per bar).
const T = { accroche: 0, probleme: 277, reponse: 1108, voix: 1869, ministere: 2908, inclusion: 3600, site: 4015, fin: 4154 };
const CHEV = 18;

// ---------------------------------------------------------------- 1. Hook
const Accroche: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audio = useAudioData(staticFile('voix/accueil.wav'));
  const barres = new Array(48).fill(0).map((_, i) => {
    if (!audio) return 0;
    const w = audio.channelWaveforms[0], sr = audio.sampleRate, fen = 0.035;
    const tb = (f - 15) / 30 - (47 - i) * fen;
    if (tb < 0 || tb > audio.durationInSeconds - fen) return 0;
    let acc = 0; const a = Math.floor(tb * sr), n = Math.floor(fen * sr);
    for (let k = 0; k < n; k += 4) acc += w[a + k] * w[a + k];
    return Math.sqrt(acc / (n / 4));
  });
  const oV = interpolate(f, [5, 25, 150, 170], [0, 1, 1, 0], clamp);
  const sLogo = spring({ frame: f - 165, fps, config: { damping: 14, mass: 0.8 } });
  const pTag = prog(f, 200, 225);
  return (
    <AbsoluteFill style={{ background: C.encre }}>
      <Ambiance couleurs={[C.indigo, C.safran, C.indigo]} opacite={0.22} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: oV }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, height: 300 }}>
          {barres.slice(0, 48).map((v, i) => {
            const h = 14 + Math.min(1, v * 4.5) * 280;
            return <div key={i} style={{ width: 14, height: h, borderRadius: 7, background: i % 5 === 2 ? C.safran : '#7fb6a0', opacity: 0.9 }} />;
          })}
        </div>
        <div style={{ position: 'absolute', top: 220, width: '100%', display: 'flex', justifyContent: 'center' }}>
          <Mots texte="Une vraie voix." debut={25} taille={76} couleur={C.papier} />
        </div>
        <div style={{ position: 'absolute', bottom: 210, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <Mots texte="En yemba." debut={70} taille={76} couleur={C.safran} />
          <div style={{ fontFamily: BODY, fontSize: 32, color: '#b9c4d4', opacity: prog(f, 95, 115) }}>Jelf, locuteur natif · Dschang</div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
          <div style={{ transform: `scale(${sLogo}) rotate(${(1 - sLogo) * -12}deg)` }}><Logo taille={190} disque /></div>
          <Mots texte="TOKAM" debut={172} taille={240} couleur={C.papier} />
        </div>
        <div style={{ opacity: pTag, transform: `translateY(${(1 - pTag) * 30}px)`, display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ background: C.safran, color: C.encre, fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, padding: '6px 30px', borderRadius: 14 }}>parle-lui</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 2. Problem
const Compteur: React.FC<{ valeur: number; debut: number; label: string; couleur: string }> = ({ valeur, debut, label, couleur }) => {
  const f = useCurrentFrame();
  const p = prog(f, debut, debut + 40);
  const o = prog(f, debut, debut + 12);
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 40, opacity: o, transform: `translateX(${(1 - o) * -60}px)` }}>
      <div style={{ width: 780, textAlign: 'right', fontFamily: DISPLAY, fontWeight: 800, fontSize: 150, color: couleur, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{nombreFr(valeur * p)}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, color: C.encre }}>{label}</div>
    </div>
  );
};

const Probleme: React.FC = () => {
  const f = useCurrentFrame();
  const oB = fin(f, 363, 14) * prog(f, 143, 158);
  return (
    <Revele fond={C.papier} type="volet">
      <Ambiance couleurs={[C.sable, C.trame]} opacite={0.7} />
      {/* a */}
      {f < 150 && (
        <AbsoluteFill style={{ padding: '0 180px', justifyContent: 'center', gap: 34 }}>
          <Kicker texte="Le constat" debut={8} couleur={C.feuille} />
          <Mots texte="Le programme national de parentalité positive" debut={18} taille={72} jusqua={143} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 30, opacity: fin(f, 143, 12) }}>
            <div style={{ transform: `scale(${prog(f, 50, 70)})`, background: C.feuille, borderRadius: 60, width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icone nom="coche" taille={80} couleur={C.papier} epaisseur={3} /></div>
            <Mots texte="marche." debut={45} taille={170} couleur={C.feuille} />
          </div>
        </AbsoluteFill>
      )}
      {/* b */}
      {f >= 143 && f < 370 && (
        <AbsoluteFill style={{ opacity: oB }}>
          <div style={{ position: 'absolute', left: 170, top: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
            <div style={{ width: 260, height: 260, borderRadius: 130, background: C.indigo, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${prog(f, 150, 175)})` }}><Icone nom="personne" taille={150} couleur={C.papier} /></div>
            <Mots texte="1 facilitateur formé" debut={160} taille={52} />
          </div>
          <svg style={{ position: 'absolute', left: 560, top: 360 }} width="200" height="60"><path d="M10 30 H170 M150 10 L180 30 L150 50" stroke={C.safran} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray="260" strokeDashoffset={260 * (1 - prog(f, 175, 200))} /></svg>
          <div style={{ position: 'absolute', left: 820, top: 180, display: 'grid', gridTemplateColumns: 'repeat(5, 100px)', gap: 22 }}>
            {Array.from({ length: 20 }).map((_, i) => {
              const s = prog(f, 185 + i * 2, 205 + i * 2);
              return <div key={i} style={{ width: 100, height: 100, borderRadius: 50, background: i % 3 === 0 ? C.safran : '#d9cdb4', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})` }}><Icone nom="personne" taille={56} couleur={C.encre} /></div>;
            })}
          </div>
          <div style={{ position: 'absolute', left: 1440, top: 300 }}><Mots texte="20 parents" debut={215} taille={84} couleur={C.encre} /></div>
          <div style={{ position: 'absolute', left: 820, top: 720, display: 'flex', gap: 12 }}>
            {Array.from({ length: 13 }).map((_, i) => <div key={i} style={{ width: 44, height: 70, borderRadius: 10, background: C.feuille, transform: `scaleY(${prog(f, 250 + i * 2, 265 + i * 2)})`, transformOrigin: 'bottom' }} />)}
          </div>
          <div style={{ position: 'absolute', left: 820, top: 820 }}><Mots texte="13 séances de 2 heures" debut={262} taille={64} couleur={C.feuille} /></div>
        </AbsoluteFill>
      )}
      {/* c */}
      {f >= 363 && f < 630 && (
        <AbsoluteFill style={{ justifyContent: 'center', gap: 20, paddingLeft: 60, opacity: fin(f, 623, 14) }}>
          <Compteur valeur={1000000} debut={370} label="parents à toucher" couleur={C.indigo} />
          <Compteur valeur={50000} debut={445} label="groupes de 20" couleur={C.safran} />
          <Compteur valeur={650000} debut={520} label="séances à animer" couleur={C.brique} />
        </AbsoluteFill>
      )}
      {/* d */}
      {f >= 618 && (
        <Sequence from={618} layout="none">
          <Blocage />
        </Sequence>
      )}
    </Revele>
  );
};

const Blocage: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Revele fond={C.encre} type="cercle" ox={50} oy={50}>
      <AbsoluteFill style={{ display: 'grid', gridTemplateColumns: 'repeat(24, 1fr)', padding: 60, gap: 18, opacity: 0.5 }}>
        {Array.from({ length: 24 * 12 }).map((_, i) => {
          const lit = i === 24 * 6 + 11;
          const pulse = lit ? 1 + 0.25 * Math.sin(f / 5) : 1;
          return <div key={i} style={{ alignSelf: 'center', justifySelf: 'center', width: lit ? 40 : 22, height: lit ? 40 : 22, borderRadius: 20, background: lit ? C.safran : '#2c4364', transform: `scale(${pulse})`, opacity: lit ? 1 : prog(f, 10 + (i % 24), 30 + (i % 24)) }} />;
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', gap: 10, background: 'radial-gradient(ellipse at center, rgba(18,35,58,.92) 30%, rgba(18,35,58,.2) 75%)' }}>
        <Mots texte="Le blocage," debut={18} taille={110} couleur={C.papier} />
        <Mots texte="c'est le facilitateur." debut={34} taille={130} couleur={C.safran} />
      </AbsoluteFill>
    </Revele>
  );
};

// ---------------------------------------------------------------- 3. Answer: multiply facilitators
const Reponse: React.FC = () => {
  const f = useCurrentFrame();
  const cx = 960, cy = 640, R = 255;
  return (
    <Revele fond={C.indigo} type="cercle" ox={50} oy={60}>
      <Ambiance couleurs={[C.encre, '#28507e']} opacite={0.5} />
      {f < 240 && (
        <AbsoluteFill style={{ opacity: fin(f, 228, 14) }}>
          <div style={{ position: 'absolute', left: 120, top: 70, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Kicker texte="La réponse" debut={8} />
            <Mots texte="Multiplier les facilitateurs." debut={14} taille={84} couleur={C.papier} />
            <Mots texte="Chaque relais communautaire devient facilitateur." debut={60} taille={40} police={BODY} couleur="#c9d3e2" />
          </div>
          <svg width={1920} height={1080} style={{ position: 'absolute' }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
              const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
              const p = prog(f, 40 + i * 5, 70 + i * 5);
              return (
                <g key={i}>
                  <line x1={cx} y1={cy} x2={cx + (x - cx) * p} y2={cy + (y - cy) * p} stroke={C.safran} strokeWidth={4} opacity={0.7} />
                  {[-0.42, -0.14, 0.14, 0.42].map((d, j) => {
                    const px = x + Math.cos(a + d) * 105, py = y + Math.sin(a + d) * 105;
                    const q = prog(f, 95 + i * 4 + j * 2, 115 + i * 4 + j * 2);
                    return <g key={j}><line x1={x} y1={y} x2={x + (px - x) * q} y2={y + (py - y) * q} stroke="#8aa3c2" strokeWidth={2} /><circle cx={px} cy={py} r={14 * q} fill="#e7e3db" /></g>;
                  })}
                </g>
              );
            })}
          </svg>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const s = prog(f, 60 + i * 5, 80 + i * 5);
            return <div key={i} style={{ position: 'absolute', left: cx + Math.cos(a) * R - 42, top: cy + Math.sin(a) * R - 42, width: 84, height: 84, borderRadius: 42, background: C.safran, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})` }}><Icone nom="personne" taille={50} couleur={C.encre} /></div>;
          })}
          <div style={{ position: 'absolute', left: cx - 95, top: cy - 95, width: 190, height: 190, borderRadius: 95, background: C.papier, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 14px rgba(242,165,22,.25)', transform: `scale(${prog(f, 22, 46)})` }}><Logo taille={120} /></div>
          <div style={{ position: 'absolute', right: 120, bottom: 110, textAlign: 'right', opacity: prog(f, 120, 140) }}>
            <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 44, color: C.safran }}>relais</div>
            <div style={{ fontFamily: BODY, fontSize: 34, color: '#c9d3e2' }}>guidés par l'app</div>
          </div>
        </AbsoluteFill>
      )}
      {f >= 222 && (
        <Sequence from={222} layout="none">
          <Terrain />
        </Sequence>
      )}
    </Revele>
  );
};

const ECRANS = [
  ['04-accueil', 0], ['09-preparer-ma-seance', 90], ['12-sequence-en-cours', 180], ['10-liste-de-presence', 300], ['14-seance-signee-certificats', 400], ['15-tableau-de-bord', 480],
] as const;

const Terrain: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sTel = spring({ frame: f - 6, fps, config: { damping: 18 } });
  const bloc = (a: number, b: number) => ({ opacity: prog(f, a, a + 10) * fin(f, b, 12), position: 'absolute' as const, left: 0, top: 0, width: 880 });
  return (
    <Revele fond={C.sable} type="volet">
      <div style={{ position: 'absolute', right: 230, top: 120, width: 760, height: 760, borderRadius: 380, background: C.safran, opacity: 0.9, transform: `scale(${sTel})` }} />
      <div style={{ position: 'absolute', right: 400, top: 95, transform: `translateY(${(1 - sTel) * 700}px) rotate(${(1 - sTel) * 8 - 2}deg)` }}>
        <Telephone largeur={420}>
          {ECRANS.map(([img, a], i) => {
            const p = i === 0 ? 1 : prog(f, a, a + 16);
            if (f < a) return null;
            return <Img key={img} src={staticFile(`app/${img}.png`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', transform: `translateX(${(1 - p) * 100}%)` }} />;
          })}
        </Telephone>
      </div>
      <div style={{ position: 'absolute', left: 150, top: 120 }}><Kicker texte="TOKAM Terrain · l'app du relais" debut={10} couleur={C.feuille} /></div>
      <div style={{ position: 'absolute', left: 150, top: 330, width: 880, height: 500 }}>
        <div style={bloc(18, 195)}>
          <Mots texte="Elle guide le relais," debut={18} taille={84} />
          <Mots texte="minute par minute." debut={34} taille={84} couleur={C.feuille} />
          <div style={{ marginTop: 34, fontFamily: BODY, fontSize: 36, color: '#4a5568', opacity: prog(f, 70, 90) }}>Le guide officiel du MINPROFF, séance par séance.</div>
        </div>
        <div style={bloc(198, 375)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26, marginBottom: 20, opacity: prog(f, 200, 215) }}>
            <div style={{ width: 110, height: 110, borderRadius: 55, background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icone nom="avion" taille={64} couleur={C.safran} /></div>
            <Pastille fond={C.feuille}>Hors ligne</Pastille>
          </div>
          <Mots texte="Sans réseau." debut={210} taille={96} />
          <Mots texte="Même en mode avion." debut={226} taille={84} couleur={C.feuille} />
        </div>
        <div style={bloc(378, 560)}>
          <Mots texte="Présences, fidélité, certificats :" debut={380} taille={72} />
          <Mots texte="tout est compté." debut={400} taille={84} couleur={C.feuille} />
        </div>
      </div>
    </Revele>
  );
};

// ---------------------------------------------------------------- 4. TOKAM Voix
const ETAPES = [
  { de: 121, a: 241, cap: 6.3, n: '1', t: "J'appelle la ligne TOKAM" },
  { de: 241, a: 355, cap: 13.0, n: '2', t: 'Je tape 4 : yemba' },
  { de: 355, a: 457, cap: 19.6, n: '3', t: 'Je choisis un sujet' },
  { de: 457, a: 733, cap: 26.8, n: '4', t: "J'entends la réponse du guide" },
];

const Voix: React.FC = () => {
  const f = useCurrentFrame();
  const z = prog(f, 470, 530);
  return (
    <Revele fond={C.encre} type="cercle" ox={80} oy={50}>
      <Ambiance couleurs={[C.indigo, '#3a2a12']} opacite={0.5} />
      {f < 135 && (
        <AbsoluteFill style={{ opacity: fin(f, 128, 12) }}>
          <div style={{ position: 'absolute', left: 150, top: 300, display: 'flex', flexDirection: 'column', gap: 24 }}>
            <Kicker texte="TOKAM Voix · pour le parent" debut={6} />
            <Mots texte="Un téléphone simple." debut={10} taille={100} couleur={C.papier} />
            <Mots texte="Une vraie voix, dans ma langue." debut={36} taille={80} couleur={C.safran} />
          </div>
          <div style={{ position: 'absolute', right: 240, top: 270, transform: `scale(${prog(f, 15, 45)}) rotate(${Math.sin(f / 4) * (f > 60 && f < 100 ? 4 : 0)}deg)`, color: C.papier }}>
            <Icone nom="telephone" taille={420} couleur={C.papier} epaisseur={1.2} />
          </div>
        </AbsoluteFill>
      )}
      {f >= 121 && f < 750 && (
        <Sequence from={121} layout="none">
          <Revele fond={C.sable} type="volet">
            <AbsoluteFill>
              {ETAPES.map((e) => (
                <Sequence key={e.n} from={e.de - 121} durationInFrames={e.a - e.de} layout="none">
                  <Navigateur src="captures/voix.mp4" debutSec={e.cap} url="tokam-voix.vercel.app" largeur={1440} style={{ position: 'absolute', left: 240, top: 26 }} zoom={e.n === '4' ? { s: 1 + 0.32 * z, x: 92, y: 24 } : undefined} />
                </Sequence>
              ))}
              {ETAPES.map((e) => {
                const l = f - e.de;
                const o = prog(l, 0, 14) * (e.n === '4' ? 1 : fin(l, e.a - e.de, 8));
                if (l < 0 || l > e.a - e.de) return null;
                return (
                  <div key={e.n} style={{ position: 'absolute', left: 110, bottom: 60, opacity: o, transform: `translateY(${(1 - o) * 40}px)`, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
                    <Pastille fond={C.encre} style={{ fontSize: 40, padding: '18px 34px' }}>
                      <span style={{ background: C.safran, color: C.encre, borderRadius: 30, width: 54, height: 54, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{e.n}</span>{e.t}
                    </Pastille>
                    {e.n === '4' && <Pastille fond={C.feuille} style={{ opacity: prog(l, 30, 45), fontSize: 30 }}>Voix humaine enregistrée · Jelf, locuteur natif</Pastille>}
                  </div>
                );
              })}
            </AbsoluteFill>
          </Revele>
        </Sequence>
      )}
      {f >= 733 && f < 940 && (
        <Sequence from={733} layout="none">
          <Revele fond={C.indigo} type="cercle">
            <AbsoluteFill style={{ justifyContent: 'center', padding: '0 170px', gap: 34 }}>
              <Kicker texte="La règle d'or" debut={10} />
              <Mots texte="L'IA ne fabrique jamais de parole." debut={16} taille={110} couleur={C.papier} accent={['jamais']} />
              <Mots texte="Elle retrouve une voix humaine, validée par le MINPROFF." debut={60} taille={58} couleur="#c9d3e2" police={BODY} />
            </AbsoluteFill>
          </Revele>
        </Sequence>
      )}
      {f >= 921 && (
        <Sequence from={921} layout="none">
          <Alerte />
        </Sequence>
      )}
    </Revele>
  );
};

const Alerte: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Revele fond={C.sable} type="volet">
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 760, background: C.brique, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px', gap: 26 }}>
        <div style={{ transform: `scale(${prog(f, 8, 26)})`, transformOrigin: 'left' }}><Icone nom="alerte" taille={120} couleur={C.papier} /></div>
        <Mots texte="Un enfant en danger ?" debut={12} taille={76} couleur={C.papier} />
        <Mots texte="Un humain prend le relais." debut={34} taille={60} couleur="#ffe2b0" />
      </div>
      <Navigateur src="captures/voix.mp4" debutSec={41.0} url="tokam-voix.vercel.app" largeur={1080} style={{ position: 'absolute', left: 800, top: 200 }} />
    </Revele>
  );
};

// ---------------------------------------------------------------- 5. Ministry
const PLATEFORME = [
  { de: 0, a: 172, cap: 3.9, t: 'Connexion sécurisée, selon le rôle' },
  { de: 172, a: 388, cap: 15.8, t: 'Tableau de bord : progression, assiduité, équité' },
  { de: 388, a: 523, cap: 33.9, t: 'Espace cours : les séances du guide' },
  { de: 523, a: 710, cap: 45.3, t: 'Séance 8 : la discipline positive' },
];
const Ministere: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 8, fps, config: { damping: 20 } });
  return (
    <Revele fond={C.sable} type="volet">
      <div style={{ position: 'absolute', left: 110, top: 48, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Kicker texte="Pour le MINPROFF et l'UNICEF" debut={4} couleur={C.feuille} />
        <Mots texte="Le ministère voit tout." debut={10} taille={80} />
      </div>
      <div style={{ position: 'absolute', left: 580, top: 196, transform: `translateY(${(1 - s) * 900}px)` }}>
        {PLATEFORME.map((p) => (
          <Sequence key={p.t} from={p.de} durationInFrames={p.a - p.de} layout="none">
            <div style={{ position: 'absolute', left: 0, top: 0 }}>
              <Navigateur src="captures/plateforme.mp4" debutSec={p.cap} url="tokam-plateforme.vercel.app" largeur={1290} />
            </div>
          </Sequence>
        ))}
      </div>
      {PLATEFORME.map((p) => {
        const l = f - p.de;
        if (l < 0 || l > p.a - p.de) return null;
        const o = prog(l, 6, 20) * fin(l, p.a - p.de, 8);
        return (
          <div key={p.t} style={{ position: 'absolute', left: 90, top: 330, width: 450, opacity: o, transform: `translateX(${(1 - o) * -40}px)` }}>
            <div style={{ background: C.encre, color: C.papier, fontFamily: DISPLAY, fontWeight: 800, fontSize: 44, lineHeight: 1.15, padding: '30px 34px', borderRadius: 24, boxShadow: '0 24px 50px rgba(10,20,35,.3)', borderLeft: `10px solid ${C.safran}` }}>{p.t}</div>
          </div>
        );
      })}
    </Revele>
  );
};

// ---------------------------------------------------------------- 6. Inclusion, cost, open source
const TUILES = [['oreille', 'Sans savoir lire'], ['telephone', 'Sans smartphone'], ['sansreseau', 'Sans Internet'], ['langue', 'Dans sa langue']] as const;
const Inclusion: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Revele fond={C.papier} type="cercle" ox={50} oy={100}>
      <Ambiance couleurs={[C.sable, C.trame]} opacite={0.8} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 170, gap: 90 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <Kicker texte="Inclusion" debut={6} couleur={C.feuille} />
          <Mots texte="Pour tous les parents." debut={10} taille={100} />
        </div>
        <div style={{ display: 'flex', gap: 40 }}>
          {TUILES.map(([ic, t], i) => {
            const p = prog(f, 30 + i * 8, 55 + i * 8);
            return (
              <div key={t} style={{ width: 340, height: 360, borderRadius: 32, background: '#fff', boxShadow: '0 24px 60px rgba(18,35,58,.12)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, opacity: p, transform: `translateY(${(1 - p) * 80}px)` }}>
                <div style={{ width: 150, height: 150, borderRadius: 75, background: i % 2 ? C.safran : C.indigo, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icone nom={ic} taille={84} couleur={i % 2 ? C.encre : C.papier} /></div>
                <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 40, color: C.encre, textAlign: 'center' }}>{t}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {f >= 140 && (
        <Sequence from={140} layout="none">
          <Cout />
        </Sequence>
      )}
    </Revele>
  );
};
const Cout: React.FC = () => {
  const f = useCurrentFrame();
  const p = prog(f, 10, 55);
  return (
    <Revele fond={C.encre} type="cercle" ox={30} oy={50}>
      <Ambiance couleurs={[C.indigo, '#4a3510']} opacite={0.5} />
      <AbsoluteFill style={{ justifyContent: 'center', padding: '0 170px', gap: 26 }}>
        <Kicker texte="Le coût" debut={6} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 36 }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 230, color: C.safran, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{nombreFr(2093 * p)}</div>
          <Mots texte="FCFA" debut={20} taille={110} couleur={C.papier} />
        </div>
        <Mots texte="par parent, développement compris." debut={34} taille={60} couleur={C.papier} />
        <div style={{ fontFamily: BODY, fontSize: 36, color: '#b9c4d4', opacity: prog(f, 60, 80) }}>Pilote : 2 400 parents, 3 communes de la Menoua, 3 mois.</div>
      </AbsoluteFill>
      {f >= 140 && (
        <Sequence from={140} layout="none">
          <Revele fond={C.feuille} type="volet">
            <AbsoluteFill style={{ justifyContent: 'center', padding: '0 170px', gap: 30 }}>
              <div style={{ transform: `scale(${prog(f - 140, 6, 26)})`, transformOrigin: 'left' }}><Icone nom="code" taille={150} couleur={C.papier} /></div>
              <Mots texte="Code ouvert." debut={12} taille={140} couleur={C.papier} />
              <Mots texte="Le corpus appartient au programme." debut={30} taille={64} couleur="#ffe2b0" />
            </AbsoluteFill>
          </Revele>
        </Sequence>
      )}
    </Revele>
  );
};

// ---------------------------------------------------------------- 6b. Website + 7. End
const Site: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Revele fond={C.indigo} type="cercle">
      <Navigateur src="captures/site.mp4" debutSec={6.5} url="tokam-site.vercel.app" largeur={1400} style={{ position: 'absolute', left: 260, top: 60, transform: `scale(${1 + f * 0.0006})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 60, display: 'flex', justifyContent: 'center', opacity: prog(f, 10, 25) }}>
        <Pastille fond={C.safran} couleur={C.encre} style={{ fontSize: 44, padding: '20px 40px' }}>Tout est en ligne : tokam-site.vercel.app</Pastille>
      </div>
    </Revele>
  );
};

const Fin: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sL = spring({ frame: f - 8, fps, config: { damping: 14 } });
  const pB = prog(f, 70, 100);
  const noir = interpolate(f, [320, 346], [0, 1], clamp);
  return (
    <Revele fond={C.encre} type="cercle">
      <Ambiance couleurs={[C.indigo, C.safran]} opacite={0.18} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 170, gap: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <div style={{ transform: `scale(${sL})` }}><Logo taille={140} disque /></div>
          <Mots texte="Parle-lui." debut={14} taille={190} couleur={C.papier} />
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 52, color: C.safran, opacity: prog(f, 40, 60) }}>tokam-site.vercel.app</div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: C.papier, transform: `translateY(${(1 - pB) * 330}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 80 }}>
        <Img src={staticFile('img/unicef.svg')} style={{ height: 70 }} />
        <Img src={staticFile('img/minproff.webp')} style={{ height: 170 }} />
        <div style={{ width: 3, height: 170, background: C.trame }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 40, color: C.encre }}>Concours d'innovation Parentalité positive 2026</div>
          <div style={{ fontFamily: BODY, fontSize: 36, color: '#4a5568' }}>UNICEF Cameroun × MINPROFF</div>
        </div>
      </div>
      <AbsoluteFill style={{ background: '#000', opacity: noir }} />
    </Revele>
  );
};

// ---------------------------------------------------------------- Soundtrack
const VOIX: [string, number, number][] = [
  ['voix/accueil.wav', 15, 135], ['voix/menu.wav', 2150, 48], ['voix/frapper.wav', 2352, 243], ['voix/alerte.wav', 2812, 96],
];
const SFX: [string, number, number, number?][] = [
  ['sfx/whoosh.wav', T.probleme - 4, 0.22], ['sfx/whoosh.wav', T.probleme + 618, 0.2], ['sfx/whoosh.wav', T.reponse - 4, 0.22], ['sfx/whoosh.wav', T.reponse + 218, 0.18],
  ['sfx/whoosh.wav', T.voix - 4, 0.22], ['sfx/whoosh.wav', T.voix + 117, 0.18], ['sfx/whoosh.wav', T.voix + 729, 0.2], ['sfx/whoosh.wav', T.voix + 917, 0.18],
  ['sfx/whoosh.wav', T.ministere - 4, 0.22], ['sfx/whoosh.wav', T.inclusion - 4, 0.22], ['sfx/whoosh.wav', T.inclusion + 136, 0.2], ['sfx/whoosh.wav', T.inclusion + 276, 0.2],
  ['sfx/whoosh.wav', T.site - 4, 0.2], ['sfx/whoosh.wav', T.fin - 4, 0.22],
  ['sfx/pop.wav', T.probleme + 370, 0.3], ['sfx/pop.wav', T.probleme + 445, 0.3], ['sfx/pop.wav', T.probleme + 520, 0.3], ['sfx/pop.wav', T.accroche + 168, 0.3],
  ['sfx/mouse-click.wav', T.voix + 135, 0.5], ['sfx/sonnerie.wav', T.voix + 142, 0.45, 95],
  ['sfx/dtmf-4.wav', 2140, 0.4], ['sfx/dtmf-2.wav', 2243, 0.4], ['sfx/dtmf-1.wav', 2342, 0.4], ['sfx/dtmf-9.wav', 2804, 0.4],
  ['sfx/page-turn.wav', T.reponse + 222 + 90, 0.15], ['sfx/page-turn.wav', T.reponse + 222 + 180, 0.15], ['sfx/page-turn.wav', T.reponse + 222 + 300, 0.15], ['sfx/page-turn.wav', T.reponse + 222 + 400, 0.15], ['sfx/page-turn.wav', T.reponse + 222 + 480, 0.15],
  ['sfx/ding.wav', T.reponse + 222 + 400, 0.2],
];
const volumeMusique = (f: number) => {
  let v = 0.7;
  if (f > 1985 && f < 2610) v = Math.min(v, interpolate(f, [1985, 2000, 2595, 2610], [0.7, 0.36, 0.36, 0.7], clamp));
  for (const [, d, l] of VOIX) v = Math.min(v, interpolate(f, [d - 10, d, d + l, d + l + 14], [v, 0.14, 0.14, v], clamp));
  return v;
};

export const TokamDemo: React.FC = () => {
  const scenes: [number, number, React.FC][] = [
    [T.accroche, T.probleme, Accroche], [T.probleme, T.reponse, Probleme], [T.reponse, T.voix, Reponse], [T.voix, T.ministere, Voix],
    [T.ministere, T.inclusion, Ministere], [T.inclusion, T.site, Inclusion], [T.site, T.fin, Site], [T.fin, DUREE, Fin],
  ];
  return (
    <AbsoluteFill style={{ background: C.encre }}>
      {scenes.map(([a, b, S], i) => (
        <Sequence key={i} from={a} durationInFrames={Math.min(DUREE, b + CHEV) - a}><S /></Sequence>
      ))}
      <Audio src={staticFile('musique/tokam-theme.wav')} volume={volumeMusique} />
      {VOIX.map(([s, d, l]) => <Sequence key={s} from={d} durationInFrames={l + 4}><Audio src={staticFile(s)} /></Sequence>)}
      {SFX.map(([s, d, v, l], i) => <Sequence key={i} from={d} durationInFrames={l ?? 120}><Audio src={staticFile(s)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};
