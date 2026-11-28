/**
 * Calcul des indicateurs du tableau de bord MINPROFF / UNICEF.
 *
 * Fonctions pures : un jeu de donnees + un perimetre -> des agregats. Aucune sortie ne
 * contient d'identifiant de parent ; les petits effectifs d'alertes sont masques (< 3)
 * pour qu'aucune situation ne puisse etre reconnue.
 */
import type { Alerte, Groupe, JeuDeDonnees, Langue, Participant, Seance, Voix } from './donnees';
import { BUDGET_TOTAL_FCFA, DATE_REFERENCE, MS_PAR_JOUR, NOMBRE_MODULES, semaineDuPilote } from './pilote';

export interface Perimetre {
  commune?: string | undefined;
  groupeId?: string | undefined;
}

/** Seuil de masquage des petits effectifs sensibles. */
export const SEUIL_MASQUAGE = 3;
/** Un relais est actif s'il a tenu au moins une seance dans cette fenetre. */
export const JOURS_RELAIS_ACTIF = 14;

export function ratio(numerateur: number, denominateur: number): number | null {
  return denominateur > 0 ? numerateur / denominateur : null;
}

function moyenne(valeurs: number[]): number | null {
  return valeurs.length ? valeurs.reduce((s, v) => s + v, 0) / valeurs.length : null;
}

export function mediane(valeurs: number[]): number | null {
  if (!valeurs.length) return null;
  const t = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m]! : (t[m - 1]! + t[m]!) / 2;
}

/** Restreint un jeu de donnees a une commune ou a un groupe. */
export function restreindre(jeu: JeuDeDonnees, perimetre: Perimetre): JeuDeDonnees {
  if (!perimetre.commune && !perimetre.groupeId) return jeu;
  const groupes = jeu.groupes.filter(
    (g) => (!perimetre.commune || g.commune === perimetre.commune) && (!perimetre.groupeId || g.id === perimetre.groupeId),
  );
  const ids = new Set(groupes.map((g) => g.id));
  const participants = jeu.participants.filter((p) => ids.has(p.groupeId));
  const hashes = new Set(participants.map((p) => p.idHache));
  return {
    relaisFormes: new Set(groupes.map((g) => g.relaisId)).size,
    groupes,
    participants,
    seances: jeu.seances.filter((s) => ids.has(s.groupeId)),
    certificats: jeu.certificats.filter((c) => hashes.has(c.idHache)),
    // Les alertes et les appels ne sont rattaches qu'a une commune, jamais a un groupe.
    alertes: perimetre.groupeId ? [] : jeu.alertes.filter((a) => !perimetre.commune || a.commune === perimetre.commune),
    voix: perimetre.groupeId ? [] : jeu.voix.filter((v) => !perimetre.commune || v.commune === perimetre.commune),
    enquete: perimetre.commune || perimetre.groupeId ? null : jeu.enquete,
  };
}

/** Nombre de seances suivies par parent (cle : groupe|hash). */
function presencesParParent(jeu: JeuDeDonnees): Map<string, Set<number>> {
  const parParent = new Map<string, Set<number>>();
  for (const s of jeu.seances) {
    for (const h of s.presents) {
      const cle = `${s.groupeId}|${h}`;
      let modules = parParent.get(cle);
      if (!modules) parParent.set(cle, (modules = new Set()));
      modules.add(s.moduleNumero);
    }
  }
  return parParent;
}

export interface Synthese {
  parentsInscrits: number;
  parentsAtteints: number;
  relaisFormes: number;
  relaisActifs: number;
  groupes: number;
  seancesTenues: number;
  tauxAssiduite: number | null;
  certificats: number;
  tauxCertification: number | null;
  fideliteMoyenne: number | null;
  seancesFideles: number | null;
  scoreEvaluation: number | null;
  dureeMoyenne: number | null;
  devoirRevu: number | null;
  coutParAtteint: number | null;
  coutParCertificat: number | null;
}

/** Inscrits du groupe au moment de la seance (pour un taux d'assiduite juste). */
function inscritsParGroupe(participants: Participant[]): Map<string, Participant[]> {
  const m = new Map<string, Participant[]>();
  for (const p of participants) {
    const l = m.get(p.groupeId);
    if (l) l.push(p);
    else m.set(p.groupeId, [p]);
  }
  return m;
}

function inscritsALaDate(liste: Participant[] | undefined, date: string): number {
  if (!liste) return 0;
  const t = Date.parse(date);
  return liste.filter((p) => Date.parse(p.inscritLe) <= t).length || liste.length;
}

