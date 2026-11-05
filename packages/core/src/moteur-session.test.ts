import { describe, expect, it } from 'vitest';
import { ModuleSchema, type Module } from './module.js';
import type { ControleFidelite, Presence, RefParent } from './suivi.js';
import {
  estDerniereSequence,
  estEligibleAuCertificat,
  evaluerEligibiliteCertificat,
  minuteDeDebut,
  sequencePrecedente,
  sequenceSuivante,
  sequencesOmises,
  sequencesOrdonnees,
  tauxFidelite,
  verifierMinutage,
} from './moteur-session.js';

/**
 * Test fixtures use invented wording on purpose: they exercise the engine, not
 * the curriculum. Real content lives in packages/contenu and is never faked.
 */
function sequence(ordre: number, dureeMinutes: number | null) {
  return {
    ordre,
    titre: `Sequence ${ordre}`,
    type: 'brainstorming' as const,
    dureeMinutes,
    scriptAnimation: 'script de test',
    responsable: 'animateur' as const,
    segmentsAudio: [],
  };
}

function moduleDeTest(overrides: Partial<Module> = {}): Module {
  return {
    numero: 99,
    titre: 'Module de test',
    objectifs: ['objectif de test'],
    dureeTotaleMinutes: 30,
    slogan: 'slogan de test',
    devoirMaison: 'devoir de test',
    messagesCles: [],
    sequences: [sequence(1, 5), sequence(2, 10), sequence(3, 15)],
    ...overrides,
  };
}

const parent: RefParent = {
  telephoneHache: 'a'.repeat(64),
  commune: 'Dschang',
  trancheAgeEnfant: '6-9',
  langue: 'ybb',
};

const autreParent: RefParent = { ...parent, telephoneHache: 'b'.repeat(64) };

function presence(moduleNumero: number, present: boolean, ref: RefParent = parent): Presence {
  return {
    sessionId: `s-${moduleNumero}`,
    moduleNumero,
    parent: ref,
    present,
    date: '2026-08-13',
    horodatageLocal: '2026-08-13T10:00:00.000Z',
  };
}

describe('enchainement des sequences', () => {
  it('ordonne les sequences meme si le stockage les rend en desordre', () => {
    const module = moduleDeTest({ sequences: [sequence(3, 15), sequence(1, 5), sequence(2, 10)] });
    expect(sequencesOrdonnees(module).map((s) => s.ordre)).toEqual([1, 2, 3]);
  });

  it('avance et recule d une sequence', () => {
    const module = moduleDeTest();
    expect(sequenceSuivante(module, 1)?.ordre).toBe(2);
    expect(sequencePrecedente(module, 2)?.ordre).toBe(1);
  });

  it('n a ni sequence avant la premiere ni apres la derniere', () => {
    const module = moduleDeTest();
    expect(sequencePrecedente(module, 1)).toBeUndefined();
    expect(sequenceSuivante(module, 3)).toBeUndefined();
    expect(estDerniereSequence(module, 3)).toBe(true);
    expect(estDerniereSequence(module, 2)).toBe(false);
  });

  it('refuse un module dont les ordres ne sont pas contigus a partir de 1', () => {
    const invalide = { ...moduleDeTest(), sequences: [sequence(1, 5), sequence(3, 10)] };
    expect(ModuleSchema.safeParse(invalide).success).toBe(false);
  });
});

describe('cumul des durees', () => {
  it('valide un module dont les sequences totalisent la duree annoncee', () => {
    const minutage = verifierMinutage(moduleDeTest());
    expect(minutage.cumulMinutes).toBe(30);
    expect(minutage.coherent).toBe(true);
    expect(minutage.sequencesSansDuree).toEqual([]);
  });

  it('signale l ecart entre le cumul et la duree annoncee sans le corriger', () => {
    const minutage = verifierMinutage(moduleDeTest({ dureeTotaleMinutes: 45 }));
    expect(minutage.cumulMinutes).toBe(30);
    expect(minutage.totalAnnonceMinutes).toBe(45);
    expect(minutage.coherent).toBe(false);
  });

  it('signale les sequences dont le minutage officiel manque encore', () => {
    const module = moduleDeTest({
      sequences: [sequence(1, 5), sequence(2, null), sequence(3, 15)],
    });
    const minutage = verifierMinutage(module);
    expect(minutage.sequencesSansDuree).toEqual([2]);
    expect(minutage.coherent).toBe(false);
  });

  it('calcule la minute de debut de chaque sequence', () => {
    const module = moduleDeTest();
    expect(minuteDeDebut(module, 1)).toBe(0);
    expect(minuteDeDebut(module, 2)).toBe(5);
    expect(minuteDeDebut(module, 3)).toBe(15);
  });

  it('ne devine pas une minute de debut quand un minutage amont manque', () => {
    const module = moduleDeTest({
      sequences: [sequence(1, null), sequence(2, 10), sequence(3, 15)],
    });
    expect(minuteDeDebut(module, 3)).toBeNull();
  });
});

