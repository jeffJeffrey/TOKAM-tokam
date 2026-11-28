import { describe, expect, it } from 'vitest';
import { CLIPS, clipParId } from './catalogue.js';
import { texteDuClip } from './donnees.js';
import indexVoix from '../index-voix.json' with { type: 'json' };

describe('texte affiche pour une voix', () => {
  it('en yemba : jamais de texte yemba, le sens en francais du texte de reference', () => {
    for (const clip of CLIPS) {
      const { texte, nature } = texteDuClip(clip.id, 'ybb');
      expect(nature).toBe('sens');
      expect(texte).toBe(clip.texteParLangue?.ybb ?? clip.reference);
    }
    expect(texteDuClip('ivr-02-langue', 'ybb').texte).toBe('Pour le yemba, tapez 4.');
  });

  it('en francais : le texte exact du clip', () => {
    const { texte, nature } = texteDuClip('m08-r01-frapper', 'fr');
    expect(nature).toBe('exact');
    expect(texte).toBe(clipParId('m08-r01-frapper')?.reference);
  });

  it("l'index ne contient aucune transcription", () => {
    const index = indexVoix as unknown as Record<string, unknown> & { documents: { type: string }[] };
    expect(index['transcriptions']).toBeUndefined();
    expect(index.documents.some((d) => d.type === 'transcription')).toBe(false);
  });
});
