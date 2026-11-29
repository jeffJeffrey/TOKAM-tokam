/**
 * Stockage PostgreSQL (Neon, offre gratuite) par l'API HTTP `/sql` de Neon : un simple
 * `fetch`, aucune dependance npm, aucune connexion persistante (adapte au serverless).
 *
 * Tables (creees a la demande) :
 *  - tokam_donnees (espace, tbl, cle, valeur jsonb) : groupes, participants, seances,
 *    certificats, alertes, appareils, par espace. La cle primaire porte l'idempotence.
 *  - tokam_voix (espace, valeur jsonb) : evenements anonymes du canal Voix.
 *  - tokam_auth (tbl, cle, valeur jsonb) : comptes, sessions, cles d'appareil, journal
 *    (voir lib/auth/depot.ts).
 */
import type { Voix } from '../donnees';
import type { Appareil, Ecriture, Support, Table } from './stockage';

interface Config {
  url: string;
  hote: string;
}

export function configNeon(): Config | null {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url)) return null;
  try {
    return { url, hote: new URL(url).hostname };
  } catch {
    return null;
  }
}

export interface Requete {
  query: string;
  params: unknown[];
}

export async function sql(requetes: Requete[]): Promise<Record<string, unknown>[][]> {
  const cfg = configNeon();
  if (!cfg) throw new Error('Postgres non configure');
  const reponse = await fetch(`https://${cfg.hote}/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Neon-Connection-String': cfg.url,
      'Neon-Raw-Text-Output': 'false',
      'Neon-Array-Mode': 'false',
      'Neon-Batch-Isolation-Level': 'ReadCommitted',
    },
    body: JSON.stringify({ queries: requetes }),
    cache: 'no-store',
  });
  if (!reponse.ok) throw new Error(`Neon ${reponse.status} ${(await reponse.text()).slice(0, 200)}`);
  const corps = (await reponse.json()) as { results: { rows: Record<string, unknown>[] }[] };
  return corps.results.map((r) => r.rows);
}

const SCHEMA: Requete[] = [
  {
    query:
      'create table if not exists tokam_donnees (espace text not null, tbl text not null, cle text not null, valeur jsonb not null, maj timestamptz not null default now(), primary key (espace, tbl, cle))',
    params: [],
  },
  { query: 'create table if not exists tokam_voix (id bigserial primary key, valeur jsonb not null, recu timestamptz not null default now())', params: [] },
  { query: "alter table tokam_voix add column if not exists espace text not null default 'menoua'", params: [] },
];

let schemaPret: Promise<unknown> | null = null;
function assurerSchema(): Promise<unknown> {
  schemaPret ??= sql(SCHEMA).catch((e) => {
    schemaPret = null;
    throw e;
  });
  return schemaPret;
}

function insertion(espace: string, ecritures: Ecriture[], siAbsent: boolean): Requete {
  return {
    query: `insert into tokam_donnees (espace, tbl, cle, valeur)
      select $1, * from unnest($2::text[], $3::text[], $4::jsonb[])
      on conflict (espace, tbl, cle) do ${siAbsent ? 'nothing' : 'update set valeur = excluded.valeur, maj = now()'}
      returning tbl, cle`,
    params: [espace, ecritures.map((e) => e.table), ecritures.map((e) => e.cle), ecritures.map((e) => JSON.stringify(e.valeur))],
  };
}

export const supportNeon: Support = {
  mode: 'postgres',
  async ecrire(espace, ecritures, appareilId, appareil) {
    await assurerSchema();
    const absents = ecritures.filter((e) => e.siAbsent);
    const majs = ecritures.filter((e) => !e.siAbsent);
    const requetes: Requete[] = [];
    if (absents.length) requetes.push(insertion(espace, absents, true));
    if (majs.length) requetes.push(insertion(espace, majs, false));
    requetes.push({ query: "select valeur from tokam_donnees where espace = $1 and tbl = 'appareils' and cle = $2", params: [espace, appareilId] });
    const resultats = await sql(requetes);
    const nouveaux = new Set((absents.length ? resultats[0]! : []).map((r) => `${r.tbl}|${r.cle}`));
    let recu = 0;
    let doublons = 0;
    for (const e of ecritures) {
      if (!e.compte) continue;
      if (nouveaux.has(`${e.table}|${e.cle}`)) recu++;
      else doublons++;
    }
    const precedent = (resultats.at(-1)?.[0]?.valeur as Appareil | undefined) ?? null;
    // Retention : 24 mois (politique de confidentialite). Menage opportuniste.
    if (Math.random() < 0.02) {
      await sql([
        { query: "delete from tokam_donnees where maj < now() - interval '24 months'", params: [] },
        { query: "delete from tokam_voix where recu < now() - interval '24 months'", params: [] },
      ]).catch(() => undefined);
    }
    await sql([insertion(espace, [{ table: 'appareils', cle: appareilId, valeur: appareil(precedent), siAbsent: false }], false)]);
    return { recu, doublons };
  },
  async ajouterVoix(espace, evenements: Voix[]) {
    await assurerSchema();
    await sql([
      {
        query: 'insert into tokam_voix (espace, valeur) select $1, * from unnest($2::jsonb[])',
        params: [espace, evenements.map((e) => JSON.stringify(e))],
      },
    ]);
    return evenements.length;
  },
  async lire(espace) {
    await assurerSchema();
    const [lignes, voix] = await sql([
      { query: 'select tbl, valeur from tokam_donnees where espace = $1', params: [espace] },
      { query: 'select valeur from tokam_voix where espace = $1 order by id desc limit 50000', params: [espace] },
    ]);
    const tables: Record<Table, unknown[]> = { groupes: [], participants: [], seances: [], certificats: [], alertes: [], appareils: [] };
    for (const l of lignes ?? []) {
      const t = l.tbl as Table;
      if (t in tables) tables[t].push(l.valeur);
    }
    return { tables, voix: (voix ?? []).map((v) => v.valeur as Voix), appareils: tables.appareils as Appareil[] };
  },
};
