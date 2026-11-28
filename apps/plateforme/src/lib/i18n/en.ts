import type { DictionnaireBase } from './fr';

export const en: DictionnaireBase = {
  meta: {
    titre: 'TOKAM — Positive parenting programme platform',
    description:
      'Course space aligned with the MINPROFF/UNICEF guide and monitoring dashboard for the national positive parenting programme.',
  },
  commun: {
    plateforme: 'Platform',
    accueil: 'Home',
    cours: 'Course space',
    pilotage: 'Monitoring',
    voix: 'TOKAM Voice',
    appli: 'Facilitator app',
    langue: 'Language',
    theme: 'Theme',
    clair: 'Light',
    sombre: 'Dark',
    auto: 'Auto',
    allerAuContenu: 'Skip to content',
    min: 'min',
    pages: 'pages',
    page: 'page',
    voirDonnees: 'Show data',
    source: 'Source',
    pied: 'TOKAM — “talk to him/her”. National positive parenting programme, MINPROFF with support from UNICEF Cameroon.',
    protection: 'No data identifies a child. Parents are only known by a hash of their phone number.',
    nouvelOnglet: '(new tab)',
  },
  accueil: {
    surtitre: 'National positive parenting programme · Menoua, West region',
    titre: 'The MINPROFF guide, carried to the village — and measured.',
    intro:
      'One platform to prepare sessions, follow parents’ progress and report to the ministry. Facilitators run sessions offline; data flows up whenever the network is there.',
    portes: {
      cours: { titre: 'Course space', texte: 'The official guide modules, sequence by sequence, timed, with human voices in Yemba and French.', action: 'Open the modules' },
      pilotage: { titre: 'Dashboard', texte: 'Parents reached, attendance, completion per module, fidelity to the guide, equity, child-protection alerts.', action: 'Open monitoring' },
      voix: { titre: 'TOKAM Voice', texte: 'Parents call from a basic phone and hear an answer recorded by a voice from their own community.', action: 'Try the voice demo' },
      appli: { titre: 'Facilitator app', texte: 'The facilitator’s Android app, 100% offline, under 25 MB. All 13 sessions, timed run-through, attendance, certificates, dashboard, sync.', action: 'Download the APK' },
    },
    chiffres: 'Simulated pilot · demonstration data',
    principe: 'AI never generates speech in a Cameroonian language: it retrieves the right words, recorded by a native speaker.',
  },
  demo: {
    bandeau: 'Demonstration data — simulated pilot, Menoua (West). These are not real results.',
    sourceLibelle: 'Data shown',
    sources: { fusion: 'Demo + received', demo: 'Demo only', recues: 'Received from the field' },
    recuesVide: 'No field data received yet. Packets sent by the facilitator app to /api/sync will appear here.',
    recuesEtat: '{n} session(s) received from {a} device(s) · last packet {d}',
    stockageMemoire: 'Temporary storage (server memory): received data may be lost on restart.',
    stockagePersistant: 'Persistent storage ({m}).',
  },
};
