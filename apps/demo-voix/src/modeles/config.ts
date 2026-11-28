/**
 * Open models run on the device (browser), never a paid API.
 *
 * - Embeddings: multilingual-e5-small, int8 — French, English and (imperfectly)
 *   Cameroonian Pidgin. Only the *question* is embedded in the browser; the
 *   corpus vectors are precomputed at build time with the same library.
 * - Speech recognition: Whisper tiny, French / English / Pidgin only. There is
 *   no usable ASR for Yemba: in Yemba the caller navigates with the keypad.
 *
 * The library, its WebAssembly runtime and the model files are served by the
 * deployment itself (`vendor/`), so the demo depends on no CDN; the service
 * worker keeps them for offline use after the first load. Hugging Face is only
 * a fallback when a file is missing from `vendor/`.
 */
export const VERSION_TRANSFORMERS = '3.8.1';
export const CHEMIN_TRANSFORMERS = 'vendor/transformers/';
export const URL_TRANSFORMERS_CDN = `https://cdn.jsdelivr.net/npm/@huggingface/transformers@${VERSION_TRANSFORMERS}/dist/`;
export const CHEMIN_MODELES = 'vendor/modeles/';

export const MODELE_EMBEDDINGS = 'Xenova/multilingual-e5-small';
export const TAILLE_EMBEDDINGS_MO = 118;

export const MODELE_ASR = 'onnx-community/whisper-tiny';
export const TAILLE_ASR_MO = 41;
