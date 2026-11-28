/**
 * Hybrid retrieval: lexical BM25 (ADR 0005) fused with multilingual embeddings.
 *
 * Order of operations is the safety contract:
 *   1. alert detection — a disclosure of harm short-circuits everything (ADR 0006);
 *   2. lexical + semantic scoring of every indexed text;
 *   3. one confidence per answer clip, and a threshold under which the system
 *      says "I don't know" and offers a human.
 *
 * What comes out is a pointer to a human recording, or a refusal. Never text to
 * be read out, never generated speech.
 *
 * Calibration of the lexical confidence is chosen so that, without embeddings,
 * the decision is *exactly* the rule of @tokam/core (coverage >= 0.34 and raw
 * BM25 >= 1.2): a lexical confidence is >= 0.5 if and only if that rule passes.
 * So the hybrid mode can only add understanding; the lexical fallback keeps the
 * behaviour the ADR tests pin down.
 */
import {
  SEUIL_DE_COUVERTURE,
  SEUIL_SCORE_BRUT,
  rechercher,
  type Alerte,
  type EntreeIndex,
} from '@tokam/core';
import type { DocumentVoix } from '../index-voix.js';
import { detecterAlerteVoix } from './alerte-voix.js';

export interface ParametresFusion {
  /** Weight of the semantic confidence in the hybrid score, in [0, 1]. */
  poidsSemantique: number;
  /** Cosine at or under which a text is considered unrelated. */
  cosinusBas: number;
  /** Cosine at or above which a text is considered a paraphrase. */
  cosinusHaut: number;
  /** Minimum confidence to serve a recording. */
  seuil: number;
}

/**
 * Calibrated on the real index with multilingual-e5-small (see the README,
 * "Calibrage"). The threshold is a safety setting: judge any change on false
 * positives, not on answer rate.
 */
export const PARAMETRES_FUSION: ParametresFusion = {
  poidsSemantique: 0.6,
  cosinusBas: 0.8,
  cosinusHaut: 0.9,
  seuil: 0.5,
};

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

export interface ScoreLexical {
  scoreBrut: number;
  couverture: number;
  motsRetenus: string[];
}

/**
 * Lexical confidence in [0, 1]. Equal to or above 0.5 exactly when the core
 * rule passes; below it, proportional to how close the match came.
 */
export function confianceLexicale(lexical: ScoreLexical | null): number {
  if (lexical === null || lexical.scoreBrut <= 0) return 0;
  const { scoreBrut, couverture } = lexical;
  const passe = couverture >= SEUIL_DE_COUVERTURE && scoreBrut >= SEUIL_SCORE_BRUT;
  if (passe) return 0.5 + 0.5 * clamp(couverture) * clamp(scoreBrut / 8);
  return 0.49 * clamp(couverture / SEUIL_DE_COUVERTURE) * clamp(scoreBrut / SEUIL_SCORE_BRUT);
}

export function confianceSemantique(cosinus: number | null, parametres: ParametresFusion): number {
  if (cosinus === null) return 0;
  return clamp((cosinus - parametres.cosinusBas) / (parametres.cosinusHaut - parametres.cosinusBas));
}

export interface ScoreDocument {
  document: DocumentVoix;
  lexical: ScoreLexical | null;
  cosinus: number | null;
  confianceLexicale: number;
  confianceSemantique: number | null;
  confiance: number;
}

export function produitScalaire(a: readonly number[], b: readonly number[]): number {
  let somme = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) somme += (a[i] ?? 0) * (b[i] ?? 0);
  return somme;
}

/**
 * Fuses the two signals and keeps the best text per answer clip, best first.
 * `cosinus` is `null` when the embedding model is not loaded: lexical only.
 */
export function fusionner(
  documents: readonly DocumentVoix[],
  lexicaux: ReadonlyMap<string, ScoreLexical>,
  cosinus: ReadonlyMap<string, number> | null,
  parametres: ParametresFusion = PARAMETRES_FUSION,
): ScoreDocument[] {
  const hybride = cosinus !== null && cosinus.size > 0;
  const parGroupe = new Map<string, ScoreDocument>();

  for (const document of documents) {
    const lexical = lexicaux.get(document.id) ?? null;
    const cos = hybride ? (cosinus.get(document.id) ?? null) : null;
    const confLex = confianceLexicale(lexical);
    // A text added after the last embedding run (e.g. a fresh transcription) has
    // no vector: it is judged on its lexical score alone rather than penalised.
    const confSem = cos === null ? null : confianceSemantique(cos, parametres);
    const confiance =
      confSem === null
        ? confLex
        : parametres.poidsSemantique * confSem + (1 - parametres.poidsSemantique) * confLex;

    if (confiance <= 0 && lexical === null) continue;

    const score: ScoreDocument = {
      document,
      lexical,
      cosinus: cos,
      confianceLexicale: confLex,
      confianceSemantique: confSem,
      confiance,
    };
    const groupe = document.clip ?? `guide:${document.id}`;
    const actuel = parGroupe.get(groupe);
    if (actuel === undefined || score.confiance > actuel.confiance) parGroupe.set(groupe, score);
  }

  return [...parGroupe.values()].sort((a, b) => b.confiance - a.confiance);
}

