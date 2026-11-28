/** Line icons, 3 px stroke, rounded — in the spirit of docs/04 (iconography). */
const trace = (corps: string, vb = '0 0 24 24') =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${corps}</svg>`;

export const ICONES = {
  telephone: trace('<path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 7 7L16 14l5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>'),
  raccrocher: trace('<path d="M3 15c5-5 13-5 18 0l-2.5 2.5-3.5-1.5v-3a12 12 0 0 0-6 0v3L5.5 17.5z"/>'),
  question: trace('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/><path d="M9.8 9.5a2.3 2.3 0 0 1 4.4.8c0 1.6-2.2 2-2.2 3.4"/><path d="M12 16.5h.01"/>'),
  note: trace('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>'),
  micro: trace('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>'),
  stop: trace('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  lecture: trace('<path d="M7 4.5v15l12-7.5z"/>'),
  pause: trace('<path d="M8 5v14M16 5v14"/>'),
  coeur: trace('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  valide: trace('<path d="M20 6 9 17l-5-5"/>'),
  bouclier: trace('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
  alerte: trace('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>'),
  horloge: trace('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  livre: trace('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'),
  personne: trace('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  hl: trace('<path d="M3 12a9 9 0 0 1 15-6.7M21 12a9 9 0 0 1-15 6.7"/><path d="M18 2v4h-4M6 22v-4h4"/>'),
  nuage: trace('<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z"/>'),
  capot: trace('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  globe: trace('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  cadenas: trace('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  fleche: trace('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  menu: trace('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  envoyer: trace('<path d="M4 12 20 4l-6 16-3-7z"/>'),
} as const;

export type NomIcone = keyof typeof ICONES;

/** The TOKAM mark: two overlapping speech bubbles (parent indigo, child saffron). */
export function logo(couleurParent = '#FDFCFA'): string {
  return `<svg viewBox="0 0 128 104" aria-hidden="true" focusable="false">
    <path d="M23 6 H71 A17 17 0 0 1 88 23 V47 A17 17 0 0 1 71 64 H46 L26 84 L30 64 H23 A17 17 0 0 1 6 47 V23 A17 17 0 0 1 23 6 Z" fill="${couleurParent}"/>
    <path d="M79 44 H107 A15 15 0 0 1 122 59 V71 A15 15 0 0 1 107 86 H104 L104 99 L92 86 H79 A15 15 0 0 1 64 71 V59 A15 15 0 0 1 79 44 Z" fill="#F2A516" stroke="#1F3A5F" stroke-width="7" stroke-linejoin="round"/></svg>`;
}

export function poserIcones(racine: ParentNode = document): void {
  racine.querySelectorAll<HTMLElement>('[data-icone]').forEach((el) => {
    const nom = el.dataset['icone'] as NomIcone;
    if (ICONES[nom] !== undefined && el.querySelector('svg') === null) el.insertAdjacentHTML('afterbegin', ICONES[nom]);
  });
  racine.querySelectorAll<HTMLElement>('[data-logo]').forEach((el) => {
    if (el.querySelector('svg') === null) el.insertAdjacentHTML('afterbegin', logo(el.dataset['logo'] || '#FDFCFA'));
  });
}
