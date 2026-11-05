import { describe, expect, it } from 'vitest';
import { detecterAlerte } from './alerte.js';

describe('detection des alertes', () => {
  it('detecte une violence subie par le parent', () => {
    const alerte = detecterAlerte('Mon mari me bat tous les soirs');
    expect(alerte).not.toBeNull();
    expect(alerte?.categorie).toBe('violence_grave');
  });

  it('detecte un danger vital', () => {
    expect(detecterAlerte('il a pris un couteau')?.categorie).toBe('danger_vital');
    expect(detecterAlerte('mon enfant saigne beaucoup')?.categorie).toBe('danger_vital');
  });

  it('detecte une violence sexuelle', () => {
    expect(detecterAlerte("un homme a abuse de ma fille")?.categorie).toBe(
      'violence_sexuelle',
    );
  });

  it('detecte une detresse suicidaire', () => {
    expect(detecterAlerte("je pense au suicide")?.categorie).toBe(
      'detresse_suicidaire',
    );
  });

  it('retient la categorie la plus grave quand plusieurs correspondent', () => {
    // « bat » releve de la violence grave, « tuer » du danger vital.
    expect(detecterAlerte('il me bat et menace de me tuer')?.categorie).toBe(
      'danger_vital',
    );
  });

  it('expose les termes qui ont declenche l alerte', () => {
    const alerte = detecterAlerte('il a un couteau');
    expect(alerte?.termesDeclencheurs).toContain('couteau');
  });

  it('ne propose jamais de conseil, seulement une mise en relation', () => {
    const alerte = detecterAlerte('mon mari me bat');
    expect(alerte?.message).toMatch(/travailleur social/);
  });
});

describe('ce qui ne doit pas declencher d alerte', () => {
  /**
   * The point of the programme is to answer these. Firing an alert on the
   * central question of module 8 would break the product to no benefit.
   */
  it('laisse passer la question centrale du module 8', () => {
    expect(detecterAlerte('Est-ce que je peux frapper mon enfant ?')).toBeNull();
  });

  it('laisse passer les questions ordinaires de discipline', () => {
    expect(detecterAlerte('Comment feliciter mon enfant ?')).toBeNull();
    expect(detecterAlerte('Mon enfant pleure tout le temps')).toBeNull();
    expect(detecterAlerte('Quelles regles mettre a la maison ?')).toBeNull();
    expect(detecterAlerte('Mon enfant desobeit et crie')).toBeNull();
  });

  it('laisse passer une question hors sujet mais anodine', () => {
    expect(detecterAlerte('Mon voisin veut vendre sa moto')).toBeNull();
  });

  it('ne declenche pas sur une question vide', () => {
    expect(detecterAlerte('')).toBeNull();
  });
});
