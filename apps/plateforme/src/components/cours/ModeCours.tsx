import Link from 'next/link';
import { Icone } from '@/components/Icone';
import type { Dictionnaire } from '@/lib/i18n';

/** Bascule entre la preparation du relais et le mode parent simplifie. */
export function ModeCours({ slug, actif, d }: { slug: string; actif: 'relais' | 'parent'; d: Dictionnaire['cours'] }) {
  return (
    <nav className="modes" aria-label={`${d.modes.relais} / ${d.modes.parent}`}>
      <Link href={`/cours/${slug}`} aria-current={actif === 'relais' ? 'page' : undefined}>
        <Icone nom="livre" /> <span><strong>{d.modes.relais}</strong><small>{d.modesAide.relais}</small></span>
      </Link>
      <Link href={`/cours/${slug}/parent`} aria-current={actif === 'parent' ? 'page' : undefined}>
        <Icone nom="ecouter" /> <span><strong>{d.modes.parent}</strong><small>{d.modesAide.parent}</small></span>
      </Link>
    </nav>
  );
}
