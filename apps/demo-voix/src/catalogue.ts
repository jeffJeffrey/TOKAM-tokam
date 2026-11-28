/**
 * The recording catalogue of TOKAM Voix.
 *
 * This list mirrors corpus/SEANCE-PITCH-ENREGISTREMENT.md line for line, in the
 * same order: it is what the speaker records, what `pnpm voix:audio` expects in
 * corpus/audio-brut/, and what the simulator plays. Every clip is a human
 * recording. The French text below is the *reference wording* given to the
 * speaker — he says it in his own words, in his language. Nothing here is ever
 * turned into speech by a machine.
 */

export type Langue = 'fr' | 'en' | 'pcm' | 'ybb';

export const LANGUES: readonly Langue[] = ['fr', 'ybb', 'pcm', 'en'];

/** Recording priority from the session sheet: French, Yemba, Pidgin, English. */
export const PRIORITE_LANGUES: readonly Langue[] = ['fr', 'ybb', 'pcm', 'en'];

/**
 * Languages recorded for the pitch (27-28 Nov. 2026 session, see
 * scripts/studio-enregistrement/clips.json). Pidgin and English are planned and
 * shown as "coming soon" — never filled in with a synthetic voice.
 */
export const LANGUES_SEANCE: readonly Langue[] = ['fr', 'ybb'];

export interface SourceGuide {
  module: number;
  moduleTitre: string;
  /** Guide sequence the answer is faithful to. */
  sequenceOrdre: number;
  sequenceTitre: string;
  /** Printed page(s) of the official guide (PDF in docs/). */
  pages: string;
}

export interface Clip {
  /** Identifier without the language suffix, e.g. `m08-r01-frapper`. */
  id: string;
  /** Position in the recording sheet (1-13; 0 for the consent). */
  numero: number;
  section: 'consentement' | 'svi' | 'reponse';
  /** Languages this clip is planned in (the full sheet). */
  langues: readonly Langue[];
  /** Short title for the interface. */
  titre: { fr: string; en: string };
  /** Reference wording in French, as given to the speaker. */
  reference: string;
  /** Wording per language when the sheet fixes it (ivr-02 only); for Yemba, its French meaning. */
  texteParLangue?: Partial<Record<Langue, string>>;
  source?: SourceGuide;
  /** DTMF key in the themes menu (ivr-04), for answers. */
  toucheTheme?: string;
}

const TOUTES: readonly Langue[] = ['fr', 'ybb', 'pcm', 'en'];
/** No speech recognition in Yemba: the "ask in your own words" prompt is not recorded. */
const SANS_YEMBA: readonly Langue[] = ['fr', 'pcm', 'en'];

const MODULE_08 = { module: 8, moduleTitre: 'Discipline positive' } as const;

export const CONSENTEMENT: Clip = {
  id: 'consentement-jelf',
  numero: 0,
  section: 'consentement',
  langues: ['fr'],
  titre: { fr: 'Consentement du locuteur', en: 'Speaker consent' },
  reference:
    "Je m'appelle Jelf, je suis locuteur natif du yemba. J'accepte que ma voix soit enregistrée et utilisée dans TOKAM pour accompagner les parents dans le cadre du programme national de parentalité positive. Je sais que je peux retirer mon accord à tout moment.",
};

