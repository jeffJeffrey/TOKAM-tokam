/**
 * Brings the speaker's recordings into TOKAM Voix, in one command.
 *
 *   pnpm --filter @tokam/demo-voix voix:audio                 # names -> clips
 *   pnpm --filter @tokam/demo-voix voix:audio --ordre fr,ybb  # files in the order of the sheet
 *   pnpm --filter @tokam/demo-voix voix:audio --essai         # show the plan, write nothing
 *   pnpm --filter @tokam/demo-voix voix:audio --force         # re-encode everything
 *
 * Input:  corpus/audio-brut/  — any of webm, m4a, ogg, opus, mp3, wav, aac, 3gp, amr,
 *         named `<identifiant>-<langue>.<ext>` (approximate names are matched),
 *         plus an optional `transcriptions.json` { "m08-r01-frapper-ybb": "…" }.
 * Output: apps/demo-voix/corpus-audio/<identifiant>-<langue>.opus (+ .mp3 fallback),
 *         manifeste.json (source, sha256, duration), transcriptions.json,
 *         then the index is rebuilt and missing clips are listed per language.
 *
 * Processing (ffmpeg): mono, 48 kHz, leading/trailing silence trimmed,
 * EBU R128 loudness normalisation (-16 LUFS, the usual target for speech on
 * phones). Originals are never modified. Nothing here synthesises a voice: it
 * only cleans up what a human said.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CLIPS,
  CONSENTEMENT,
  FICHIER_CONSENTEMENT,
  LANGUES_SEANCE,
  PRIORITE_LANGUES,
  VERSION_MINIMALE,
  fichiersAttendus,
  tousLesFichiersAttendus,
  type Langue,
} from '../apps/demo-voix/src/catalogue.js';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entree = resolve(racine, 'corpus/audio-brut');
const sortie = resolve(racine, 'apps/demo-voix/corpus-audio');
const fichierManifeste = resolve(sortie, 'manifeste.json');
const fichierTranscriptions = resolve(sortie, 'transcriptions.json');

const EXTENSIONS = new Set(['.webm', '.m4a', '.ogg', '.oga', '.opus', '.mp3', '.wav', '.aac', '.3gp', '.amr', '.mp4', '.flac']);

const args = process.argv.slice(2);
const essai = args.includes('--essai');
const force = args.includes('--force');
const iOrdre = args.indexOf('--ordre');
const ordre: Langue[] | null =
  iOrdre >= 0 ? (args[iOrdre + 1] ?? 'fr').split(',').map((l) => l.trim() as Langue) : null;
const avecConsentement = args.includes('--consentement');

function verifierOutils(): void {
  for (const outil of ['ffmpeg', 'ffprobe']) {
    const r = spawnSync(outil, ['-version'], { encoding: 'utf8' });
    if (r.status !== 0) {
      console.error(`${outil} introuvable. Installer ffmpeg (sudo apt install ffmpeg).`);
      process.exit(1);
    }
  }
}

function sha256(chemin: string): string {
  return createHash('sha256').update(readFileSync(chemin)).digest('hex');
}

function sonde(chemin: string): { duree: number | null; audio: boolean; creation: string | null } {
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration:format_tags=creation_time:stream=codec_type', '-of', 'json', chemin],
    { encoding: 'utf8' },
  );
  if (r.status !== 0) return { duree: null, audio: false, creation: null };
  const info = JSON.parse(r.stdout) as {
    format?: { duration?: string; tags?: { creation_time?: string } };
    streams?: { codec_type?: string }[];
  };
  const duree = Number.parseFloat(info.format?.duration ?? '');
  return {
    duree: Number.isFinite(duree) ? duree : null,
    audio: (info.streams ?? []).some((s) => s.codec_type === 'audio'),
    creation: info.format?.tags?.creation_time ?? null,
  };
}

// ---------------------------------------------------------------- name matching

const LANGUE_PAR_MOT: Record<string, Langue> = {
  fr: 'fr', fra: 'fr', francais: 'fr', french: 'fr',
  ybb: 'ybb', yemba: 'ybb', yb: 'ybb',
  pcm: 'pcm', pidgin: 'pcm', pidjin: 'pcm',
  en: 'en', eng: 'en', english: 'en', anglais: 'en',
};

/** Distinctive words of each clip id, for approximate file names. */
const MOTS_DU_CLIP: Record<string, string[]> = {
  'ivr-01-accueil': ['accueil', 'bienvenue'],
  'ivr-02-langue': ['langue', 'langues'],
  'ivr-03-menu': ['menu'],
  'ivr-04-themes': ['themes', 'theme', 'sujets'],
  'ivr-05-question': ['question'],
  'ivr-06-je-ne-sais-pas': ['sais', 'jenesaispas', 'inconnu'],
  'ivr-07-alerte': ['alerte', 'danger'],
  'ivr-08-au-revoir': ['revoir', 'aurevoir'],
  'm08-r01-frapper': ['frapper', 'frapp'],
  'm08-r02-feliciter': ['feliciter', 'felicitations'],
  'm08-r03-ignorer': ['ignorer', 'caprices', 'caprice'],
  'm08-r04-regles': ['regles', 'regle'],
  'm08-r05-conseil-semaine': ['conseil', 'semaine'],
  [CONSENTEMENT.id]: ['consentement', 'consent', 'accord'],
};

