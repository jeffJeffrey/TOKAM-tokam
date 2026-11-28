/**
 * Themes du canal TOKAM Voix. Les reponses `m08-r..` sont les enregistrements humains
 * du catalogue de apps/demo-voix (corpus/SEANCE-PITCH-ENREGISTREMENT.md). Les themes
 * `besoin-..` sont des regroupements de questions restees sans reponse : ils designent
 * le contenu a enregistrer ensuite, rattache au module du guide qui le traite.
 */

export interface ThemeVoix {
  id: string;
  titre: { fr: string; en: string };
  module: number | null;
  /** Page(s) du guide imprime, quand la reponse en est tiree. */
  pages?: string;
}

export const REPONSES_VOIX: readonly ThemeVoix[] = [
  { id: 'm08-r01-frapper', module: 8, pages: '89', titre: { fr: 'Faut-il frapper un enfant qui désobéit ?', en: 'Should I hit a child who disobeys?' } },
  { id: 'm08-r02-feliciter', module: 8, pages: '90-91', titre: { fr: 'Comment féliciter mon enfant', en: 'How to praise my child' } },
  { id: 'm08-r03-ignorer', module: 8, pages: '91', titre: { fr: 'Mon enfant fait des caprices', en: 'My child throws tantrums' } },
  { id: 'm08-r04-regles', module: 8, pages: '92', titre: { fr: 'Mettre des règles à la maison', en: 'Setting rules at home' } },
  { id: 'm08-r05-conseil-semaine', module: 8, pages: '92', titre: { fr: 'Le conseil de la semaine', en: "This week's advice" } },
];

export const BESOINS_VOIX: readonly ThemeVoix[] = [
  { id: 'besoin-acte-naissance', module: 3, titre: { fr: 'Acte de naissance de l’enfant', en: 'Birth registration' } },
  { id: 'besoin-alimentation-bebe', module: 4, titre: { fr: 'Allaitement et alimentation du bébé', en: 'Breastfeeding and infant feeding' } },
  { id: 'besoin-frais-scolaires', module: 5, titre: { fr: 'Frais scolaires et budget familial', en: 'School fees and family budget' } },
  { id: 'besoin-stress-parent', module: 6, titre: { fr: 'Fatigue et stress du parent', en: 'Parental stress and fatigue' } },
  { id: 'besoin-adolescent-telephone', module: 10, titre: { fr: 'Adolescent et téléphone', en: 'Teenagers and phones' } },
  { id: 'besoin-mariage-precoce', module: 9, titre: { fr: 'Mariage précoce', en: 'Early marriage' } },
];

const TOUS = new Map([...REPONSES_VOIX, ...BESOINS_VOIX].map((t) => [t.id, t]));

export function themeVoix(id: string | null): ThemeVoix | undefined {
  if (!id) return undefined;
  return TOUS.get(id) ?? TOUS.get(id.replace(/-(fr|en|pcm|ybb)$/, ''));
}
