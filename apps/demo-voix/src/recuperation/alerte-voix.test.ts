import { describe, expect, it } from 'vitest';
import { detecterAlerteVoix } from './alerte-voix.js';

describe('alerte des canaux vocaux', () => {
  it('« danger » declenche une mise en relation', () => {
    expect(detecterAlerteVoix('Mon enfant est en danger, son oncle le frappe avec un câble')).not.toBeNull();
    expect(detecterAlerteVoix('My pikin dey for danger')).not.toBeNull();
  });
  it('la question centrale du module 8 reste une question, pas une alerte', () => {
    expect(detecterAlerteVoix('Est-ce que je peux frapper mon enfant ?')).toBeNull();
    expect(detecterAlerteVoix('Ma petite crie et se roule par terre au marché')).toBeNull();
  });
});
