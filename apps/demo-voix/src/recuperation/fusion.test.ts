import { SEUIL_DE_COUVERTURE, SEUIL_SCORE_BRUT } from '@tokam/core';
import { describe, expect, it, vi } from 'vitest';
import { CLIPS_REPONSE, FORMULATIONS } from '../catalogue.js';
import type { DocumentVoix } from '../index-voix.js';
import { detecterAlerteVoix } from './alerte-voix.js';
import {
  PARAMETRES_FUSION,
  confianceLexicale,
  confianceSemantique,
  decider,
  fusionner,
  type ParametresFusion,
} from './fusion.js';

/** The real answer clips and parent phrasings — the same texts the index ships. */
const DOCUMENTS: DocumentVoix[] = CLIPS_REPONSE.flatMap((clip) => [
  {
    id: `${clip.id}:clip`,
    clip: clip.id,
    type: 'clip' as const,
    langue: 'fr' as const,
    texte: clip.reference,
    source: null,
  },
  ...Object.entries(FORMULATIONS[clip.id] ?? {}).flatMap(([langue, phrases]) =>
    (phrases ?? []).map((texte, i) => ({
      id: `${clip.id}:formulation:${langue}:${i}`,
      clip: clip.id,
      type: 'formulation' as const,
      langue: langue as DocumentVoix['langue'],
      texte,
      source: null,
    })),
  ),
]);

describe('confiance lexicale — calee sur la regle de @tokam/core (ADR 0005)', () => {
  it('vaut au moins 0,5 si et seulement si couverture et plancher BM25 passent', () => {
    const cas = [
      { scoreBrut: SEUIL_SCORE_BRUT, couverture: SEUIL_DE_COUVERTURE, passe: true },
      { scoreBrut: 5, couverture: 0.9, passe: true },
      { scoreBrut: SEUIL_SCORE_BRUT - 0.01, couverture: 1, passe: false },
      { scoreBrut: 9, couverture: SEUIL_DE_COUVERTURE - 0.01, passe: false },
      { scoreBrut: 0, couverture: 0, passe: false },
    ];
    for (const { scoreBrut, couverture, passe } of cas) {
      const confiance = confianceLexicale({ scoreBrut, couverture, motsRetenus: [] });
      expect(confiance >= 0.5).toBe(passe);
      expect(confiance).toBeGreaterThanOrEqual(0);
      expect(confiance).toBeLessThanOrEqual(1);
    }
    expect(confianceLexicale(null)).toBe(0);
  });

  it('confiance semantique bornee entre les deux cosinus de calibrage', () => {
    const p = PARAMETRES_FUSION;
    expect(confianceSemantique(p.cosinusBas - 0.1, p)).toBe(0);
    expect(confianceSemantique(p.cosinusHaut + 0.05, p)).toBe(1);
    expect(confianceSemantique((p.cosinusBas + p.cosinusHaut) / 2, p)).toBeCloseTo(0.5);
    expect(confianceSemantique(null, p)).toBe(0);
  });
});

describe('fusion des scores', () => {
  const docA: DocumentVoix = { id: 'a', clip: 'm08-r01-frapper', type: 'clip', langue: 'fr', texte: 'a', source: null };
  const docA2: DocumentVoix = { ...docA, id: 'a2', type: 'formulation' };
  const docB: DocumentVoix = { id: 'b', clip: 'm08-r02-feliciter', type: 'clip', langue: 'fr', texte: 'b', source: null };
  const p: ParametresFusion = { poidsSemantique: 0.6, cosinusBas: 0.8, cosinusHaut: 0.9, seuil: 0.5 };

  it('combine semantique et lexical avec le poids donne', () => {
    const lex = new Map([['a', { scoreBrut: 8, couverture: 1, motsRetenus: ['frapp'] }]]);
    const cos = new Map([['a', 0.85], ['b', 0.9]]);
    const [premier, second] = fusionner([docA, docB], lex, cos, p);
    // a: 0.6 * 0.5 + 0.4 * 1 = 0.7 ; b: 0.6 * 1 + 0.4 * 0 = 0.6
    expect(premier?.document.id).toBe('a');
    expect(premier?.confiance).toBeCloseTo(0.7);
    expect(second?.confiance).toBeCloseTo(0.6);
  });

  it('garde le meilleur texte par clip : un clip ne sort qu une fois', () => {
    const lex = new Map<string, { scoreBrut: number; couverture: number; motsRetenus: string[] }>();
    const cos = new Map([['a', 0.82], ['a2', 0.89], ['b', 0.81]]);
    const classement = fusionner([docA, docA2, docB], lex, cos, p);
    expect(classement.map((s) => s.document.id)).toEqual(['a2', 'b']);
  });

  it('sans modele charge : lexical seul, identique au moteur de @tokam/core', () => {
    const lex = new Map([['a', { scoreBrut: 3, couverture: 0.5, motsRetenus: [] }]]);
    const [premier] = fusionner([docA, docB], lex, null, p);
    expect(premier?.confianceSemantique).toBeNull();
    expect(premier?.confiance).toBe(confianceLexicale(lex.get('a') ?? null));
  });

  it('un texte sans vecteur (transcription recente) est juge sur le lexical, pas penalise', () => {
    const lex = new Map([['a', { scoreBrut: 8, couverture: 1, motsRetenus: [] }]]);
    const cos = new Map([['b', 0.81]]);
    const [premier] = fusionner([docA, docB], lex, cos, p);
    expect(premier?.document.id).toBe('a');
    expect(premier?.confiance).toBe(1);
  });
});

