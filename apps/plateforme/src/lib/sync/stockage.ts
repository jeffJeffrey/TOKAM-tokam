/**
 * Stockage des donnees recues du terrain (POST /api/sync, POST /api/voix/evenements).
 *
 * Trois implementations, choisies a l'execution :
 *  - PostgreSQL Neon (offre gratuite, Vercel Marketplace) via son API HTTP `/sql`, sans
 *    dependance npm (lib/sync/neon.ts). Variable : DATABASE_URL.
 *  - Redis via l'API REST d'Upstash (offre gratuite, provisionnee par la Vercel Marketplace),
 *    sans dependance npm : un simple `fetch`. Variables : KV_REST_API_URL / KV_REST_API_TOKEN
 *    ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN.
 *  - Memoire du processus, en dernier recours : les donnees vivent tant que l'instance
 *    serverless est chaude. Suffisant pour une demonstration, pas pour un pilote ; l'interface
 *    l'indique.
 *
 * Idempotence : une seance (ou un certificat) deja connue n'est jamais reecrite ni comptee
 * deux fois. Les alertes, elles, sont mises a jour (leur statut evolue).
 */
import { jeuVide, type Groupe, type JeuDeDonnees, type Voix } from '../donnees';
import { normaliserCommune } from '../territoire';
import { configNeon, supportNeon } from './neon';
import type { EvenementVoix, PaquetSync } from './schema';

export interface ResultatSync {
  recu: number;
  doublons: number;
}

export interface EtatStockage {
  mode: 'postgres' | 'redis' | 'memoire';
  appareils: number;
  dernierPaquet: string | null;
}

export interface Appareil {
  envoyeLe: string;
  recuLe: string;
  commune: string;
  paquets: number;
}

const CLES = {
  groupes: 'tokam:v1:groupes',
  participants: 'tokam:v1:participants',
  seances: 'tokam:v1:seances',
  certificats: 'tokam:v1:certificats',
  alertes: 'tokam:v1:alertes',
  appareils: 'tokam:v1:appareils',
  voix: 'tokam:v1:voix',
} as const;
export type Table = Exclude<keyof typeof CLES, 'voix'>;

/** Ecritures d'un paquet, independantes du support. */
export interface Ecriture {
  table: Table;
  cle: string;
  valeur: unknown;
  /** `true` : n'ecrit que si la cle est absente (idempotence stricte). */
  siAbsent: boolean;
  /** Compte dans `recu` / `doublons` (les seances, selon le contrat). */
  compte?: boolean;
}

export function ecrituresDuPaquet(paquet: PaquetSync): Ecriture[] {
  const commune = normaliserCommune(paquet.commune);
  const contexte = {
    relaisId: paquet.relaisId,
    commune,
    departement: paquet.departement.trim(),
    region: paquet.region.trim(),
  };
  const ecritures: Ecriture[] = [];
  const groupesConnus = new Set(paquet.groupes.map((g) => g.id));
  for (const g of paquet.groupes) {
    const groupe: Groupe = { ...g, ...contexte };
    ecritures.push({ table: 'groupes', cle: g.id, valeur: groupe, siAbsent: false });
  }
  // Un groupe cite par une seance ou un participant mais absent du paquet (envoye lors d'un
  // paquet precedent) recoit une fiche minimale, qui n'ecrase jamais la vraie.
  const orphelins = new Set(
    [...paquet.seances.map((s) => s.groupeId), ...paquet.participants.map((p) => p.groupeId)].filter(
      (id) => !groupesConnus.has(id),
    ),
  );
  for (const id of orphelins) {
    const groupe: Groupe = { id, nom: `Groupe ${id.slice(0, 6)}`, langue: 'fr', creeLe: paquet.envoyeLe, ...contexte };
    ecritures.push({ table: 'groupes', cle: id, valeur: groupe, siAbsent: true });
  }
  for (const p of paquet.participants) {
    ecritures.push({ table: 'participants', cle: `${p.groupeId}|${p.idHache}`, valeur: p, siAbsent: false });
  }
  for (const s of paquet.seances) {
    ecritures.push({ table: 'seances', cle: s.id, valeur: s, siAbsent: true, compte: true });
  }
  for (const c of paquet.certificats) {
    ecritures.push({ table: 'certificats', cle: c.idHache, valeur: c, siAbsent: true });
  }
  for (const a of paquet.alertes) {
    ecritures.push({ table: 'alertes', cle: a.id, valeur: { ...a, commune: normaliserCommune(a.commune) }, siAbsent: false });
  }
  return ecritures;
}

