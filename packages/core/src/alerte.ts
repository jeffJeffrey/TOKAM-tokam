/**
 * Alert detection.
 *
 * Some things a parent types are not questions to be answered — they are
 * disclosures of harm. When one arrives, the system stops: no segment, no
 * retrieval, no "I don't know". It routes to a real person.
 *
 * Two design choices, both deliberate:
 *
 * 1. **Detection runs before retrieval and short-circuits it.** A disclosure of
 *    violence must never be met with a recording about discipline techniques.
 *
 * 2. **It over-triggers on purpose.** A false alert costs a parent one screen
 *    offering a human contact. A missed one costs a child. The asymmetry is not
 *    close, so the wording here is broad and the threshold is one match.
 *
 * What it must *not* do is fire on the questions the programme exists to answer.
 * "Est-ce que je peux frapper mon enfant ?" is the central question of module 8;
 * it deserves the guide's answer, not an alert. So the vocabulary below targets
 * severity and immediacy — weapons, blood, sexual violence, death, self-harm —
 * not the ordinary vocabulary of discipline.
 */

import { decouperEnMots, raciner } from './recherche.js';

export type CategorieAlerte =
  | 'violence_sexuelle'
  | 'danger_vital'
  | 'violence_grave'
  | 'detresse_suicidaire';

export interface Alerte {
  categorie: CategorieAlerte;
  /** Stemmed terms that triggered it, so a human can review the decision. */
  termesDeclencheurs: string[];
  /** What the interface must say. Never a piece of advice. */
  message: string;
}

/**
 * Trigger vocabulary, stored as stems so it matches whatever form is typed.
 * French first, then the Pidgin forms most likely on a feature phone.
 */
const VOCABULAIRE: Record<CategorieAlerte, string[]> = {
  violence_sexuelle: [
    'viol', 'violee', 'violer', 'abus', 'attouchement', 'inceste', 'pedophil',
    'sexuel', 'penetr', 'deshabill', 'nudite', 'rapesex',
  ],
  danger_vital: [
    'tuer', 'tue', 'mourir', 'mort', 'egorg', 'poignard', 'couteau', 'machette',
    'arme', 'brule', 'brulure', 'sang', 'saigne', 'etrangl', 'noyer', 'empoisonn',
    'kill', 'die',
  ],
  violence_grave: [
    'battu', 'battue', 'tabass', 'cogne', 'rouer', 'fracture', 'casse', 'blesse',
    'blessure', 'hopital', 'sequestr', 'enferme', 'affame', 'menace', 'bat',
    'beat', 'wound',
  ],
  detresse_suicidaire: [
    'suicid', 'pendre', 'sauter', 'disparaitre', 'plusenvie', 'desespoir',
    'insupportable',
  ],
};

const MESSAGES: Record<CategorieAlerte, string> = {
  violence_sexuelle:
    "Ce que vous decrivez demande une reponse humaine immediate, pas un enregistrement. Vous etes mis en relation avec un travailleur social.",
  danger_vital:
    "Il y a un danger immediat. Le systeme ne repond pas a cela : vous etes mis en relation avec un travailleur social maintenant.",
  violence_grave:
    "Ce que vous decrivez depasse ce que ce service peut traiter. Vous etes mis en relation avec un travailleur social.",
  detresse_suicidaire:
    "Ce que vous exprimez merite d etre entendu par quelqu un. Vous etes mis en relation avec un travailleur social.",
};

/** Order of examination: the most serious category wins when several match. */
const ORDRE: CategorieAlerte[] = [
  'violence_sexuelle',
  'danger_vital',
  'detresse_suicidaire',
  'violence_grave',
];

/**
 * Inspects a question before any retrieval happens.
 * Returns `null` when nothing in it signals harm.
 */
export function detecterAlerte(question: string): Alerte | null {
  const mots = new Set(decouperEnMots(question));
  // Raw stems too: the stopword filter would drop short words like "bat".
  const bruts = new Set(
    question
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((mot) => mot.length > 1)
      .map(raciner),
  );

  for (const categorie of ORDRE) {
    const termesDeclencheurs = VOCABULAIRE[categorie].filter((terme) => {
      const racine = raciner(terme);
      return (
        mots.has(racine) ||
        bruts.has(racine) ||
        [...bruts].some((mot) => mot.startsWith(racine) && racine.length >= 4)
      );
    });

    if (termesDeclencheurs.length > 0) {
      return {
        categorie,
        termesDeclencheurs,
        message: MESSAGES[categorie],
      };
    }
  }

  return null;
}
