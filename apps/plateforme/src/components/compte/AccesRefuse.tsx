import Link from 'next/link';
import type { Dictionnaire } from '@/lib/i18n';
import { t } from '@/lib/i18n';
import type { Role } from '@/lib/auth/roles';

/** Page « acces refuse » (le statut HTTP reste 200 : la session est valide, le role non). */
export function AccesRefuse({ d, role }: { d: Dictionnaire; role: Role }) {
  return (
    <div className="conteneur message-page" role="alert">
      <p className="message-page__code" aria-hidden="true">403</p>
      <h1>{d.compte.refus.titre}</h1>
      <p>{t(d.compte.refus.texte, { r: d.compte.roles[role] })}</p>
      <div className="actions">
        <Link className="bouton bouton--plein" href="/pilotage">{d.compte.refus.retour}</Link>
      </div>
    </div>
  );
}
