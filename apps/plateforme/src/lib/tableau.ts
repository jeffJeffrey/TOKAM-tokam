/**
 * Prepare tout ce dont le tableau de bord a besoin pour un perimetre et une source.
 * Utilise par la page /pilotage et par l'export CSV, pour que les deux disent la meme chose.
 */
import { demo } from './demo/generateur';
import { fusionner, type JeuDeDonnees } from './donnees';
import {
  desagreger,
  entonnoir,
  parCommune,
  parGroupe,
  parModule,
  parSemaine,
  restreindre,
  synthese,
  syntheseAlertes,
  syntheseVoix,
} from './indicateurs';
import { DATE_REFERENCE, MS_PAR_JOUR } from './pilote';
import { lireRecues, type EtatStockage } from './sync/stockage';
import { COMMUNES_PILOTE } from './territoire';

export type SourceVue = 'fusion' | 'demo' | 'recues';
export const SOURCES: readonly SourceVue[] = ['fusion', 'demo', 'recues'];

export interface Parametres {
  source: SourceVue;
  commune?: string | undefined;
  groupe?: string | undefined;
}

export function lireParametres(sp: Record<string, string | string[] | undefined>): Parametres {
  const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);
  const source = un(sp.source);
  return {
    source: source === 'demo' || source === 'recues' ? source : 'fusion',
    commune: un(sp.commune) || undefined,
    groupe: un(sp.groupe) || undefined,
  };
}

export function lienPilotage(p: Parametres, modif: Partial<Parametres> = {}): string {
  const n = { ...p, ...modif };
  const q = new URLSearchParams();
  if (n.source !== 'fusion') q.set('source', n.source);
  if (n.commune) q.set('commune', n.commune);
  if (n.groupe) q.set('groupe', n.groupe);
  const s = q.toString();
  return s ? `/pilotage?${s}` : '/pilotage';
}

export { DIMENSIONS } from './tableau-dimensions';
import { DIMENSIONS } from './tableau-dimensions';

export async function preparerTableau(p: Parametres) {
  const { jeu: recues, etat, erreur } = await lireRecues();
  let complet: JeuDeDonnees;
  if (p.source === 'demo') complet = demo();
  else if (p.source === 'recues') complet = recues;
  else complet = fusionner(demo(), recues);

  const groupe = p.groupe ? complet.groupes.find((g) => g.id === p.groupe) : undefined;
  const commune = groupe?.commune ?? p.commune;
  const perimetre = restreindre(complet, { commune, groupeId: groupe?.id });
  // La date de reference suit les donnees recues quand elles sont plus recentes que la demo.
  const derniere = complet.seances.reduce((m, s) => (s.debut > m ? s.debut : m), DATE_REFERENCE);
  const reference = p.source === 'demo' ? DATE_REFERENCE : derniere;
  const avecCout = !commune && p.source !== 'recues';

  return {
    p,
    commune,
    groupe,
    reference,
    etat: etat as EtatStockage,
    erreur,
    recues: { seances: recues.seances.length, participants: recues.participants.length, voix: recues.voix.length },
    communesDisponibles: [...new Set([...COMMUNES_PILOTE, ...complet.groupes.map((g) => g.commune)])],
    synthese: synthese(perimetre, { avecCout, reference }),
    entonnoir: entonnoir(perimetre),
    modules: parModule(perimetre),
    semaines: parSemaine(perimetre),
    communes: parCommune(complet, COMMUNES_PILOTE),
    groupes: commune ? parGroupe(restreindre(complet, { commune }), reference) : [],
    desagregation: DIMENSIONS.map((d) => ({ dimension: d, lignes: desagreger(perimetre, d) })),
    voix: syntheseVoix(perimetre.voix),
    alertes: syntheseAlertes(perimetre.alertes),
    enquete: perimetre.enquete,
    enBonneVoie: enBonneVoie(perimetre, reference),
  };
}

export type Tableau = Awaited<ReturnType<typeof preparerTableau>>;

/**
 * Parents de groupes qui n'ont pas encore tenu le module de fin et qui ont assiste a
 * toutes les seances tenues jusqu'ici : les certificats attendus a court terme.
 */
function enBonneVoie(jeu: JeuDeDonnees, reference: string): number {
  const limite = Date.parse(reference) - 21 * MS_PAR_JOUR;
  const certifies = new Set(jeu.certificats.map((c) => c.idHache));
  let n = 0;
  for (const g of jeu.groupes) {
    const seances = jeu.seances.filter((s) => s.groupeId === g.id);
    if (!seances.length || seances.some((s) => s.moduleNumero === 11)) continue;
    if (!seances.some((s) => Date.parse(s.debut) >= limite)) continue; // groupe interrompu
    const presences = new Map<string, number>();
    for (const s of seances) for (const h of s.presents) presences.set(h, (presences.get(h) ?? 0) + 1);
    for (const [h, k] of presences) if (k === seances.length && !certifies.has(h)) n++;
  }
  return n;
}
