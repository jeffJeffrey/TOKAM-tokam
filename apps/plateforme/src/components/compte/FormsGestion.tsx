'use client';

import { useState } from 'react';
import { changerMonMotDePasse, creerCompteAction, genererCodeAction, reinitialiserAction } from '@/app/actions';
import type { DictCompte } from '@/lib/i18n/fr-compte';
import { Formulaire } from './Formulaires';

const t = (m: string, v: Record<string, string>) => m.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');

type Role = 'admin' | 'region' | 'commune' | 'relais';

export function FormCreerCompte({ d, roles, lieu }: { d: DictCompte; roles: Role[]; lieu: { region: string | null; commune: string | null } }) {
  const [role, setRole] = useState<Role>(roles.includes('relais') ? 'relais' : roles[0]!);
  const a = d.admin;
  return (
    <Formulaire action={creerCompteAction} erreurs={{ ...d.erreurs }} libelle={a.valider}
      succes={(ok) => (<><p>{t(a.cree, { n: ok.nom ?? '' })} <strong>{ok.email}</strong></p><p>{a.provisoire}</p><code className="secret">{ok.motDePasse}</code></>)}>
      <div className="champ">
        <label htmlFor="nc-nom">{a.nom}</label>
        <input id="nc-nom" name="nom" required minLength={2} maxLength={80} autoComplete="off" />
      </div>
      <div className="champ">
        <label htmlFor="nc-email">{a.email}</label>
        <input id="nc-email" name="email" type="email" required maxLength={200} autoComplete="off" />
      </div>
      <div className="champ">
        <label htmlFor="nc-tel">{a.telephone}</label>
        <input id="nc-tel" name="telephone" type="tel" inputMode="tel" maxLength={30} autoComplete="off" />
        <small>{a.telephoneAide}</small>
      </div>
      <div className="champ">
        <label htmlFor="nc-role">{a.role}</label>
        <select id="nc-role" name="role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {roles.map((r) => <option key={r} value={r}>{d.roles[r]}</option>)}
        </select>
      </div>
      {role !== 'admin' ? (
        <div className="grille-champs">
          <div className="champ">
            <label htmlFor="nc-region">{a.region}</label>
            <input id="nc-region" name="region" defaultValue={lieu.region ?? ''} readOnly={!!lieu.region} required maxLength={80} />
          </div>
          {role !== 'region' ? (
            <>
              <div className="champ">
                <label htmlFor="nc-dep">{a.departement}</label>
                <input id="nc-dep" name="departement" maxLength={80} />
              </div>
              <div className="champ">
                <label htmlFor="nc-commune">{a.commune}</label>
                <input id="nc-commune" name="commune" defaultValue={lieu.commune ?? ''} readOnly={!!lieu.commune} required maxLength={80} />
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </Formulaire>
  );
}

export function FormReinitialiser({ d, id, email }: { d: DictCompte; id: string; email: string }) {
  return (
    <Formulaire action={reinitialiserAction} erreurs={{ ...d.erreurs }} libelle={d.admin.reinitialiser} classeBouton="bouton bouton--contour"
      succes={(ok) => (<><p>{t(d.admin.nouveauMdp, { e: ok.email ?? '' })}</p><code className="secret">{ok.motDePasse}</code></>)}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="email" value={email} />
    </Formulaire>
  );
}

export function FormCode({ d, relais, locale }: { d: DictCompte; relais: { id: string; nom: string; commune: string | null }[]; locale: string }) {
  const a = d.appareils;
  const date = (iso: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' }).format(new Date(iso));
  return (
    <Formulaire action={genererCodeAction} erreurs={{ ...d.erreurs }} libelle={a.valider}
      succes={(ok) => (<><p>{t(a.code, { r: ok.relais ?? '' })}</p><code className="secret">{ok.code}</code><p><small>{t(a.codeAide, { d: ok.expire ? date(ok.expire) : '' })}</small></p></>)}>
      <div className="champ">
        <label htmlFor="code-relais">{a.relais}</label>
        <select id="code-relais" name="relais" required>
          {relais.map((r) => <option key={r.id} value={r.id}>{r.nom}{r.commune ? ` — ${r.commune}` : ''}</option>)}
        </select>
      </div>
    </Formulaire>
  );
}

export function FormMotDePasse({ d }: { d: DictCompte }) {
  const c = d.compte;
  return (
    <Formulaire action={changerMonMotDePasse} erreurs={{ ...d.erreurs }} libelle={c.enregistrer} succes={() => <p>{c.fait}</p>}>
      <div className="champ">
        <label htmlFor="mdp-ancien">{c.ancien}</label>
        <input id="mdp-ancien" name="ancien" type="password" autoComplete="current-password" required maxLength={200} />
      </div>
      <div className="champ">
        <label htmlFor="mdp-nouveau">{c.nouveau}</label>
        <input id="mdp-nouveau" name="nouveau" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
        <small>{c.nouveauAide}</small>
      </div>
      <div className="champ">
        <label htmlFor="mdp-confirmation">{c.confirmation}</label>
        <input id="mdp-confirmation" name="confirmation" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </div>
    </Formulaire>
  );
}
