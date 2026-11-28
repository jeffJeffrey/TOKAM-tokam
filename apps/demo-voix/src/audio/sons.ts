/**
 * Telephone sound effects, generated with WebAudio: DTMF tones, ringback, beep.
 * These are signalling tones, not speech — the only sounds TOKAM ever makes
 * itself. Every word a caller hears is a human recording (see lecteur.ts).
 */

/** ITU-T Q.23 dual-tone frequencies. */
export const FREQUENCES_DTMF: Readonly<Record<string, readonly [number, number]>> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477],
};

let contexte: AudioContext | null = null;

/** Must be called from a user gesture the first time (autoplay policy). */
export function contexteAudio(): AudioContext {
  contexte ??= new AudioContext();
  if (contexte.state === 'suspended') void contexte.resume();
  return contexte;
}

function tonalite(frequences: readonly number[], debut: number, duree: number, volume = 0.08): void {
  const ctx = contexteAudio();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, debut);
  gain.gain.linearRampToValueAtTime(volume, debut + 0.01);
  gain.gain.setValueAtTime(volume, debut + duree - 0.02);
  gain.gain.linearRampToValueAtTime(0, debut + duree);
  gain.connect(ctx.destination);
  for (const f of frequences) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    osc.connect(gain);
    osc.start(debut);
    osc.stop(debut + duree + 0.02);
  }
}

export function jouerDtmf(touche: string): void {
  const f = FREQUENCES_DTMF[touche];
  if (f === undefined) return;
  tonalite(f, contexteAudio().currentTime, 0.14);
}

/** Ringback tone (425 Hz, as on Cameroonian networks): `fois` rings, then resolves. */
export function jouerSonnerie(fois = 2): Promise<void> {
  const ctx = contexteAudio();
  const t0 = ctx.currentTime + 0.05;
  for (let i = 0; i < fois; i += 1) tonalite([425], t0 + i * 2.2, 1.2, 0.06);
  return new Promise((ok) => setTimeout(ok, (fois - 1) * 2200 + 1500));
}

export function jouerBip(): void {
  tonalite([1000], contexteAudio().currentTime, 0.35, 0.07);
}

/** Short "connecting" pattern while a call is handed to a human. */
export function jouerTransfert(): void {
  const ctx = contexteAudio();
  const t0 = ctx.currentTime + 0.05;
  for (let i = 0; i < 3; i += 1) tonalite([425], t0 + i * 0.6, 0.3, 0.05);
}

export function jouerRaccroche(): void {
  const ctx = contexteAudio();
  const t0 = ctx.currentTime + 0.02;
  for (let i = 0; i < 3; i += 1) tonalite([425], t0 + i * 0.4, 0.2, 0.05);
}
