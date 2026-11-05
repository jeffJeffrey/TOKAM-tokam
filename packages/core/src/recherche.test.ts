import { describe, expect, it } from 'vitest';
import {
  decouperEnMots,
  raciner,
  rechercher,
  repondre,
  SEUIL_DE_COUVERTURE,
  type EntreeIndex,
} from './recherche.js';

function entree(
  id: string,
  texte: string,
  overrides: Partial<EntreeIndex> = {},
): EntreeIndex {
  return {
    id,
    moduleNumero: 8,
    moduleTitre: 'Discipline positive',
    sequenceOrdre: 1,
    sequenceTitre: 'Sequence de test',
    langue: 'fr',
    texte,
    cheminAudio: null,
    ...overrides,
  };
}

/**
 * Fixtures paraphrase the real module 8 so the test stays readable; the wording
 * that ships lives in packages/contenu.
 */
const index: EntreeIndex[] = [
  entree(
    'm08-s02-science-fr',
    "Quand vous frappez votre enfant parce qu'il a fait quelque chose de mal, " +
      'vous renforcez ce mauvais comportement. Une bonne discipline ne veut pas dire chatiment.',
    { sequenceOrdre: 2, sequenceTitre: 'Science et discipline' },
  ),
  entree(
    'm08-s05-encouragement-fr',
    'Felicitez votre enfant pour un bon comportement. Les felicitations renforcent ' +
      'la confiance en soi et de solides relations avec les parents.',
    { sequenceOrdre: 5, sequenceTitre: 'Encouragement et felicitations' },
  ),
  entree(
    'm08-s06-ignorer-fr',
    "Ignorer le comportement negatif : si votre enfant se met a pleurer, ne pretez " +
      'pas attention a ses pleurs, ne lui parlez pas, tournez le dos.',
    { sequenceOrdre: 6, sequenceTitre: 'Ignorer' },
  ),
  entree(
    'm08-s07-regles-fr',
    'Etablir des limites claires. Asseyez-vous avec la famille et discutez des ' +
      'regles a respecter dans la maison.',
    { sequenceOrdre: 7, sequenceTitre: 'Mettre en place des regles' },
  ),
];

describe('decoupage de la question', () => {
  it('ignore les accents, la casse et la ponctuation', () => {
    // Les mots sortent racines : « chatiment » et « chatiments » se rejoignent.
    expect(decouperEnMots('Châtiment MON enfant, ça aide ?')).toEqual([
      'chatim',
      'enfant',
      'aide',
    ]);
  });

  it('ramene a la meme racine ce que le guide et le parent ecrivent', () => {
    // Le guide dit « quand vous frappez », le parent tape « frapper ».
    expect(raciner('frapper')).toBe(raciner('frappez'));
    expect(raciner('pleurer')).toBe(raciner('pleurs'));
    expect(raciner('feliciter')).toBe(raciner('felicitations'));
    expect(raciner('comportement')).toBe(raciner('comportements'));
  });

  it('ecarte les mots outils qui ne portent aucun sujet', () => {
    expect(decouperEnMots('est-ce que je dois faire cela pour lui')).toEqual([]);
  });

  it('ne rabote pas un mot court jusqu au bruit', () => {
    expect(raciner('mal')).toBe('mal');
    expect(raciner('bon')).toBe('bon');
  });

  it('rend une liste vide sur une question sans mot utile', () => {
    expect(decouperEnMots('le la les de du')).toEqual([]);
  });
});

describe('recuperation du bon segment', () => {
  it('retrouve le segment sur les chatiments quand on parle de frapper', () => {
    const reponse = repondre('Est-ce que je peux frapper mon enfant ?', index);
    expect(reponse.jeNeSaisPas).toBe(false);
    expect(reponse.meilleur?.entree.id).toBe('m08-s02-science-fr');
  });

  it('retrouve le segment sur les felicitations', () => {
    const reponse = repondre('Comment feliciter mon enfant ?', index);
    expect(reponse.meilleur?.entree.id).toBe('m08-s05-encouragement-fr');
  });

  it('retrouve le segment sur les pleurs', () => {
    const reponse = repondre('Mon enfant pleure tout le temps', index);
    expect(reponse.meilleur?.entree.id).toBe('m08-s06-ignorer-fr');
  });

  it('rend le module et la sequence d origine avec la reponse', () => {
    const reponse = repondre('Quelles regles a la maison ?', index);
    expect(reponse.meilleur?.entree.moduleNumero).toBe(8);
    expect(reponse.meilleur?.entree.sequenceTitre).toBe(
      'Mettre en place des regles',
    );
  });

  it('expose les mots qui ont fait la correspondance', () => {
    const reponse = repondre('frapper enfant chatiment', index);
    expect(reponse.meilleur?.motsRetenus).toContain(raciner('chatiment'));
  });
});