export interface Support {
  mode: EtatStockage['mode'];
  ecrire(ecritures: Ecriture[], appareilId: string, appareil: (precedent: Appareil | null) => Appareil): Promise<ResultatSync>;
  ajouterVoix(evenements: Voix[]): Promise<number>;
  lire(): Promise<{ tables: Record<Table, unknown[]>; voix: Voix[]; appareils: Appareil[] }>;
}

/* ------------------------------------------------------------------ memoire */

interface Memoire {
  tables: Record<Table, Map<string, unknown>>;
  voix: Voix[];
}

const globale = globalThis as typeof globalThis & { __tokamMemoire?: Memoire };

function memoire(): Memoire {
  globale.__tokamMemoire ??= {
    tables: {
      groupes: new Map(),
      participants: new Map(),
      seances: new Map(),
      certificats: new Map(),
      alertes: new Map(),
      appareils: new Map(),
    },
    voix: [],
  };
  return globale.__tokamMemoire;
}

export const supportMemoire: Support = {
  mode: 'memoire',
  async ecrire(ecritures, appareilId, appareil) {
    const m = memoire();
    let recu = 0;
    let doublons = 0;
    for (const e of ecritures) {
      const table = m.tables[e.table];
      const existe = table.has(e.cle);
      if (!(e.siAbsent && existe)) table.set(e.cle, e.valeur);
      if (e.compte) {
        if (existe) doublons++;
        else recu++;
      }
    }
    const precedent = (m.tables.appareils.get(appareilId) as Appareil | undefined) ?? null;
    m.tables.appareils.set(appareilId, appareil(precedent));
    return { recu, doublons };
  },
  async ajouterVoix(evenements) {
    const m = memoire();
    m.voix.push(...evenements);
    if (m.voix.length > 50_000) m.voix.splice(0, m.voix.length - 50_000);
    return evenements.length;
  },
  async lire() {
    const m = memoire();
    const tables = Object.fromEntries(
      Object.entries(m.tables).map(([k, v]) => [k, [...v.values()]]),
    ) as Record<Table, unknown[]>;
    return { tables, voix: [...m.voix], appareils: tables.appareils as Appareil[] };
  },
};

/* -------------------------------------------------------------------- redis */

function configRedis(): { url: string; jeton: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const jeton = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && jeton ? { url: url.replace(/\/$/, ''), jeton } : null;
}

async function pipeline(commandes: (string | number)[][]): Promise<unknown[]> {
  const cfg = configRedis();
  if (!cfg) throw new Error('Redis non configure');
  const reponse = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.jeton}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commandes),
    cache: 'no-store',
  });
  if (!reponse.ok) throw new Error(`Redis REST ${reponse.status}`);
  const corps = (await reponse.json()) as { result?: unknown; error?: string }[];
  const erreur = corps.find((c) => c.error);
  if (erreur) throw new Error(`Redis : ${erreur.error}`);
  return corps.map((c) => c.result);
}

function parserTout<T>(valeurs: unknown): T[] {
  if (!Array.isArray(valeurs)) return [];
  return valeurs.flatMap((v) => {
    try {
      return [JSON.parse(String(v)) as T];
    } catch {
      return [];
    }
  });
}

