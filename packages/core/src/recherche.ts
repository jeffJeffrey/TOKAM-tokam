import type { Langue } from './langue.js';

/**
 * Audio retrieval engine.
 *
 * The whole product rests on one rule: the system never composes an answer, it
 * *finds* one. This module ranks recorded segments against a question and hands
 * back the closest one, with its module, its sequence and its score. What it
 * returns is a pointer to a human recording — there is deliberately no code path
 * here that produces text or speech for a parent.
 *
 * Scoring is lexical (BM25) rather than vector-based. That is a deployment
 * choice, not a design ceiling: it needs no API key, no network and no model, so
 * the demo runs on a VPS or in a browser offline. `EntreeIndex.vecteur` is left
 * open for Mistral embeddings; see docs/adr/0005.
 */

export interface EntreeIndex {
  /** Segment identifier, e.g. `m08-s05-encouragement-ybb`. */
  id: string;
  moduleNumero: number;
  moduleTitre: string;
  sequenceOrdre: number;
  sequenceTitre: string;
  langue: Langue;
  /** Text spoken in the recording — what gets indexed. */
  texte: string;
  /** Relative path of the recording, `null` while it is not in the corpus yet. */
  cheminAudio: string | null;
  /** Reserved for Mistral embeddings. Unused by the lexical scorer. */
  vecteur?: readonly number[];
}

export interface Resultat {
  entree: EntreeIndex;
  /** Score relative to the best result, in [0, 1]. Ranking only. */
  score: number;
  /** Raw BM25 score. Comparable across segments, not across questions. */
  scoreBrut: number;
  /**
   * Share of the question's content words this segment actually matched.
   *
   * This, not [score], is what tells us whether the answer is on topic. The
   * relative score always puts the best result at 1, even when that best result
   * matched a single incidental word — so a threshold on it protects nothing.
   */
  couverture: number;
  /** Question words that actually matched — shown so the choice is auditable. */
  motsRetenus: string[];
}

/**
 * A segment must match at least this share of the question's content words.
 *
 * Learned the hard way: with a threshold on the relative score alone, "mon
 * voisin veut vendre sa moto" was answered with the discipline segment at
 * 100 %, because "veut" appears in "une bonne discipline ne veut pas dire
 * chatiment". One incidental word must never look like an answer.
 */
export const SEUIL_DE_COUVERTURE = 0.34;

/** Absolute BM25 floor, to reject a match on a single very common word. */
export const SEUIL_SCORE_BRUT = 1.2;

/**
 * French function words, plus the Pidgin equivalents most likely to appear in a
 * typed question. They carry no topic and would otherwise reward long segments.
 */
const MOTS_VIDES = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'au', 'aux',
  'ce', 'ces', 'cet', 'cette', 'que', 'qui', 'quoi', 'quel', 'quelle', 'quels',
  'quelles', 'est', 'sont', 'etre', 'ete', 'a', 'as', 'ai', 'ont', 'avoir',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'me', 'te',
  'se', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre',
  'nos', 'votre', 'vos', 'leur', 'leurs', 'et', 'ou', 'mais', 'donc', 'or',
  'ni', 'car', 'si', 'ne', 'pas', 'plus', 'pour', 'par', 'avec', 'sans', 'sur',
  'sous', 'dans', 'en', 'y', 'dont', 'comme', 'tout', 'tous', 'toute', 'toutes',
  'faire', 'fait', 'dire', 'dit', 'peut', 'peux', 'doit', 'dois', 'lui', 'eux',
  'veut', 'veux', 'vouloir', 'aller', 'va', 'vais', 'quand', 'comment', 'pourquoi',
  'alors', 'aussi', 'bien', 'tres', 'cela', 'ca', 'chez', 'apres', 'avant', 'encore',
  'wetin', 'na', 'for', 'dey', 'go', 'make', 'wey', 'i', 'you', 'we', 'the',
]);

/**
 * Light French suffix stripping, longest suffix first.
 *
 * This is not cosmetic. The guide is written in the imperative and the parent
 * asks in the infinitive: the official text says "quand vous **frappez** votre
 * enfant", the parent types "est-ce que je peux **frapper** mon enfant". Without
 * a common stem those two never meet, and the right recording is never found.
 * A full stemmer would be overkill; these endings cover the conjugations that
 * actually occur between a question and the guide.
 */
const SUFFIXES = [
  'issements', 'issement', 'ations', 'ation', 'ements', 'ement',
  'erions', 'eraient', 'erais', 'erait', 'eront', 'erons',
  'aient', 'ions', 'iez', 'ons', 'ent', 'ez', 'er', 'ir',
  'aux', 'ies', 'ie', 'es', 's', 'e',
];

/** Minimum stem length kept, so "les" or "ete" do not collapse to noise. */
const LONGUEUR_MINIMALE_RACINE = 4;

export function raciner(mot: string): string {
  for (const suffixe of SUFFIXES) {
    if (mot.endsWith(suffixe) && mot.length - suffixe.length >= LONGUEUR_MINIMALE_RACINE) {
      return mot.slice(0, mot.length - suffixe.length);
    }
  }
  return mot;
}

