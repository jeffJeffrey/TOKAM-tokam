import { z } from 'zod';

/**
 * Supported languages, ISO 639-3 where no ISO 639-1 code exists.
 * `pcm` = Cameroonian Pidgin, `ybb` = Yemba.
 *
 * Yemba has no usable ASR: any parent-facing flow in `ybb` must be reachable
 * through DTMF menus and short keywords only. See docs/03-ARCHITECTURE-TECHNIQUE.md.
 */
export const LangueSchema = z.enum(['fr', 'en', 'pcm', 'ybb']);
export type Langue = z.infer<typeof LangueSchema>;

/** Languages for which self-hosted Whisper transcription is available. */
export const LANGUES_AVEC_ASR: readonly Langue[] = ['fr', 'pcm'] as const;

export function disposeDAsr(langue: Langue): boolean {
  return LANGUES_AVEC_ASR.includes(langue);
}

export const LIBELLES_LANGUE: Readonly<Record<Langue, string>> = {
  fr: 'Francais',
  en: 'English',
  pcm: 'Pidgin camerounais',
  ybb: 'Yemba',
};
