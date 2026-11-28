import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';
import { Entete } from '@/components/Entete';
import { LOCALES_PROPOSEES } from '@/lib/i18n';
import { contexte, themeCourant } from '@/lib/i18n/serveur';
import { LIENS } from '@/lib/liens';
import './base.css';
import './pilotage.css';
import './cours.css';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return {
    title: { default: d.meta.titre, template: '%s · TOKAM' },
    description: d.meta.description,
    icons: { icon: '/logo-tokam.svg' },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fdfcfa' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1522' },
  ],
};

export default async function Racine({ children }: { children: ReactNode }) {
  const { locale, d } = await contexte();
  const theme = await themeCourant();
  return (
    <html lang={locale === 'en' ? 'en' : 'fr'} data-theme={theme === 'auto' ? undefined : theme}>
      <body>
        <a className="evitement" href="#contenu">{d.commun.allerAuContenu}</a>
        <Suspense fallback={<div className="entete" style={{ height: 65 }} />}>
          <Entete libelles={d.commun} locale={locale} locales={LOCALES_PROPOSEES} theme={theme} liens={{ voix: LIENS.voix, apk: LIENS.apk }} />
        </Suspense>
        <main id="contenu" tabIndex={-1}>{children}</main>
        <footer className="pied">
          <div className="conteneur">
            <p>{d.commun.pied}</p>
            <p>{d.commun.protection}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
