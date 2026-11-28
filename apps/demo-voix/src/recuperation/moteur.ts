/**
 * The engine as the interface uses it: alert first, then hybrid retrieval when
 * the embedding model is on the device, lexical otherwise. Same function for
 * the phone line, the open question and the voice note.
 */
import { LANGUES } from '../catalogue.js';
import { estEnregistre, indexVoix } from '../donnees.js';
import { etatModele, vectoriserQuestion } from '../modeles/client.js';
import { detecterAlerteVoix } from './alerte-voix.js';
import { decider, type Decision } from './fusion.js';

/** Confidence above which a voiceless guide match is announced as such. */
export const SEUIL_GUIDE_SANS_VOIX = 0.75;

export type DecisionMesuree = Decision & { dureeMs: number };

export async function chercher(question: string): Promise<DecisionMesuree> {
  const debut = performance.now();
  // Alert detection does not wait for any model.
  if (detecterAlerteVoix(question) !== null) {
    return { ...decider(question, indexVoix().documents), dureeMs: performance.now() - debut };
  }
  const vecteur = etatModele('embeddings').etat === 'pret' ? await vectoriserQuestion(question) : null;
  const decision = decider(question, indexVoix().documents, { vecteurRequete: vecteur });
  const dureeMs = performance.now() - debut;

  // The guide answers it, but no human has recorded that answer yet: the system
  // must not read text aloud — it says so and hands over to a person.
  // "The guide covers it" is only claimed on a strong match (calibration: a
  // fever question reached 0.64 on an unrelated parent sheet of module 7).
  if (decision.type === 'reponse' && !LANGUES.some((l) => estEnregistre(decision.clip, l))) {
    const guideSansVoix = decision.meilleur.confiance >= SEUIL_GUIDE_SANS_VOIX;
    return { type: 'je_ne_sais_pas', meilleur: decision.meilleur, guideSansVoix, autres: decision.autres, mode: decision.mode, dureeMs };
  }
  return { ...decision, dureeMs };
}
