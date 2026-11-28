/**
 * Modele de donnees agrege par la plateforme. Il reprend le contrat de synchronisation
 * (lib/sync/schema.ts), en rattachant a chaque groupe le territoire et le relais du paquet
 * qui l'a transmis. Les memes calculs d'indicateurs s'appliquent aux donnees de
 * demonstration et aux donnees reellement recues.
 */
import type {
  AlerteSync,
  CertificatSync,
  EvenementVoix,
  ParticipantSync,
  SeanceSync,
} from './sync/schema';

export type Langue = 'fr' | 'en' | 'pcm' | 'ybb';
export type Source = 'demo' | 'recues';

export interface Groupe {
  id: string;
  nom: string;
  langue: Langue;
  creeLe: string;
  relaisId: string;
  commune: string;
  departement: string;
  region: string;
}

export type Participant = ParticipantSync;
export type Seance = Omit<SeanceSync, 'audioJoue'> & { audioJoue: string[] };
export type Certificat = CertificatSync;
export type Alerte = AlerteSync;
export type Voix = EvenementVoix;

/** Enquete avant/apres sur un echantillon (auto-declaration). Donnees de demo uniquement. */
export interface ItemEnquete {
  cle: string;
  /** `true` quand une baisse est le progres attendu (ex. adhesion au chatiment corporel). */
  baisseSouhaitee: boolean;
  avant: number;
  apres: number;
}
export interface Enquete {
  echantillon: number;
  items: ItemEnquete[];
}

export interface JeuDeDonnees {
  /** Relais formes (le denominateur des relais actifs). */
  relaisFormes: number;
  groupes: Groupe[];
  participants: Participant[];
  seances: Seance[];
  certificats: Certificat[];
  alertes: Alerte[];
  voix: Voix[];
  enquete: Enquete | null;
}

export function jeuVide(): JeuDeDonnees {
  return {
    relaisFormes: 0,
    groupes: [],
    participants: [],
    seances: [],
    certificats: [],
    alertes: [],
    voix: [],
    enquete: null,
  };
}

/**
 * Fusionne deux jeux. Les identifiants deja presents ne sont pas doubles : la fusion est
 * idempotente comme la synchronisation elle-meme.
 */
export function fusionner(a: JeuDeDonnees, b: JeuDeDonnees): JeuDeDonnees {
  const unique = <T>(liste: T[], cle: (x: T) => string): T[] => {
    const vu = new Map<string, T>();
    for (const x of liste) vu.set(cle(x), x);
    return [...vu.values()];
  };
  const relaisB = new Set(b.groupes.map((g) => g.relaisId));
  const relaisA = new Set(a.groupes.map((g) => g.relaisId));
  const nouveauxRelais = [...relaisB].filter((r) => !relaisA.has(r)).length;
  return {
    relaisFormes: a.relaisFormes + nouveauxRelais,
    groupes: unique([...a.groupes, ...b.groupes], (g) => g.id),
    participants: unique([...a.participants, ...b.participants], (p) => `${p.groupeId}|${p.idHache}`),
    seances: unique([...a.seances, ...b.seances], (s) => s.id),
    certificats: unique([...a.certificats, ...b.certificats], (c) => c.idHache),
    alertes: unique([...a.alertes, ...b.alertes], (x) => x.id),
    voix: [...a.voix, ...b.voix],
    enquete: a.enquete ?? b.enquete,
  };
}