/** Lexical scores of every document, through the BM25 engine of @tokam/core. */
export function scoresLexicaux(question: string, documents: readonly DocumentVoix[]): Map<string, ScoreLexical> {
  const entrees: EntreeIndex[] = documents.map((document) => ({
    id: document.id,
    moduleNumero: document.source?.module ?? 0,
    moduleTitre: document.source?.moduleTitre ?? '',
    sequenceOrdre: document.source?.sequenceOrdre ?? 0,
    sequenceTitre: document.source?.sequenceTitre ?? '',
    langue: document.langue,
    texte: document.texte,
    cheminAudio: null,
  }));
  const resultats = rechercher(question, entrees, { limite: entrees.length });
  return new Map(
    resultats.map((resultat) => [
      resultat.entree.id,
      { scoreBrut: resultat.scoreBrut, couverture: resultat.couverture, motsRetenus: resultat.motsRetenus },
    ]),
  );
}

export function scoresSemantiques(
  vecteurRequete: readonly number[],
  documents: readonly DocumentVoix[],
): Map<string, number> {
  const scores = new Map<string, number>();
  for (const document of documents) {
    if (document.vecteur === undefined) continue;
    scores.set(document.id, produitScalaire(vecteurRequete, document.vecteur));
  }
  return scores;
}

export type Decision =
  | { type: 'alerte'; alerte: Alerte }
  | {
      type: 'reponse';
      /** Answer clip id, without language suffix. */
      clip: string;
      meilleur: ScoreDocument;
      autres: ScoreDocument[];
      mode: 'hybride' | 'lexical';
    }
  | {
      type: 'je_ne_sais_pas';
      /** Best candidate, shown for transparency; it did not pass the threshold. */
      meilleur: ScoreDocument | null;
      /** The guide covers the question but no voice is recorded for it yet. */
      guideSansVoix: boolean;
      autres: ScoreDocument[];
      mode: 'hybride' | 'lexical';
    };

export interface OptionsDecision {
  /** Normalised query embedding, `null` when the model is not available. */
  vecteurRequete?: readonly number[] | null;
  parametres?: ParametresFusion;
  /** Injected for tests: the retrieval must not run when an alert fires. */
  surRecuperation?: () => void;
}

export function decider(
  question: string,
  documents: readonly DocumentVoix[],
  options: OptionsDecision = {},
): Decision {
  // 1. Alert first. Nothing else runs.
  const alerte = detecterAlerteVoix(question);
  if (alerte !== null) return { type: 'alerte', alerte };

  options.surRecuperation?.();
  const parametres = options.parametres ?? PARAMETRES_FUSION;
  const vecteur = options.vecteurRequete ?? null;
  const mode = vecteur === null ? 'lexical' : 'hybride';

  // 2. Score.
  const lexicaux = scoresLexicaux(question, documents);
  const semantiques = vecteur === null ? null : scoresSemantiques(vecteur, documents);
  const classement = fusionner(documents, lexicaux, semantiques, parametres);

  // 3. Threshold.
  const [meilleur, ...autres] = classement;
  if (meilleur === undefined || meilleur.confiance < parametres.seuil) {
    return { type: 'je_ne_sais_pas', meilleur: meilleur ?? null, guideSansVoix: false, autres, mode };
  }
  if (meilleur.document.clip === null) {
    return { type: 'je_ne_sais_pas', meilleur, guideSansVoix: true, autres, mode };
  }
  return { type: 'reponse', clip: meilleur.document.clip, meilleur, autres: autres.slice(0, 3), mode };
}

/** The e5 family expects these prefixes; documents were embedded with "passage: ". */
export const PREFIXE_REQUETE = 'query: ';
export const PREFIXE_PASSAGE = 'passage: ';
