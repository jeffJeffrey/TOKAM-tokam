import { journaliser } from '@/lib/auth/audit';
import { peut } from '@/lib/auth/roles';
import { sessionCourante } from '@/lib/auth/serveur';
import { exporterCsv } from '@/lib/export';
import { communesDe, jeuDeLEspace, lireParametres } from '@/lib/tableau';

export const dynamic = 'force-dynamic';

/** GET /api/export[?commune=Dschang] : CSV agrege anonymise de l'espace courant, dans la portee du compte. */
export async function GET(requete: Request) {
  const c = await sessionCourante();
  if (!c) return new Response('Connexion requise.', { status: 401, headers: { 'Cache-Control': 'no-store' } });
  if (!peut(c.utilisateur.role, 'export')) return new Response('Accès refusé.', { status: 403, headers: { 'Cache-Control': 'no-store' } });
  const p = lireParametres(Object.fromEntries(new URL(requete.url).searchParams));
  const { jeu } = await jeuDeLEspace({ espace: c.espace, portee: c.portee });
  const toutes = communesDe(c.espace, jeu);
  const communes = p.commune ? toutes.filter((x) => x === p.commune) : toutes;
  const maintenant = new Date().toISOString();
  const csv = exporterCsv(jeu, communes, c.espace.id, maintenant);
  const nom = `tokam-${c.espace.id}-${p.commune ? p.commune.toLowerCase() : 'perimetre'}-${maintenant.slice(0, 10)}.csv`;
  await journaliser({ action: 'export', acteur: c.utilisateur.email, espace: c.espace.id, details: p.commune ?? 'perimetre complet' });
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nom}"`,
      'Cache-Control': 'no-store',
    },
  });
}
