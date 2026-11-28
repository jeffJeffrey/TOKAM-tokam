/**
 * The DTMF state machine of the TOKAM phone line (SVI / IVR).
 *
 * Pure: `transition(state, event)` returns the next state and the effects the
 * caller must perform (play a recording, beep, start listening, transfer to a
 * human). No timers, no audio, no DOM — so every path a caller can take is
 * covered by tests, and the same machine can later drive a real telephony
 * gateway.
 *
 * Every `jouer` effect names a *human recording*. There is no effect that asks
 * for speech to be synthesised, by construction.
 */
import type { Langue } from '../catalogue.js';
import { clipDuTheme } from '../catalogue.js';

export type Ecran =
  | 'repos'
  | 'sonnerie'
  | 'accueil'
  | 'langue'
  | 'menu'
  | 'themes'
  | 'question'
  | 'traitement'
  | 'reponse'
  | 'je-ne-sais-pas'
  | 'alerte'
  | 'transfert'
  | 'au-revoir'
  | 'termine';

export interface ClipAJouer {
  /** Clip id without its language suffix, e.g. `ivr-03-menu`. */
  clip: string;
  langue: Langue;
}

export type Destinataire = 'travailleur_social' | 'relais' | 'rappel_relais';

export interface EtatSvi {
  ecran: Ecran;
  /** Language chosen by the caller, `null` until a key is pressed. */
  langue: Langue | null;
  enCours: ClipAJouer | null;
  /** Recordings still queued after `enCours`. */
  file: readonly ClipAJouer[];
  /** Last answer clip served, for the journal. */
  dernierTheme: string | null;
  transfert: Destinataire | null;
  /** Keys pressed during the call, for the screen of the handset. */
  touches: string;
}

export type ResultatQuestion =
  | { type: 'reponse'; clip: string }
  | { type: 'je_ne_sais_pas' }
  | { type: 'alerte' };

export type EvenementSvi =
  | { type: 'appeler' }
  | { type: 'decrocher' }
  | { type: 'touche'; touche: string }
  | { type: 'finClip' }
  | { type: 'questionTraitee'; resultat: ResultatQuestion }
  | { type: 'raccrocher' };

export interface JournalAppel {
  langue: Langue;
  canal: 'svi';
  theme: string | null;
  resultat: 'reponse' | 'je_ne_sais_pas' | 'alerte';
}

export type Effet =
  | { type: 'sonnerie' }
  | { type: 'jouer'; clip: ClipAJouer }
  | { type: 'arreter' }
  | { type: 'bip' }
  | { type: 'ecouter'; langue: Langue }
  | { type: 'traiterQuestion'; langue: Langue }
  | { type: 'transferer'; vers: Destinataire }
  /** The caller chose a language whose recordings are not in the corpus yet. */
  | { type: 'langueIndisponible'; langue: Langue }
  | { type: 'journal'; entree: JournalAppel }
  | { type: 'raccroche' };

export interface Transition {
  etat: EtatSvi;
  effets: Effet[];
}

export interface OptionsSvi {
  /** Language of the welcome message, before the caller has chosen. */
  langueAccueil?: Langue;
  /**
   * Languages offered on the line. A language whose voice is not recorded yet
   * is not offered with a synthetic voice: its key answers "not available yet".
   */
  languesDisponibles?: readonly Langue[];
  /** Languages in which the caller may ask in their own words (speech recognition). */
  languesAvecQuestion?: readonly Langue[];
}

interface OptionsCompletes {
  langueAccueil: Langue;
  languesDisponibles: readonly Langue[];
  languesAvecQuestion: readonly Langue[];
}

function completer(options: OptionsSvi): OptionsCompletes {
  return {
    langueAccueil: options.langueAccueil ?? 'fr',
    languesDisponibles: options.languesDisponibles ?? ['fr', 'en', 'pcm', 'ybb'],
    languesAvecQuestion: options.languesAvecQuestion ?? LANGUES_AVEC_QUESTION,
  };
}

export const TOUCHES_LANGUE: Readonly<Record<string, Langue>> = {
  '1': 'fr',
  '2': 'en',
  '3': 'pcm',
  '4': 'ybb',
};

/** Speech recognition exists for these languages only; Yemba navigates by keys. */
export const LANGUES_AVEC_QUESTION: readonly Langue[] = ['fr', 'en', 'pcm'];

export const ETAT_INITIAL: EtatSvi = {
  ecran: 'repos',
  langue: null,
  enCours: null,
  file: [],
  dernierTheme: null,
  transfert: null,
  touches: '',
};

/** The screen a recording belongs to, so the handset shows where the caller is. */
function ecranDuClip(clip: string, ecranActuel: Ecran): Ecran {
  if (clip === 'ivr-01-accueil') return 'accueil';
  if (clip === 'ivr-02-langue') return 'langue';
  if (clip === 'ivr-03-menu') return 'menu';
  if (clip === 'ivr-04-themes' || clip === 'ivr-05-question') return 'themes';
  if (clip === 'ivr-06-je-ne-sais-pas') return 'je-ne-sais-pas';
  if (clip === 'ivr-07-alerte') return 'alerte';
  if (clip === 'ivr-08-au-revoir') return 'au-revoir';
  if (clip.startsWith('m08-r')) return 'reponse';
  return ecranActuel;
}