/**
 * Lowercases, strips accents and punctuation, drops function words, then stems.
 * Accent stripping matters here: a parent typing on a feature phone rarely
 * produces "é", and "châtiment" must match "chatiment" either way.
 */
export function decouperEnMots(texte: string): string[] {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((mot) => mot.length > 1 && !MOTS_VIDES.has(mot))
    .map(raciner);
}

interface Statistiques {
  /** Document frequency per term. */
  df: Map<string, number>;
  longueurMoyenne: number;
  nombreDocuments: number;
}

function calculerStatistiques(index: readonly EntreeIndex[]): Statistiques {
  const df = new Map<string, number>();
  let total = 0;

  for (const entree of index) {
    const mots = decouperEnMots(entree.texte);
    total += mots.length;
    for (const mot of new Set(mots)) {
      df.set(mot, (df.get(mot) ?? 0) + 1);
    }
  }

  return {
    df,
    longueurMoyenne: index.length === 0 ? 0 : total / index.length,
    nombreDocuments: index.length,
  };
}

// BM25 constants, standard values. k1 damps term repetition, b damps length.
const K1 = 1.5;
const B = 0.75;

function scoreBm25(
  motsRequete: readonly string[],
  entree: EntreeIndex,
  stats: Statistiques,
): { score: number; motsRetenus: string[] } {
  const motsDocument = decouperEnMots(entree.texte);
  const frequences = new Map<string, number>();
  for (const mot of motsDocument) {
    frequences.set(mot, (frequences.get(mot) ?? 0) + 1);
  }

  let score = 0;
  const motsRetenus: string[] = [];

  for (const mot of new Set(motsRequete)) {
    const tf = frequences.get(mot);
    if (tf === undefined) continue;

    motsRetenus.push(mot);
    const df = stats.df.get(mot) ?? 0;
    const idf = Math.log(
      1 + (stats.nombreDocuments - df + 0.5) / (df + 0.5),
    );
    const normalisation =
      stats.longueurMoyenne === 0
        ? 1
        : 1 - B + (B * motsDocument.length) / stats.longueurMoyenne;
    score += idf * ((tf * (K1 + 1)) / (tf + K1 * normalisation));
  }

  return { score, motsRetenus };
}

export interface OptionsRecherche {
  /** Restrict to one language. A parent hears their own language, or nothing. */
  langue?: Langue;
  /** Number of results to return. */
  limite?: number;
  /** Only segments whose recording exists in the corpus. */
  seulementEnregistres?: boolean;
}

/**
 * Ranks the index against a question. Scores are normalised against the best
 * result so the threshold means the same thing whatever the question length.
 */
export function rechercher(
  question: string,
  index: readonly EntreeIndex[],
  options: OptionsRecherche = {},
): Resultat[] {
  const { langue, limite = 3, seulementEnregistres = false } = options;

  const candidats = index.filter((entree) => {
    if (langue !== undefined && entree.langue !== langue) return false;
    if (seulementEnregistres && entree.cheminAudio === null) return false;
    return true;
  });

  const motsRequete = decouperEnMots(question);
  if (motsRequete.length === 0 || candidats.length === 0) return [];

  const stats = calculerStatistiques(candidats);
  const bruts = candidats.map((entree) => ({
    entree,
    ...scoreBm25(motsRequete, entree, stats),
  }));

  const meilleur = Math.max(...bruts.map((resultat) => resultat.score));
  if (meilleur <= 0) return [];

  const nombreDeMots = new Set(motsRequete).size;

  return bruts
    .filter((resultat) => resultat.score > 0)
    .map((resultat) => ({
      entree: resultat.entree,
      motsRetenus: resultat.motsRetenus,
      scoreBrut: resultat.score,
      score: resultat.score / meilleur,
      couverture: resultat.motsRetenus.length / nombreDeMots,
    }))
    .sort((a, b) => b.scoreBrut - a.scoreBrut)
    .slice(0, limite);
}

export interface Reponse {
  /** `null` when nothing scored above the confidence threshold. */
  meilleur: Resultat | null;
  autres: Resultat[];
  /**
   * True when the system declines to answer. The caller must then offer a real
   * human contact — never a generated answer, never the least-bad segment.
   */
  jeNeSaisPas: boolean;
}

/**
 * The answer served to a parent. Out of the guide's scope, the system says so.
 */
export function repondre(
  question: string,
  index: readonly EntreeIndex[],
  options: OptionsRecherche = {},
): Reponse {
  const resultats = rechercher(question, index, options);
  const meilleur = resultats[0];

  const surLeSujet =
    meilleur !== undefined &&
    meilleur.couverture >= SEUIL_DE_COUVERTURE &&
    meilleur.scoreBrut >= SEUIL_SCORE_BRUT;

  if (!surLeSujet) {
    return { meilleur: null, autres: resultats, jeNeSaisPas: true };
  }

  return { meilleur, autres: resultats.slice(1), jeNeSaisPas: false };
}
