import type { PageLegale as Page } from '@/lib/i18n/legal';
import { LIENS } from '@/lib/liens';

export function PageLegale({ page }: { page: Page }) {
  const remplir = (x: string) => {
    const [avant, apres] = x.split('{contact}');
    return apres === undefined ? x : <>{avant}<a href={`mailto:${LIENS.contact}`}>{LIENS.contact}</a>{apres}</>;
  };
  return (
    <article className="conteneur legal">
      <header className="page__tete" style={{ paddingBottom: 0 }}>
        <h1>{page.titre}</h1>
        <p><small>{page.maj}</small></p>
        <p>{page.intro}</p>
      </header>
      {page.sections.map((s) => (
        <section key={s.titre}>
          <h2>{s.titre}</h2>
          {s.paragraphes?.map((p) => <p key={p} style={{ marginTop: 8 }}>{remplir(p)}</p>)}
          {s.liste ? <ul style={{ marginTop: 8 }}>{s.liste.map((l) => <li key={l}>{remplir(l)}</li>)}</ul> : null}
        </section>
      ))}
    </article>
  );
}
