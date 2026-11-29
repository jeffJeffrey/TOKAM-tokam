/**
 * Depot cle/valeur des donnees d'authentification : comptes, sessions, codes d'activation,
 * cles d'appareil, compteurs de tentatives, journal d'audit.
 *
 * PostgreSQL Neon (table tokam_auth, cle primaire (tbl, cle)) quand DATABASE_URL est
 * defini, memoire du processus sinon (tests, developpement local).
 */
import { configNeon, sql, type Requete } from '../sync/neon';

export type TableAuth = 'utilisateurs' | 'sessions' | 'activations' | 'cles' | 'limites' | 'audit';

export interface OptionsListe {
  /** Filtre d'egalite sur un champ texte de la valeur. */
  champ?: string;
  valeur?: string;
  limite?: number;
}

export interface Depot {
  lire<T>(tbl: TableAuth, cle: string): Promise<T | null>;
  ecrire(tbl: TableAuth, cle: string, valeur: unknown): Promise<void>;
  /** Supprime et renvoie la valeur (atomique : un code a usage unique ne sert qu'une fois). */
  retirer<T>(tbl: TableAuth, cle: string): Promise<T | null>;
  /** Liste par cle decroissante. */
  lister<T>(tbl: TableAuth, options?: OptionsListe): Promise<T[]>;
  /** Compteur atomique sur une fenetre fixe ; renvoie la valeur apres increment. */
  compter(cle: string, fenetreMs: number): Promise<number>;
  /** Supprime les entrees dont `valeur.expire` est passe. */
  purgerExpires(tbl: TableAuth): Promise<void>;
}

/* ------------------------------------------------------------------ memoire */

const globale = globalThis as typeof globalThis & { __tokamAuth?: Map<string, Map<string, unknown>> };
function table(tbl: string): Map<string, unknown> {
  globale.__tokamAuth ??= new Map();
  let t = globale.__tokamAuth.get(tbl);
  if (!t) globale.__tokamAuth.set(tbl, (t = new Map()));
  return t;
}
const copie = <T>(v: unknown): T => structuredClone(v) as T;

export const depotMemoire: Depot = {
  async lire(tbl, cle) {
    const v = table(tbl).get(cle);
    return v === undefined ? null : copie(v);
  },
  async ecrire(tbl, cle, valeur) {
    table(tbl).set(cle, copie(valeur));
  },
  async retirer(tbl, cle) {
    const t = table(tbl);
    const v = t.get(cle);
    t.delete(cle);
    return v === undefined ? null : copie(v);
  },
  async lister(tbl, o = {}) {
    const lignes = [...table(tbl).entries()]
      .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
      .map(([, v]) => v as Record<string, unknown>)
      .filter((v) => !o.champ || v[o.champ] === o.valeur);
    return copie(lignes.slice(0, o.limite ?? 10_000));
  },
  async compter(cle, fenetreMs) {
    const t = table('limites');
    const maintenant = Date.now();
    const v = t.get(cle) as { n: number; debut: number } | undefined;
    const n = v && maintenant - v.debut < fenetreMs ? v.n + 1 : 1;
    t.set(cle, { n, debut: n === 1 ? maintenant : v!.debut });
    return n;
  },
  async purgerExpires(tbl) {
    const t = table(tbl);
    const maintenant = new Date().toISOString();
    for (const [k, v] of t) if (((v as { expire?: string }).expire ?? '9') < maintenant) t.delete(k);
  },
};

/* --------------------------------------------------------------------- neon */

const SCHEMA: Requete = {
  query:
    'create table if not exists tokam_auth (tbl text not null, cle text not null, valeur jsonb not null, maj timestamptz not null default now(), primary key (tbl, cle))',
  params: [],
};
let schemaPret: Promise<unknown> | null = null;
async function requete(requetes: Requete[]): Promise<Record<string, unknown>[][]> {
  schemaPret ??= sql([SCHEMA]).catch((e) => {
    schemaPret = null;
    throw e;
  });
  await schemaPret;
  return sql(requetes);
}

export const depotNeon: Depot = {
  async lire<T>(tbl: TableAuth, cle: string) {
    const [r] = await requete([{ query: 'select valeur from tokam_auth where tbl = $1 and cle = $2', params: [tbl, cle] }]);
    return (r?.[0]?.valeur as T | undefined) ?? null;
  },
  async ecrire(tbl, cle, valeur) {
    await requete([
      {
        query:
          'insert into tokam_auth (tbl, cle, valeur) values ($1, $2, $3::jsonb) on conflict (tbl, cle) do update set valeur = excluded.valeur, maj = now()',
        params: [tbl, cle, JSON.stringify(valeur)],
      },
    ]);
  },
  async retirer<T>(tbl: TableAuth, cle: string) {
    const [r] = await requete([{ query: 'delete from tokam_auth where tbl = $1 and cle = $2 returning valeur', params: [tbl, cle] }]);
    return (r?.[0]?.valeur as T | undefined) ?? null;
  },
  async lister<T>(tbl: TableAuth, o: OptionsListe = {}) {
    const filtre = o.champ ? ' and valeur->>$3 = $4' : '';
    const params: unknown[] = [tbl, o.limite ?? 10_000];
    if (o.champ) params.push(o.champ, o.valeur ?? '');
    const [r] = await requete([{ query: `select valeur from tokam_auth where tbl = $1${filtre} order by cle desc limit $2`, params }]);
    return (r ?? []).map((l) => l.valeur as T);
  },
  async compter(cle, fenetreMs) {
    const [r] = await requete([
      {
        query: `insert into tokam_auth (tbl, cle, valeur) values ('limites', $1, jsonb_build_object('n', 1, 'debut', now()))
          on conflict (tbl, cle) do update set maj = now(), valeur = case
            when (tokam_auth.valeur->>'debut')::timestamptz < now() - make_interval(secs => $2::double precision / 1000)
              then jsonb_build_object('n', 1, 'debut', now())
            else jsonb_build_object('n', (tokam_auth.valeur->>'n')::int + 1, 'debut', tokam_auth.valeur->'debut') end
          returning (valeur->>'n')::int as n`,
        params: [cle, fenetreMs],
      },
    ]);
    return Number(r?.[0]?.n ?? 1);
  },
  async purgerExpires(tbl) {
    await requete([
      { query: "delete from tokam_auth where tbl = $1 and (valeur->>'expire')::timestamptz < now()", params: [tbl] },
    ]);
  },
};

export function depot(): Depot {
  return configNeon() ? depotNeon : depotMemoire;
}

/** Vide le depot memoire (tests uniquement). */
export function viderDepotMemoire(): void {
  delete globale.__tokamAuth;
}
