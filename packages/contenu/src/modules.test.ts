import { describe, expect, it } from 'vitest';
import { FicheParentSchema, prefixeModule, verifierMinutage, type Module } from '@tokam/core';
import {
  MODULES,
  MODULE_00,
  MODULE_01,
  MODULE_02,
  MODULE_03,
  MODULE_04,
  MODULE_04B,
  MODULE_05,
  MODULE_06,
  MODULE_07,
  MODULE_08,
  MODULE_09,
  MODULE_10,
  MODULE_11,
  moduleParNumero,
  toutesLesFichesParent,
  trousDeContenu,
} from './index.js';

/**
 * What the guide actually says, module by module (docs/EXTRACTION-GUIDE.md).
 * `trous` counts the fields marked TODO_CONTENU_MINPROFF (ADR 0002): sequences
 * listed in the guide's timetable with no script, missing homework, missing
 * materials checklist. A change in that count must be a deliberate decision.
 * `sansDuree` lists sequences the guide gives no duration for — left null,
 * never guessed.
 */
interface Attendu {
  module: Module;
  numero: number;
  pages: [number, number];
  sequences: number;
  cumul: number;
  annonce: number;
  sansDuree: number[];
  trous: number;
}

const ATTENDUS: Attendu[] = [
  { module: MODULE_00, numero: 0, pages: [8, 15], sequences: 9, cumul: 120, annonce: 120, sansDuree: [9], trous: 0 },
  { module: MODULE_01, numero: 1, pages: [16, 24], sequences: 9, cumul: 115, annonce: 115, sansDuree: [9], trous: 4 },
  { module: MODULE_02, numero: 2, pages: [25, 30], sequences: 11, cumul: 125, annonce: 125, sansDuree: [], trous: 5 },
  { module: MODULE_03, numero: 3, pages: [31, 39], sequences: 8, cumul: 113, annonce: 113, sansDuree: [], trous: 1 },
  { module: MODULE_04, numero: 4, pages: [40, 49], sequences: 7, cumul: 113, annonce: 113, sansDuree: [], trous: 2 },
  { module: MODULE_04B, numero: 4.5, pages: [50, 56], sequences: 7, cumul: 100, annonce: 100, sansDuree: [], trous: 0 },
  { module: MODULE_05, numero: 5, pages: [57, 63], sequences: 8, cumul: 120, annonce: 120, sansDuree: [], trous: 1 },
  { module: MODULE_06, numero: 6, pages: [64, 73], sequences: 11, cumul: 125, annonce: 120, sansDuree: [7, 11], trous: 4 },
  { module: MODULE_07, numero: 7, pages: [74, 85], sequences: 8, cumul: 120, annonce: 120, sansDuree: [], trous: 1 },
  { module: MODULE_08, numero: 8, pages: [86, 92], sequences: 9, cumul: 120, annonce: 120, sansDuree: [], trous: 0 },
  { module: MODULE_09, numero: 9, pages: [93, 99], sequences: 8, cumul: 110, annonce: 110, sansDuree: [], trous: 2 },
  { module: MODULE_10, numero: 10, pages: [100, 107], sequences: 9, cumul: 135, annonce: 135, sansDuree: [], trous: 1 },
  { module: MODULE_11, numero: 11, pages: [108, 111], sequences: 7, cumul: 90, annonce: 90, sansDuree: [7], trous: 3 },
];

describe('Catalogue des modules du guide', () => {
  it('expose les 13 sessions du guide dans l ordre du programme', () => {
    expect(MODULES.map((module) => module.numero)).toEqual([0, 1, 2, 3, 4, 4.5, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('ne fait pas chevaucher les pages des modules', () => {
    const plages = MODULES.map((module) => module.pages);
    for (let i = 1; i < plages.length; i += 1) {
      expect(plages[i]?.debut ?? 0).toBeGreaterThan(plages[i - 1]?.fin ?? Infinity);
    }
  });

  it('attribue des identifiants de fiche parent uniques sur tout le programme', () => {
    const ids = toutesLesFichesParent().map((fiche) => fiche.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(50);
  });

  it('attribue des identifiants de segment audio uniques sur tout le programme', () => {
    const ids = MODULES.flatMap((module) => module.sequences.flatMap((s) => s.segmentsAudio));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('rejette une fiche parent mal identifiee', () => {
    const fiche = MODULE_08.fichesParent?.[0];
    expect(FicheParentSchema.safeParse({ ...fiche, id: 'r01-frapper' }).success).toBe(false);
  });

  it('ne laisse pas de texte sans accents dans le module 8', () => {
    const texte = JSON.stringify(MODULE_08);
    expect(texte).toContain('Objectif général');
    expect(texte).not.toMatch(/\b(chatiment|evaluation de la session|deroulement)\b/i);
  });
});

describe.each(ATTENDUS)('Module $numero', (attendu) => {
  const { module } = attendu;

  it('satisfait le schema et se retrouve par son numero', () => {
    expect(module.numero).toBe(attendu.numero);
    expect(moduleParNumero(attendu.numero)).toBe(module);
    expect(module.pages).toEqual({ debut: attendu.pages[0], fin: attendu.pages[1] });
  });

  it('suit le tableau du deroulement sequentiel du guide', () => {
    expect(module.sequences).toHaveLength(attendu.sequences);
    const minutage = verifierMinutage(module);
    expect(minutage.cumulMinutes).toBe(attendu.cumul);
    expect(module.dureeTotaleMinutes).toBe(attendu.annonce);
    expect(minutage.sequencesSansDuree).toEqual(attendu.sansDuree);
  });

  it('documente chaque duree absente au lieu de l inventer', () => {
    for (const ordre of attendu.sansDuree) {
      const sequence = module.sequences.find((s) => s.ordre === ordre);
      expect(sequence?.dureeMinutes).toBeNull();
      expect(sequence?.notes ?? '').not.toBe('');
    }
  });

  it('marque le contenu manquant (ADR 0002) sans rien combler', () => {
    expect(trousDeContenu(module)).toHaveLength(attendu.trous);
  });

  it('nomme les segments audio selon la convention mXX-sNN-...-langue', () => {
    const prefixe = prefixeModule(module.numero);
    for (const sequence of module.sequences) {
      const debut = `${prefixe}-s${String(sequence.ordre).padStart(2, '0')}-`;
      expect(sequence.segmentsAudio).toHaveLength(3);
      for (const id of sequence.segmentsAudio) expect(id.startsWith(debut)).toBe(true);
    }
  });

  it('porte 3 a 6 fiches parent sourcees et rattachees a une sequence', () => {
    const fiches = module.fichesParent ?? [];
    expect(fiches.length).toBeGreaterThanOrEqual(3);
    expect(fiches.length).toBeLessThanOrEqual(6);
    for (const fiche of fiches) {
      expect(fiche.id.startsWith(`${prefixeModule(module.numero)}-r`)).toBe(true);
      for (const page of fiche.sourcePages) {
        // A fiche may quote the introductory session (pp. 8-15) for programme rules.
        const dansLeModule = page >= attendu.pages[0] && page <= attendu.pages[1];
        expect(dansLeModule || page <= 15).toBe(true);
      }
      expect(fiche.reponse).not.toMatch(/TODO_CONTENU_MINPROFF/);
    }
  });

  it('ne livre pas de texte typographique ambigu (apostrophes unifiees)', () => {
    expect(JSON.stringify(module)).not.toContain('’');
  });
});