export function normaliserNom(nom: string): string {
  return nom
    .replace(/\.[a-z0-9]+$/i, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(\d+\)|copie|copy|final/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CLES_CONNUES = new Set(tousLesFichiersAttendus());

/** Returns the clip key a file name designates, or a reason it could not be matched. */
export function reconnaitre(nom: string): { cle: string } | { erreur: string } {
  const n = normaliserNom(nom);
  if (CLES_CONNUES.has(n)) return { cle: n };
  if (n === CONSENTEMENT.id || n.startsWith('consentement')) return { cle: FICHIER_CONSENTEMENT };

  const mots = n.split('-');
  const langues = [...new Set(mots.map((m) => LANGUE_PAR_MOT[m]).filter((l): l is Langue => l !== undefined))];
  const scores = CLIPS.map((clip) => {
    const [prefixe, numero] = clip.id.split('-') as [string, string];
    const num = String(Number.parseInt(numero.replace(/\D/g, ''), 10));
    let score = 0;
    if ((MOTS_DU_CLIP[clip.id] ?? []).some((m) => mots.includes(m) || n.includes(m))) score += 3;
    const motifNumero = prefixe === 'ivr' ? new RegExp(`(^|-)ivr-?0?${num}(-|$)`) : new RegExp(`(^|-)(m08-?)?r-?0?${num}(-|$)`);
    if (motifNumero.test(n)) score += 3;
    return { clip, score };
  })
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score);

  const [premier, second] = scores;
  if (premier === undefined) return { erreur: 'aucun clip reconnu dans le nom' };
  if (second !== undefined && second.score === premier.score) {
    return { erreur: `ambigu entre ${premier.clip.id} et ${second.clip.id}` };
  }
  const possibles = premier.clip.langues;
  const langue = langues.length === 1 ? langues[0] : possibles.length === 1 ? possibles[0] : undefined;
  if (langue === undefined) return { erreur: `langue absente ou ambigue (attendu -fr, -ybb, -pcm ou -en)` };
  if (!possibles.includes(langue)) return { erreur: `${premier.clip.id} n'est pas prevu en ${langue}` };
  return { cle: `${premier.clip.id}-${langue}` };
}

// ---------------------------------------------------------------- encoding

const FILTRE = [
  // Trim leading silence, then trailing silence (by reversing), keep a natural breath.
  'silenceremove=start_periods=1:start_duration=0.05:start_threshold=-48dB',
  'areverse',
  'silenceremove=start_periods=1:start_duration=0.05:start_threshold=-48dB',
  'areverse',
  'highpass=f=70',
  'loudnorm=I=-16:TP=-1.5:LRA=11',
  'adelay=150:all=1',
  'apad=pad_dur=0.35',
].join(',');

function encoder(source: string, cle: string, dossierTemp: string): number | null {
  const wav = join(dossierTemp, `${cle}.wav`);
  const etapes: string[][] = [
    ['-i', source, '-vn', '-af', FILTRE, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', wav],
    ['-i', wav, '-c:a', 'libopus', '-b:a', '32k', '-vbr', 'on', '-application', 'voip', join(sortie, `${cle}.opus`)],
    ['-i', wav, '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '48000', join(sortie, `${cle}.mp3`)],
  ];
  for (const etape of etapes) {
    const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...etape], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`ffmpeg a echoue pour ${cle} : ${r.stderr.trim()}`);
  }
  return sonde(join(sortie, `${cle}.opus`)).duree;
}

// ---------------------------------------------------------------- main

interface EntreeManifeste {
  source: string;
  sha256: string;
  dureeSecondes: number | null;
  integreLe: string;
}

function lireJson<T>(chemin: string, defaut: T): T {
  if (!existsSync(chemin)) return defaut;
  try {
    return JSON.parse(readFileSync(chemin, 'utf8')) as T;
  } catch {
    console.warn(`! ${chemin} illisible, ignore.`);
    return defaut;
  }
}

function principal(): void {
  verifierOutils();
  mkdirSync(entree, { recursive: true });
  mkdirSync(sortie, { recursive: true });

  const fichiers = readdirSync(entree)
    .filter((nom) => EXTENSIONS.has(extname(nom).toLowerCase()))
    .map((nom) => ({ nom, chemin: join(entree, nom), ...sonde(join(entree, nom)), mtime: statSync(join(entree, nom)).mtimeMs }))
    .filter((f) => {
      if (!f.audio) console.warn(`! ${f.nom} : pas de piste audio, ignore.`);
      return f.audio;
    });

  // Plan: which source file becomes which clip.
  const plan = new Map<string, (typeof fichiers)[number]>();
  const nonReconnus: string[] = [];

  if (ordre !== null) {
    // "Files in the order of the sheet": sorted by recording time, then name.
    const tries = [...fichiers].sort((a, b) => {
      const ta = a.creation !== null ? Date.parse(a.creation) : a.mtime;
      const tb = b.creation !== null ? Date.parse(b.creation) : b.mtime;
      return ta - tb || a.nom.localeCompare(b.nom, 'fr', { numeric: true });
    });
    const cles = [...(avecConsentement ? [FICHIER_CONSENTEMENT] : []), ...ordre.flatMap((l) => fichiersAttendus(l))];
    tries.forEach((fichier, i) => {
      const cle = cles[i];
      if (cle === undefined) nonReconnus.push(`${fichier.nom} (au-dela des ${cles.length} clips de la fiche)`);
      else plan.set(cle, fichier);
    });
    if (tries.length < cles.length) {
      console.warn(`! ${tries.length} fichiers pour ${cles.length} clips attendus : les derniers de la fiche manquent.`);
    }
  } else {
    for (const fichier of fichiers) {
      const r = reconnaitre(fichier.nom);
      if ('erreur' in r) {
        nonReconnus.push(`${fichier.nom} — ${r.erreur}`);
        continue;
      }
      const deja = plan.get(r.cle);
      if (deja !== undefined) {
        // Two takes of the same clip: the most recent wins.
        const garde = deja.mtime >= fichier.mtime ? deja : fichier;
        console.warn(`! deux prises pour ${r.cle} (${deja.nom}, ${fichier.nom}) : je garde ${garde.nom}.`);
        plan.set(r.cle, garde);
      } else {
        plan.set(r.cle, fichier);
      }
    }
  }

  console.log(`\nTOKAM Voix — integration audio (${ordre !== null ? `ordre de la fiche : ${ordre.join(', ')}` : 'par nom de fichier'})`);
  console.log(`Entree : ${entree}\nSortie : ${sortie}\n`);
  for (const [cle, fichier] of [...plan].sort(([a], [b]) => a.localeCompare(b))) {
    console.log(`  ${fichier.nom.padEnd(44)} -> ${cle}  (${fichier.duree?.toFixed(1) ?? '?'} s)`);
  }
  for (const ligne of nonReconnus) console.log(`  ? ${ligne}`);

  if (essai) {
    console.log('\nMode essai : rien n a ete ecrit.');
    return;
  }

  // Encode what changed.
  const manifeste = lireJson<Record<string, EntreeManifeste>>(fichierManifeste, {});
  const dossierTemp = mkdtempSync(join(tmpdir(), 'tokam-audio-'));
  let encodes = 0;
  try {
    for (const [cle, fichier] of plan) {
      const empreinte = sha256(fichier.chemin);
      const actuel = manifeste[cle];
      const opus = join(sortie, `${cle}.opus`);
      const mp3 = join(sortie, `${cle}.mp3`);
      const present = existsSync(opus) && existsSync(mp3);
      // Already converted (by this script, or by hand) and newer than the take: keep it.
      const plusRecent = present && Math.min(statSync(opus).mtimeMs, statSync(mp3).mtimeMs) >= fichier.mtime;
      if (!force && present && (actuel?.sha256 === empreinte || plusRecent)) {
        if (actuel === undefined) {
          manifeste[cle] = { source: fichier.nom, sha256: empreinte, dureeSecondes: sonde(opus).duree, integreLe: new Date(statSync(opus).mtimeMs).toISOString() };
        }
        continue;
      }
      const duree = encoder(fichier.chemin, cle, dossierTemp);
      manifeste[cle] = { source: fichier.nom, sha256: empreinte, dureeSecondes: duree, integreLe: new Date().toISOString() };
      encodes += 1;
      console.log(`  ok ${cle}.opus + .mp3 (${duree?.toFixed(1) ?? '?'} s)`);
    }
  } finally {
    rmSync(dossierTemp, { recursive: true, force: true });
  }
  writeFileSync(fichierManifeste, `${JSON.stringify(manifeste, null, 2)}\n`, 'utf8');

  // Native transcriptions (approximate, Yemba first): merged, never overwritten by an empty value.
  const transcriptions = lireJson<Record<string, string>>(fichierTranscriptions, {});
  const nouvelles = lireJson<Record<string, string>>(join(entree, 'transcriptions.json'), {});
  for (const [cleBrute, texte] of Object.entries(nouvelles)) {
    if (typeof texte !== 'string' || texte.trim().length === 0) continue;
    const r = reconnaitre(cleBrute);
    transcriptions['cle' in r ? r.cle : normaliserNom(cleBrute)] = texte.trim();
  }
  for (const nom of readdirSync(entree).filter((n) => n.endsWith('.txt'))) {
    const r = reconnaitre(nom);
    const texte = readFileSync(join(entree, nom), 'utf8').trim();
    if ('cle' in r && texte.length > 0) transcriptions[r.cle] = texte;
  }
  writeFileSync(fichierTranscriptions, `${JSON.stringify(transcriptions, null, 2)}\n`, 'utf8');
  console.log(`\n${encodes} fichier(s) encode(s), ${Object.keys(transcriptions).length} transcription(s).`);

  // Rebuild the index with the same runtime (tsx) this script runs under.
  const generateur = resolve(racine, 'scripts/generer-index-voix.ts');
  const r = spawnSync(process.execPath, [...process.execArgv, generateur], { stdio: 'inherit' });
  if (r.status !== 0) console.error('! la regeneration de l index a echoue');

  // Report.
  const presents = new Set(Object.keys(manifeste).filter((cle) => existsSync(join(sortie, `${cle}.opus`))));
  console.log('\nEtat du corpus');
  console.log(`  Consentement : ${presents.has(FICHIER_CONSENTEMENT) ? 'enregistre' : 'MANQUANT — a enregistrer en premier'}`);
  for (const langue of PRIORITE_LANGUES) {
    const attendus = fichiersAttendus(langue);
    const manquants = attendus.filter((cle) => !presents.has(cle));
    const seance = LANGUES_SEANCE.includes(langue);
    const etiquette = `${langue.padEnd(3)} ${String(attendus.length - manquants.length).padStart(2)}/${attendus.length}`;
    if (manquants.length === 0) console.log(`  ${etiquette}  complet`);
    else if (!seance && manquants.length === attendus.length) console.log(`  ${etiquette}  bientot (hors seance du pitch)`);
    else console.log(`  ${etiquette}  manquent : ${manquants.map((c) => c.replace(`-${langue}`, '')).join(', ')}`);
  }
  const minimaleManquante = VERSION_MINIMALE.filter((cle) => !presents.has(cle));
  console.log(
    minimaleManquante.length === 0
      ? '\nVersion minimale de la demo : COMPLETE.'
      : `\nVersion minimale de la demo : il manque ${minimaleManquante.join(', ')}`,
  );
  console.log('\nEnsuite : pnpm --filter @tokam/demo-voix build && pnpm --filter @tokam/demo-voix deployer');
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal();
}
