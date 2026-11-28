/** Libelles francais (langue par defaut). Toute autre langue suit exactement cette forme. */
export const fr = {
  meta: {
    titre: 'TOKAM — Plateforme du programme de parentalité positive',
    description:
      'Espace cours aligné sur le guide MINPROFF/UNICEF et tableau de bord de pilotage du programme national de parentalité positive.',
  },
  commun: {
    plateforme: 'Plateforme',
    accueil: 'Accueil',
    cours: 'Espace cours',
    pilotage: 'Pilotage',
    voix: 'TOKAM Voix',
    appli: 'Application relais',
    langue: 'Langue',
    theme: 'Thème',
    clair: 'Clair',
    sombre: 'Sombre',
    auto: 'Auto',
    allerAuContenu: 'Aller au contenu',
    min: 'min',
    pages: 'pages',
    page: 'page',
    voirDonnees: 'Voir les données',
    source: 'Source',
    pied: 'TOKAM — « parle-lui ». Programme national de parentalité positive, MINPROFF avec l’appui de l’UNICEF Cameroun.',
    protection: 'Aucune donnée n’identifie un enfant. Les parents ne sont connus que par un hash de leur numéro.',
    nouvelOnglet: '(nouvel onglet)',
  },
  accueil: {
    surtitre: 'Programme national de parentalité positive · Menoua, Ouest',
    titre: 'Le guide du MINPROFF, porté jusqu’au village — et mesuré.',
    intro:
      'Une seule plateforme pour préparer les séances, suivre la progression des parents et rendre compte au ministère. Le relais anime hors ligne ; les données remontent quand le réseau passe.',
    portes: {
      cours: { titre: 'Espace cours', texte: 'Les modules du guide officiel, séquence par séquence, minutés, avec les voix humaines en yemba et en français.', action: 'Ouvrir les modules' },
      pilotage: { titre: 'Tableau de bord', texte: 'Parents atteints, assiduité, complétion par module, fidélité au guide, équité, alertes de protection.', action: 'Voir le pilotage' },
      voix: { titre: 'TOKAM Voix', texte: 'Le parent appelle depuis un téléphone à touches et entend une réponse enregistrée par une voix de sa communauté.', action: 'Essayer la démo vocale' },
      appli: { titre: 'Application relais', texte: 'L’app Android du relais, 100 % hors ligne, moins de 25 Mo. Espace cours des 13 sessions, déroulé minuté, présences, certificats, tableau de bord, synchronisation.', action: 'Télécharger l’APK' },
    },
    chiffres: 'Pilote simulé · données de démonstration',
    principe: 'L’IA ne génère jamais de parole en langue camerounaise : elle retrouve la bonne parole, enregistrée par un locuteur natif.',
  },
  demo: {
    bandeau: 'Données de démonstration — pilote simulé, Menoua (Ouest). Ce ne sont pas des résultats réels.',
    sourceLibelle: 'Données affichées',
    sources: { fusion: 'Démo + reçues', demo: 'Démo seule', recues: 'Reçues du terrain' },
    recuesVide: 'Aucune donnée reçue du terrain pour l’instant. Les paquets envoyés par l’application relais sur /api/sync apparaîtront ici.',
    recuesEtat: '{n} séance(s) reçue(s) de {a} appareil(s) · dernier paquet {d}',
    stockageMemoire: 'Stockage temporaire (mémoire du serveur) : les données reçues peuvent être perdues au redémarrage.',
    stockagePersistant: 'Stockage persistant ({m}).',
  },
} as const;

type Elargir<T> = T extends string ? string : { [K in keyof T]: Elargir<T[K]> };
export type DictionnaireBase = Elargir<typeof fr>;
