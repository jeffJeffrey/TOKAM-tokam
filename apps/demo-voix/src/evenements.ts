/**
 * Anonymous, aggregated usage events sent to the monitoring platform
 * (`POST /api/voix/evenements`, contract in CONTRAT-SYNC.md).
 *
 * No phone number, no free text, no voice: only language, channel, theme,
 * outcome, commune and time. When no platform URL is configured the feature is
 * off and nothing leaves the page. Offline, events wait in a small queue.
 */
import type { Langue } from './catalogue.js';

export interface EvenementVoix {
  langue: Langue;
  canal: 'svi' | 'note_vocale' | 'web';
  theme: string | null;
  resultat: 'reponse' | 'je_ne_sais_pas' | 'alerte';
  commune: string | null;
  le: string;
}

let urlEvenements: string | null = null;
const CLE_FILE = 'tokam-voix-evenements';

export async function configurerEvenements(): Promise<boolean> {
  try {
    const r = await fetch('config.json', { cache: 'no-store' });
    const config = (await r.json()) as { evenementsUrl?: string | null };
    urlEvenements = typeof config.evenementsUrl === 'string' && config.evenementsUrl.length > 0 ? config.evenementsUrl : null;
  } catch {
    urlEvenements = null;
  }
  if (urlEvenements !== null) window.addEventListener('online', () => void vider());
  return urlEvenements !== null;
}

export function evenementsActifs(): boolean {
  return urlEvenements !== null;
}

function lireFile(): EvenementVoix[] {
  try {
    return JSON.parse(localStorage.getItem(CLE_FILE) ?? '[]') as EvenementVoix[];
  } catch {
    return [];
  }
}

function ecrireFile(file: EvenementVoix[]): void {
  try {
    localStorage.setItem(CLE_FILE, JSON.stringify(file.slice(-200)));
  } catch {
    /* storage unavailable: the event is simply dropped */
  }
}

async function envoyer(evenement: EvenementVoix): Promise<boolean> {
  if (urlEvenements === null) return false;
  try {
    const r = await fetch(urlEvenements, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(evenement),
      keepalive: true,
    });
    return r.ok;
  } catch {
    return false;
  }
}

async function vider(): Promise<void> {
  const file = lireFile();
  if (file.length === 0) return;
  const restants: EvenementVoix[] = [];
  for (const e of file) if (!(await envoyer(e))) restants.push(e);
  ecrireFile(restants);
}

export function journaliser(evenement: Omit<EvenementVoix, 'le'>): void {
  if (urlEvenements === null) return;
  const complet: EvenementVoix = { ...evenement, le: new Date().toISOString() };
  void envoyer(complet).then((ok) => {
    if (!ok) ecrireFile([...lireFile(), complet]);
  });
}