export const CLIPS: readonly Clip[] = [
  {
    id: 'ivr-01-accueil',
    numero: 1,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Accueil', en: 'Welcome' },
    reference:
      "Bonjour, et bienvenue sur TOKAM, la ligne de la parentalité positive du ministère de la Promotion de la Femme et de la Famille. Ici, ce sont de vraies voix de chez nous qui vous parlent.",
  },
  {
    id: 'ivr-02-langue',
    numero: 2,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Choix de la langue', en: 'Language choice' },
    reference: 'Pour le français, tapez 1.',
    texteParLangue: {
      fr: 'Pour le français, tapez 1.',
      en: 'For English, press 2.',
      pcm: 'For pidgin, press 3.',
      ybb: 'Pour le yemba, tapez 4.',
    },
  },
  {
    id: 'ivr-03-menu',
    numero: 3,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Menu principal', en: 'Main menu' },
    reference:
      'Pour écouter le conseil de la semaine, tapez 1. Pour choisir un sujet, tapez 2. Si un enfant est en danger, tapez 9. Pour parler à un relais de votre commune, tapez 0.',
  },
  {
    id: 'ivr-04-themes',
    numero: 4,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Choix du sujet', en: 'Topic choice' },
    reference:
      'Choisissez votre sujet. Tapez 1 : mon enfant désobéit, est-ce que je dois le frapper ? Tapez 2 : comment féliciter mon enfant. Tapez 3 : mon enfant fait des caprices. Tapez 4 : mettre des règles à la maison.',
  },
  {
    id: 'ivr-05-question',
    numero: 5,
    section: 'svi',
    langues: SANS_YEMBA,
    titre: { fr: 'Question libre', en: 'Open question' },
    reference:
      'Vous pouvez aussi poser votre question avec vos mots. Après le bip, parlez, puis tapez dièse.',
  },
  {
    id: 'ivr-06-je-ne-sais-pas',
    numero: 6,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Je ne sais pas', en: "I don't know" },
    reference:
      "Je n'ai pas encore de réponse validée par le ministère pour cette question. Je ne veux pas vous dire n'importe quoi. Je transmets votre demande au relais de votre commune, qui va vous rappeler.",
  },
  {
    id: 'ivr-07-alerte',
    numero: 7,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Enfant en danger', en: 'Child in danger' },
    reference:
      "Merci d'avoir appelé. Si un enfant est en danger, restez en ligne : nous vous mettons tout de suite en relation avec un travailleur social du centre social de votre commune. Vous n'êtes pas seul.",
  },
  {
    id: 'ivr-08-au-revoir',
    numero: 8,
    section: 'svi',
    langues: TOUTES,
    titre: { fr: 'Au revoir', en: 'Goodbye' },
    reference:
      "Merci d'avoir appelé TOKAM. Parlez-lui, écoutez-le : c'est comme ça qu'un enfant grandit bien. À bientôt.",
  },
  {
    id: 'm08-r01-frapper',
    numero: 9,
    section: 'reponse',
    langues: TOUTES,
    toucheTheme: '1',
    titre: { fr: 'Faut-il frapper un enfant qui désobéit ?', en: 'Should I hit a child who disobeys?' },
    reference:
      "Frapper un enfant n'arrête pas les mauvais comportements. Une bonne discipline ne veut pas dire châtiment. Les punitions qui font mal abîment le développement de l'enfant : son corps, son esprit et ses émotions. Les enfants ne naissent pas en connaissant les règles : ils ont droit à l'erreur, et c'est à nous de les guider. Il existe d'autres méthodes qui marchent mieux : féliciter les bons comportements, ignorer les caprices, et mettre des règles claires à la maison.",
    source: {
      ...MODULE_08,
      sequenceOrdre: 2,
      sequenceTitre: 'Science et discipline',
      pages: '89',
    },
  },
  {
    id: 'm08-r02-feliciter',
    numero: 10,
    section: 'reponse',
    langues: TOUTES,
    toucheTheme: '2',
    titre: { fr: 'Comment féliciter mon enfant', en: 'How to praise my child' },
    reference:
      "Les enfants répètent les comportements pour lesquels on les félicite. Quand votre enfant fait quelque chose de bien, dites-le-lui tout de suite, avec chaleur. Par exemple, s'il revient avec 16 de moyenne alors que vous espériez 18, dites : « Félicitations champion ! Je sais que tu as donné le meilleur de toi-même. Je suis fier de toi ! » La louange et l'amour aident son cerveau à bien se développer.",
    source: {
      ...MODULE_08,
      sequenceOrdre: 5,
      sequenceTitre: 'Encouragement — Félicitations',
      pages: '90-91',
    },
  },
  {
    id: 'm08-r03-ignorer',
    numero: 11,
    section: 'reponse',
    langues: TOUTES,
    toucheTheme: '3',
    titre: { fr: 'Mon enfant fait des caprices', en: 'My child throws tantrums' },
    reference:
      "Quand un jeune enfant fait un caprice, il cherche votre attention. Il y a trois étapes. Un : ignorez le mauvais comportement — ne le regardez pas, ne lui parlez pas, occupez-vous à autre chose. Deux : tenez bon jusqu'au bout, même s'il crie plus fort au début ; c'est lui qui va se lasser. Trois : dès qu'il s'arrête, félicitez-le : « J'aime vraiment quand tu es tranquille. Je suis fier de toi, mon enfant. »",
    source: {
      ...MODULE_08,
      sequenceOrdre: 6,
      sequenceTitre: 'Ignorer — discipline positive avec les jeunes enfants',
      pages: '91',
    },
  },
  {
    id: 'm08-r04-regles',
    numero: 12,
    section: 'reponse',
    langues: TOUTES,
    toucheTheme: '4',
    titre: { fr: 'Mettre des règles à la maison', en: 'Setting rules at home' },
    reference:
      "Pour les règles à la maison, trois conseils. Un : asseyez-vous en famille, fixez des limites claires, et expliquez ce qui se passe si on ne les respecte pas. Deux : si votre enfant fait une bêtise, restez calme et dites-lui clairement d'arrêter et quoi faire à la place, par exemple : « Arrête de casser les choses, va puiser de l'eau. » Félicitez-le s'il arrête. Trois : ayez des attentes réalistes : enfants comme adultes, on fait tous des erreurs.",
    source: {
      ...MODULE_08,
      sequenceOrdre: 7,
      sequenceTitre: 'Mettre en place des règles',
      pages: '92',
    },
  },
  {
    id: 'm08-r05-conseil-semaine',
    numero: 13,
    section: 'reponse',
    langues: TOUTES,
    titre: { fr: 'Le conseil de la semaine', en: "This week's advice" },
    reference:
      'Le conseil de la semaine : félicitez vos enfants pour leurs bons comportements. Ne les tapez pas : nous l\'avons vu, c\'est inutile pour arrêter les mauvais comportements. Ignorez les caprices. Et mettez en place des règles à la maison.',
    source: {
      ...MODULE_08,
      sequenceOrdre: 8,
      sequenceTitre: 'Travail à faire à la maison',
      pages: '92',
    },
  },
];

