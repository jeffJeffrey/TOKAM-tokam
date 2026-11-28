import { beforeEach, describe, expect, it } from 'vitest';
import { synthese } from '../indicateurs';
import { LotEvenementsVoix, PaquetSync, schemaJson } from './schema';
import { enregistrerPaquet, enregistrerVoix, lireRecues, viderMemoire } from './stockage';

const H = (n: number) => n.toString(16).padStart(64, 'a');

export function paquetExemple(): Record<string, unknown> {
  return {
    version: 1,
    appareilId: '3f0c6a1e-7c7e-4b5e-9a39-1f2d1c0b9a77',
    relaisId: H(1),
    commune: 'Dschang',
    departement: 'Menoua',
    region: 'Ouest',
    envoyeLe: '2026-11-28T10:00:00Z',
    groupes: [{ id: '5b1d0c7e-0000-4000-a000-000000000001', nom: 'GSP Foto 1', langue: 'ybb', creeLe: '2026-11-01T09:00:00Z' }],
    participants: [1, 2, 3].map((i) => ({
      idHache: H(100 + i),
      groupeId: '5b1d0c7e-0000-4000-a000-000000000001',
      sexe: i === 3 ? 'M' : 'F',
      role: i === 3 ? 'pere' : 'mere',
      trancheAgeEnfant: '3-5',
      langue: 'ybb',
      handicapDeclare: null,
      inscritLe: '2026-11-01T09:00:00Z',
    })),
    seances: [
      {
        id: '9d7e2f00-0000-4000-a000-000000000001',
        groupeId: '5b1d0c7e-0000-4000-a000-000000000001',
        moduleNumero: 8,
        debut: '2026-11-28T08:00:00.000',
        fin: '2026-11-28T10:00:00.000',
        dureeMinutes: 118,
        sequencesPrevues: 9,
        sequencesRealisees: 9,
        fidelite: 1,
        presents: [H(101), H(102)],
        devoirRevu: true,
        evaluation: { questions: 2, reponsesCorrectesMoyenne: 0.75 },
        audioJoue: ['m08-s02-science-ybb'],
      },
    ],
    certificats: [],
    alertes: [
      {
        id: 'c1a2b3c4-0000-4000-a000-000000000001',
        leve: '2026-11-28T09:30:00Z',
        niveau: 'preoccupation',
        commune: 'Dschang',
        transmiseA: 'centre_social',
        statut: 'transmise',
        delaiPriseEnChargeHeures: null,
      },
    ],
  };
}

describe('validation du paquet', () => {
  it('accepte le paquet du contrat, y compris les dates sans fuseau de Dart', () => {
    expect(PaquetSync.safeParse(paquetExemple()).success).toBe(true);
  });

  it('refuse une version inconnue', () => {
    expect(PaquetSync.safeParse({ ...paquetExemple(), version: 2 }).success).toBe(false);
  });

  it('refuse un numero de telephone en clair a la place du hash', () => {
    const p = paquetExemple();
    (p.participants as { idHache: string }[])[0]!.idHache = '237690000000';
    expect(PaquetSync.safeParse(p).success).toBe(false);
  });

  it('refuse plus de sequences realisees que prevues et une fidelite hors [0, 1]', () => {
    const p = paquetExemple();
    const s = (p.seances as Record<string, unknown>[])[0]!;
    s.sequencesRealisees = 10;
    expect(PaquetSync.safeParse(p).success).toBe(false);
    s.sequencesRealisees = 9;
    s.fidelite = 1.2;
    expect(PaquetSync.safeParse(p).success).toBe(false);
  });

  it('ignore les champs hors contrat (aucun nom ne peut etre stocke)', () => {
    const p = paquetExemple();
    (p.participants as Record<string, unknown>[])[0]!.nomEnfant = 'Ne doit jamais etre stocke';
    const r = PaquetSync.parse(p);
    expect(JSON.stringify(r)).not.toContain('nomEnfant');
  });

  it('publie un JSON Schema', () => {
    const s = schemaJson();
    expect(s.type).toBe('object');
    expect((s.required as string[]).includes('seances')).toBe(false);
    expect(Object.keys(s.properties as object)).toContain('alertes');
  });
});

describe('stockage idempotent', () => {
  beforeEach(() => viderMemoire());

  it('un renvoi ne double rien', async () => {
    const p = PaquetSync.parse(paquetExemple());
    expect(await enregistrerPaquet(p)).toEqual({ recu: 1, doublons: 0 });
    expect(await enregistrerPaquet(p)).toEqual({ recu: 0, doublons: 1 });
    const { jeu, etat } = await lireRecues();
    expect(etat.mode).toBe('memoire');
    expect(etat.appareils).toBe(1);
    expect(jeu.seances).toHaveLength(1);
    expect(jeu.participants).toHaveLength(3);
    expect(jeu.alertes).toHaveLength(1);
    const s = synthese(jeu);
    expect(s.parentsAtteints).toBe(2);
    expect(s.relaisFormes).toBe(1);
  });

  it('rattache le territoire du paquet aux groupes et met a jour le statut des alertes', async () => {
    const brut = paquetExemple();
    await enregistrerPaquet(PaquetSync.parse(brut));
    (brut.alertes as Record<string, unknown>[])[0]!.statut = 'prise_en_charge';
    (brut.alertes as Record<string, unknown>[])[0]!.delaiPriseEnChargeHeures = 4;
    await enregistrerPaquet(PaquetSync.parse({ ...brut, commune: 'dschang' }));
    const { jeu } = await lireRecues();
    expect(jeu.groupes[0]!.commune).toBe('Dschang');
    expect(jeu.alertes[0]!.statut).toBe('prise_en_charge');
  });

  it('cree une fiche minimale pour un groupe envoye dans un paquet precedent', async () => {
    const brut = paquetExemple();
    brut.groupes = [];
    await enregistrerPaquet(PaquetSync.parse(brut));
    const { jeu } = await lireRecues();
    expect(jeu.groupes).toHaveLength(1);
    expect(jeu.groupes[0]!.commune).toBe('Dschang');
  });

  it('enregistre les evenements Voix, seuls ou en lot', async () => {
    const e = { langue: 'ybb', canal: 'svi', theme: null, resultat: 'je_ne_sais_pas', commune: 'Dschang', le: '2026-11-28T10:00:00Z' };
    const lot = LotEvenementsVoix.parse({ evenements: [e, e] });
    expect(lot).toHaveLength(2);
    expect(LotEvenementsVoix.parse(e)).toHaveLength(1);
    await enregistrerVoix(lot);
    const { jeu } = await lireRecues();
    expect(jeu.voix).toHaveLength(2);
  });
});