/** Replaces the playlist: stops what plays, starts the first clip. */
function jouerListe(etat: EtatSvi, liste: readonly ClipAJouer[], extra: Effet[] = []): Transition {
  const [premier, ...reste] = liste;
  if (premier === undefined) return { etat, effets: extra };
  return {
    etat: {
      ...etat,
      ecran: ecranDuClip(premier.clip, etat.ecran),
      enCours: premier,
      file: reste,
    },
    effets: [{ type: 'arreter' }, ...extra, { type: 'jouer', clip: premier }],
  };
}

function menu(etat: EtatSvi, langue: Langue): Transition {
  return jouerListe({ ...etat, langue }, [{ clip: 'ivr-03-menu', langue }]);
}

function themes(etat: EtatSvi, langue: Langue, options: OptionsCompletes): Transition {
  const liste: ClipAJouer[] = [{ clip: 'ivr-04-themes', langue }];
  if (options.languesAvecQuestion.includes(langue)) liste.push({ clip: 'ivr-05-question', langue });
  return jouerListe(etat, liste);
}

function reponse(etat: EtatSvi, langue: Langue, clip: string): Transition {
  const suite = jouerListe({ ...etat, dernierTheme: clip }, [{ clip, langue }]);
  return {
    etat: suite.etat,
    effets: [
      ...suite.effets,
      { type: 'journal', entree: { canal: 'svi', langue, theme: clip, resultat: 'reponse' } },
    ],
  };
}

/** A child in danger: always reachable, always to a human. */
function alerte(etat: EtatSvi, langue: Langue): Transition {
  const suite = jouerListe({ ...etat, langue }, [{ clip: 'ivr-07-alerte', langue }]);
  return {
    etat: suite.etat,
    effets: [
      ...suite.effets,
      { type: 'journal', entree: { canal: 'svi', langue, theme: null, resultat: 'alerte' } },
    ],
  };
}

function jeNeSaisPas(etat: EtatSvi, langue: Langue): Transition {
  const suite = jouerListe(etat, [{ clip: 'ivr-06-je-ne-sais-pas', langue }]);
  return {
    etat: suite.etat,
    effets: [
      ...suite.effets,
      { type: 'journal', entree: { canal: 'svi', langue, theme: null, resultat: 'je_ne_sais_pas' } },
    ],
  };
}

function auRevoir(etat: EtatSvi, langue: Langue): Transition {
  return jouerListe(etat, [{ clip: 'ivr-08-au-revoir', langue }]);
}

function transferer(etat: EtatSvi, vers: Destinataire, effets: Effet[] = []): Transition {
  return {
    etat: { ...etat, ecran: 'transfert', transfert: vers, enCours: null, file: [] },
    effets: [...effets, { type: 'arreter' }, { type: 'transferer', vers }],
  };
}

function termine(etat: EtatSvi): Transition {
  return {
    etat: { ...etat, ecran: 'termine', enCours: null, file: [] },
    effets: [{ type: 'arreter' }, { type: 'raccroche' }],
  };
}

/** What happens once the queue of an answer, a refusal or an alert runs out. */
function finDeFile(etat: EtatSvi): Transition {
  const langue = etat.langue ?? 'fr';
  const termineClip = etat.enCours?.clip;
  const repos: EtatSvi = { ...etat, enCours: null };

  switch (termineClip) {
    case 'ivr-05-question':
      // "After the beep, speak, then press #".
      return {
        etat: { ...repos, ecran: 'question' },
        effets: [{ type: 'bip' }, { type: 'ecouter', langue }],
      };
    case 'ivr-06-je-ne-sais-pas':
      // The request goes to the commune's relay, who calls back. Then goodbye.
      return auRevoir({ ...repos, transfert: 'rappel_relais' }, langue);
    case 'ivr-07-alerte':
      return transferer(repos, 'travailleur_social');
    case 'ivr-08-au-revoir':
      return termine(repos);
    default:
      if (termineClip !== undefined && termineClip.startsWith('m08-r')) {
        // After an answer, back to the main menu — as any phone line does.
        return menu(repos, langue);
      }
      // A menu prompt has finished: wait for a key.
      return { etat: repos, effets: [] };
  }
}

