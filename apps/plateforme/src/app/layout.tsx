import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { Entete, type ResumeSession } from '@/components/Entete';
import { peut } from '@/lib/auth/roles';
import { sessionCourante } from '@/lib/auth/serveur';
import { LOCALES_PROPOSEES } from '@/lib/i18n';
import { contexte, themeCourant } from '@/lib/i18n/serveur';
import { LIENS } from '@/lib/liens';
import './base.css';
import './pilotage.css';
import './cours.css';
import './compte.css';

export async function generateMetadata(): Promise<Metadata> {
  const { d, locale } = await contexte();
  return {
    metadataBase: new URL(LIENS.plateforme),
    title: { default: d.meta.titre, template: '%s · TOKAM' },
    description: d.meta.description,
    applicationName: 'TOKAM',
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: 'TOKAM',
      title: d.meta.titre,
      description: d.meta.description,
      locale: locale === 'en' ? 'en_GB' : 'fr_FR',
      images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'TOKAM' }],
    },
    twitter: { card: 'summary_large_image', title: d.meta.titre, description: d.meta.description, images: ['/og.jpg'] },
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
  const c = await sessionCourante();
  const session: ResumeSession | null = c
    ? {
        nom: c.utilisateur.nom,
        role: d.compte.roles[c.utilisateur.role],
        espace: c.espace,
        espaces: c.espaces,
        lectureSeule: c.lectureSeule,
        appareils: peut(c.utilisateur.role, 'appareils'),
        admin: peut(c.utilisateur.role, 'utilisateurs'),
      }
    : null;
  return (
    <html lang={locale === 'en' ? 'en' : 'fr'} data-theme={theme === 'auto' ? undefined : theme}>
      <body>
        <a className="evitement" href="#contenu">{d.commun.allerAuContenu}</a>
        <Suspense fallback={<div className="entete" style={{ height: 65 }} />}>
          <Entete libelles={{ ...d.commun, ...d.compte.nav, ...d.compte.espace, espace: d.compte.espace.libelle }} locale={locale} locales={LOCALES_PROPOSEES} theme={theme}
            liens={{ voix: LIENS.voix, apk: LIENS.apk }} session={session} />
        </Suspense>
        <main id="contenu" tabIndex={-1}>{children}</main>
        <footer className="pied">
          <div className="conteneur">
            <p>{d.commun.pied}</p>
            <p>{d.commun.protection}</p>
            <p className="pied__liens">
              <Link href="/mentions-legales">{d.compte.pied.mentions}</Link>
              <Link href="/confidentialite">{d.compte.pied.confidentialite}</Link>
              <a href={`mailto:${LIENS.contact}`}>{d.compte.pied.contact}</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
