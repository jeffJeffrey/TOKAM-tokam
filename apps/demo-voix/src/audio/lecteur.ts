/**
 * Plays human recordings — and only human recordings.
 *
 * When a clip is not in the corpus yet, the player does NOT fall back to a
 * synthetic voice: it reports `enAttente`, the interface shows the clip's text
 * with a visible "awaiting recording" state, and a silent timer stands in for
 * the clip's duration so the call can go on.
 */
import type { FichierAudio } from '../index-voix.js';
import { contexteAudio } from './sons.js';

export interface Lecture {
  /** True when a human recording is playing; false = awaiting recording. */
  enregistre: boolean;
  /** Estimated or real duration, seconds. */
  duree: number;
  /** Resolves `true` at the natural end, `false` when interrupted. */
  fin: Promise<boolean>;
}

const OPUS_OK = (() => {
  try {
    return new Audio().canPlayType('audio/ogg; codecs=opus') !== '';
  } catch {
    return false;
  }
})();

export function urlAudio(fichier: FichierAudio | undefined): string | null {
  if (fichier === undefined) return null;
  return (OPUS_OK ? fichier.opus : null) ?? fichier.mp3 ?? fichier.opus;
}

/** Reading-time estimate for a pending clip, kept short so a demo flows. */
export function dureeEstimee(texte: string): number {
  const mots = texte.split(/\s+/).filter(Boolean).length;
  return Math.min(7, Math.max(2.5, mots / 3.2));
}

export class Lecteur {
  private readonly audio = new Audio();
  private analyseur: AnalyserNode | null = null;
  private readonly donnees = new Uint8Array(256);
  private arreterCourant: (() => void) | null = null;
  private debut = 0;
  private dureeCourante = 0;

  constructor() {
    this.audio.preload = 'auto';
  }

  /** Connects the analyser lazily (needs an AudioContext, i.e. a user gesture). */
  private brancher(): void {
    if (this.analyseur !== null) return;
    try {
      const ctx = contexteAudio();
      const source = ctx.createMediaElementSource(this.audio);
      this.analyseur = ctx.createAnalyser();
      this.analyseur.fftSize = 512;
      source.connect(this.analyseur);
      this.analyseur.connect(ctx.destination);
    } catch {
      this.analyseur = null;
    }
  }

  jouer(fichier: FichierAudio | undefined, texteSiAbsent: string): Lecture {
    this.arreter();
    const url = urlAudio(fichier);
    this.debut = performance.now();

    if (url === null) {
      const duree = dureeEstimee(texteSiAbsent);
      this.dureeCourante = duree;
      let fini: (v: boolean) => void = () => {};
      const fin = new Promise<boolean>((ok) => (fini = ok));
      const minuterie = setTimeout(() => fini(true), duree * 1000);
      this.arreterCourant = () => {
        clearTimeout(minuterie);
        fini(false);
      };
      return { enregistre: false, duree, fin };
    }

    this.brancher();
    this.audio.src = url;
    this.dureeCourante = fichier?.dureeSecondes ?? 0;
    const fin = new Promise<boolean>((ok) => {
      const terminer = (naturel: boolean) => {
        this.audio.onended = null;
        this.audio.onerror = null;
        ok(naturel);
      };
      this.audio.onended = () => terminer(true);
      this.audio.onerror = () => terminer(true);
      this.arreterCourant = () => {
        this.audio.pause();
        terminer(false);
      };
    });
    void this.audio.play().catch(() => this.arreterCourant?.());
    return { enregistre: true, duree: this.dureeCourante, fin };
  }

  arreter(): void {
    const arret = this.arreterCourant;
    this.arreterCourant = null;
    arret?.();
  }

  /** Playback progress in [0, 1]. */
  progression(): number {
    if (!this.audio.paused && Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
      return this.audio.currentTime / this.audio.duration;
    }
    if (this.dureeCourante <= 0) return 0;
    return Math.min(1, (performance.now() - this.debut) / 1000 / this.dureeCourante);
  }

  /** Voice level in [0, 1] for the waveform, 0 when nothing plays. */
  niveau(): number {
    if (this.analyseur === null || this.audio.paused) return 0;
    this.analyseur.getByteTimeDomainData(this.donnees);
    let somme = 0;
    for (const v of this.donnees) somme += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(somme / this.donnees.length) * 4);
  }

  enLecture(): boolean {
    return !this.audio.paused;
  }
}
