import { describe, expect, it } from 'vitest';
import { genererDemo } from './demo/generateur';
import { fusionner, jeuVide, type JeuDeDonnees } from './donnees';
import {
  desagreger,
  effectifMasque,
  entonnoir,
  mediane,
  parGroupe,
  parModule,
  parSemaine,
  restreindre,
  synthese,
  syntheseAlertes,
  syntheseVoix,
  tauxAssiduite,
} from './indicateurs';
import { BUDGET_TOTAL_FCFA } from './pilote';

const demo = genererDemo();

function petitJeu(): JeuDeDonnees {
  const jeu = jeuVide();
  jeu.relaisFormes = 1;
  jeu.groupes = [
    { id: 'g1', nom: 'GSP Test', langue: 'ybb', creeLe: '2026-09-01T08:00:00Z', relaisId: 'r1', commune: 'Dschang', departement: 'Menoua', region: 'Ouest' },
  ];
  const p = (id: string, sexe: 'F' | 'M') => ({
    idHache: id, groupeId: 'g1', sexe, role: sexe === 'F' ? ('mere' as const) : ('pere' as const),
    trancheAgeEnfant: '3-5' as const, langue: 'ybb' as const, handicapDeclare: false, inscritLe: '2026-09-01T08:00:00Z',
  });
  jeu.participants = [p('aaaaaaaa1', 'F'), p('aaaaaaaa2', 'F'), p('aaaaaaaa3', 'M'), p('aaaaaaaa4', 'M')];
  const s = (id: string, module: number, presents: string[], fidelite: number) => ({
    id, groupeId: 'g1', moduleNumero: module, debut: `2026-11-${10 + module}T09:00:00Z`, fin: `2026-11-${10 + module}T11:00:00Z`,
    dureeMinutes: 120, sequencesPrevues: 9, sequencesRealisees: 9, fidelite, presents, devoirRevu: true,
    evaluation: { questions: 2, reponsesCorrectesMoyenne: 0.5 }, audioJoue: [],
  });
  jeu.seances = [s('s1', 1, ['aaaaaaaa1', 'aaaaaaaa2', 'aaaaaaaa3'], 1), s('s2', 2, ['aaaaaaaa1'], 0.8)];
  jeu.certificats = [{ idHache: 'aaaaaaaa1', delivreLe: '2026-11-20T12:00:00Z', modulesSuivis: 11 }];
  return jeu;
}

describe('synthese', () => {
  it('compte inscrits, atteints, assiduite et certification sur un cas calcule a la main', () => {
    const s = synthese(petitJeu(), { reference: '2026-11-20T00:00:00Z' });
    expect(s.parentsInscrits).toBe(4);
    expect(s.parentsAtteints).toBe(3);
    expect(s.seancesTenues).toBe(2);
    // (3 + 1) presents sur (4 + 4) attendus
    expect(s.tauxAssiduite).toBeCloseTo(0.5);
    expect(s.tauxCertification).toBeCloseTo(0.25);
    expect(s.fideliteMoyenne).toBeCloseTo(0.9);
    expect(s.relaisActifs).toBe(1);
    expect(s.coutParAtteint).toBeNull();
  });

  it('calcule le cout par parent atteint a partir du budget du dossier', () => {
    const s = synthese(petitJeu(), { avecCout: true });
    expect(s.coutParAtteint).toBeCloseTo(BUDGET_TOTAL_FCFA / 3);
  });

  it('ne divise jamais par zero sur un jeu vide', () => {
    const s = synthese(jeuVide());
    expect(s.tauxAssiduite).toBeNull();
    expect(s.tauxCertification).toBeNull();
    expect(entonnoir(jeuVide())[0]!.part).toBeNull();
    expect(parSemaine(jeuVide())).toEqual([]);
  });
});

