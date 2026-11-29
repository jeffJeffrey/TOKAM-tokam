import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { revoquerAppareilAction } from '@/app/actions';
import { Avis } from '@/components/compte/Formulaires';
import { FormCode } from '@/components/compte/FormsGestion';
import { Icone } from '@/components/Icone';
import { listerAppareils } from '@/lib/auth/appareils';
import { listerComptes } from '@/lib/auth/comptes';
import { exigerPermission } from '@/lib/auth/serveur';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { LIENS } from '@/lib/liens';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.compte.appareils.titre, robots: { index: false } };
}

export default async function PageAppareils({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const c = await exigerPermission('appareils', '/appareils');
  if (!c) forbidden();
  const { d, f, locale } = await contexte();
  const x = d.compte.appareils;
  const msg = (await searchParams).msg;
  const [appareils, comptes] = await Promise.all([listerAppareils(c.utilisateur, c.espace.id), listerComptes(c.utilisateur, c.espace.id)]);
  const relais = comptes.filter((u) => u.role === 'relais' && u.actif).map((u) => ({ id: u.id, nom: u.nom, commune: u.commune }));
  const messages: Record<string, string> = { ...d.compte.messages };
  const erreurs: Record<string, string> = { ...d.compte.erreurs };

  return (
    <div className="conteneur page">
      <header className="page__tete">
        <h1>{x.titre}</h1>
        <p>{t(x.intro, { e: c.espace.nom })}</p>
        <p><a className="lien-icone" href={LIENS.apk}><Icone nom="android" taille={18} /> {x.application}</a></p>
      </header>
      {msg ? <Avis ton={messages[msg] ? 'ok' : 'erreur'}>{messages[msg] ?? erreurs[msg] ?? erreurs.technique}</Avis> : null}
      <div className="colonnes-gestion" style={{ marginTop: 16 }}>
        <section className="panneau" aria-labelledby="liste-appareils">
          <h2 id="liste-appareils">{x.liste} <span className="puce">{appareils.length}</span></h2>
          {appareils.length ? (
            <div className="defile">
              <table className="tableau tableau--cartes">
                <thead><tr><th>{x.colonnes.relais}</th><th>{x.colonnes.via}</th><th>{x.colonnes.sync}</th><th>{x.colonnes.paquets}</th><th><span className="sr-only">{x.revoquer}</span></th></tr></thead>
                <tbody>
                  {appareils.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.nomRelais}</strong><small>{a.commune ?? '—'} · {f.dateHeure(a.creeLe)}</small></td>
                      <td data-libelle={x.colonnes.via}>{x.via[a.via]}</td>
                      <td data-libelle={x.colonnes.sync}>{a.derniereSync ? f.dateHeure(a.derniereSync) : x.jamais}</td>
                      <td data-libelle={x.colonnes.paquets} className="chiffre">{f.n(a.paquets)}</td>
                      <td>
                        {c.lectureSeule ? null : (
                          <form action={revoquerAppareilAction}>
                            <input type="hidden" name="id" value={a.id} />
                            <button className="bouton bouton--danger" type="submit">{x.revoquer}</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="vide carte" style={{ boxShadow: 'none' }}>
              <span className="vide__icone"><Icone nom="android" /></span>
              <p>{x.vide}</p>
            </div>
          )}
        </section>
        <section className="panneau" aria-labelledby="generer">
          <h2 id="generer">{x.generer}</h2>
          <p className="panneau__note">{x.genererAide}</p>
          {c.lectureSeule ? <Avis ton="info">{erreurs.lecture}</Avis> : relais.length ? <FormCode d={d.compte} relais={relais} locale={locale} /> : <Avis ton="info">{x.aucunRelais}</Avis>}
        </section>
      </div>
    </div>
  );
}
