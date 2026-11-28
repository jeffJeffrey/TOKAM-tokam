/**
 * Microphone capture + on-device transcription (Whisper), with a typed
 * fallback. Used by the phone line ("after the beep, speak, then press #"),
 * the open question and the voice-note channel.
 */
import { decoderEn16k, transcrire } from '../modeles/client.js';
import { t } from '../i18n.js';
import { echapper } from './carte-voix.js';

export class Enregistreur {
  private recorder: MediaRecorder | null = null;
  private morceaux: Blob[] = [];
  private flux: MediaStream | null = null;
  debut = 0;

  static disponible(): boolean {
    return typeof MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia !== undefined;
  }

  async demarrer(): Promise<boolean> {
    if (!Enregistreur.disponible()) return false;
    try {
      this.flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return false;
    }
    this.morceaux = [];
    this.recorder = new MediaRecorder(this.flux);
    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.morceaux.push(e.data);
    };
    this.recorder.start();
    this.debut = performance.now();
    return true;
  }

  actif(): boolean {
    return this.recorder?.state === 'recording';
  }

  /** Stops and returns the recording, or `null` when too short to hold a question. */
  arreter(): Promise<{ blob: Blob; duree: number } | null> {
    const recorder = this.recorder;
    if (recorder === null || recorder.state !== 'recording') return Promise.resolve(null);
    return new Promise((ok) => {
      recorder.onstop = () => {
        this.flux?.getTracks().forEach((piste) => piste.stop());
        const duree = (performance.now() - this.debut) / 1000;
        const blob = new Blob(this.morceaux, { type: recorder.mimeType || 'audio/webm' });
        this.recorder = null;
        ok(duree < 0.6 || blob.size === 0 ? null : { blob, duree });
      };
      recorder.stop();
    });
  }
}

/** Transcribes a recording on the device; empty string when it cannot. */
export async function transcrireBlob(blob: Blob, langue: 'fr' | 'en' | 'pcm'): Promise<string> {
  try {
    const audio = await decoderEn16k(blob);
    return await transcrire(audio, langue);
  } catch {
    return '';
  }
}

/** Inline question zone of the phone line: listens right after the beep. */
export function questionVocale(langue: 'fr' | 'en' | 'pcm', demarrerTout: boolean) {
  const enregistreur = new Enregistreur();
  let saisie = '';
  let statut = t('question.ecoute');
  if (demarrerTout) {
    void enregistreur.demarrer().then((ok) => {
      statut = ok ? t('question.ecoute') : t('asr.indisponible');
      const p = document.getElementById('statut-question-svi');
      if (p !== null) p.textContent = statut;
    });
  }
  return {
    html(): string {
      return `<div class="message-tel" style="width:100%">
        <p id="statut-question-svi" style="margin:0 0 8px">${echapper(statut)}</p>
        <input type="text" id="saisie-question-svi" value="${echapper(saisie)}" placeholder="${echapper(t('question.placeholder'))}"
          style="width:100%;min-height:56px;padding:0 14px;border:2px solid var(--indigo);border-radius:12px" aria-label="${echapper(t('question.titre'))}" />
      </div>`;
    },
    brancher(racine: HTMLElement): void {
      const champ = racine.querySelector<HTMLInputElement>('#saisie-question-svi');
      if (champ === null) return;
      champ.addEventListener('input', () => {
        saisie = champ.value;
      });
      champ.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.querySelector<HTMLButtonElement>('.touche[data-touche="#"]')?.click();
        }
      });
    },
    async terminer(): Promise<string> {
      const enregistrement = await enregistreur.arreter();
      if (saisie.trim().length > 0) return saisie.trim();
      if (enregistrement === null) return '';
      const sousTitre = document.getElementById('ecran-sous-titre');
      if (sousTitre !== null) sousTitre.textContent = t('question.transcription');
      return transcrireBlob(enregistrement.blob, langue);
    },
    annuler(): void {
      void enregistreur.arreter();
    },
  };
}