export function tauxAssiduite(seances: Seance[], participants: Participant[]): number | null {
  const parGroupe = inscritsParGroupe(participants);
  let presents = 0;
  let attendus = 0;
  for (const s of seances) {
    const inscrits = inscritsALaDate(parGroupe.get(s.groupeId), s.debut);
    attendus += Math.max(inscrits, s.presents.length);
    presents += s.presents.length;
  }
  return ratio(presents, attendus);
}

export function synthese(jeu: JeuDeDonnees, options: { avecCout?: boolean; reference?: string } = {}): Synthese {
  const reference = Date.parse(options.reference ?? DATE_REFERENCE);
  const presences = presencesParParent(jeu);
  const atteints = [...presences.values()].filter((m) => m.size > 0).length;
  const groupeVersRelais = new Map(jeu.groupes.map((g) => [g.id, g.relaisId]));
  const relaisActifs = new Set(
    jeu.seances
      .filter((s) => reference - Date.parse(s.debut) <= JOURS_RELAIS_ACTIF * MS_PAR_JOUR)
      .map((s) => groupeVersRelais.get(s.groupeId))
      .filter(Boolean),
  ).size;
  const fidelites = jeu.seances.map((s) => s.fidelite);
  const evaluations = jeu.seances.flatMap((s) => (s.evaluation ? [s.evaluation.reponsesCorrectesMoyenne] : []));
  const avecDevoir = jeu.seances.filter((s) => s.moduleNumero > 1);
  const certificats = jeu.certificats.length;
  return {
    parentsInscrits: jeu.participants.length,
    parentsAtteints: atteints,
    relaisFormes: Math.max(jeu.relaisFormes, new Set(jeu.groupes.map((g) => g.relaisId)).size),
    relaisActifs,
    groupes: jeu.groupes.length,
    seancesTenues: jeu.seances.length,
    tauxAssiduite: tauxAssiduite(jeu.seances, jeu.participants),
    certificats,
    tauxCertification: ratio(certificats, jeu.participants.length),
    fideliteMoyenne: moyenne(fidelites),
    seancesFideles: ratio(fidelites.filter((f) => f >= 0.8).length, fidelites.length),
    scoreEvaluation: moyenne(evaluations),
    dureeMoyenne: moyenne(jeu.seances.map((s) => s.dureeMinutes)),
    devoirRevu: ratio(avecDevoir.filter((s) => s.devoirRevu).length, avecDevoir.length),
    coutParAtteint: options.avecCout && atteints ? BUDGET_TOTAL_FCFA / atteints : null,
    coutParCertificat: options.avecCout && certificats ? BUDGET_TOTAL_FCFA / certificats : null,
  };
}

export interface LigneModule {
  module: number;
  groupes: number;
  seances: number;
  presents: number;
  /** Parents presents a ce module / parents inscrits du perimetre. */
  completion: number | null;
  fidelite: number | null;
  score: number | null;
  duree: number | null;
}

export function parModule(jeu: JeuDeDonnees): LigneModule[] {
  const inscrits = jeu.participants.length;
  const lignes: LigneModule[] = [];
  for (let m = 1; m <= NOMBRE_MODULES; m++) {
    const s = jeu.seances.filter((x) => x.moduleNumero === m);
    const presents = new Set(s.flatMap((x) => x.presents.map((h) => `${x.groupeId}|${h}`))).size;
    lignes.push({
      module: m,
      groupes: new Set(s.map((x) => x.groupeId)).size,
      seances: s.length,
      presents,
      completion: ratio(presents, inscrits),
      fidelite: moyenne(s.map((x) => x.fidelite)),
      score: moyenne(s.flatMap((x) => (x.evaluation ? [x.evaluation.reponsesCorrectesMoyenne] : []))),
      duree: moyenne(s.map((x) => x.dureeMinutes)),
    });
  }
  return lignes;
}

export interface EtapeEntonnoir {
  cle: 'inscrits' | 'atteints' | 'miParcours' | 'cycleComplet' | 'certificat';
  valeur: number;
  part: number | null;
}

export function entonnoir(jeu: JeuDeDonnees): EtapeEntonnoir[] {
  const presences = [...presencesParParent(jeu).values()].map((m) => m.size);
  const inscrits = jeu.participants.length;
  const etapes: [EtapeEntonnoir['cle'], number][] = [
    ['inscrits', inscrits],
    ['atteints', presences.filter((n) => n >= 1).length],
    ['miParcours', presences.filter((n) => n >= 6).length],
    ['cycleComplet', presences.filter((n) => n >= NOMBRE_MODULES).length],
    ['certificat', jeu.certificats.length],
  ];
  return etapes.map(([cle, valeur]) => ({ cle, valeur, part: ratio(valeur, inscrits) }));
}

