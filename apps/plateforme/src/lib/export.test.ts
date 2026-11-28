import { describe, expect, it } from 'vitest';
import { genererDemo } from './demo/generateur';
import { exporterCsv } from './export';

describe('export CSV format MINPROFF', () => {
  const csv = exporterCsv(genererDemo(), ['Dschang', 'Penka-Michel', 'Santchou'], 'demo', '2026-11-28T00:00:00Z');
  const lignes = csv.trim().split('\r\n');

  it('commence par un BOM et une entete stable', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(lignes[2]).toBe('region;departement;commune;rubrique;indicateur;modalite;valeur;unite');
  });

  it('ne contient aucun hash de parent ni identifiant de groupe', () => {
    expect(csv).not.toMatch(/[0-9a-f]{64}/);
    expect(csv).not.toContain('grp-');
  });

  it('donne le total et chaque commune', () => {
    expect(lignes.some((l) => l.startsWith('Ouest;Menoua;TOTAL;couverture;parents_inscrits;;2400;'))).toBe(true);
    expect(lignes.some((l) => l.includes(';Santchou;couverture;parents_inscrits;'))).toBe(true);
  });
});
