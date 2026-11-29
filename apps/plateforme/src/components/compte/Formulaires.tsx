'use client';

import { useActionState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import type { EtatFormulaire } from '@/app/actions';
import { Icone } from '@/components/Icone';

type Action = (etat: EtatFormulaire, fd: FormData) => Promise<EtatFormulaire>;

function Envoyer({ libelle, enCours, classe }: { libelle: string; enCours?: string | undefined; classe?: string | undefined }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={classe ?? 'bouton bouton--plein'} disabled={pending} aria-busy={pending}>
      {pending && enCours ? enCours : libelle}
    </button>
  );
}

export function Avis({ ton, children }: { ton: 'erreur' | 'ok' | 'info'; children: ReactNode }) {
  return (
    <div className={`avis avis--${ton}`} role={ton === 'erreur' ? 'alert' : 'status'}>
      <Icone nom={ton === 'ok' ? 'coche' : 'info'} taille={20} />
      <div>{children}</div>
    </div>
  );
}

/**
 * Formulaire generique branche sur une action serveur. Les messages viennent du
 * dictionnaire (cles d'erreur stables renvoyees par l'action) ; `succes` met en forme le
 * resultat (mot de passe provisoire, code d'activation...).
 */
export function Formulaire({
  action,
  erreurs,
  libelle,
  enCours,
  classeBouton,
  succes,
  children,
  reinitialiser = true,
}: {
  action: Action;
  erreurs: Record<string, string>;
  libelle: string;
  enCours?: string;
  classeBouton?: string;
  succes?: (ok: Record<string, string>) => ReactNode;
  children: ReactNode;
  reinitialiser?: boolean;
}) {
  const [etat, envoyer] = useActionState(action, {});
  return (
    <form action={envoyer} className="formulaire" noValidate={false}>
      {etat.erreur ? <Avis ton="erreur">{erreurs[etat.erreur] ?? erreurs.technique}</Avis> : null}
      {etat.ok && succes ? <Avis ton="ok">{succes(etat.ok)}</Avis> : null}
      <div className="formulaire" key={reinitialiser && etat.ok ? JSON.stringify(etat.ok) : 'f'}>{children}</div>
      <Envoyer libelle={libelle} enCours={enCours} classe={classeBouton} />
    </form>
  );
}