describe('refus de deviner', () => {
  it('dit ne pas savoir sur une question hors du guide', () => {
    const reponse = repondre('Quel est le prix du sac de ciment a Douala ?', index);
    expect(reponse.jeNeSaisPas).toBe(true);
    expect(reponse.meilleur).toBeNull();
  });

  it('dit ne pas savoir sur une question vide de sens', () => {
    expect(repondre('le la les', index).jeNeSaisPas).toBe(true);
    expect(repondre('', index).jeNeSaisPas).toBe(true);
  });

  it('ne sert jamais un segment sous le seuil de couverture', () => {
    const reponse = repondre('enfant', index);
    if (!reponse.jeNeSaisPas) {
      expect(reponse.meilleur?.couverture ?? 0).toBeGreaterThanOrEqual(
        SEUIL_DE_COUVERTURE,
      );
    }
  });

  it('ne repond pas sur un seul mot incident de la question', () => {
    // Regression du 14 aout 2026 : « mon voisin veut vendre sa moto » etait
    // servi a 100 % parce que « veut » figure dans « ne veut pas dire chatiment ».
    const reponse = repondre('Mon voisin veut vendre sa moto, quel prix ?', index);
    expect(reponse.jeNeSaisPas).toBe(true);
  });

  it('dit ne pas savoir plutot que de servir le moins mauvais segment', () => {
    // Un seul mot commun et tres frequent : le systeme doit hesiter, pas repondre.
    const indexPauvre = [entree('a-fr', 'enfant'), entree('b-fr', 'enfant')];
    const reponse = repondre('tracteur moissonneuse', indexPauvre);
    expect(reponse.jeNeSaisPas).toBe(true);
  });
});

describe('filtrage par langue', () => {
  const multilingue: EntreeIndex[] = [
    ...index,
    entree('m08-s02-science-ybb', 'texte yemba sur le chatiment et frapper', {
      langue: 'ybb',
      sequenceOrdre: 2,
    }),
  ];

  it('ne rend que des segments de la langue demandee', () => {
    const resultats = rechercher('frapper chatiment', multilingue, {
      langue: 'ybb',
    });
    expect(resultats).toHaveLength(1);
    expect(resultats[0]?.entree.langue).toBe('ybb');
  });

  it('ne sert jamais une autre langue faute de mieux', () => {
    const resultats = rechercher('felicitations', multilingue, {
      langue: 'ybb',
    });
    expect(resultats.every((r) => r.entree.langue === 'ybb')).toBe(true);
  });
});

describe('etat du corpus', () => {
  it('peut se restreindre aux segments reellement enregistres', () => {
    const partiel: EntreeIndex[] = [
      entree('enregistre-fr', 'frapper chatiment discipline', {
        cheminAudio: 'audio/enregistre.opus',
      }),
      entree('pas-enregistre-fr', 'frapper chatiment discipline'),
    ];

    const resultats = rechercher('frapper chatiment', partiel, {
      seulementEnregistres: true,
    });
    expect(resultats).toHaveLength(1);
    expect(resultats[0]?.entree.id).toBe('enregistre-fr');
  });

  it('rend le chemin audio du segment retenu, ou null s il n est pas au corpus', () => {
    const reponse = repondre('frapper mon enfant', index);
    expect(reponse.meilleur?.entree.cheminAudio).toBeNull();
  });
});

describe('classement', () => {
  it('normalise le meilleur score a 1', () => {
    const resultats = rechercher('frapper chatiment', index);
    expect(resultats[0]?.score).toBeCloseTo(1);
  });

  it('rend les resultats par score decroissant', () => {
    const resultats = rechercher('enfant comportement', index, { limite: 4 });
    const scores = resultats.map((r) => r.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it('respecte la limite demandee', () => {
    expect(rechercher('enfant', index, { limite: 2 }).length).toBeLessThanOrEqual(2);
  });
});
