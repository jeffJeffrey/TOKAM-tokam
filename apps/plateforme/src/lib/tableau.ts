/**
 * Prepare tout ce dont le tableau de bord a besoin pour un espace, la portee du compte
 * connecte et un perimetre (commune, groupe). Utilise par la page /pilotage et par l'export
 * CSV, pour que les deux disent la meme chose.
 */
import { filtrerJeu, type Portee } from './auth/roles';
import type { Espace } from './espaces';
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

export interface Parametres {
  commune?: string | undefined;
  groupe?: string | undefined;
}

export function lireParametres(sp: Record<string, string | string[] | undefined>): Parametres {
  const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);
  return { commune: un(sp.commune) || undefined, groupe: un(sp.groupe) || undefined };
}

export function lienPilotage(p: Parametres, modif: Partial<Parametres> = {}): string {
  const n = { ...p, ...modif };
  const q = new URLSearchParams();
  if (n.commune) q.set('commune', n.commune);
  if (n.groupe) q.set('groupe', n.groupe);
  const s = q.toString();
  return s ? `/pilotage?${s}` : '/pilotage';
}

export interface Acces {
  espace: Espace;
  portee: Portee;
}

/** Donnees de l'espace (exemple + recues pour l'espace de demonstration), dans la portee. */
export async function jeuDeLEspace({ espace, portee }: Acces) {
  const { jeu: recues, etat, erreur } = await lireRecues(espace.id);
  const brut = espace.demonstration ? fusionner(demo(), recues) : recues;
  return { jeu: filtrerJeu(brut, portee), recues, etat, erreur };
}

/** Communes de reference : celles du jeu d'exemple, plus celles des donnees recues. */
export function communesDe(espace: Espace, jeu: JeuDeDonnees): string[] {
  return [...new Set([...(espace.demonstration ? COMMUNES_PILOTE : []), ...jeu.groupes.map((g) => g.commune)])];
}

export { DIMENSIONS } from './tableau-dimensions';
import { DIMENSIONS } from './tableau-dimensions';

export async function preparerTableau(p: Parametres, acces: Acces) {
  const { jeu: complet, recues, etat, erreur } = await jeuDeLEspace(acces);
  const { espace, portee } = acces;
  const communesRef = communesDe(espace, complet).filter((c) => portee.role === 'admin' || portee.role === 'region' || complet.groupes.some((g) => g.commune === c));

  const groupe = p.groupe ? complet.groupes.find((g) => g.id === p.groupe) : undefined;
  const commune = groupe?.commune ?? p.commune;
  const perimetre = restreindre(complet, { commune, groupeId: groupe?.id });
  // La date de reference suit les donnees recues quand elles sont plus recentes que la demo.
  const plancher = espace.demonstration ? DATE_REFERENCE : '';
  const derniere = complet.seances.reduce((m, s) => (s.debut > m ? s.debut : m), plancher);
  const reference = derniere || new Date().toISOString();
  const avecCout = espace.demonstration && portee.role === 'admin' && !commune;

  return {
    p,
    espace,
    portee,
    vide: complet.groupes.length === 0,
    lieu: {
      region: unique(complet.groupes.map((g) => g.region)),
      departement: unique(complet.groupes.map((g) => g.departement)),
    },
    avecObjectifs: espace.demonstration && portee.role === 'admin',
    commune,
    groupe,
    reference,
    etat: etat as EtatStockage,
    erreur,
    recues: { seances: recues.seances.length, participants: recues.participants.length, voix: recues.voix.length },
    communesDisponibles: communesRef,
    synthese: synthese(perimetre, { avecCout, reference }),
    entonnoir: entonnoir(perimetre),
    modules: parModule(perimetre),
    semaines: parSemaine(perimetre),
    communes: parCommune(complet, communesRef),
    groupes: commune ? parGroupe(restreindre(complet, { commune }), reference) : [],
    desagregation: DIMENSIONS.map((d) => ({ dimension: d, lignes: desagreger(perimetre, d) })),
    voix: syntheseVoix(perimetre.voix),
    alertes: syntheseAlertes(perimetre.alertes),
    enquete: perimetre.enquete,
    enBonneVoie: enBonneVoie(perimetre, reference),
  };
}

function unique(valeurs: string[]): string | null {
  const v = [...new Set(valeurs)];
  return v.length === 1 ? v[0]! : null;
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