describe('entonnoir et modules', () => {
  it('est monotone decroissant de l inscription au certificat', () => {
    const valeurs = entonnoir(demo).map((e) => e.valeur);
    for (let i = 1; i < valeurs.length; i++) expect(valeurs[i]).toBeLessThanOrEqual(valeurs[i - 1]!);
  });

  it('donne une ligne par module du cycle, 1 a 11', () => {
    const lignes = parModule(demo);
    expect(lignes.map((l) => l.module)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(lignes[0]!.completion!).toBeGreaterThan(lignes[10]!.completion!);
  });
});

describe('desagregation', () => {
  it('reconstitue le total des inscrits pour chaque dimension', () => {
    for (const d of ['sexe', 'role', 'trancheAgeEnfant', 'langue', 'handicapDeclare'] as const) {
      const total = desagreger(demo, d).reduce((n, l) => n + l.inscrits, 0);
      expect(total).toBe(demo.participants.length);
    }
  });
});

describe('perimetre', () => {
  it('la somme des communes egale le total', () => {
    const total = synthese(demo);
    const somme = ['Dschang', 'Penka-Michel', 'Santchou']
      .map((c) => synthese(restreindre(demo, { commune: c })))
      .reduce((n, s) => n + s.parentsInscrits, 0);
    expect(somme).toBe(total.parentsInscrits);
  });

  it('une vue groupe ne contient ni alerte ni appel', () => {
    const g = demo.groupes[0]!;
    const sous = restreindre(demo, { groupeId: g.id });
    expect(sous.participants).toHaveLength(20);
    expect(sous.alertes).toHaveLength(0);
    expect(sous.voix).toHaveLength(0);
  });

  it('signale les groupes interrompus', () => {
    const statuts = parGroupe(demo).map((l) => l.statut);
    expect(statuts).toContain('interrompu');
    expect(statuts).toContain('termine');
  });
});

describe('donnees de demonstration', () => {
  it('sont deterministes', () => {
    const a = genererDemo({ graine: 7 });
    const b = genererDemo({ graine: 7 });
    expect(synthese(a)).toEqual(synthese(b));
  });

  it('restent coherentes avec le dossier (60 relais, 120 groupes, 2 400 parents)', () => {
    const s = synthese(demo);
    expect(s.relaisFormes).toBe(60);
    expect(s.groupes).toBe(120);
    expect(s.parentsInscrits).toBe(2400);
    expect(s.tauxCertification!).toBeGreaterThan(0.55);
    expect(s.tauxCertification!).toBeLessThan(0.75);
  });

  it("montrent le creux d'assiduite des semaines 5 a 7 puis la remontee", () => {
    const pts = parSemaine(demo);
    const a = (w: number) => pts.find((p) => p.semaine === w)!.assiduite!;
    expect(a(6)).toBeLessThan(a(3));
    expect(a(9)).toBeGreaterThan(a(7));
  });

  it("n'exposent aucun participant sans hash", () => {
    expect(demo.participants.every((p) => /^[0-9a-f]{64}$/.test(p.idHache))).toBe(true);
  });
});

describe('voix et alertes', () => {
  it('calcule le taux de « je ne sais pas »', () => {
    const v = syntheseVoix([
      { langue: 'ybb', canal: 'svi', theme: 'm08-r01-frapper-ybb', resultat: 'reponse', commune: null, le: '2026-10-01T10:00:00Z' },
      { langue: 'fr', canal: 'svi', theme: null, resultat: 'je_ne_sais_pas', commune: null, le: '2026-10-01T11:00:00Z' },
    ]);
    expect(v.tauxJeNeSaisPas).toBe(0.5);
    expect(v.themes[0]).toEqual({ cle: 'm08-r01-frapper', valeur: 1 });
    expect(v.besoins[0]).toEqual({ cle: 'non_classe', valeur: 1 });
  });

  it('masque les effectifs d alertes inferieurs a 3', () => {
    const a = syntheseAlertes([
      { id: 'a1aaaaaa', leve: '2026-10-01T10:00:00Z', niveau: 'preoccupation', commune: 'Santchou', transmiseA: 'centre_social', statut: 'close', delaiPriseEnChargeHeures: 10 },
      { id: 'a2aaaaaa', leve: '2026-10-02T10:00:00Z', niveau: 'danger_immediat', commune: 'Santchou', transmiseA: 'police', statut: 'prise_en_charge', delaiPriseEnChargeHeures: 2 },
    ]);
    expect(a.parCommune).toEqual([{ cle: 'Santchou', valeur: null }]);
    expect(a.delaiMedianHeures).toBe(6);
    expect(effectifMasque(2)).toBe('< 3');
    expect(effectifMasque(0)).toBe('0');
  });

  it('mediane paire et impaire', () => {
    expect(mediane([3, 1, 2])).toBe(2);
    expect(mediane([4, 1, 2, 3])).toBe(2.5);
    expect(mediane([])).toBeNull();
  });
});

describe('fusion', () => {
  it('est idempotente', () => {
    const j = petitJeu();
    const f = fusionner(j, j);
    expect(f.seances).toHaveLength(2);
    expect(f.participants).toHaveLength(4);
    expect(tauxAssiduite(f.seances, f.participants)).toBeCloseTo(0.5);
  });
});
