import Link from 'next/link';

export function OngletsAdmin({ actif, libelles }: { actif: 'utilisateurs' | 'journal'; libelles: { utilisateurs: string; journal: string } }) {
  return (
    <nav className="onglets" aria-label="Administration">
      <Link href="/admin/utilisateurs" aria-current={actif === 'utilisateurs' ? 'page' : undefined}>{libelles.utilisateurs}</Link>
      <Link href="/admin/journal" aria-current={actif === 'journal' ? 'page' : undefined}>{libelles.journal}</Link>
    </nav>
  );
}
