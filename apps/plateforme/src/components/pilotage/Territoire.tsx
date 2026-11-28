import { Cartogramme } from '@/components/Cartogramme';
import { lienPilotage } from '@/lib/tableau';
import { libelleLieu } from '@/lib/territoire';
import { libelleModule, type PropsSection } from './types';

export function Territoire({ tb, d, f }: PropsSection) {
  const valeurs = Object.fromEntries(
    tb.communes.map((c) => [
      c.cle,
      c.inscrits
        ? {
            valeur: c.atteints,
            texte: f.n(c.atteints),
            detail: `${f.n(c.atteints)} ${d.colonnes.atteints.toLowerCase()}, ${f.n(c.groupes)} ${d.colonnes.groupes.toLowerCase()}, ${d.colonnes.assiduite.toLowerCase()} ${f.p(c.assiduite)}`,
          }
        : undefined,
    ]),
  );
  const lignes = tb.commune ? tb.groupes : tb.communes.filter((c) => c.inscrits > 0);

  return (
    <section className="section" aria-labelledby="territoire">
      <div className="section__tete">
        <h2 id="territoire">{d.sections.territoire}</h2>
        <p>{d.sections.territoireAide}</p>
      </div>
      <div className="grille-2-1" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.5fr)' }}>
        <div className="panneau">
          <h3>Menoua</h3>
          <Cartogramme
            valeurs={valeurs}
            selection={tb.commune}
            lien={(c) => lienPilotage(tb.p, { commune: c, groupe: undefined })}
            libelleExtension={d.sections.extension}
            legende={d.sections.carteLegende}
          />
        </div>
        <div className="panneau">
          <h3>{tb.commune ? `${d.sections.groupes} — ${libelleLieu(tb.commune)}` : d.colonnes.commune}</h3>
          <div className="table-defile" style={{ maxHeight: 460 }}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{tb.commune ? d.colonnes.groupe : d.colonnes.commune}</th>
                  {tb.commune ? <th scope="col">{d.colonnes.module}</th> : <th scope="col" className="chiffre">{d.colonnes.groupes}</th>}
                  <th scope="col" className="chiffre">{d.colonnes.inscrits}</th>
                  <th scope="col" className="chiffre">{d.colonnes.assiduite}</th>
                  <th scope="col" className="chiffre">{d.colonnes.fidelite}</th>
                  <th scope="col" className="chiffre">{d.colonnes.certificats}</th>
                  {tb.commune ? <th scope="col">{d.colonnes.statut}</th> : null}
                </tr>
              </thead>
              <tbody>
                {lignes.map((l) => (
                  <tr key={l.cle}>
                    <th scope="row">
                      <a href={tb.commune ? lienPilotage(tb.p, { commune: tb.commune, groupe: l.cle }) : lienPilotage(tb.p, { commune: l.cle, groupe: undefined })}>
                        {tb.commune ? l.libelle : libelleLieu(l.libelle)}
                      </a>
                      {l.langue ? <span className="puce" style={{ marginLeft: 8 }}>{d.modalites[l.langue]}</span> : null}
                    </th>
                    {tb.commune ? <td>{l.dernierModule ? libelleModule(l.dernierModule) : '—'}</td> : <td className="chiffre">{f.n(l.groupes)}</td>}
                    <td className="chiffre">{f.n(l.inscrits)}</td>
                    <td className="chiffre">{f.p(l.assiduite)}</td>
                    <td className="chiffre">{f.p(l.fidelite)}</td>
                    <td className="chiffre">{f.n(l.certificats)}</td>
                    {tb.commune ? (
                      <td>
                        <span className={l.statut === 'interrompu' ? 'puce puce--alerte' : l.statut === 'termine' ? 'puce puce--ok' : 'puce'}>
                          {l.statut ? d.statuts[l.statut] : '—'}
                        </span>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
