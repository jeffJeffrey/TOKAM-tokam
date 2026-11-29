// Original soundtrack for the TOKAM demo video, synthesized from scratch (no samples).
// Warm afro-pop groove, 104 BPM, key of D major: kick, clap, rim, shaker, bass, pad, balafon/marimba.
// Also writes the generated sound effects (DTMF digits, ring tone, soft riser).
// Usage: node outils/musique.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000;
const BPM = 104;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const STEP = BEAT / 4;
const DUREE = 150;
const N = Math.ceil(DUREE * SR);

let graine = 12345;
const alea = () => ((graine = (graine * 1103515245 + 12345) >>> 0) / 4294967296);
const bruit = () => alea() * 2 - 1;
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function bus() { return [new Float32Array(N), new Float32Array(N)]; }
const drums = bus(), bass = bus(), pad = bus(), mallet = bus(), fx = bus();

function biquad(type, f, q) {
  const w = (2 * Math.PI * f) / SR, cs = Math.cos(w), a = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
  else { b0 = a; b1 = 0; b2 = -a; }
  const a0 = 1 + a, a1 = -2 * cs, a2 = 1 - a;
  const k = [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function ajoute(b, i, v, pan = 0) {
  if (i < 0 || i >= N) return;
  b[0][i] += v * Math.cos((pan + 1) * Math.PI / 4) * 1.414;
  b[1][i] += v * Math.sin((pan + 1) * Math.PI / 4) * 1.414;
}

// ---------- instruments ----------
const kicks = [];
function kick(t, v = 1) {
  kicks.push(t);
  const i0 = Math.round(t * SR); let ph = 0;
  for (let n = 0; n < 0.5 * SR; n++) {
    const x = n / SR;
    const f = 48 + 95 * Math.exp(-x * 32);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-x * 6.5) * Math.min(1, x * 800);
    let s = Math.sin(ph) * env;
    if (x < 0.004) s += bruit() * 0.25 * (1 - x / 0.004);
    ajoute(drums, i0 + n, Math.tanh(s * 1.4) * 0.7 * v);
  }
}
function clap(t, v = 1) {
  const i0 = Math.round(t * SR); const bp = biquad('bp', 1400, 1.1); const hp = biquad('hp', 600, 0.7);
  for (let n = 0; n < 0.25 * SR; n++) {
    const x = n / SR;
    let env = Math.exp(-Math.max(0, x - 0.02) * 22);
    if (x < 0.02) env = [0, 0.009, 0.018].reduce((a, o) => a + (x >= o ? Math.exp(-(x - o) * 300) : 0), 0) * 0.8;
    ajoute(drums, i0 + n, hp(bp(bruit())) * env * 0.55 * v, 0.05);
  }
}
function rim(t, v = 1) {
  const i0 = Math.round(t * SR);
  for (let n = 0; n < 0.05 * SR; n++) {
    const x = n / SR, env = Math.exp(-x * 90);
    ajoute(drums, i0 + n, (Math.sin(2 * Math.PI * 1750 * x) * 0.6 + Math.sin(2 * Math.PI * 820 * x) * 0.4) * env * 0.22 * v, -0.35);
  }
}
function shaker(t, v = 1) {
  const i0 = Math.round(t * SR); const hp = biquad('hp', 6500, 0.8);
  for (let n = 0; n < 0.07 * SR; n++) {
    const x = n / SR, env = Math.min(1, x / 0.006) * Math.exp(-x * 55);
    ajoute(drums, i0 + n, hp(bruit()) * env * 0.2 * v, 0.4);
  }
}
function basse(t, midi, dur, v = 1) {
  const i0 = Math.round(t * SR), f = hz(midi), lp = biquad('lp', 420, 0.9);
  for (let n = 0; n < (dur + 0.06) * SR; n++) {
    const x = n / SR;
    const env = Math.min(1, x / 0.006) * (x > dur ? Math.exp(-(x - dur) * 60) : 1) * (0.75 + 0.25 * Math.exp(-x * 5));
    const s = Math.sin(2 * Math.PI * f * x) + 0.35 * Math.sin(4 * Math.PI * f * x) + 0.12 * Math.sin(6 * Math.PI * f * x);
    ajoute(bass, i0 + n, lp(Math.tanh(s * 1.2)) * env * 0.55 * v);
  }
}
function nappe(t, notes, dur, v = 1) {
  const i0 = Math.round(t * SR);
  for (const m of notes) {
    const f = hz(m);
    const det = [-0.0045, 0, 0.0052];
    const ph = det.map(() => alea());
    for (let n = 0; n < (dur + 0.8) * SR; n++) {
      const x = n / SR;
      const env = Math.min(1, x / 0.35) * (x > dur ? Math.exp(-(x - dur) * 5) : 1);
      let l = 0, r = 0;
      det.forEach((d, k) => {
        const p = (ph[k] + f * (1 + d) * x) % 1;
        const saw = 2 * p - 1;
        if (k !== 2) l += saw; if (k !== 0) r += saw;
      });
      const i = i0 + n; if (i >= N) break;
      pad[0][i] += l * env * 0.05 * v; pad[1][i] += r * env * 0.05 * v;
    }
  }
}
function balafon(t, midi, v = 1, pan = 0) {
  const i0 = Math.round(t * SR), f = hz(midi);
  const parts = [[1, 1, 7], [3.93, 0.32, 26], [9.8, 0.1, 60], [2.01, 0.08, 14]];
  for (let n = 0; n < 1.0 * SR; n++) {
    const x = n / SR;
    let s = 0;
    for (const [m, a, d] of parts) s += a * Math.sin(2 * Math.PI * f * m * x) * Math.exp(-x * d);
    if (x < 0.003) s += bruit() * 0.3 * (1 - x / 0.003);
    ajoute(mallet, i0 + n, s * Math.min(1, x / 0.0015) * 0.3 * v, pan);
  }
}
function montee(t, dur, v = 1) {
  const i0 = Math.round(t * SR);
  let lp = biquad('lp', 300, 1);
  for (let n = 0; n < dur * SR; n++) {
    const x = n / SR, p = x / dur;
    if (n % 256 === 0) { const f = 300 + 7000 * p * p; const nl = biquad('lp', f, 2); lp = nl; }
    ajoute(fx, i0 + n, lp(bruit()) * p * p * 0.22 * v, Math.sin(x * 9) * 0.3);
  }
}

// ---------- arrangement ----------
const accords = [
  { racine: 38, notes: [62, 66, 69, 74] }, // D
  { racine: 35, notes: [59, 62, 66, 71] }, // Bm
  { racine: 31, notes: [59, 62, 67, 71] }, // G
  { racine: 33, notes: [61, 64, 69, 73] }, // A
];
// Balafon riff (2 bars), D major pentatonic: [step, midi]
const riffA = [[0, 81], [3, 78], [6, 81], [8, 83], [10, 81], [12, 78], [14, 76]];
const riffB = [[0, 74], [3, 76], [6, 78], [10, 81], [12, 86], [13, 83]];
const NB = Math.floor(DUREE / BAR);

for (let b = 0; b < NB; b++) {
  const t0 = b * BAR;
  const ac = accords[b % 4];
  const fin = b >= 63;
  const pause = b === 60;
  const voix = b >= 27 && b <= 41;
  const groove = b >= 4 && !pause && !fin;
  const plein = b >= 8 && !pause && !fin;
  const rif = (b >= 16 && b <= 26) || (b >= 42 && b <= 62);

  // pad
  if (b < 63) nappe(t0, ac.notes, BAR - 0.05, b < 4 ? 0.8 : 1);
  if (b === 63) nappe(t0, accords[0].notes.concat([78]), 3.6, 1.1);

  if (groove) {
    for (let s = 0; s < 16; s++) shaker(t0 + s * STEP + (s % 2 ? 0.012 : 0), s % 4 === 2 ? 1 : s % 2 ? 0.55 : 0.75);
    kick(t0, 1); kick(t0 + 8 * STEP, 0.95);
    if (plein) { kick(t0 + 6 * STEP, 0.55); if (b % 2) kick(t0 + 11 * STEP, 0.5); }
    // bass
    const r = ac.racine;
    basse(t0, r, 5 * STEP); basse(t0 + 6 * STEP, r, 3 * STEP, 0.85);
    basse(t0 + 10 * STEP, r + 7, 2 * STEP, 0.8); basse(t0 + 12 * STEP, r + 12, 1.5 * STEP, 0.75);
    basse(t0 + 14 * STEP, r + (b % 2 ? 4 : 3), 1.5 * STEP, 0.7);
  }
  if (plein) {
    clap(t0 + 4 * STEP); clap(t0 + 12 * STEP);
    for (const s of [3, 6, 10, 14]) rim(t0 + s * STEP, s === 10 ? 1 : 0.75);
  }
  // fills before section changes
  if ([15, 26, 41, 57].includes(b)) { clap(t0 + 13 * STEP, 0.6); clap(t0 + 14 * STEP, 0.75); clap(t0 + 15 * STEP, 0.9); }
  if ([15, 41, 59].includes(b)) montee(t0, BAR, b === 59 ? 0.8 : 1);
  if (b === 26) montee(t0 + BAR / 2, BAR / 2, 0.6);

  // balafon
  if (b === 2 || b === 3) { balafon(t0, 81, 0.6, 0.3); balafon(t0 + 8 * STEP, 78, 0.5, -0.3); }
  if (b === 3) balafon(t0 + 14 * STEP, 74, 0.5, 0.2);
  if (rif || pause) {
    const riff = b % 2 === 0 ? riffA : riffB;
    riff.forEach(([s, m], k) => balafon(t0 + s * STEP, m, (0.7 + 0.3 * alea()) * (pause ? 0.9 : 0.75), k % 2 ? 0.35 : -0.35));
    if (b >= 50 && b <= 59 && !pause) riff.forEach(([s, m]) => s % 4 === 2 || s === 0 ? balafon(t0 + s * STEP + STEP, m + 12, 0.25, 0.6) : 0);
  }
  if (b === 63) { balafon(t0, 74, 0.9, 0); balafon(t0, 86, 0.5, 0.2); kick(t0, 0.9); }
  if (voix && b % 4 === 0) balafon(t0, 81, 0.35, 0.4);
}

// ---------- processing ----------
// pad: two-pole low-pass, opens up after the intro; sidechain pump from kicks
{
  const lpL = [biquad('lp', 1700, 0.7), biquad('lp', 1700, 0.7)], lpR = [biquad('lp', 1700, 0.7), biquad('lp', 1700, 0.7)];
  const intro = [biquad('lp', 520, 0.7), biquad('lp', 520, 0.7)];
  kicks.sort((a, b) => a - b);
  let k = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    while (k + 1 < kicks.length && kicks[k + 1] <= t) k++;
    const dk = kicks.length && kicks[k] <= t ? t - kicks[k] : 9;
    const pump = 1 - 0.38 * Math.exp(-dk * 9);
    let l = lpL[1](lpL[0](pad[0][i])), r = lpR[1](lpR[0](pad[1][i]));
    if (t < 4 * BAR) { const m = Math.min(1, t / (4 * BAR)); l = intro[0](l) * (1 - m) + l * m; r = intro[1](r) * (1 - m) + r * m; }
    pad[0][i] = l * pump; pad[1][i] = r * pump;
  }
}
// mallet: dotted-eighth echo with damped feedback
{
  const d = Math.round(STEP * 3 * SR), lp = [biquad('lp', 2500, 0.7), biquad('lp', 2500, 0.7)];
  for (let i = d; i < N; i++) {
    mallet[0][i] += lp[0](mallet[1][i - d]) * 0.28;
    mallet[1][i] += lp[1](mallet[0][i - d]) * 0.28;
  }
}
// small room reverb (Schroeder) on pad + mallet send
function reverb(src, mix) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((n) => Math.round(n * SR / 44100));
  const out = bus();
  for (const ch of [0, 1]) {
    const ins = new Float32Array(N);
    for (let i = 0; i < N; i++) ins[i] = src.reduce((a, b) => a + b[ch][i], 0);
    const acc = new Float32Array(N);
    for (const c0 of combs) {
      const c = c0 + ch * 23; const buf = new Float32Array(c); let p = 0, f = 0;
      for (let i = 0; i < N; i++) { const y = buf[p]; f = y * 0.75 + f * 0.25; buf[p] = ins[i] * 0.5 + f * 0.82; acc[i] += y; p = (p + 1) % c; }
    }
    for (const a0 of [556, 441]) {
      const a = a0 + ch * 11; const buf = new Float32Array(a); let p = 0;
      for (let i = 0; i < N; i++) { const b = buf[p]; const y = -acc[i] * 0.5 + b; buf[p] = acc[i] + b * 0.5; acc[i] = y; p = (p + 1) % a; }
    }
    for (let i = 0; i < N; i++) out[ch][i] = acc[i] * mix / combs.length;
  }
  return out;
}
const rv = reverb([pad, mallet], 0.5);

