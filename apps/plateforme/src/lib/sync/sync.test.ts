import { beforeEach, describe, expect, it } from 'vitest';
import { synthese } from '../indicateurs';
import { LotEvenementsVoix, PaquetSync, schemaJson } from './schema';
import { enregistrerPaquet, enregistrerVoix, lireRecues, viderMemoire } from './stockage';

import { H, paquetExemple } from './exemple';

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
    expect(await enregistrerPaquet(p, 'production')).toEqual({ recu: 1, doublons: 0 });
    expect(await enregistrerPaquet(p, 'production')).toEqual({ recu: 0, doublons: 1 });
    const { jeu, etat } = await lireRecues('production');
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
    await enregistrerPaquet(PaquetSync.parse(brut), 'production');
    (brut.alertes as Record<string, unknown>[])[0]!.statut = 'prise_en_charge';
    (brut.alertes as Record<string, unknown>[])[0]!.delaiPriseEnChargeHeures = 4;
    await enregistrerPaquet(PaquetSync.parse({ ...brut, commune: 'dschang' }), 'production');
    const { jeu } = await lireRecues('production');
    expect(jeu.groupes[0]!.commune).toBe('Dschang');
    expect(jeu.alertes[0]!.statut).toBe('prise_en_charge');
  });

  it('cree une fiche minimale pour un groupe envoye dans un paquet precedent', async () => {
    const brut = paquetExemple();
    brut.groupes = [];
    await enregistrerPaquet(PaquetSync.parse(brut), 'production');
    const { jeu } = await lireRecues('production');
    expect(jeu.groupes).toHaveLength(1);
    expect(jeu.groupes[0]!.commune).toBe('Dschang');
  });

  it('enregistre les evenements Voix, seuls ou en lot', async () => {
    const e = { langue: 'ybb', canal: 'svi', theme: null, resultat: 'je_ne_sais_pas', commune: 'Dschang', le: '2026-11-28T10:00:00Z' };
    const lot = LotEvenementsVoix.parse({ evenements: [e, e] });
    expect(lot).toHaveLength(2);
    expect(LotEvenementsVoix.parse(e)).toHaveLength(1);
    await enregistrerVoix(lot, 'production');
    const { jeu } = await lireRecues('production');
    expect(jeu.voix).toHaveLength(2);
  });
});