describe('regle du certificat', () => {
  const cycle = [0, 7, 8];

  it('delivre le certificat quand toutes les sessions ont ete suivies', () => {
    const presences = cycle.map((numero) => presence(numero, true));
    expect(estEligibleAuCertificat(parent, cycle, presences)).toBe(true);
  });

  it('refuse le certificat des qu une seule session manque', () => {
    const presences = [presence(0, true), presence(7, true), presence(8, false)];
    const evaluation = evaluerEligibiliteCertificat(parent, cycle, presences);
    expect(evaluation.eligible).toBe(false);
    expect(evaluation.modulesManques).toEqual([8]);
  });

  it('refuse le certificat quand une session n a aucune trace de presence', () => {
    const presences = [presence(0, true), presence(7, true)];
    expect(estEligibleAuCertificat(parent, cycle, presences)).toBe(false);
  });

  it('ne compte jamais la presence d un autre parent', () => {
    const presences = [presence(0, true), presence(7, true), presence(8, true, autreParent)];
    expect(estEligibleAuCertificat(parent, cycle, presences)).toBe(false);
  });

  it('refuse le certificat sur un cycle vide plutot que de le delivrer par defaut', () => {
    expect(estEligibleAuCertificat(parent, [], [])).toBe(false);
  });
});

describe('taux de fidelite', () => {
  function controle(lignes: ControleFidelite['lignes']): ControleFidelite {
    return {
      sessionId: 's-8',
      moduleNumero: 99,
      facilitateurRef: 'facilitateur-1',
      date: '2026-08-13',
      lignes,
      horodatageLocal: '2026-08-13T12:00:00.000Z',
    };
  }

  it('vaut 1 quand toutes les sequences ont ete realisees', () => {
    const module = moduleDeTest();
    const releve = controle([
      { sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 },
      { sequenceOrdre: 2, realisee: true, dureeReelleMinutes: 12 },
      { sequenceOrdre: 3, realisee: true, dureeReelleMinutes: 14 },
    ]);
    expect(tauxFidelite(module, releve)).toBe(1);
    expect(sequencesOmises(module, releve)).toEqual([]);
  });

  it('vaut la part des sequences realisees et liste les omissions', () => {
    const module = moduleDeTest();
    const releve = controle([
      { sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 },
      { sequenceOrdre: 2, realisee: false, dureeReelleMinutes: null },
      { sequenceOrdre: 3, realisee: true, dureeReelleMinutes: 14 },
    ]);
    expect(tauxFidelite(module, releve)).toBeCloseTo(2 / 3);
    expect(sequencesOmises(module, releve)).toEqual([2]);
  });

  it('compte les sequences non relevees comme non realisees', () => {
    const module = moduleDeTest();
    const releve = controle([{ sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 }]);
    expect(tauxFidelite(module, releve)).toBeCloseTo(1 / 3);
    expect(sequencesOmises(module, releve)).toEqual([2, 3]);
  });

  it('ignore une ligne portant sur une sequence absente du module', () => {
    const module = moduleDeTest();
    const releve = controle([
      { sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 },
      { sequenceOrdre: 2, realisee: true, dureeReelleMinutes: 9 },
      { sequenceOrdre: 3, realisee: true, dureeReelleMinutes: 9 },
      { sequenceOrdre: 42, realisee: true, dureeReelleMinutes: 9 },
    ]);
    expect(tauxFidelite(module, releve)).toBe(1);
  });

  it('ne compte pas deux fois une sequence relevee en double', () => {
    const module = moduleDeTest();
    const releve = controle([
      { sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 },
      { sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6 },
    ]);
    expect(tauxFidelite(module, releve)).toBeCloseTo(1 / 3);
  });
});
