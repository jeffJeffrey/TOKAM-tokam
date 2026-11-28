/**
 * Generateur deterministe des donnees de demonstration du pilote simule (Menoua).
 *
 * Tout est derive d'une graine : la meme graine produit exactement le meme jeu, ce qui
 * rend les captures, les tests et la demonstration reproductibles. Les ordres de grandeur
 * reprennent le dossier (docs/06, Q11) : 60 relais formes, 2 groupes de 20 parents chacun,
 * 2 400 parents, 3 communes, 12 semaines, ~70 % de cycles complets.
 *
 * CES DONNEES SONT FICTIVES. L'interface les etiquette toujours « donnees de demonstration ».
 */
import type {
  Alerte,
  Certificat,
  Enquete,
  Groupe,
  JeuDeDonnees,
  Langue,
  Participant,
  Seance,
  Voix,
} from '../donnees';
import { DATE_REFERENCE, MS_PAR_JOUR, NOMBRE_MODULES, PILOTE_DEBUT, SEMAINES_PILOTE } from '../pilote';
import { DEPARTEMENT_PILOTE, REGION_PILOTE } from '../territoire';
import { BESOINS_VOIX, REPONSES_VOIX } from '../voix';

/** PRNG mulberry32 : rapide, deterministe, suffisant pour une simulation. */
export function prng(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Alea = () => number;

function choisir<T>(alea: Alea, poids: readonly (readonly [T, number])[]): T {
  const total = poids.reduce((s, [, p]) => s + p, 0);
  let x = alea() * total;
  for (const [valeur, p] of poids) {
    x -= p;
    if (x <= 0) return valeur;
  }
  return poids[poids.length - 1]![0];
}

function hexa(alea: Alea, n: number): string {
  let s = '';
  for (let i = 0; i < n; i++) s += Math.floor(alea() * 16).toString(16);
  return s;
}

function uuid(alea: Alea): string {
  const h = hexa(alea, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function borne(x: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, x));
}

/** Les trois communes du pilote, leurs quartiers et leur profil linguistique. */
const COMMUNES = [
  {
    nom: 'Dschang',
    relais: 28,
    quartiers: ['Foto', 'Foréké', 'Keleng', 'Tsinkop', 'Siteu', 'Ngui', 'Mingmeto', 'Fiankop', 'Lycée', 'Paid Ground'],
    langues: [['ybb', 50], ['fr', 38], ['pcm', 10], ['en', 2]] as const,
  },
  {
    nom: 'Penka-Michel',
    relais: 18,
    quartiers: ['Baloum', 'Bamendou', 'Balessing', 'Penka', 'Fonakeukeu', 'Fotetsa'],
    langues: [['ybb', 72], ['fr', 22], ['pcm', 5], ['en', 1]] as const,
  },
  {
    nom: 'Santchou',
    relais: 14,
    quartiers: ['Centre', 'Fombap', 'Fondonera', 'Mokot', 'Ndoungue'],
    langues: [['pcm', 38], ['fr', 34], ['ybb', 25], ['en', 3]] as const,
  },
] as const;

/** Profils d'assiduite des parents (latents, jamais exposes). */
type Profil = 'engage' | 'irregulier' | 'decroche' | 'jamais';

/** Semaines de creux d'assiduite (simulees : periode de recolte et rentree scolaire). */
const SEMAINES_CREUX = new Set([5, 6, 7]);

/** Fidelite de base par module : les modules a jeux de role longs sont plus difficiles a derouler. */
const FIDELITE_MODULE: Record<number, number> = {
  1: 0.93, 2: 0.94, 3: 0.9, 4: 0.88, 5: 0.92, 6: 0.9, 7: 0.93, 8: 0.86, 9: 0.89, 10: 0.91, 11: 0.95,
};
/** Score moyen aux questions d'evaluation de fin de seance, par module. */
const SCORE_MODULE: Record<number, number> = {
  1: 0.64, 2: 0.69, 3: 0.66, 4: 0.71, 5: 0.74, 6: 0.72, 7: 0.77, 8: 0.73, 9: 0.79, 10: 0.78, 11: 0.83,
};
/** Nombre de sequences prevues : 9 pour le module 8 (guide), 9 par defaut ailleurs. */
const SEQUENCES_MODULE: Record<number, number> = { 8: 9 };

export interface OptionsGeneration {
  graine?: number;
}

export function genererDemo({ graine = 20261201 }: OptionsGeneration = {}): JeuDeDonnees {
  const alea = prng(graine);
  const debut = Date.parse(PILOTE_DEBUT);
  const reference = Date.parse(DATE_REFERENCE);
  const iso = (t: number) => new Date(t).toISOString();

  const groupes: Groupe[] = [];
  const participants: Participant[] = [];
  const seances: Seance[] = [];
  const certificats: Certificat[] = [];
  const alertes: Alerte[] = [];
  const voix: Voix[] = [];

  let numeroGroupe = 0;
  let relaisFormes = 0;
  const parQuartier = new Map<string, number>();

  for (const commune of COMMUNES) {
    for (let r = 0; r < commune.relais; r++) {
      relaisFormes++;
      const relaisId = `rl${hexa(alea, 14)}`;
      // Deux relais du pilote ont interrompu leurs groupes apres le module 7
      // (demenagement, maladie) : c'est le genre d'ecart que le tableau de bord doit montrer.
      const interrompuApres = commune.nom === 'Dschang' && r === 5 ? 7 : commune.nom === 'Santchou' && r === 9 ? 6 : null;

      for (let k = 0; k < 2; k++) {
        numeroGroupe++;
        const vague = k === 0 ? 1 : 2;
        const quartier = commune.quartiers[(r + k * 3) % commune.quartiers.length]!;
        const langueGroupe = choisir(alea, commune.langues) as Langue;
        // Jour de la semaine de la seance (lundi = 0 ... samedi = 5) et heure.
        const jour = Math.floor(alea() * 6);
        const heure = choisir(alea, [[9, 2], [10, 2], [14, 3], [15, 3], [16, 2]] as const);
        const premiereSemaine = vague; // vague 1 : semaine 1 ; vague 2 : semaine 2
        const creeLe = debut + (premiereSemaine - 1) * 7 * MS_PAR_JOUR - Math.floor(alea() * 6 + 2) * MS_PAR_JOUR;
        const groupe: Groupe = {
          id: `grp-${String(numeroGroupe).padStart(3, '0')}-${hexa(alea, 6)}`,
          nom: `GSP ${quartier} ${(parQuartier.get(quartier) ?? 0) + 1}`,
          langue: langueGroupe,
          creeLe: iso(creeLe),
          relaisId,
          commune: commune.nom,
          departement: DEPARTEMENT_PILOTE,
          region: REGION_PILOTE,
        };
        groupes.push(groupe);
        parQuartier.set(quartier, (parQuartier.get(quartier) ?? 0) + 1);

        // 20 parents par groupe (plafond du guide).
        const membres: { p: Participant; profil: Profil; decrocheA: number; revient: boolean }[] = [];
        for (let i = 0; i < 20; i++) {
          const role = choisir(alea, [['mere', 57], ['pere', 27], ['grand_parent', 9], ['tuteur', 5], ['autre', 2]] as const);
          const sexe =
            role === 'mere' ? 'F' : role === 'pere' ? 'M' : alea() < 0.04 ? null : alea() < 0.7 ? 'F' : 'M';
          const handicap = alea() < 0.03 ? null : alea() < 0.072;
          const p: Participant = {
            idHache: hexa(alea, 64),
            groupeId: groupe.id,
            sexe,
            role,
            trancheAgeEnfant: choisir(alea, [['0-2', 29], ['3-5', 27], ['6-11', 28], ['12-17', 16]] as const),
            langue: alea() < 0.85 ? langueGroupe : (choisir(alea, commune.langues) as Langue),
            handicapDeclare: handicap,
            inscritLe: iso(creeLe + Math.floor(alea() * 4) * MS_PAR_JOUR + 3_600_000 * (9 + Math.floor(alea() * 8))),
          };
          // Les peres et les parents declarant un handicap decrochent un peu plus souvent :
          // c'est precisement ce que la desagregation doit rendre visible.
          const risque = (role === 'pere' ? 0.07 : 0) + (handicap ? 0.06 : 0);
          const profil = choisir(alea, [['engage', 0.82 - risque], ['irregulier', 0.08 + risque / 2], ['decroche', 0.075 + risque / 2], ['jamais', 0.025]] as const);
          // Le decrochage se concentre dans le creux des semaines 5 a 7.
          const decrocheA = alea() < 0.6 ? 5 + Math.floor(alea() * 3) : 2 + Math.floor(alea() * 9);
          membres.push({ p, profil, decrocheA, revient: alea() < 0.4 });
          participants.push(p);
        }

        const certifiables = new Set(membres.map((m) => m.p.idHache));
        for (let m = 1; m <= NOMBRE_MODULES; m++) {
          if (interrompuApres !== null && m > interrompuApres) break;
          const semaine = premiereSemaine + m - 1;
          if (semaine > SEMAINES_PILOTE) break;
          const t =
            debut + (semaine - 1) * 7 * MS_PAR_JOUR + jour * MS_PAR_JOUR + heure * 3_600_000 + Math.floor(alea() * 4) * 900_000;
          if (t > reference) break; // seance pas encore tenue a la date de reference
          const creux = SEMAINES_CREUX.has(semaine);
          const presents: string[] = [];
          for (const membre of membres) {
            let pPresence: number;
            if (membre.profil === 'engage') pPresence = creux ? 0.975 : 0.993;
            else if (membre.profil === 'jamais') pPresence = 0;
            else if (membre.profil === 'irregulier') pPresence = creux ? 0.35 : 0.62;
            else {
              // Decroche : present jusqu'a sa semaine de decrochage ; 40 % reviennent
              // apres les visites a domicile des animateurs (semaine 8).
              const absent = m >= membre.decrocheA && !(membre.revient && semaine >= 8);
              pPresence = absent ? 0.04 : 0.9;
            }
            if (alea() < pPresence) presents.push(membre.p.idHache);
            else certifiables.delete(membre.p.idHache);
          }
          const prevues = SEQUENCES_MODULE[m] ?? 9;
          const omises = choisir(alea, [[0, 68], [1, 26], [2, 6]] as const);
          const realisees = prevues - omises;
          const fidelite = borne((FIDELITE_MODULE[m] ?? 0.9) + (alea() - 0.5) * 0.12 - omises * 0.03, 0.55, 1);
          const duree = Math.round(120 - omises * 9 + (alea() - 0.4) * 22);
          const score = borne((SCORE_MODULE[m] ?? 0.7) + (alea() - 0.5) * 0.16 + (semaine > 9 ? 0.02 : 0));
          seances.push({
            id: uuid(alea),
            groupeId: groupe.id,
            moduleNumero: m,
            debut: iso(t),
            fin: iso(t + duree * 60_000),
            dureeMinutes: duree,
            sequencesPrevues: prevues,
            sequencesRealisees: realisees,
            fidelite: Math.round(fidelite * 100) / 100,
            presents,
            devoirRevu: m > 1 && alea() < 0.88,
            evaluation: alea() < 0.95 ? { questions: 2, reponsesCorrectesMoyenne: Math.round(score * 100) / 100 } : null,
            audioJoue:
              m === 8
                ? ['m08-s02-science', 'm08-s05-encouragement', 'm08-s06-ignorer']
                    .filter(() => alea() < 0.8)
                    .map((s) => `${s}-${langueGroupe === 'en' ? 'fr' : langueGroupe}`)
                : [],
          });
          if (m === NOMBRE_MODULES) {
            for (const id of certifiables) {
              certificats.push({ idHache: id, delivreLe: iso(t + (duree + 10) * 60_000), modulesSuivis: NOMBRE_MODULES });
            }
          }
        }
      }
    }
  }

  // Alertes de protection : rares, toujours routees vers un humain.
  const nbAlertes = 21;
  for (let i = 0; i < nbAlertes; i++) {
    const commune = choisir(alea, [['Dschang', 11], ['Penka-Michel', 6], ['Santchou', 4]] as const);
    const niveau = i === nbAlertes - 1 ? 'preoccupation' : alea() < 0.3 ? 'danger_immediat' : 'preoccupation';
    // La derniere alerte est recente : elle attend encore sa prise en charge.
    const t = i === nbAlertes - 1 ? reference - 9 * 3_600_000 : debut + Math.floor(alea() * (reference - debut - 2 * MS_PAR_JOUR));
    const age = (reference - t) / 3_600_000;
    const delai =
      i === nbAlertes - 1 ? 30 : niveau === 'danger_immediat' ? Math.round(1 + alea() * 5) : Math.round(4 + alea() * alea() * 60);
    const statut = age < delai ? 'transmise' : age < delai + 24 * 10 && alea() < 0.6 ? 'prise_en_charge' : 'close';
    alertes.push({
      id: uuid(alea),
      leve: iso(t),
      niveau,
      commune,
      transmiseA: niveau === 'danger_immediat' ? choisir(alea, [['police', 2], ['sante', 1], ['centre_social', 2]] as const) : choisir(alea, [['centre_social', 6], ['sante', 2]] as const),
      statut,
      delaiPriseEnChargeHeures: statut === 'transmise' ? null : delai,
    });
  }

  // TOKAM Voix : appels anonymes, en hausse a mesure que les groupes parlent du numero.
  for (let semaine = 1; semaine <= SEMAINES_PILOTE; semaine++) {
    const volume = Math.round(110 + semaine * 30 + (alea() - 0.5) * 40);
    for (let i = 0; i < volume; i++) {
      const t = debut + (semaine - 1) * 7 * MS_PAR_JOUR + Math.floor(alea() * 7 * MS_PAR_JOUR);
      if (t > reference) continue;
      const langue = choisir(alea, [['ybb', 45], ['fr', 31], ['pcm', 22], ['en', 2]] as const);
      const canal = choisir(alea, [['svi', 64], ['note_vocale', 28], ['web', 8]] as const);
      const x = alea();
      // Le taux de « je ne sais pas » baisse a mesure que le corpus s'enrichit.
      const tauxInconnu = 0.24 - semaine * 0.008;
      const resultat = x < 0.006 ? 'alerte' : x < 0.006 + tauxInconnu ? 'je_ne_sais_pas' : 'reponse';
      const theme =
        resultat === 'reponse'
          ? choisir(alea, REPONSES_VOIX.map((r, j) => [r.id, [34, 21, 19, 14, 12][j] ?? 5] as const))
          : resultat === 'je_ne_sais_pas'
            ? alea() < 0.85
              ? choisir(alea, BESOINS_VOIX.map((b, j) => [b.id, [27, 22, 19, 14, 11, 7][j] ?? 5] as const))
              : null
            : null;
      voix.push({
        langue,
        canal,
        theme,
        resultat,
        commune: alea() < 0.12 ? null : choisir(alea, [['Dschang', 50], ['Penka-Michel', 28], ['Santchou', 18], ['Fokoue', 2], ['Fongo-Tongo', 2]] as const),
        le: iso(t),
      });
    }
  }

  return { relaisFormes, groupes, participants, seances, certificats, alertes, voix, enquete: ENQUETE_DEMO };
}

/**
 * Enquete avant/apres simulee sur un echantillon de 240 parents tires au sort (10 %).
 * Auto-declaration : la desirabilite sociale gonfle les reponses « apres ». L'interface le dit.
 */
export const ENQUETE_DEMO: Enquete = {
  echantillon: 240,
  items: [
    { cle: 'forcePhysique', baisseSouhaitee: true, avant: 0.82, apres: 0.57 },
    { cle: 'troisMethodes', baisseSouhaitee: false, avant: 0.19, apres: 0.64 },
    { cle: 'tempsParole', baisseSouhaitee: false, avant: 0.41, apres: 0.63 },
    { cle: 'felicite', baisseSouhaitee: false, avant: 0.36, apres: 0.71 },
    { cle: 'acteNaissance', baisseSouhaitee: false, avant: 0.58, apres: 0.66 },
  ],
};

let cache: JeuDeDonnees | null = null;
/** Jeu de demonstration memorise (genere une seule fois par instance serveur). */
export function demo(): JeuDeDonnees {
  cache ??= genererDemo();
  return cache;
}
