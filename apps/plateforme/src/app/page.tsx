import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { Icone, type NomIcone } from '@/components/Icone';
import { Logo } from '@/components/Logo';
import { catalogue } from '@/lib/cours';
import { demo } from '@/lib/demo/generateur';
import { contexte } from '@/lib/i18n/serveur';
import { synthese } from '@/lib/indicateurs';
import { LIENS } from '@/lib/liens';

export const dynamic = 'force-dynamic';

export default async function Accueil() {
  const { d, f } = await contexte();
  const a = d.accueil;
  const s = synthese(demo());
  const modules = catalogue();
  const integres = modules.filter((m) => m.module).length;

  const portes: { cle: keyof typeof a.portes; href: string; icone: NomIcone; externe?: boolean; chiffre: string; teinte: string }[] = [
    { cle: 'cours', href: '/cours', icone: 'livre', chiffre: `${integres} / ${modules.length} modules`, teinte: 'var(--s1)' },
    { cle: 'pilotage', href: '/pilotage', icone: 'graphe', chiffre: `${f.n(s.parentsAtteints)} parents · ${d.accueil.chiffres}`, teinte: 'var(--s3)' },
    { cle: 'voix', href: LIENS.voix, icone: 'telephone', externe: true, chiffre: 'Yemba · Français', teinte: 'var(--s2)' },
    { cle: 'appli', href: LIENS.apk, icone: 'android', chiffre: 'Android 7+ · APK 24 Mo', teinte: 'var(--s4)' },
  ];

  return (
    <div className="accueil">
      <section className="accueil__hero conteneur">
        <div className="accueil__texte apparait">
          <p className="surtitre">{a.surtitre}</p>
          <h1>{a.titre}</h1>
          <p className="accueil__intro">{a.intro}</p>
        </div>
        <div className="accueil__logo apparait" style={{ animationDelay: '120ms' }} aria-hidden="true">
          <Logo titre={null} />
        </div>
      </section>

      <section className="conteneur" aria-label={d.commun.plateforme}>
        <ul className="portes">
          {portes.map((p, i) => {
            const porte = a.portes[p.cle];
            return (
              <li key={p.cle} className="apparait" style={{ animationDelay: `${160 + i * 70}ms` }}>
                {p.externe || p.href.startsWith('http') ? (
                  <a className="porte" href={p.href} style={{ '--teinte': p.teinte } as CSSProperties} {...(p.externe ? { target: '_blank', rel: 'noopener' } : {})}>
                    <ContenuPorte icone={p.icone} titre={porte.titre} texte={porte.texte} action={porte.action} chiffre={p.chiffre}
                      fin={p.externe ? <><Icone nom="externe" taille={18} /><span className="sr-only">{d.commun.nouvelOnglet}</span></> : <Icone nom="telecharger" taille={18} />} />
                  </a>
                ) : (
                  <Link className="porte" href={p.href} style={{ '--teinte': p.teinte } as CSSProperties}>
                    <ContenuPorte icone={p.icone} titre={porte.titre} texte={porte.texte} action={porte.action} chiffre={p.chiffre} fin={<Icone nom="fleche" taille={18} />} />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <blockquote className="principe">
          <Logo titre={null} className="principe__logo" />
          <p>{a.principe}</p>
        </blockquote>
      </section>
    </div>
  );
}

function ContenuPorte({ icone, titre, texte, action, chiffre, fin }: { icone: NomIcone; titre: string; texte: string; action: string; chiffre: string; fin: ReactNode }) {
  return (
    <>
      <span className="porte__icone"><Icone nom={icone} taille={28} /></span>
      <span className="porte__chiffre chiffre">{chiffre}</span>
      <h2 className="porte__titre">{titre}</h2>
      <p className="porte__texte">{texte}</p>
      <span className="porte__action">{action} {fin}</span>
    </>
  );
}