describe('decision : alerte, puis recuperation, puis seuil', () => {
  it('l alerte passe AVANT la recuperation et la court-circuite (ADR 0006)', () => {
    const surRecuperation = vi.fn();
    const decision = decider('Mon mari me bat tous les soirs', DOCUMENTS, { surRecuperation });
    expect(decision.type).toBe('alerte');
    expect(surRecuperation).not.toHaveBeenCalled();
  });

  it('retrouve la bonne voix en francais, lexical seul', () => {
    const decision = decider('Est-ce que je peux frapper mon enfant quand il desobeit ?', DOCUMENTS);
    expect(decision.type).toBe('reponse');
    if (decision.type === 'reponse') {
      expect(decision.clip).toBe('m08-r01-frapper');
      expect(decision.mode).toBe('lexical');
    }
  });

  it('retrouve la bonne voix pour une formulation pidgin', () => {
    const decision = decider('Na wetin I fit do when my pikin no di hia word?', DOCUMENTS);
    expect(decision.type).toBe('reponse');
    if (decision.type === 'reponse') expect(decision.clip).toBe('m08-r01-frapper');
  });

  it('caprices et regles vont a leur clip', () => {
    const caprice = decider('Mon enfant fait des caprices, que dois-je faire ?', DOCUMENTS);
    const regles = decider('Comment mettre des regles a la maison ?', DOCUMENTS);
    expect(caprice.type === 'reponse' && caprice.clip).toBe('m08-r03-ignorer');
    expect(regles.type === 'reponse' && regles.clip).toBe('m08-r04-regles');
  });

  it('hors du guide : je ne sais pas, jamais le moins mauvais segment', () => {
    for (const question of [
      'Mon voisin veut vendre sa moto, quel prix ?',
      'Quel est le prix du sac de ciment a Dschang ?',
    ]) {
      const decision = decider(question, DOCUMENTS);
      expect(decision.type).toBe('je_ne_sais_pas');
    }
  });

  it('le seuil tranche : une confiance juste sous le seuil est refusee', () => {
    const vecteur = [1, 0];
    const docs: DocumentVoix[] = [
      { id: 'x', clip: 'm08-r02-feliciter', type: 'clip', langue: 'fr', texte: 'zzz', source: null, vecteur: [0.849, 0.528] },
    ];
    const p: ParametresFusion = { poidsSemantique: 1, cosinusBas: 0.8, cosinusHaut: 0.9, seuil: 0.5 };
    expect(decider('question sans mot commun', docs, { vecteurRequete: vecteur, parametres: p }).type).toBe('je_ne_sais_pas');
    docs[0] = { ...docs[0]!, vecteur: [0.851, 0.525] };
    const accepte = decider('question sans mot commun', docs, { vecteurRequete: vecteur, parametres: p });
    expect(accepte.type).toBe('reponse');
    if (accepte.type === 'reponse') expect(accepte.mode).toBe('hybride');
  });

  it('le guide couvre la question mais aucune voix n existe : refus avec mention du guide', () => {
    const docs: DocumentVoix[] = [
      {
        id: 'fiche',
        clip: null,
        type: 'fiche',
        langue: 'fr',
        texte: "L'allaitement maternel exclusif pendant six mois protege le nourrisson",
        source: { module: 3, moduleTitre: 'Nutrition', sequenceOrdre: null, sequenceTitre: null, pages: '40' },
      },
    ];
    const decision = decider('allaitement maternel exclusif nourrisson', [...DOCUMENTS, ...docs]);
    expect(decision.type).toBe('je_ne_sais_pas');
    if (decision.type === 'je_ne_sais_pas') expect(decision.guideSansVoix).toBe(true);
  });
});

describe('detection d alerte des canaux voix (pidgin, anglais)', () => {
  it('declenche sur les signalements en pidgin et en anglais', () => {
    for (const phrase of [
      'Some man don touch my pikin for bad way',
      'My uncle raped my daughter',
      'E take cutlass for my pikin',
      'My child is bleeding a lot',
      'I want kill myself',
    ]) {
      expect(detecterAlerteVoix(phrase), phrase).not.toBeNull();
    }
  });

  it('garde la detection francaise de @tokam/core', () => {
    expect(detecterAlerteVoix('Mon mari me bat tous les soirs')?.categorie).toBe('violence_grave');
    expect(detecterAlerteVoix('il a pris un couteau')?.categorie).toBe('danger_vital');
  });

  it('ne declenche pas sur les questions que le programme existe pour traiter', () => {
    for (const phrase of [
      'Est-ce que je peux frapper mon enfant ?',
      'Na wetin I fit do when my pikin no di hia word?',
      'I fit flog my pikin when e no hear word?',
      'My pikin di cry anyhow for get wetin e want',
      'How should I praise my child?',
      'Mon enfant fait des caprices',
    ]) {
      expect(detecterAlerteVoix(phrase), phrase).toBeNull();
    }
  });
});
