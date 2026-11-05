/**
 * Builds the retrieval index served by apps/demo-voix.
 *
 * The index carries the *transcriptions*, not the audio: a question is matched
 * against what a human says, and the answer is a pointer to that recording. That
 * is the whole architecture in one file.
 *
 * Only French entries exist today. The Pidgin and Yemba transcriptions come from
 * native speakers at recording time — they are not translated here, and the demo
 * states plainly which languages the corpus still lacks.
 *
 *   pnpm voix:index
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EntreeIndex, Langue } from '@tokam/core';
import { MODULES } from '@tokam/contenu';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function langueDuSegment(id: string): Langue {
  return id.split('-').at(-1) as Langue;
}

const entrees: EntreeIndex[] = [];

for (const module of MODULES) {
  for (const sequence of module.sequences) {
    for (const id of sequence.segmentsAudio) {
      const langue = langueDuSegment(id);

      // The indexed text is what the speaker says. For French that is the guide
      // itself; for the other languages it will be the transcription captured
      // during the recording session. Nothing is machine-translated.
      const texte = langue === 'fr' ? `${sequence.titre}. ${sequence.scriptAnimation}` : null;
      if (texte === null) continue;

      const chemin = `corpus/audio/${id}.opus`;
      entrees.push({
        id,
        moduleNumero: module.numero,
        moduleTitre: module.titre,
        sequenceOrdre: sequence.ordre,
        sequenceTitre: sequence.titre,
        langue,
        texte,
        cheminAudio: existsSync(resolve(racine, chemin)) ? chemin : null,
      });
    }
  }
}

const destination = resolve(racine, 'apps/demo-voix/index-corpus.json');
mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, `${JSON.stringify(entrees, null, 2)}\n`, 'utf8');

const enregistres = entrees.filter((entree) => entree.cheminAudio !== null).length;
console.log(`Index ecrit : ${destination}`);
console.log(`${entrees.length} entrees, dont ${enregistres} avec un enregistrement.`);
