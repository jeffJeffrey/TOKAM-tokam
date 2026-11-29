import type { Metadata } from 'next';
import { PageLegale } from '@/components/legal/PageLegale';
import { CONFIDENTIALITE } from '@/lib/i18n/legal';
import { contexte } from '@/lib/i18n/serveur';

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await contexte();
  return { title: CONFIDENTIALITE[locale === 'en' ? 'en' : 'fr'].titre };
}

export default async function Page() {
  const { locale } = await contexte();
  return <PageLegale page={CONFIDENTIALITE[locale === 'en' ? 'en' : 'fr']} />;
}
