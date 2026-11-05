/**
 * Generates the recording script handed to a native speaker.
 *
 * Source of truth is packages/contenu. Nothing here invents wording: a sequence
 * whose official text is still missing produces a line that says so, so the
 * recording session cannot silently capture made-up content.
 *
 *   pnpm corpus
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { estATranscrire, LIBELLES_LANGUE, type Langue, type Module } from '@tokam/core';
import { MODULE_08 } from '@tokam/contenu';

const LANGUES_A_ENREGISTRER: readonly Langue[] = ['fr', 'pcm', 'ybb'];

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function langueDuSegment(id: string): Langue {
  return id.split('-').at(-1) as Langue;
}

function ligneDeTexte(texte: string): string {
  return estATranscrire(texte) ? `> ⚠️ **Texte officiel manquant.** ${texte}` : `> « ${texte} »`;
}

function genererFiche(module: Module): string {
  const numero = String(module.numero).padStart(2, '0');
  const lignes: string[] = [];
  let compteur = 0;

  lignes.push(
    `# Corpus a enregistrer — Module ${module.numero} : ${module.titre}`,
    '',
    'Fiche generee par `pnpm corpus` a partir de `packages/contenu`. **Ne pas la modifier a la main** :',
    'corriger le JSON du module et relancer la commande.',
    '',
    "## Regles de la seance d'enregistrement",
    '',
    '1. Un seul locuteur par langue et par seance, adulte, natif de la langue.',
    '2. **Le consentement est recueilli et enregistre avant la premiere phrase.** Aucune voix',
    "   n'entre au corpus sans lui.",
    '3. Le locuteur dit la phrase **dans sa langue**, avec ses propres tournures. Il ne traduit',
    "   pas mot a mot : il dit ce qu'il dirait a une mere de sa communaute.",
    "4. Une prise = un fichier = un identifiant. Nommer le fichier exactement comme l'identifiant.",
    '5. Format : WAV 48 kHz mono a la prise, converti en Opus pour le pack de langue.',
    "6. Les lignes marquees ⚠️ **ne s'enregistrent pas** tant que le texte officiel du guide n'a",
    '   pas ete recopie dans le JSON.',
    '',
    `## Ce qu'il reste a extraire du guide`,
    '',
    'Voir `docs/EXTRACTION-GUIDE-MODULE-08.md`.',
    '',
    '---',
    '',
  );

  for (const langue of LANGUES_A_ENREGISTRER) {
    lignes.push(`## Langue : ${LIBELLES_LANGUE[langue]} (\`${langue}\`)`, '');
    lignes.push('| # | Identifiant du segment | Sequence | Ce qui est dit |');
    lignes.push('|---|---|---|---|');

    for (const sequence of [...module.sequences].sort((a, b) => a.ordre - b.ordre)) {
      const id = sequence.segmentsAudio.find((segment) => langueDuSegment(segment) === langue);
      if (id === undefined) continue;
      compteur += 1;
      const texte = estATranscrire(sequence.scriptAnimation)
        ? '⚠️ texte officiel manquant'
        : sequence.scriptAnimation.replace(/\s+/g, ' ').slice(0, 120);
      lignes.push(`| ${compteur} | \`${id}\` | ${sequence.ordre}. ${sequence.titre} | ${texte} |`);
    }
    lignes.push('');

    lignes.push('### Texte integral a lire', '');
    for (const sequence of [...module.sequences].sort((a, b) => a.ordre - b.ordre)) {
      const id = sequence.segmentsAudio.find((segment) => langueDuSegment(segment) === langue);
      if (id === undefined) continue;
      lignes.push(
        `#### \`${id}\` — ${sequence.ordre}. ${sequence.titre}`,
        '',
        `*Type : ${sequence.type} · Duree prescrite : ${sequence.dureeMinutes === null ? 'a relever dans le guide' : `${sequence.dureeMinutes} min`}*`,
        '',
        ligneDeTexte(sequence.scriptAnimation),
        '',
      );
    }
    lignes.push('---', '');
  }

  lignes.push(
    '## Fiche de consentement (a lire et a enregistrer avant la seance)',
    '',
    '> TODO_CONTENU_MINPROFF — formule de consentement validee par le MINPROFF. A defaut,',
    '> utiliser la formule de consentement eclaire du protocole UNICEF et la faire relire.',
    '',
    'A consigner pour chaque locuteur : pseudonyme, commune, langue, date, modalite du',
    'consentement (ecrit ou oral enregistre), reference du formulaire. **Jamais** de nom complet,',
    'jamais de donnee concernant un enfant.',
    '',
    `_Total : ${compteur} segments a enregistrer pour le module ${numero}._`,
    '',
  );

  return lignes.join('\n');
}

const destination = resolve(racine, 'corpus/module-08-a-enregistrer.md');
mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, genererFiche(MODULE_08), 'utf8');
console.log(`Fiche ecrite : ${destination}`);