/** File key of the consent recording (`consentement-jelf-fr`). */
export const FICHIER_CONSENTEMENT = `${CONSENTEMENT.id}-fr`;

/** Every file planned in one language, in the order of the sheet. */
export function fichiersAttendus(langue: Langue): string[] {
  return CLIPS.filter((clip) => clip.langues.includes(langue)).map((clip) => `${clip.id}-${langue}`);
}

/** Consent first, then each language in priority order: the full plan, 52 files. */
export function tousLesFichiersAttendus(): string[] {
  return [FICHIER_CONSENTEMENT, ...PRIORITE_LANGUES.flatMap((langue) => fichiersAttendus(langue))];
}

/** Files of the pitch session: consent + 13 in French + 12 in Yemba = 26. */
export function fichiersDeLaSeance(): string[] {
  return [FICHIER_CONSENTEMENT, ...LANGUES_SEANCE.flatMap((langue) => fichiersAttendus(langue))];
}

/** Minimal set for the pitch, from the sheet: consent + 1, 2, 3, 4, 6, 7, 9, 10 in fr and ybb. */
export const VERSION_MINIMALE: readonly string[] = [
  FICHIER_CONSENTEMENT,
  ...(['fr', 'ybb'] as const).flatMap((langue) =>
    [1, 2, 3, 4, 6, 7, 9, 10].map((numero) => {
      const clip = CLIPS.find((c) => c.numero === numero);
      if (clip === undefined) throw new Error(`clip ${numero} absent du catalogue`);
      return `${clip.id}-${langue}`;
    }),
  ),
];

