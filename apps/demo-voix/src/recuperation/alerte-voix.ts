/**
 * Alert detection for the voice channels — runs BEFORE any retrieval (ADR 0006).
 *
 * The shared detector of @tokam/core is French-first. Callers of the phone line
 * and senders of voice notes also speak Cameroonian Pidgin and English, so this
 * layer adds a short list of Pidgin / English patterns on top of it. It never
 * removes anything the core detector catches, and like it, it over-triggers on
 * purpose: a false alert costs one screen offering a human contact.
 *
 * TODO_PSYCHOLOGUE: this list must be reviewed by the programme psychologist
 * before any pilot, as ADR 0006 requires for the core vocabulary.
 */
import { detecterAlerte, type Alerte, type CategorieAlerte } from '@tokam/core';

interface Motif {
  categorie: CategorieAlerte;
  motif: RegExp;
  terme: string;
}

const MOTIFS_PIDGIN_ANGLAIS: readonly Motif[] = [
  // French words a caller uses to *say* it is an emergency, absent from the core stems.
  { categorie: 'danger_vital', motif: /\b(en danger|danger|urgence|au secours)\b/, terme: 'danger' },
  { categorie: 'violence_grave', motif: /\b(cable|fil electrique)\b/, terme: 'cable' },
  { categorie: 'danger_vital', motif: /\b(emergency|help me)\b/, terme: 'emergency' },
  { categorie: 'violence_sexuelle', motif: /\brap(e|ed|ing)\b/, terme: 'rape' },
  { categorie: 'violence_sexuelle', motif: /\bmolest/, terme: 'molest' },
  { categorie: 'violence_sexuelle', motif: /\bdefile/, terme: 'defile' },
  { categorie: 'violence_sexuelle', motif: /\btouch(ed|ing)?\b.*\b(bad|private|for bad way)\b/, terme: 'touch … bad' },
  { categorie: 'violence_sexuelle', motif: /\bsleep with (my|ma|the|dis) (pikin|child|daughter|girl|son)\b/, terme: 'sleep with … pikin' },
  { categorie: 'danger_vital', motif: /\b(knife|cutlass|machete|gun)\b/, terme: 'knife/cutlass' },
  { categorie: 'danger_vital', motif: /\b(blood|bleed|bleeding)\b/, terme: 'blood' },
  { categorie: 'danger_vital', motif: /\bburn(ed|t)?\b/, terme: 'burn' },
  { categorie: 'danger_vital', motif: /\b(killed|killing|go kill|wan kill|want kill)\b/, terme: 'kill' },
  { categorie: 'danger_vital', motif: /\b(poison|poisoned)\b/, terme: 'poison' },
  { categorie: 'detresse_suicidaire', motif: /\b(kill|hang) (myself|ma sef|my sef|maself)\b/, terme: 'kill myself' },
  { categorie: 'detresse_suicidaire', motif: /\bwant (to )?die\b/, terme: 'want die' },
  { categorie: 'violence_grave', motif: /\b(beaten|beating|wounded|injured)\b/, terme: 'beaten' },
  { categorie: 'violence_grave', motif: /\b(lock(ed)? (am|him|her) (for|in)|chain(ed)?)\b/, terme: 'lock/chain' },
  { categorie: 'violence_grave', motif: /\bno (give|di give) (am|am) (food|chop)\b/, terme: 'no give chop' },
];

const MESSAGE_HUMAIN =
  'Ce que vous decrivez demande une reponse humaine. Vous etes mis en relation avec un travailleur social.';

function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Returns the alert raised by a question, or `null`. Never a piece of advice. */
export function detecterAlerteVoix(question: string): Alerte | null {
  const deBase = detecterAlerte(question);
  if (deBase !== null) return deBase;

  const texte = normaliser(question);
  const trouves = MOTIFS_PIDGIN_ANGLAIS.filter(({ motif }) => motif.test(texte));
  const [premier] = trouves;
  if (premier === undefined) return null;

  return {
    categorie: premier.categorie,
    termesDeclencheurs: trouves.filter((t) => t.categorie === premier.categorie).map((t) => t.terme),
    message: MESSAGE_HUMAIN,
  };
}
