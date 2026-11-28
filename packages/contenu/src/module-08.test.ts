import { describe, expect, it } from 'vitest';
import { SequenceSchema, verifierMinutage } from '@tokam/core';
import { MODULE_08, moduleParNumero, trousDeContenu } from './index.js';

describe('Module 8 — Discipline positive', () => {
  it('satisfait le schema de domaine', () => {
    expect(MODULE_08.numero).toBe(8);
    expect(moduleParNumero(8)).toBe(MODULE_08);
  });

  /**
   * The sequence list is the guide's own "deroulement sequentiel" table, not a
   * generic skeleton: module 8 folds the welcome, the previous homework review
   * and the agenda into a single opening sequence, and closes on the session
   * evaluation with no separate closing sequence.
   */
  it('suit le deroulement sequentiel du guide', () => {
    const types = MODULE_08.sequences.map((sequence) => sequence.type);
    expect(MODULE_08.sequences).toHaveLength(9);
    expect(types).toEqual([
      'accueil',
      'expose',
      'brainstorming',
      'brise_glace',
      'jeu_de_role',
      'jeu_de_role',
      'travaux_groupe',
      'devoir',
      'evaluation_session',
    ]);
  });

  it('totalise les 120 minutes annoncees par le guide', () => {
    const minutage = verifierMinutage(MODULE_08);
    expect(minutage.cumulMinutes).toBe(120);
    expect(minutage.coherent).toBe(true);
    expect(minutage.sequencesSansDuree).toEqual([]);
  });

  it("n'invente pas de slogan pour un module qui n'en a pas", () => {
    // Seul le module 2 porte des slogans dans le guide. Remplir ce champ
    // reviendrait a preter des mots au ministere.
    expect(MODULE_08.slogan).toBeNull();
    expect(MODULE_08.messagesCles).toHaveLength(4);
  });

  it('place le brise-glace avant l evaluation de la session', () => {
    const ordreBriseGlace = MODULE_08.sequences.find((s) => s.type === 'brise_glace')?.ordre;
    const ordreEvaluation = MODULE_08.sequences.find((s) => s.type === 'evaluation_session')?.ordre;
    expect(ordreBriseGlace).toBeDefined();
    expect(ordreEvaluation).toBeDefined();
    expect(ordreBriseGlace ?? Infinity).toBeLessThan(ordreEvaluation ?? -Infinity);
  });

  it('donne a chaque sequence un identifiant de segment par langue du corpus', () => {
    for (const sequence of MODULE_08.sequences) {
      const langues = sequence.segmentsAudio.map((id) => id.split('-').at(-1));
      expect(new Set(langues)).toEqual(new Set(['fr', 'pcm', 'ybb']));
    }
  });

  it('nomme les segments audio selon la convention m08-sNN-...-langue', () => {
    for (const sequence of MODULE_08.sequences) {
      const prefixe = `m08-s${String(sequence.ordre).padStart(2, '0')}-`;
      for (const id of sequence.segmentsAudio) {
        expect(id.startsWith(prefixe)).toBe(true);
      }
    }
  });

  it('n attribue aucun identifiant de segment en double dans le module', () => {
    const identifiants = MODULE_08.sequences.flatMap((sequence) => sequence.segmentsAudio);
    expect(new Set(identifiants).size).toBe(identifiants.length);
  });

  it('rejette une sequence portant un champ inconnu', () => {
    const resultat = SequenceSchema.safeParse({
      ...MODULE_08.sequences[0],
      champInvente: 'valeur',
    });
    expect(resultat.success).toBe(false);
  });

  it('porte les cinq reponses du corpus de la ligne telephonique', () => {
    expect(MODULE_08.fichesParent?.map((fiche) => fiche.id)).toEqual([
      'm08-r01-frapper',
      'm08-r02-feliciter',
      'm08-r03-ignorer',
      'm08-r04-regles',
      'm08-r05-conseil-semaine',
    ]);
    expect(MODULE_08.questionsEvaluation).toHaveLength(2);
  });

  /**
   * The module is transcribed from the official guide, so no field may still
   * carry the placeholder. This test is what stands between a marker and a
   * facilitator's screen.
   */
  it('ne laisse aucun champ en attente du texte officiel', () => {
    expect(trousDeContenu(MODULE_08)).toEqual([]);
  });
});
