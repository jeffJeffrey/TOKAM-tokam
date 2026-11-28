/**
 * Page-side handle on the model worker: load on demand, report progress,
 * embed a question, transcribe a recording. Everything degrades gracefully:
 * without the embedding model the engine is lexical; without speech
 * recognition the parent types.
 */
import { PREFIXE_REQUETE } from '../recuperation/fusion.js';
import type { MessageDuTravailleur, MessageVersTravailleur, Quoi } from './travailleur.js';

export type EtatModele =
  | { etat: 'absent' }
  | { etat: 'chargement'; part: number }
  | { etat: 'pret' }
  | { etat: 'erreur'; message: string };

type Ecouteur = (quoi: Quoi, etat: EtatModele) => void;

let travailleur: Worker | null = null;
let prochainId = 1;
const enAttente = new Map<number, { resoudre: (v: unknown) => void; rejeter: (e: Error) => void }>();
const etats: Record<Quoi, EtatModele> = { embeddings: { etat: 'absent' }, asr: { etat: 'absent' } };
const chargements: Partial<Record<Quoi, Promise<void>>> = {};
const resolveurs: Partial<Record<Quoi, { ok: () => void; ko: (e: Error) => void }>> = {};
const ecouteurs = new Set<Ecouteur>();

function changer(quoi: Quoi, etat: EtatModele): void {
  etats[quoi] = etat;
  for (const ecouteur of ecouteurs) ecouteur(quoi, etat);
}

function obtenir(): Worker {
  if (travailleur !== null) return travailleur;
  travailleur = new Worker(new URL('modeles.js', document.baseURI), { type: 'module' });
  travailleur.onmessage = (evenement: MessageEvent<MessageDuTravailleur>) => {
    const m = evenement.data;
    switch (m.type) {
      case 'progression':
        if (m.total > 0) changer(m.quoi, { etat: 'chargement', part: Math.min(0.99, m.charge / m.total) });
        break;
      case 'pret':
        changer(m.quoi, { etat: 'pret' });
        resolveurs[m.quoi]?.ok();
        break;
      case 'vecteurs':
        enAttente.get(m.id)?.resoudre(m.vecteurs);
        enAttente.delete(m.id);
        break;
      case 'texte':
        enAttente.get(m.id)?.resoudre(m.texte);
        enAttente.delete(m.id);
        break;
      case 'erreur':
        if (m.id !== undefined) {
          enAttente.get(m.id)?.rejeter(new Error(m.message));
          enAttente.delete(m.id);
        }
        if (m.quoi !== undefined) {
          changer(m.quoi, { etat: 'erreur', message: m.message });
          resolveurs[m.quoi]?.ko(new Error(m.message));
          delete chargements[m.quoi];
        }
        break;
    }
  };
  return travailleur;
}

function envoyer(message: MessageVersTravailleur, transfert: Transferable[] = []): void {
  obtenir().postMessage(message, transfert);
}

export function surEtatModele(ecouteur: Ecouteur): () => void {
  ecouteurs.add(ecouteur);
  return () => ecouteurs.delete(ecouteur);
}

export function etatModele(quoi: Quoi): EtatModele {
  return etats[quoi];
}

export function chargerModele(quoi: Quoi): Promise<void> {
  chargements[quoi] ??= new Promise<void>((ok, ko) => {
    resolveurs[quoi] = { ok, ko };
    changer(quoi, { etat: 'chargement', part: 0 });
    envoyer({ type: 'charger', quoi });
  });
  return chargements[quoi];
}

function demander<T>(construire: (id: number) => MessageVersTravailleur, transfert: Transferable[] = []): Promise<T> {
  const id = prochainId++;
  return new Promise<T>((resoudre, rejeter) => {
    enAttente.set(id, { resoudre: resoudre as (v: unknown) => void, rejeter });
    envoyer(construire(id), transfert);
  });
}

/** Query embedding, or `null` when the model is not ready (lexical fallback). */
export async function vectoriserQuestion(question: string): Promise<number[] | null> {
  if (etats.embeddings.etat !== 'pret') return null;
  try {
    const [vecteur] = await demander<number[][]>((id) => ({
      type: 'vectoriser',
      id,
      textes: [`${PREFIXE_REQUETE}${question}`],
    }));
    return vecteur ?? null;
  } catch {
    return null;
  }
}

/** Decodes any recorded blob to 16 kHz mono, the input Whisper expects. */
export async function decoderEn16k(blob: Blob): Promise<Float32Array> {
  const octets = await blob.arrayBuffer();
  const contexte = new AudioContext();
  const decode = await contexte.decodeAudioData(octets);
  await contexte.close();
  const hors = new OfflineAudioContext(1, Math.ceil(decode.duration * 16000), 16000);
  const source = hors.createBufferSource();
  source.buffer = decode;
  source.connect(hors.destination);
  source.start();
  const rendu = await hors.startRendering();
  return rendu.getChannelData(0).slice();
}

export async function transcrire(audio: Float32Array, langue: 'fr' | 'en' | 'pcm'): Promise<string> {
  await chargerModele('asr');
  return demander<string>((id) => ({ type: 'transcrire', id, audio, langue }), [audio.buffer]);
}