export interface PointSemaine {
  semaine: number;
  seances: number;
  presences: number;
  assiduite: number | null;
  appels: number;
  inscriptions: number;
}

export function parSemaine(jeu: JeuDeDonnees): PointSemaine[] {
  const semaines = [
    ...jeu.seances.map((s) => semaineDuPilote(s.debut)),
    ...jeu.voix.map((v) => semaineDuPilote(v.le)),
  ];
  if (!semaines.length) return [];
  const min = Math.max(1, Math.min(...semaines));
  const max = Math.max(...semaines);
  const points: PointSemaine[] = [];
  for (let w = min; w <= max; w++) {
    const s = jeu.seances.filter((x) => semaineDuPilote(x.debut) === w);
    points.push({
      semaine: w,
      seances: s.length,
      presences: s.reduce((n, x) => n + x.presents.length, 0),
      assiduite: tauxAssiduite(s, jeu.participants),
      appels: jeu.voix.filter((v) => semaineDuPilote(v.le) === w).length,
      inscriptions: jeu.participants.filter((p) => semaineDuPilote(p.inscritLe) === w).length,
    });
  }
  return points;
}

export type Dimension = 'sexe' | 'role' | 'trancheAgeEnfant' | 'langue' | 'handicapDeclare';

export const MODALITES: Record<Dimension, readonly string[]> = {
  sexe: ['F', 'M', 'nd'],
  role: ['mere', 'pere', 'grand_parent', 'tuteur', 'autre'],
  trancheAgeEnfant: ['0-2', '3-5', '6-11', '12-17'],
  langue: ['ybb', 'fr', 'pcm', 'en'],
  handicapDeclare: ['oui', 'non', 'nd'],
};

export interface LigneDesagregation {
  modalite: string;
  inscrits: number;
  part: number | null;
  atteints: number;
  certifies: number;
  tauxCertification: number | null;
  seancesMoyennes: number | null;
}

function modaliteDe(p: Participant, d: Dimension): string {
  const v = p[d];
  if (d === 'handicapDeclare') return v === true ? 'oui' : v === false ? 'non' : 'nd';
  return v === null || v === undefined ? 'nd' : String(v);
}

export function desagreger(jeu: JeuDeDonnees, dimension: Dimension): LigneDesagregation[] {
  const presences = presencesParParent(jeu);
  const certifies = new Set(jeu.certificats.map((c) => c.idHache));
  const total = jeu.participants.length;
  return MODALITES[dimension]
    .map((modalite) => {
      const ps = jeu.participants.filter((p) => modaliteDe(p, dimension) === modalite);
      const nbSeances = ps.map((p) => presences.get(`${p.groupeId}|${p.idHache}`)?.size ?? 0);
      const c = ps.filter((p) => certifies.has(p.idHache)).length;
      return {
        modalite,
        inscrits: ps.length,
        part: ratio(ps.length, total),
        atteints: nbSeances.filter((n) => n > 0).length,
        certifies: c,
        tauxCertification: ratio(c, ps.length),
        seancesMoyennes: moyenne(nbSeances),
      };
    })
    .filter((l) => l.inscrits > 0 || l.modalite !== 'nd');
}

export interface LigneTerritoire {
  cle: string;
  libelle: string;
  groupes: number;
  relais: number;
  inscrits: number;
  atteints: number;
  certificats: number;
  assiduite: number | null;
  fidelite: number | null;
  /** Dernier module tenu (vue groupe). */
  dernierModule: number;
  langue?: Langue;
  statut?: 'en_cours' | 'termine' | 'interrompu';
}

export function parCommune(jeu: JeuDeDonnees, communes: readonly string[]): LigneTerritoire[] {
  const noms = [...new Set([...communes, ...jeu.groupes.map((g) => g.commune)])];
  return noms.map((nom) => ligneTerritoire(restreindre(jeu, { commune: nom }), nom, nom));
}

export function parGroupe(jeu: JeuDeDonnees, reference = DATE_REFERENCE): LigneTerritoire[] {
  const ref = Date.parse(reference);
  return jeu.groupes
    .map((g: Groupe) => {
      const sous = restreindre(jeu, { groupeId: g.id });
      const l = ligneTerritoire(sous, g.id, g.nom);
      const derniere = sous.seances.reduce((t, s) => Math.max(t, Date.parse(s.debut)), 0);
      l.langue = g.langue;
      l.statut =
        l.dernierModule >= NOMBRE_MODULES ? 'termine' : ref - derniere > 21 * MS_PAR_JOUR ? 'interrompu' : 'en_cours';
      return l;
    })
    .sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr', { numeric: true }));
}

