import type { Metadata } from 'next';
import Link from 'next/link';
import { forbidden } from 'next/navigation';
import { peut } from '@/lib/auth/roles';
import { exigerPermission } from '@/lib/auth/serveur';
import { Icone } from '@/components/Icone';
import { Kpi } from '@/components/graphes';
import { Alertes } from '@/components/pilotage/Alertes';
import { Equite } from '@/components/pilotage/Equite';
import { Progression } from '@/components/pilotage/Progression';
import { Qualite } from '@/components/pilotage/Qualite';
import { Territoire } from '@/components/pilotage/Territoire';
import { Voix } from '@/components/pilotage/Voix';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { JOURS_RELAIS_ACTIF } from '@/lib/indicateurs';
import { BUDGET_TOTAL_FCFA, CIBLE_PARENTS } from '@/lib/pilote';
import { lienPilotage, lireParametres, preparerTableau } from '@/lib/tableau';
import { libelleLieu } from '@/lib/territoire';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.pilotage.titre, description: d.pilotage.sousTitre, robots: { index: false } };
}

export default async function PagePilotage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const c = await exigerPermission('pilotage', '/pilotage');
  if (!c) forbidden();
  const { d, f, locale } = await contexte();
  const dp = d.pilotage;
  const dc = d.compte;
  const p = lireParametres(sp);
  const tb = await preparerTableau(p, { espace: c.espace, portee: c.portee });
  const s = tb.synthese;
  const role = c.utilisateur.role;
  const exportHref = `/api/export${tb.commune ? `?commune=${encodeURIComponent(tb.commune)}` : ''}`;
  const racine = tb.lieu.departement ?? tb.lieu.region ?? dp.fil.tout;
  const etat = tb.recues.seances
    ? t(dc.pilotage.etat, { n: f.n(tb.recues.seances), a: f.n(tb.etat.appareils), d: tb.etat.dernierPaquet ? f.dateHeure(tb.etat.dernierPaquet) : '—' })
    : null;

  if (tb.vide) {
    return (
      <div className="conteneur page">
        <header className="page__tete">
          <h1>{dp.titre}</h1>
          <p>{dp.sousTitre}</p>
        </header>
        <section className="carte vide apparait" aria-labelledby="vide">
          <span className="vide__icone"><Icone nom="graphe" /></span>
          <h2 id="vide">{dc.pilotage.videTitre}</h2>
          <p>{dc.pilotage.videTexte}</p>
          <ol>{dc.pilotage.videEtapes.map((e) => <li key={e}>{e}</li>)}</ol>
          {peut(role, 'appareils') ? <Link className="bouton bouton--plein" href="/appareils"><Icone nom="android" /> {dc.pilotage.videAppareils}</Link> : null}
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="conteneur">
        <div className="tete-page">
          <div>
            <ol className="fil" aria-label="Fil d’Ariane">
              <li>{dp.fil.cameroun}</li>
              {tb.lieu.region && tb.lieu.departement ? <li>{tb.lieu.region}</li> : null}
              <li>{tb.commune ? <a href={lienPilotage(p, { commune: undefined, groupe: undefined })}>{racine}</a> : <span aria-current="page">{racine}</span>}</li>
              {tb.commune ? (
                <li>{tb.groupe ? <a href={lienPilotage(p, { commune: tb.commune, groupe: undefined })}>{libelleLieu(tb.commune)}</a> : <span aria-current="page">{libelleLieu(tb.commune)}</span>}</li>
              ) : null}
              {tb.groupe ? <li><span aria-current="page">{tb.groupe.nom}</span></li> : null}
            </ol>
            <h1>{tb.groupe ? tb.groupe.nom : tb.commune ? libelleLieu(tb.commune) : dp.titre}</h1>
            <p>{dp.sousTitre}</p>
            <p className="etat-espace">
              <span>{t(dp.miseAJour, { d: f.date(tb.reference) })}</span>
              {c.espace.demonstration ? <span className="badge-demo">{dc.espace.demonstration}</span> : null}
              {etat ? <span>{etat}</span> : null}
            </p>
          </div>
          {peut(role, 'export') ? (
            <div className="tete-page__actions">
              <a className="bouton bouton--plein" href={exportHref} download>
                <Icone nom="export" /> {dp.exporter}
              </a>
              <small>{dp.exporterAide}</small>
            </div>
          ) : null}
        </div>

        <nav className="filtres" aria-label={dp.colonnes.commune}>
          <a href={lienPilotage(p, { commune: undefined, groupe: undefined })} aria-current={!tb.commune ? 'true' : undefined}>{dp.fil.tout}</a>
          {tb.communesDisponibles.map((c) => (
            <a key={c} href={lienPilotage(p, { commune: c, groupe: undefined })} aria-current={tb.commune === c && !tb.groupe ? 'true' : undefined}>
              {libelleLieu(c)}
            </a>
          ))}
        </nav>

        <section aria-label={dp.titre} className="grille-kpi">
          <Kpi libelle={dp.kpi.inscrits} valeur={f.n(s.parentsInscrits)} icone={<Icone nom="personnes" />}
            aide={tb.avecObjectifs && !tb.commune ? t(dp.kpi.inscritsAide, { c: f.n(CIBLE_PARENTS) }) : undefined}
            progression={tb.avecObjectifs && !tb.commune ? s.parentsInscrits / CIBLE_PARENTS : null} />
          <Kpi libelle={dp.kpi.atteints} valeur={f.n(s.parentsAtteints)} icone={<Icone nom="cible" />} ton="s3" delai={40}
            aide={t(dp.kpi.atteintsAide, { p: f.p(s.parentsInscrits ? s.parentsAtteints / s.parentsInscrits : null) })}
            progression={s.parentsInscrits ? s.parentsAtteints / s.parentsInscrits : null} />
          <Kpi libelle={dp.kpi.relais} valeur={`${f.n(s.relaisActifs)} / ${f.n(s.relaisFormes)}`} icone={<Icone nom="android" />} delai={80}
            aide={t(dp.kpi.relaisAide, { n: f.n(s.relaisFormes), j: JOURS_RELAIS_ACTIF })}
            progression={s.relaisFormes ? s.relaisActifs / s.relaisFormes : null} />
          <Kpi libelle={dp.kpi.seances} valeur={f.n(s.seancesTenues)} icone={<Icone nom="horloge" />} delai={120}
            aide={t(dp.kpi.seancesAide, { g: f.n(s.groupes), d: f.n(s.dureeMoyenne) })} />
          <Kpi libelle={dp.kpi.assiduite} valeur={f.p(s.tauxAssiduite)} icone={<Icone nom="coche" />} ton="s3" delai={160}
            aide={dp.kpi.assiduiteAide} progression={s.tauxAssiduite} />
          <Kpi libelle={dp.kpi.certificats} valeur={f.n(s.certificats)} icone={<Icone nom="etoile" />} ton="s2" delai={200}
            aide={t(dp.kpi.certificatsAide, { p: f.p(s.tauxCertification), b: f.n(tb.enBonneVoie) })} progression={s.tauxCertification} />
          <Kpi libelle={dp.kpi.fidelite} valeur={f.p(s.fideliteMoyenne)} icone={<Icone nom="livre" />} delai={240}
            aide={dp.kpi.fideliteAide} progression={s.fideliteMoyenne} />
          {role === 'admin' ? (
            <Kpi libelle={dp.kpi.cout} valeur={s.coutParAtteint ? `${f.n(s.coutParAtteint)} F` : '—'} icone={<Icone nom="graphe" />} ton="s4" delai={280}
            aide={s.coutParAtteint ? t(dp.kpi.coutAide, { b: f.n(BUDGET_TOTAL_FCFA), c: f.n(s.coutParCertificat) }) : dp.kpi.coutNd} />
          ) : null}
        </section>

        <Progression tb={tb} d={dp} f={f} />
        {!tb.groupe ? <Territoire tb={tb} d={dp} f={f} /> : null}
        <Equite tb={tb} d={dp} f={f} />
        <Qualite tb={tb} d={dp} f={f} />
        {!tb.groupe && peut(role, 'alertes') ? <Voix tb={tb} d={dp} f={f} locale={locale} /> : null}
        {!tb.groupe && peut(role, 'alertes') ? <Alertes tb={tb} d={dp} f={f} /> : null}

        <section className="section" aria-labelledby="methode">
          <div className="section__tete"><h2 id="methode">{dp.sections.methode}</h2></div>
          <dl className="definitions">
            {dp.methode.map(([terme, def]) => (
              <div key={terme}><dt>{terme}</dt><dd>{def}</dd></div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
