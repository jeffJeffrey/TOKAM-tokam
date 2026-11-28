/**
 * Catalogue de l'espace cours : la liste officielle des sessions du guide (docs/01), enrichie
 * des modules effectivement transcrits dans @tokam/contenu. Un module absent est affiche
 * « en cours d'integration » ; son contenu n'est jamais invente (ADR 0002).
 */
import { MODULES } from '@tokam/contenu';
import { estATranscrire, type Module, type Sequence } from '@tokam/core';
import audio from '@/generated/audio.json';

export interface EntreeCatalogue {
  numero: number;
  slug: string;
  titreOfficiel: string;
  module: Module | undefined;
}

/** Liste officielle des sessions (docs/01-PROGRAMME-PARENTALITE-POSITIVE.md). */
const OFFICIEL: readonly [number, string][] = [
  [0, 'Session introductive : présentation, règles, formation des groupes de soutien parental'],
  [1, 'La perception de l’enfance'],
  [2, 'Rôle des familles et des communautés dans le bien-être et la protection de l’enfant'],
  [3, 'Développement de l’enfant, pratiques parentales appropriées, enregistrement des naissances'],
  [4, 'Les 1000 premiers jours — partie 1 : capital humain, nutrition'],
  [4.5, 'Les 1000 premiers jours — partie 2 : vaccination, lavage des mains, eau, paludisme'],
  [5, 'Planification des ressources et priorisation des besoins de l’enfant'],
  [6, 'Prendre soin de soi pour prendre soin des autres'],
  [7, 'Communiquer avec les enfants selon leur âge'],
  [8, 'Discipline positive'],
  [9, 'Pratiques néfastes contre les enfants'],
  [10, 'Accompagner son enfant face aux défis de l’adolescence'],
  [11, 'Module de fin : engagement, ouvert aux conjoints, enfants et communauté'],
];

export function slugModule(numero: number): string {
  return numero === Math.floor(numero) ? String(numero) : `${Math.floor(numero)}b`;
}

export function numeroDepuisSlug(slug: string): number | null {
  const m = /^(\d{1,2})(b?)$/.exec(slug);
  if (!m) return null;
  return Number(m[1]) + (m[2] ? 0.5 : 0);
}

export function catalogue(): EntreeCatalogue[] {
  const numeros = [...new Set([...OFFICIEL.map(([n]) => n), ...MODULES.map((m) => m.numero)])].sort((a, b) => a - b);
  return numeros.map((numero) => {
    const module = MODULES.find((m) => m.numero === numero);
    const officiel = OFFICIEL.find(([n]) => n === numero)?.[1];
    return { numero, slug: slugModule(numero), titreOfficiel: module?.titre ?? officiel ?? `Module ${numero}`, module };
  });
}

/** Etiquette courte : « 4b », « 0 », « Fin ». */
export function etiquetteModule(numero: number): string {
  if (numero === 11) return 'Fin';
  return slugModule(numero);
}

/** Texte officiel ou `null` quand le guide ne le detaille pas (marqueur TODO_CONTENU_MINPROFF). */
export function texteOfficiel(texte: string | null | undefined): string | null {
  if (!texte || estATranscrire(texte) || texte.includes('TODO_CONTENU_MINPROFF')) return null;
  return texte;
}

export function dureeSequences(module: Module): number {
  return module.sequences.reduce((s, x) => s + (x.dureeMinutes ?? 0), 0);
}

/** Minute de debut de chaque sequence, dans l'ordre. */
export function minutages(module: Module): { sequence: Sequence; debut: number; duree: number }[] {
  let t = 0;
  return [...module.sequences]
    .sort((a, b) => a.ordre - b.ordre)
    .map((sequence) => {
      const duree = sequence.dureeMinutes ?? 0;
      const r = { sequence, debut: t, duree };
      t += duree;
      return r;
    });
}

export const LANGUES_AUDIO = ['ybb', 'fr', 'pcm', 'en'] as const;
export type LangueAudio = (typeof LANGUES_AUDIO)[number];

/** URLs des enregistrements humains d'un segment (opus puis mp3), ou liste vide. */
export function sourcesAudio(id: string, langue: LangueAudio): string[] {
  return (audio as Record<string, string[]>)[`${id}-${langue}`] ?? [];
}

export function moduleAAudio(module: Module): boolean {
  const ids = [...(module.fichesParent ?? []).map((f) => f.id), ...module.sequences.flatMap((s) => s.segmentsAudio)];
  return ids.some((id) => LANGUES_AUDIO.some((l) => sourcesAudio(id, l).length > 0 || (audio as Record<string, string[]>)[id]));
}

/** Pages du guide, au format « p. 86-92 ». */
export function pagesModule(module: Module | undefined): string | null {
  if (!module?.pages) return null;
  return module.pages.debut === module.pages.fin ? `p. ${module.pages.debut}` : `p. ${module.pages.debut}-${module.pages.fin}`;
}