const L = new Float32Array(N), R = new Float32Array(N);
const gains = { drums: 0.85, bass: 0.5, pad: 1.05, mallet: 1.1, fx: 0.7, rv: 0.6 };
const hpM = [biquad('hp', 30, 0.7), biquad('hp', 30, 0.7)];
for (let i = 0; i < N; i++) {
  const t = i / SR;
  let fade = Math.min(1, t / 1.5);
  if (t > DUREE - 4) fade *= Math.max(0, (DUREE - t) / 4);
  for (const ch of [0, 1]) {
    let s = drums[ch][i] * gains.drums + bass[ch][i] * gains.bass + pad[ch][i] * gains.pad + mallet[ch][i] * gains.mallet + fx[ch][i] * gains.fx + rv[ch][i] * gains.rv;
    s = hpM[ch](s) * fade;
    (ch ? R : L)[i] = s;
  }
}
// gentle bus compression + soft clip, normalize to -1 dBFS peak
{
  let env = 0; const att = Math.exp(-1 / (0.005 * SR)), rel = Math.exp(-1 / (0.15 * SR));
  let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const pre = 0.7 / pk;
  for (let i = 0; i < N; i++) {
    const l = L[i] * pre, r = R[i] * pre, a = Math.max(Math.abs(l), Math.abs(r));
    env = a > env ? att * env + (1 - att) * a : rel * env + (1 - rel) * a;
    const db = 20 * Math.log10(env + 1e-9), th = -12, ratio = 2.5;
    const g = db > th ? Math.pow(10, ((th + (db - th) / ratio) - db) / 20) : 1;
    L[i] = Math.tanh(l * g * 1.6) / 1.6; R[i] = Math.tanh(r * g * 1.6) / 1.6;
  }
  pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const k = 0.89 / pk; for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; }
}

