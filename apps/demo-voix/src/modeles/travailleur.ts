/**
 * Web Worker running the on-device models, so the interface never freezes.
 *
 * Two jobs only: turn a question into a vector (to *find* a recording) and turn
 * a parent's spoken question into text (French, English, Pidgin). Neither
 * produces speech. There is no text-to-speech model anywhere in TOKAM.
 */
import {
  CHEMIN_MODELES,
  CHEMIN_TRANSFORMERS,
  MODELE_ASR,
  MODELE_EMBEDDINGS,
  URL_TRANSFORMERS_CDN,
} from './config.js';

export type Quoi = 'embeddings' | 'asr';

export type MessageVersTravailleur =
  | { type: 'charger'; quoi: Quoi }
  | { type: 'vectoriser'; id: number; textes: string[] }
  | { type: 'transcrire'; id: number; audio: Float32Array; langue: 'fr' | 'en' | 'pcm' };

export type MessageDuTravailleur =
  | { type: 'progression'; quoi: Quoi; charge: number; total: number }
  | { type: 'pret'; quoi: Quoi; source: 'local' | 'distant' }
  | { type: 'vecteurs'; id: number; vecteurs: number[][] }
  | { type: 'texte'; id: number; texte: string }
  | { type: 'erreur'; id?: number; quoi?: Quoi; message: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
type Pipeline = (entree: any, options?: any) => Promise<any>;

const portee = self as unknown as {
  postMessage(message: MessageDuTravailleur, transfert?: Transferable[]): void;
  onmessage: ((evenement: MessageEvent<MessageVersTravailleur>) => void) | null;
  location: Location;
};
const base = new URL('./', portee.location.href).href;

let bibliotheque: Promise<any> | null = null;

/** The library is served by the deployment; the CDN is only a fallback. */
function chargerBibliotheque(): Promise<any> {
  bibliotheque ??= (async () => {
    let module: any;
    let wasm = `${base}${CHEMIN_TRANSFORMERS}`;
    try {
      module = await import(/* @vite-ignore */ `${base}${CHEMIN_TRANSFORMERS}transformers.min.js`);
    } catch {
      module = await import(/* @vite-ignore */ `${URL_TRANSFORMERS_CDN}transformers.min.js`);
      wasm = URL_TRANSFORMERS_CDN;
    }
    const { env } = module;
    env.allowLocalModels = true;
    env.localModelPath = `${base}${CHEMIN_MODELES}`;
    env.allowRemoteModels = true;
    // The service worker already keeps vendor/ offline: no second copy.
    env.useBrowserCache = false;
    env.backends.onnx.wasm.wasmPaths = wasm;
    env.backends.onnx.wasm.numThreads = (self as any).crossOriginIsolated
      ? Math.min(4, navigator.hardwareConcurrency || 2)
      : 1;
    return module;
  })();
  return bibliotheque;
}

const pipelines: Partial<Record<Quoi, Promise<Pipeline>>> = {};

function suiviProgression(quoi: Quoi) {
  const fichiers = new Map<string, { charge: number; total: number }>();
  return (info: { status: string; file?: string; loaded?: number; total?: number }) => {
    if (info.file === undefined) return;
    if (info.status === 'progress' || info.status === 'done') {
      const actuel = fichiers.get(info.file) ?? { charge: 0, total: 0 };
      const total = info.total ?? actuel.total;
      fichiers.set(info.file, { charge: info.status === 'done' ? total : (info.loaded ?? 0), total });
      let charge = 0;
      let totalGlobal = 0;
      for (const f of fichiers.values()) {
        charge += f.charge;
        totalGlobal += f.total;
      }
      portee.postMessage({ type: 'progression', quoi, charge, total: totalGlobal });
    }
  };
}

function charger(quoi: Quoi): Promise<Pipeline> {
  pipelines[quoi] ??= (async () => {
    const { pipeline } = await chargerBibliotheque();
    const progress_callback = suiviProgression(quoi);
    if (quoi === 'embeddings') {
      return (await pipeline('feature-extraction', MODELE_EMBEDDINGS, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback,
      })) as Pipeline;
    }
    return (await pipeline('automatic-speech-recognition', MODELE_ASR, {
      dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
      device: 'wasm',
      progress_callback,
    })) as Pipeline;
  })();
  pipelines[quoi]?.catch(() => {
    delete pipelines[quoi];
  });
  return pipelines[quoi];
}

const LANGUE_WHISPER = { fr: 'french', en: 'english', pcm: 'english' } as const;

portee.onmessage = async (evenement) => {
  const message = evenement.data;
  try {
    switch (message.type) {
      case 'charger':
        await charger(message.quoi);
        portee.postMessage({ type: 'pret', quoi: message.quoi, source: 'local' });
        break;
      case 'vectoriser': {
        const extracteur = await charger('embeddings');
        const sortie = await extracteur(message.textes, { pooling: 'mean', normalize: true });
        portee.postMessage({ type: 'vecteurs', id: message.id, vecteurs: sortie.tolist() as number[][] });
        break;
      }
      case 'transcrire': {
        const transcripteur = await charger('asr');
        const resultat = await transcripteur(message.audio, {
          language: LANGUE_WHISPER[message.langue],
          task: 'transcribe',
          chunk_length_s: 30,
        });
        const texte = Array.isArray(resultat) ? resultat.map((r) => r.text).join(' ') : resultat.text;
        portee.postMessage({ type: 'texte', id: message.id, texte: String(texte ?? '').trim() });
        break;
      }
    }
  } catch (erreur) {
    const id = 'id' in message ? message.id : undefined;
    const quoi = message.type === 'charger' ? message.quoi : undefined;
    portee.postMessage({
      type: 'erreur',
      ...(id !== undefined ? { id } : {}),
      ...(quoi !== undefined ? { quoi } : {}),
      message: erreur instanceof Error ? erreur.message : String(erreur),
    });
  }
};