const supportRedis: Support = {
  mode: 'redis',
  async ecrire(ecritures, appareilId, appareil) {
    const commandes = ecritures.map((e) => [e.siAbsent ? 'HSETNX' : 'HSET', CLES[e.table], e.cle, JSON.stringify(e.valeur)]);
    const resultats = commandes.length ? await pipeline(commandes) : [];
    let recu = 0;
    let doublons = 0;
    ecritures.forEach((e, i) => {
      if (!e.compte) return;
      if (Number(resultats[i]) === 1) recu++;
      else doublons++;
    });
    const [precedentBrut] = await pipeline([['HGET', CLES.appareils, appareilId]]);
    const precedent = precedentBrut ? (JSON.parse(String(precedentBrut)) as Appareil) : null;
    await pipeline([['HSET', CLES.appareils, appareilId, JSON.stringify(appareil(precedent))]]);
    return { recu, doublons };
  },
  async ajouterVoix(evenements) {
    await pipeline([
      ['RPUSH', CLES.voix, ...evenements.map((e) => JSON.stringify(e))],
      ['LTRIM', CLES.voix, -50_000, -1],
    ]);
    return evenements.length;
  },
  async lire() {
    const tables: Table[] = ['groupes', 'participants', 'seances', 'certificats', 'alertes', 'appareils'];
    const resultats = await pipeline([...tables.map((t) => ['HVALS', CLES[t]]), ['LRANGE', CLES.voix, 0, -1]]);
    const lu = Object.fromEntries(tables.map((t, i) => [t, parserTout(resultats[i])])) as Record<Table, unknown[]>;
    return { tables: lu, voix: parserTout<Voix>(resultats[tables.length]), appareils: lu.appareils as Appareil[] };
  },
};

export function support(): Support {
  if (configNeon()) return supportNeon;
  return configRedis() ? supportRedis : supportMemoire;
}

/* ------------------------------------------------------------------- facade */

export async function enregistrerPaquet(paquet: PaquetSync, maintenant = new Date().toISOString()): Promise<ResultatSync> {
  const ecritures = ecrituresDuPaquet(paquet);
  return support().ecrire(ecritures, paquet.appareilId, (precedent) => ({
    envoyeLe: paquet.envoyeLe,
    recuLe: maintenant,
    commune: normaliserCommune(paquet.commune),
    paquets: (precedent?.paquets ?? 0) + 1,
  }));
}

export async function enregistrerVoix(evenements: EvenementVoix[]): Promise<number> {
  return support().ajouterVoix(
    evenements.map((e) => ({ ...e, commune: e.commune ? normaliserCommune(e.commune) : null })),
  );
}

/** Donnees recues, au format du tableau de bord. Ne leve jamais : en cas d'erreur, jeu vide. */
export async function lireRecues(): Promise<{ jeu: JeuDeDonnees; etat: EtatStockage; erreur: string | null }> {
  const s = support();
  try {
    const { tables, voix, appareils } = await s.lire();
    const jeu = jeuVide();
    jeu.groupes = tables.groupes as JeuDeDonnees['groupes'];
    jeu.participants = tables.participants as JeuDeDonnees['participants'];
    jeu.seances = (tables.seances as JeuDeDonnees['seances']).map((x) => ({ ...x, audioJoue: x.audioJoue ?? [] }));
    jeu.certificats = tables.certificats as JeuDeDonnees['certificats'];
    jeu.alertes = tables.alertes as JeuDeDonnees['alertes'];
    jeu.voix = voix;
    jeu.relaisFormes = new Set(jeu.groupes.map((g) => g.relaisId)).size;
    const dernier = appareils.map((a) => a.recuLe).sort().at(-1) ?? null;
    return { jeu, etat: { mode: s.mode, appareils: appareils.length, dernierPaquet: dernier }, erreur: null };
  } catch (e) {
    return {
      jeu: jeuVide(),
      etat: { mode: s.mode, appareils: 0, dernierPaquet: null },
      erreur: e instanceof Error ? e.message : 'erreur inconnue',
    };
  }
}

/** Reinitialise le stockage memoire (tests uniquement). */
export function viderMemoire(): void {
  delete globale.__tokamMemoire;
}