function wav(chemin, chans) {
  const n = chans[0].length, nc = chans.length;
  const buf = Buffer.alloc(44 + n * nc * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * nc * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(nc, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * nc * 2, 28); buf.writeUInt16LE(nc * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * nc * 2, 40);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chans[c][i])) * 32767), o); o += 2; }
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, buf);
}
wav(join(racine, 'public', 'musique', 'tokam-theme.wav'), [L, R]);

// ---------- sound effects ----------
const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336] };
for (const [k, [a, b]] of Object.entries(DTMF)) {
  const n = Math.round(0.18 * SR), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / SR; const env = Math.min(1, x / 0.004, (0.18 - x) / 0.01); s[i] = (Math.sin(2 * Math.PI * a * x) + Math.sin(2 * Math.PI * b * x)) * 0.3 * env; }
  wav(join(racine, 'public', 'sfx', `dtmf-${k}.wav`), [s, s]);
}
{ // ring-back tone: 440 Hz, 1.2 s on / 0.8 s off, twice
  const d = 3.4, n = Math.round(d * SR), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / SR, c = x % 2; const on = c < 1.2 ? Math.min(1, c / 0.01, (1.2 - c) / 0.02) : 0; s[i] = Math.sin(2 * Math.PI * 440 * x) * 0.28 * on; }
  wav(join(racine, 'public', 'sfx', 'sonnerie.wav'), [s, s]);
}
{ // soft notification "pop" for UI reveals
  const n = Math.round(0.25 * SR), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / SR; s[i] = Math.sin(2 * Math.PI * (880 + 600 * Math.exp(-x * 40)) * x) * Math.exp(-x * 22) * 0.35; }
  wav(join(racine, 'public', 'sfx', 'pop.wav'), [s, s]);
}
console.log('ok', NB, 'mesures');
