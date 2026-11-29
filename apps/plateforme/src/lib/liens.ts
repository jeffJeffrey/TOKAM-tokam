/**
 * Adresses publiques des briques TOKAM. Toutes surchargeables par variables d'environnement
 * (Vercel) : changer de domaine ne demande aucun changement de code.
 */
export const LIENS = {
  plateforme: process.env.NEXT_PUBLIC_URL_PLATEFORME ?? 'https://tokam-plateforme.vercel.app',
  voix: process.env.NEXT_PUBLIC_URL_VOIX ?? 'https://tokam-voix.vercel.app',
  apk: process.env.NEXT_PUBLIC_URL_APK ?? '/apk/tokam-terrain-arm64-v8a.apk',
  vitrine: process.env.NEXT_PUBLIC_URL_VITRINE ?? 'https://tokam-site.vercel.app',
  contact: process.env.NEXT_PUBLIC_CONTACT ?? 'jelfnguimdo@gmail.com',
} as const;
