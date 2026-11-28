import { describe, expect, it } from 'vitest';
import {
  ETAT_INITIAL,
  touchesDisponibles,
  transition,
  type Effet,
  type EtatSvi,
  type EvenementSvi,
  type OptionsSvi,
} from './machine.js';

/** Plays a scenario and returns the final state plus every effect, in order. */
function derouler(evenements: EvenementSvi[], options: OptionsSvi = {}, depart: EtatSvi = ETAT_INITIAL) {
  let etat = depart;
  const effets: Effet[] = [];
  for (const evenement of evenements) {
    const suite = transition(etat, evenement, options);
    etat = suite.etat;
    effets.push(...suite.effets);
  }
  return { etat, effets };
}

const touche = (t: string): EvenementSvi => ({ type: 'touche', touche: t });
const fin: EvenementSvi = { type: 'finClip' };
const joues = (effets: Effet[]) =>
  effets.flatMap((e) => (e.type === 'jouer' ? [`${e.clip.clip}-${e.clip.langue}`] : []));

/** Ringing, pick-up, welcome and language prompts heard to the end. */
const DECROCHE: EvenementSvi[] = [{ type: 'appeler' }, { type: 'decrocher' }];

describe('ligne TOKAM — machine a etats DTMF', () => {
  it('sonne, decroche, puis accueille et annonce chaque langue dans sa langue', () => {
    const { etat, effets } = derouler([...DECROCHE, fin, fin, fin, fin, fin]);
    expect(effets[0]).toEqual({ type: 'sonnerie' });
    expect(joues(effets)).toEqual([
      'ivr-01-accueil-fr',
      'ivr-02-langue-fr',
      'ivr-02-langue-en',
      'ivr-02-langue-pcm',
      'ivr-02-langue-ybb',
    ]);
    expect(etat.ecran).toBe('langue');
    expect(etat.enCours).toBeNull();
  });

  it('accepte le choix de langue pendant l accueil (interruption) : 4 = yemba', () => {
    const { etat, effets } = derouler([...DECROCHE, touche('4')]);
    expect(etat.langue).toBe('ybb');
    expect(etat.ecran).toBe('menu');
    expect(joues(effets).at(-1)).toBe('ivr-03-menu-ybb');
    // The welcome is cut before the menu starts.
    const iArret = effets.findLastIndex((e) => e.type === 'arreter');
    const iMenu = effets.findLastIndex((e) => e.type === 'jouer');
    expect(iArret).toBeLessThan(iMenu);
  });

  it('menu 1 : conseil de la semaine, puis retour au menu', () => {
    const { etat, effets } = derouler([...DECROCHE, touche('1'), touche('1'), fin]);
    expect(joues(effets).slice(-2)).toEqual(['m08-r05-conseil-semaine-fr', 'ivr-03-menu-fr']);
    expect(etat.ecran).toBe('menu');
    expect(effets).toContainEqual({
      type: 'journal',
      entree: { canal: 'svi', langue: 'fr', theme: 'm08-r05-conseil-semaine', resultat: 'reponse' },
    });
  });

  it('menu 2 : les themes, touches 1 a 4 vers les reponses r01 a r04', () => {
    const attendus = ['m08-r01-frapper', 'm08-r02-feliciter', 'm08-r03-ignorer', 'm08-r04-regles'];
    ['1', '2', '3', '4'].forEach((t, i) => {
      const { etat, effets } = derouler([...DECROCHE, touche('4'), touche('2'), touche(t)]);
      expect(etat.ecran).toBe('reponse');
      expect(etat.dernierTheme).toBe(attendus[i]);
      expect(joues(effets).at(-1)).toBe(`${attendus[i]}-ybb`);
    });
  });

  it('en francais, les themes proposent ensuite la question libre, bip compris', () => {
    const { etat, effets } = derouler([...DECROCHE, touche('1'), touche('2'), fin, fin]);
    expect(joues(effets).slice(-2)).toEqual(['ivr-04-themes-fr', 'ivr-05-question-fr']);
    expect(etat.ecran).toBe('question');
    expect(effets.slice(-2)).toEqual([{ type: 'bip' }, { type: 'ecouter', langue: 'fr' }]);
  });

  it('en yemba, pas de question libre : pas de reconnaissance vocale, navigation par touches', () => {
    const { etat, effets } = derouler([...DECROCHE, touche('4'), touche('2'), fin]);
    expect(joues(effets)).not.toContain('ivr-05-question-ybb');
    expect(etat.ecran).toBe('themes');
    expect(effets.some((e) => e.type === 'ecouter')).toBe(false);
  });

  it('question libre : # lance le traitement, puis la reponse humaine retrouvee', () => {
    const avant = derouler([...DECROCHE, touche('1'), touche('2'), fin, fin, touche('#')]);
    expect(avant.etat.ecran).toBe('traitement');
    expect(avant.effets.at(-1)).toEqual({ type: 'traiterQuestion', langue: 'fr' });

    const apres = derouler(
      [{ type: 'questionTraitee', resultat: { type: 'reponse', clip: 'm08-r03-ignorer' } }],
      {},
      avant.etat,
    );
    expect(apres.etat.ecran).toBe('reponse');
    expect(joues(apres.effets)).toEqual(['m08-r03-ignorer-fr']);
  });

  it('question hors du guide : je ne sais pas, transmission au relais, au revoir, fin', () => {
    const avant = derouler([...DECROCHE, touche('1'), touche('2'), fin, fin, touche('#')]);
    const { etat, effets } = derouler(
      [{ type: 'questionTraitee', resultat: { type: 'je_ne_sais_pas' } }, fin, fin],
      {},
      avant.etat,
    );
    expect(joues(effets)).toEqual(['ivr-06-je-ne-sais-pas-fr', 'ivr-08-au-revoir-fr']);
    expect(etat.transfert).toBe('rappel_relais');
    expect(etat.ecran).toBe('termine');
    expect(effets.at(-1)).toEqual({ type: 'raccroche' });
  });

  it('9 = enfant en danger, depuis n importe quel ecran, et toujours vers un humain', () => {
    for (const parcours of [
      [...DECROCHE, touche('9')],
      [...DECROCHE, touche('1'), touche('9')],
      [...DECROCHE, touche('4'), touche('2'), touche('9')],
      [...DECROCHE, touche('1'), touche('1'), touche('9')],
    ]) {
      const { etat, effets } = derouler([...parcours, fin]);
      expect(joues(effets).at(-1)).toMatch(/^ivr-07-alerte-/);
      expect(etat.ecran).toBe('transfert');
      expect(etat.transfert).toBe('travailleur_social');
      expect(effets).toContainEqual({ type: 'transferer', vers: 'travailleur_social' });
      // No recording about discipline is ever played after an alert.
      const apresAlerte = joues(effets).slice(joues(effets).findIndex((c) => c.startsWith('ivr-07')));
      expect(apresAlerte.every((c) => !c.startsWith('m08-'))).toBe(true);
    }
  });

  it('une alerte detectee dans la question court-circuite toute reponse', () => {
    const avant = derouler([...DECROCHE, touche('1'), touche('2'), fin, fin, touche('#')]);
    const { etat, effets } = derouler(
      [{ type: 'questionTraitee', resultat: { type: 'alerte' } }, fin],
      {},
      avant.etat,
    );
    expect(joues(effets)).toEqual(['ivr-07-alerte-fr']);
    expect(etat.transfert).toBe('travailleur_social');
    expect(effets).toContainEqual({
      type: 'journal',
      entree: { canal: 'svi', langue: 'fr', theme: null, resultat: 'alerte' },
    });
  });

  it('0 = relais de la commune (humain), # = au revoir', () => {
    const relais = derouler([...DECROCHE, touche('1'), touche('0')]);
    expect(relais.etat.ecran).toBe('transfert');
    expect(relais.etat.transfert).toBe('relais');

    const fin2 = derouler([...DECROCHE, touche('1'), touche('#'), fin]);
    expect(joues(fin2.effets).at(-1)).toBe('ivr-08-au-revoir-fr');
    expect(fin2.etat.ecran).toBe('termine');
  });

  it('une touche inattendue au menu le rejoue ; * revient au menu depuis les themes', () => {
    const rejoue = derouler([...DECROCHE, touche('1'), touche('7')]);
    expect(joues(rejoue.effets).slice(-2)).toEqual(['ivr-03-menu-fr', 'ivr-03-menu-fr']);
    const retour = derouler([...DECROCHE, touche('1'), touche('2'), touche('*')]);
    expect(retour.etat.ecran).toBe('menu');
  });

  it('raccrocher arrete tout, a tout moment', () => {
    const { etat, effets } = derouler([...DECROCHE, touche('1'), { type: 'raccrocher' }]);
    expect(etat.ecran).toBe('termine');
    expect(effets.slice(-2)).toEqual([{ type: 'arreter' }, { type: 'raccroche' }]);
    // A finished call ignores keys and can be called again.
    expect(transition(etat, touche('1')).effets).toEqual([]);
    expect(transition(etat, { type: 'appeler' }).etat.ecran).toBe('sonnerie');
  });

  it('langue sans voix enregistree : pas proposee, pas de voix de synthese', () => {
    const options: OptionsSvi = { languesDisponibles: ['fr', 'ybb'] };
    const { etat, effets } = derouler([...DECROCHE, fin, fin, fin, touche('3')], options);
    expect(joues(effets)).toEqual(['ivr-01-accueil-fr', 'ivr-02-langue-fr', 'ivr-02-langue-ybb']);
    expect(effets.at(-1)).toEqual({ type: 'langueIndisponible', langue: 'pcm' });
    expect(etat.ecran).toBe('langue');
    expect(etat.langue).toBeNull();
    expect(touchesDisponibles(etat, options)).toEqual(['1', '4', '9']);
  });

  it('ne produit jamais d effet de synthese vocale', () => {
    const types = new Set<string>();
    const parcours: EvenementSvi[][] = [
      [...DECROCHE, fin, fin, fin, fin, fin, touche('1'), fin, touche('2'), fin, fin, touche('#')],
      [...DECROCHE, touche('4'), touche('1'), fin, touche('2'), touche('3'), fin, touche('9'), fin],
    ];
    for (const p of parcours) derouler(p).effets.forEach((e) => types.add(e.type));
    const autorises = [
      'sonnerie', 'jouer', 'arreter', 'bip', 'ecouter', 'traiterQuestion',
      'transferer', 'journal', 'raccroche', 'langueIndisponible',
    ];
    for (const t of types) expect(autorises).toContain(t);
  });
});
