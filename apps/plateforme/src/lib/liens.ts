/**
 * Liens vers les autres briques deployees. Surchargeables par variables d'environnement
 * (Vercel) pour ne pas redeployer quand une URL change.
 */
export const LIENS = {
  voix: process.env.NEXT_PUBLIC_URL_VOIX ?? 'https://tokam-voix.vercel.app',
  apk: process.env.NEXT_PUBLIC_URL_APK ?? '/apk/tokam-terrain-arm64-v8a.apk',
  vitrine: process.env.NEXT_PUBLIC_URL_VITRINE ?? 'https://tokam-parentalite.vercel.app',
} as const;
