import type { Metadata } from 'next';
import { PageLegale } from '@/components/legal/PageLegale';
import { MENTIONS } from '@/lib/i18n/legal';
import { contexte } from '@/lib/i18n/serveur';

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await contexte();
  return { title: MENTIONS[locale === 'en' ? 'en' : 'fr'].titre };
}

export default async function Page() {
  const { locale } = await contexte();
  return <PageLegale page={MENTIONS[locale === 'en' ? 'en' : 'fr']} />;
}
