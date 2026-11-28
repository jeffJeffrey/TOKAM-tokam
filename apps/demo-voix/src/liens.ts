/**
 * Public URLs of the TOKAM services, set at build time from the environment
 * (outils/construire.mjs fills the `tokam:*` meta tags). Nothing is hard-coded:
 * an unset URL is an empty string and its link is simply not shown.
 */
export interface Liens {
  voix: string;
  plateforme: string;
  vitrine: string;
  source: string;
}

function meta(nom: string): string {
  const valeur = document.querySelector<HTMLMetaElement>(`meta[name="tokam:${nom}"]`)?.content ?? '';
  return /^https?:\/\//.test(valeur) ? valeur.replace(/\/$/, '') : '';
}

export function liens(): Liens {
  return { voix: meta('voix'), plateforme: meta('plateforme'), vitrine: meta('vitrine'), source: meta('source') };
}
