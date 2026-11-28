import { demo } from '@/lib/demo/generateur';
import { fusionner } from '@/lib/donnees';
import { exporterCsv } from '@/lib/export';
import { lireRecues } from '@/lib/sync/stockage';
import { lireParametres } from '@/lib/tableau';
import { COMMUNES_PILOTE } from '@/lib/territoire';

export const dynamic = 'force-dynamic';

/** GET /api/export[?source=demo|recues][&commune=Dschang] : CSV agrege anonymise. */
export async function GET(requete: Request) {
  const sp = Object.fromEntries(new URL(requete.url).searchParams);
  const p = lireParametres(sp);
  const { jeu: recues } = await lireRecues();
  const jeu = p.source === 'demo' ? demo() : p.source === 'recues' ? recues : fusionner(demo(), recues);
  const communes = p.commune ? [p.commune] : [...new Set([...COMMUNES_PILOTE, ...jeu.groupes.map((g) => g.commune)])];
  const maintenant = new Date().toISOString();
  const csv = exporterCsv(jeu, communes, p.source, maintenant);
  const nom = `tokam-minproff-${p.commune ? p.commune.toLowerCase() : 'menoua'}-${maintenant.slice(0, 10)}.csv`;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nom}"`,
      'Cache-Control': 'no-store',
    },
  });
}