function ligneTerritoire(jeu: JeuDeDonnees, cle: string, libelle: string): LigneTerritoire {
  const s = synthese(jeu);
  return {
    cle,
    libelle,
    groupes: s.groupes,
    relais: s.relaisFormes,
    inscrits: s.parentsInscrits,
    atteints: s.parentsAtteints,
    certificats: s.certificats,
    assiduite: s.tauxAssiduite,
    fidelite: s.fideliteMoyenne,
    dernierModule: jeu.seances.reduce((m, x) => Math.max(m, x.moduleNumero), 0),
  };
}

export interface Comptage {
  cle: string;
  valeur: number;
}

function compter<T>(liste: T[], cle: (x: T) => string): Comptage[] {
  const m = new Map<string, number>();
  for (const x of liste) m.set(cle(x), (m.get(cle(x)) ?? 0) + 1);
  return [...m.entries()].map(([c, valeur]) => ({ cle: c, valeur })).sort((a, b) => b.valeur - a.valeur);
}

export interface SyntheseVoix {
  total: number;
  parLangue: Comptage[];
  parCanal: Comptage[];
  parResultat: Comptage[];
  themes: Comptage[];
  besoins: Comptage[];
  tauxJeNeSaisPas: number | null;
  alertes: number;
  parSemaineInconnu: { semaine: number; taux: number | null }[];
}

export function syntheseVoix(voix: Voix[]): SyntheseVoix {
  const inconnus = voix.filter((v) => v.resultat === 'je_ne_sais_pas');
  const semaines = [...new Set(voix.map((v) => semaineDuPilote(v.le)))].sort((a, b) => a - b);
  return {
    total: voix.length,
    parLangue: compter(voix, (v) => v.langue),
    parCanal: compter(voix, (v) => v.canal),
    parResultat: compter(voix, (v) => v.resultat),
    themes: compter(
      voix.filter((v) => v.resultat === 'reponse' && v.theme),
      (v) => v.theme!.replace(/-(fr|en|pcm|ybb)$/, ''),
    ),
    besoins: compter(inconnus, (v) => v.theme ?? 'non_classe'),
    tauxJeNeSaisPas: ratio(inconnus.length, voix.length),
    alertes: voix.filter((v) => v.resultat === 'alerte').length,
    parSemaineInconnu: semaines.map((w) => {
      const v = voix.filter((x) => semaineDuPilote(x.le) === w);
      return { semaine: w, taux: ratio(v.filter((x) => x.resultat === 'je_ne_sais_pas').length, v.length) };
    }),
  };
}

export interface SyntheseAlertes {
  total: number;
  dangerImmediat: number;
  parStatut: Comptage[];
  parDestinataire: Comptage[];
  /** Effectifs par commune ; `null` = masque (moins de SEUIL_MASQUAGE). */
  parCommune: { cle: string; valeur: number | null }[];
  delaiMedianHeures: number | null;
  delaiMedianDangerHeures: number | null;
  partSous24h: number | null;
  enAttente: number;
}

export function syntheseAlertes(alertes: Alerte[]): SyntheseAlertes {
  const delais = alertes.flatMap((a) => (a.delaiPriseEnChargeHeures === null ? [] : [a.delaiPriseEnChargeHeures]));
  const danger = alertes.filter((a) => a.niveau === 'danger_immediat');
  return {
    total: alertes.length,
    dangerImmediat: danger.length,
    parStatut: compter(alertes, (a) => a.statut),
    parDestinataire: compter(alertes, (a) => a.transmiseA),
    parCommune: compter(alertes, (a) => a.commune).map((c) => ({
      cle: c.cle,
      valeur: c.valeur < SEUIL_MASQUAGE ? null : c.valeur,
    })),
    delaiMedianHeures: mediane(delais),
    delaiMedianDangerHeures: mediane(
      danger.flatMap((a) => (a.delaiPriseEnChargeHeures === null ? [] : [a.delaiPriseEnChargeHeures])),
    ),
    partSous24h: ratio(delais.filter((d) => d <= 24).length, delais.length),
    enAttente: alertes.filter((a) => a.statut === 'transmise').length,
  };
}

/** Affichage d'un effectif sensible : masque sous le seuil. */
export function effectifMasque(n: number): string {
  return n > 0 && n < SEUIL_MASQUAGE ? `< ${SEUIL_MASQUAGE}` : String(n);
}
