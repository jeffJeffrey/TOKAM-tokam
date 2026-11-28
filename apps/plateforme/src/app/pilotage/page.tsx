import type { Metadata } from 'next';
import { Icone } from '@/components/Icone';
import { Kpi } from '@/components/graphes';
import { Alertes } from '@/components/pilotage/Alertes';
import { BandeauDemo } from '@/components/pilotage/BandeauDemo';
import { Equite } from '@/components/pilotage/Equite';
import { Progression } from '@/components/pilotage/Progression';
import { Qualite } from '@/components/pilotage/Qualite';
import { Territoire } from '@/components/pilotage/Territoire';
import { Voix } from '@/components/pilotage/Voix';
import { t } from '@/lib/i18n';
import { contexte } from '@/lib/i18n/serveur';
import { JOURS_RELAIS_ACTIF } from '@/lib/indicateurs';
import { BUDGET_TOTAL_FCFA, CIBLE_PARENTS, semaineDuPilote } from '@/lib/pilote';
import { lienPilotage, lireParametres, preparerTableau } from '@/lib/tableau';
import { libelleLieu } from '@/lib/territoire';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await contexte();
  return { title: d.pilotage.titre, description: d.pilotage.sousTitre };
}

export default async function PagePilotage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { d, f, locale } = await contexte();
  const dp = d.pilotage;
  const p = lireParametres(await searchParams);
  const tb = await preparerTableau(p);
  const s = tb.synthese;
  const ext = p.source === 'fusion' ? '' : `?source=${p.source}`;
  const exportHref = `/api/export${ext}${tb.commune ? `${ext ? '&' : '?'}commune=${encodeURIComponent(tb.commune)}` : ''}`;

  return (
    <>
      <BandeauDemo tb={tb} d={d} f={f} />
      <div className="conteneur">
        <div className="tete-page">
          <div>
            <ol className="fil" aria-label="Fil d’Ariane">
              <li>{dp.fil.cameroun}</li>
              <li>Ouest</li>
              <li>{tb.commune ? <a href={lienPilotage(p, { commune: undefined, groupe: undefined })}>Menoua</a> : <span aria-current="page">Menoua</span>}</li>
              {tb.commune ? (
                <li>{tb.groupe ? <a href={lienPilotage(p, { commune: tb.commune, groupe: undefined })}>{libelleLieu(tb.commune)}</a> : <span aria-current="page">{libelleLieu(tb.commune)}</span>}</li>
              ) : null}
              {tb.groupe ? <li><span aria-current="page">{tb.groupe.nom}</span></li> : null}
            </ol>
            <h1>{tb.groupe ? tb.groupe.nom : tb.commune ? libelleLieu(tb.commune) : dp.titre}</h1>
            <p>{dp.sousTitre}</p>
            <p className="maj">{t(dp.miseAJour, { d: f.date(tb.reference), s: Math.max(1, semaineDuPilote(tb.reference)) })}</p>
          </div>
          <div className="tete-page__actions">
            <a className="bouton bouton--plein" href={exportHref} download>
              <Icone nom="export" /> {dp.exporter}
            </a>
            <small>{dp.exporterAide}</small>
          </div>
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
            aide={t(dp.kpi.inscritsAide, { c: f.n(tb.commune ? null : CIBLE_PARENTS) })}
            progression={tb.commune ? null : s.parentsInscrits / CIBLE_PARENTS} />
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
          <Kpi libelle={dp.kpi.cout} valeur={s.coutParAtteint ? `${f.n(s.coutParAtteint)} F` : '—'} icone={<Icone nom="graphe" />} ton="s4" delai={280}
            aide={s.coutParAtteint ? t(dp.kpi.coutAide, { b: f.n(BUDGET_TOTAL_FCFA), c: f.n(s.coutParCertificat) }) : dp.kpi.coutNd} />
        </section>

        <Progression tb={tb} d={dp} f={f} />
        {!tb.groupe ? <Territoire tb={tb} d={dp} f={f} /> : null}
        <Equite tb={tb} d={dp} f={f} />
        <Qualite tb={tb} d={dp} f={f} />
        {!tb.groupe ? <Voix tb={tb} d={dp} f={f} locale={locale} /> : null}
        {!tb.groupe ? <Alertes tb={tb} d={dp} f={f} /> : null}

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
