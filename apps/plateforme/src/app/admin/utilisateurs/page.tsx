import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { modifierCompteAction } from '@/app/actions';
import { Avis } from '@/components/compte/Formulaires';
import { FormCreerCompte, FormReinitialiser } from '@/components/compte/FormsGestion';
import { listerComptes } from '@/lib/auth/comptes';
import { libellePortee } from '@/lib/auth/libelles';
import { ROLES } from '@/lib/auth/roles';
import { exigerPermission } from '@/lib/auth/serveur';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { OngletsAdmin } from '../Onglets';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.admin.titre, robots: { index: false } };
}

export default async function PageUtilisateurs({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const c = await exigerPermission('utilisateurs', '/admin/utilisateurs');
  if (!c) forbidden();
  const { d, f } = await contexte();
  const x = d.compte.admin;
  const msg = (await searchParams).msg;
  const comptes = await listerComptes(c.utilisateur, c.espace.id);
  const messages: Record<string, string> = { ...d.compte.messages };
  const erreurs: Record<string, string> = { ...d.compte.erreurs };
  const bloque = c.lectureSeule;

  return (
    <div className="conteneur page">
      <header className="page__tete">
        <h1>{d.compte.nav.admin}</h1>
        <p>{t(x.intro, { e: c.espace.nom })}</p>
      </header>
      <OngletsAdmin actif="utilisateurs" libelles={d.compte.nav} />
      {msg ? <Avis ton={messages[msg] ? 'ok' : 'erreur'}>{messages[msg] ?? erreurs[msg] ?? erreurs.technique}</Avis> : null}
      {bloque ? <Avis ton="info">{erreurs.lecture}</Avis> : null}
      <div className="pile" style={{ marginTop: 16 }}>
        <section className="panneau" aria-labelledby="liste-comptes">
          <h2 id="liste-comptes">{x.liste} <span className="puce">{comptes.length}</span></h2>
          <div className="defile">
            <table className="tableau tableau--cartes">
              <thead>
                <tr><th>{x.colonnes.compte}</th><th>{x.colonnes.role}</th><th>{x.colonnes.etat}</th><th>{x.colonnes.derniere}</th><th>{x.colonnes.actions}</th></tr>
              </thead>
              <tbody>
                {comptes.map((u) => {
                  const soi = u.id === c.utilisateur.id;
                  const fige = bloque || soi || u.protege;
                  return (
                    <tr key={u.id}>
                      <td><strong>{u.nom}</strong>{soi ? ` (${x.vous})` : ''}<small>{u.email}{u.telephoneFin ? ` · ••${u.telephoneFin}` : ''}</small></td>
                      <td data-libelle={x.colonnes.role}>{d.compte.roles[u.role]}<small>{libellePortee(u, d.compte.compte.national)}</small></td>
                      <td data-libelle={x.colonnes.etat}>
                        <span className={u.actif ? 'puce puce--ok' : 'puce puce--alerte'}>{u.actif ? x.actif : x.inactif}</span>
                        {u.protege ? <> <span className="badge-demo">{x.demo}</span></> : null}
                      </td>
                      <td data-libelle={x.colonnes.derniere}>{u.derniereConnexion ? f.dateHeure(u.derniereConnexion) : x.jamais}</td>
                      <td>
                        {fige ? <small>—</small> : (
                          <div className="actions">
                            <form action={modifierCompteAction}>
                              <input type="hidden" name="id" value={u.id} />
                              <input type="hidden" name="operation" value="role" />
                              <label className="sr-only" htmlFor={`role-${u.id}`}>{x.changerRole}</label>
                              <select id={`role-${u.id}`} name="role" defaultValue={u.role}>
                                {ROLES.map((r) => <option key={r} value={r}>{d.compte.rolesCourts[r]}</option>)}
                              </select>
                              <button className="bouton bouton--contour" type="submit">{x.appliquer}</button>
                            </form>
                            <form action={modifierCompteAction}>
                              <input type="hidden" name="id" value={u.id} />
                              <input type="hidden" name="operation" value={u.actif ? 'desactiver' : 'reactiver'} />
                              <button className={u.actif ? 'bouton bouton--danger' : 'bouton bouton--contour'} type="submit">{u.actif ? x.desactiver : x.reactiver}</button>
                            </form>
                            <FormReinitialiser d={d.compte} id={u.id} email={u.email} />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panneau" aria-labelledby="creer-compte">
          <h2 id="creer-compte">{x.creer}</h2>
          <p className="panneau__note">{x.creerAide}</p>
          {bloque ? <Avis ton="info">{erreurs.lecture}</Avis> : <FormCreerCompte d={d.compte} roles={[...ROLES]} lieu={{ region: null, commune: null }} />}
        </section>
      </div>
    </div>
  );
}