export function clipParId(id: string): Clip | undefined {
  if (id === CONSENTEMENT.id) return CONSENTEMENT;
  return CLIPS.find((clip) => clip.id === id);
}

export const CLIPS_REPONSE: readonly Clip[] = CLIPS.filter((clip) => clip.section === 'reponse');

export function clipDuTheme(touche: string): Clip | undefined {
  return CLIPS_REPONSE.find((clip) => clip.toucheTheme === touche);
}

/** Splits `m08-r01-frapper-ybb` into its clip id and language. */
export function decomposer(fichier: string): { clip: string; langue: Langue | null } {
  const morceaux = fichier.split('-');
  const dernier = morceaux.at(-1) as Langue;
  if ((LANGUES as readonly string[]).includes(dernier)) {
    return { clip: morceaux.slice(0, -1).join('-'), langue: dernier };
  }
  return { clip: fichier, langue: null };
}

/**
 * Parent phrasings used as retrieval anchors, one block per answer clip.
 *
 * These are *queries*, not answers: they help the engine recognise how a
 * parent in the Menoua actually asks (including Cameroonian Pidgin). They are
 * never shown or played as advice — the answer is always the recorded clip.
 */
export const FORMULATIONS: Readonly<Record<string, Partial<Record<Langue, string[]>>>> = {
  'm08-r01-frapper': {
    fr: [
      'Est-ce que je peux frapper mon enfant quand il désobéit ?',
      'La chicotte, est-ce que ça marche pour éduquer un enfant ?',
      "Faut-il taper un enfant pour qu'il obéisse ?",
      "Mon enfant n'écoute pas ce que je dis, est-ce que je dois le corriger avec le fouet ?",
    ],
    en: [
      'Is it okay to smack my child when he disobeys?',
      'Does spanking teach a child discipline?',
      "My child doesn't listen to me, should I use the cane?",
    ],
    pcm: [
      'I fit flog my pikin when e no hear word?',
      'Na cane go make pikin get sense?',
      'Make I whip my pikin when e do bad?',
    ],
  },
  'm08-r02-feliciter': {
    fr: [
      'Comment féliciter mon enfant ?',
      "Mon enfant a eu une bonne note, comment l'encourager ?",
      'Faut-il dire à son enfant qu\'on est fier de lui ?',
    ],
    en: [
      'How should I praise my child?',
      'My child did well at school, how do I encourage him?',
    ],
    pcm: [
      'How I go praise my pikin when e do fine?',
      'My pikin do fine for school, how I go encourage am?',
    ],
  },
  'm08-r03-ignorer': {
    fr: [
      'Mon enfant fait des caprices, que faire ?',
      "Mon enfant pleure et crie pour avoir ce qu'il veut",
      'Il se roule par terre quand je dis non',
    ],
    en: [
      'My child throws tantrums, what should I do?',
      'My child cries and screams to get what he wants',
    ],
    pcm: [
      'My pikin di cry anyhow for get wetin e want, wetin I go do?',
      'My small pikin di roll for ground when I talk say no',
    ],
  },
  'm08-r04-regles': {
    fr: [
      'Quelles règles mettre en place à la maison ?',
      'Mon enfant casse les choses, comment le corriger sans crier ?',
      'Comment fixer des limites à mes enfants ?',
    ],
    en: [
      'How do I set rules at home?',
      'My child breaks things in the house, what do I do?',
    ],
    pcm: [
      'How I go put rules for house for my pikin dem?',
      'My pikin di break things for house, wetin I go do?',
    ],
  },
  'm08-r05-conseil-semaine': {
    fr: ['Quel est le conseil de la semaine ?', 'Que dois-je faire cette semaine avec mes enfants ?'],
    en: ["What is this week's advice?", 'What should I practise with my children this week?'],
    pcm: ['Wetin be the advice for this week?'],
  },
};