function surTouche(etat: EtatSvi, touche: string, options: OptionsCompletes): Transition {
  const avecTouche: EtatSvi = { ...etat, touches: `${etat.touches}${touche}`.slice(-12) };
  const langue = avecTouche.langue;

  // 9 = child in danger, from anywhere in the call, before any other rule.
  if (touche === '9') return alerte(avecTouche, langue ?? 'fr');

  switch (etat.ecran) {
    case 'accueil':
    case 'langue': {
      const choisie = TOUCHES_LANGUE[touche];
      if (choisie === undefined) return { etat: avecTouche, effets: [] };
      if (!options.languesDisponibles.includes(choisie)) {
        return { etat: avecTouche, effets: [{ type: 'langueIndisponible', langue: choisie }] };
      }
      return menu(avecTouche, choisie);
    }
    case 'menu':
    case 'reponse': {
      if (langue === null) return { etat: avecTouche, effets: [] };
      if (touche === '1' && etat.ecran === 'menu') return reponse(avecTouche, langue, 'm08-r05-conseil-semaine');
      if (touche === '2' && etat.ecran === 'menu') return themes(avecTouche, langue, options);
      if (touche === '0') return transferer(avecTouche, 'relais');
      if (touche === '*') return menu(avecTouche, langue);
      if (touche === '#') return auRevoir(avecTouche, langue);
      // An unexpected key on the menu replays it, as a real line does.
      if (etat.ecran === 'menu') return menu(avecTouche, langue);
      return { etat: avecTouche, effets: [] };
    }
    case 'themes':
    case 'question': {
      if (langue === null) return { etat: avecTouche, effets: [] };
      const clip = clipDuTheme(touche);
      if (clip !== undefined) return reponse(avecTouche, langue, clip.id);
      if (touche === '0') return transferer(avecTouche, 'relais');
      if (touche === '*') return menu(avecTouche, langue);
      if (touche === '#' && etat.ecran === 'question') {
        return {
          etat: { ...avecTouche, ecran: 'traitement' },
          effets: [{ type: 'traiterQuestion', langue }],
        };
      }
      return { etat: avecTouche, effets: [] };
    }
    case 'je-ne-sais-pas':
    case 'au-revoir':
      if (langue !== null && touche === '*') return menu(avecTouche, langue);
      return { etat: avecTouche, effets: [] };
    default:
      return { etat: avecTouche, effets: [] };
  }
}

export function transition(etat: EtatSvi, evenement: EvenementSvi, options: OptionsSvi = {}): Transition {
  const reglages = completer(options);

  if (evenement.type === 'raccrocher') {
    if (etat.ecran === 'repos' || etat.ecran === 'termine') return { etat, effets: [] };
    return termine(etat);
  }

  switch (evenement.type) {
    case 'appeler':
      if (etat.ecran !== 'repos' && etat.ecran !== 'termine') return { etat, effets: [] };
      return { etat: { ...ETAT_INITIAL, ecran: 'sonnerie' }, effets: [{ type: 'sonnerie' }] };

    case 'decrocher':
      if (etat.ecran !== 'sonnerie') return { etat, effets: [] };
      // Welcome, then each language option said *in its own language*.
      return jouerListe(etat, [
        { clip: 'ivr-01-accueil', langue: reglages.langueAccueil },
        ...(['fr', 'en', 'pcm', 'ybb'] as const)
          .filter((langue) => reglages.languesDisponibles.includes(langue))
          .map((langue) => ({ clip: 'ivr-02-langue', langue })),
      ]);

    case 'finClip': {
      if (etat.enCours === null) return { etat, effets: [] };
      const [suivant, ...reste] = etat.file;
      if (suivant !== undefined) {
        return {
          etat: {
            ...etat,
            ecran: ecranDuClip(suivant.clip, etat.ecran),
            enCours: suivant,
            file: reste,
          },
          effets: [{ type: 'jouer', clip: suivant }],
        };
      }
      return finDeFile(etat);
    }

    case 'touche':
      if (etat.ecran === 'repos' || etat.ecran === 'termine' || etat.ecran === 'sonnerie') {
        return { etat, effets: [] };
      }
      if (etat.ecran === 'transfert' || etat.ecran === 'traitement') {
        // A human is on the line, or the question is being processed.
        return { etat: { ...etat, touches: `${etat.touches}${evenement.touche}`.slice(-12) }, effets: [] };
      }
      return surTouche(etat, evenement.touche, reglages);

    case 'questionTraitee': {
      if (etat.ecran !== 'traitement') return { etat, effets: [] };
      const langue = etat.langue ?? 'fr';
      const { resultat } = evenement;
      if (resultat.type === 'alerte') return alerte(etat, langue);
      if (resultat.type === 'je_ne_sais_pas') return jeNeSaisPas(etat, langue);
      return reponse(etat, langue, resultat.clip);
    }
  }
}

/** Keys the caller can press on each screen, for the on-screen hints. */
export function touchesDisponibles(etat: EtatSvi, options: OptionsSvi = {}): string[] {
  const { languesDisponibles, languesAvecQuestion } = completer(options);
  switch (etat.ecran) {
    case 'accueil':
    case 'langue':
      return [
        ...Object.entries(TOUCHES_LANGUE)
          .filter(([, langue]) => languesDisponibles.includes(langue))
          .map(([touche]) => touche),
        '9',
      ];
    case 'menu':
      return ['1', '2', '9', '0', '#'];
    case 'themes':
      return ['1', '2', '3', '4', '9', '0', '*'];
    case 'question':
      if (etat.langue !== null && !languesAvecQuestion.includes(etat.langue)) return ['1', '2', '3', '4', '9', '*'];
      return ['#', '1', '2', '3', '4', '9', '*'];
    case 'reponse':
      return ['*', '9', '0', '#'];
    default:
      return [];
  }
}
