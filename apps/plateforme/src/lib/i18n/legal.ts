/** Textes des pages legales (francais, anglais). `{contact}` est remplace a l'affichage. */
export interface SectionLegale {
  titre: string;
  paragraphes?: string[];
  liste?: string[];
}
export interface PageLegale {
  titre: string;
  maj: string;
  intro: string;
  sections: SectionLegale[];
}

const MAJ_FR = 'Dernière mise à jour : 28 novembre 2026';
const MAJ_EN = 'Last updated: 28 November 2026';

export const MENTIONS: Record<'fr' | 'en', PageLegale> = {
  fr: {
    titre: 'Mentions légales',
    maj: MAJ_FR,
    intro: 'La plateforme TOKAM sert à la préparation des séances, au pilotage du programme national de parentalité positive et à la gestion des appareils des relais.',
    sections: [
      { titre: 'Éditeur', paragraphes: ['Plateforme éditée par Jelf NGUIMDO KENFACK, fondateur et développeur de TOKAM, Dschang (Menoua, région de l’Ouest), Cameroun. Directeur de la publication : Jelf NGUIMDO KENFACK.', 'Contact : {contact}'] },
      { titre: 'Hébergement', paragraphes: ['Application : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com (région de calcul : Paris, cdg1).', 'Base de données : Neon Inc. (PostgreSQL), région Europe.'] },
      { titre: 'Propriété intellectuelle', paragraphes: ['Le code source de TOKAM est publié sous licence MIT.', 'Les contenus pédagogiques proviennent du Guide du programme de parentalité positive — guide du facilitateur (MINPROFF, avec l’appui de l’UNICEF, avril 2022). Ils restent la propriété de leurs auteurs.', 'Les enregistrements audio sont faits par des locuteurs natifs, avec leur consentement enregistré ; le corpus appartient au programme national.', 'Les logos de l’UNICEF et du MINPROFF sont la propriété de leurs titulaires ; ils désignent uniquement les organisateurs du Concours d’innovation « Parentalité positive » 2026 et n’indiquent ni partenariat, ni financement, ni approbation.'] },
      { titre: 'Polices', paragraphes: ['Archivo et Noto Sans, sous licence SIL Open Font License 1.1.'] },
    ],
  },
  en: {
    titre: 'Legal notice',
    maj: MAJ_EN,
    intro: 'The TOKAM platform supports session preparation, monitoring of the national positive parenting programme and management of facilitators’ devices.',
    sections: [
      { titre: 'Publisher', paragraphes: ['Platform published by Jelf NGUIMDO KENFACK, founder and developer of TOKAM, Dschang (Menoua, West region), Cameroon. Publication director: Jelf NGUIMDO KENFACK.', 'Contact: {contact}'] },
      { titre: 'Hosting', paragraphes: ['Application: Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, United States — vercel.com (compute region: Paris, cdg1).', 'Database: Neon Inc. (PostgreSQL), Europe region.'] },
      { titre: 'Intellectual property', paragraphes: ['TOKAM’s source code is published under the MIT licence.', 'Educational content comes from the Positive Parenting Programme Guide — Facilitator’s Guide (MINPROFF, with UNICEF support, April 2022). It remains the property of its authors.', 'Audio recordings are made by native speakers, with their recorded consent; the corpus belongs to the national programme.', 'The UNICEF and MINPROFF logos belong to their owners; they only identify the organisers of the 2026 “Positive Parenting” Innovation Challenge and imply no partnership, funding or endorsement.'] },
      { titre: 'Fonts', paragraphes: ['Archivo and Noto Sans, under the SIL Open Font License 1.1.'] },
    ],
  },
};

export const CONFIDENTIALITE: Record<'fr' | 'en', PageLegale> = {
  fr: {
    titre: 'Politique de confidentialité',
    maj: MAJ_FR,
    intro: 'TOKAM est conçu pour collecter le strict minimum. Aucune donnée n’identifie un enfant, et les parents ne sont jamais connus par leur nom.',
    sections: [
      { titre: 'Données des parents', liste: ['Numéro de téléphone haché (empreinte SHA-256 salée, calculée sur le téléphone du relais) : le numéro en clair n’est jamais transmis ni stocké sur la plateforme.', 'Commune, tranche d’âge de l’enfant (0–2, 3–5, 6–11, 12–17 ans), langue, rôle (mère, père…), sexe et handicap déclarés si la personne le souhaite.', 'Présences aux séances et certificat de fin de cycle.', 'Jamais : nom, photo, date de naissance ou âge précis d’un enfant. Les champs non prévus sont ignorés par le serveur.'] },
      { titre: 'Données des comptes (relais, superviseurs, administrateurs)', liste: ['Nom et fonction, e-mail, rôle et périmètre (région, commune) ; téléphone facultatif, conservé uniquement sous forme d’empreinte pour la connexion.', 'Mot de passe conservé sous forme d’empreinte scrypt : personne, pas même l’administrateur, ne peut le lire.', 'Journal d’audit : connexions, exports, gestion des comptes et des appareils. Aucune adresse IP n’y est conservée en clair.'] },
      { titre: 'Alertes de protection', paragraphes: ['Une alerte (danger immédiat, préoccupation) est routée vers une personne réelle (centre social, santé, police). La plateforme n’en garde que le niveau, la commune, le destinataire, le statut et le délai de prise en charge ; les effectifs inférieurs à 3 sont masqués dans les tableaux.'] },
      { titre: 'Finalités et accès', liste: ['Animer les séances du guide et suivre la progression des groupes.', 'Rendre compte au MINPROFF par des indicateurs agrégés ; l’export est anonymisé et agrégé, sans aucune ligne par parent.', 'Chaque compte ne voit que son périmètre : national, région, commune ou ses propres groupes.'] },
      { titre: 'Conservation', paragraphes: ['Les données de séance sont conservées 24 mois, puis supprimées. Les sessions de connexion expirent après 7 jours d’inactivité (30 jours au plus).', 'Sur les téléphones partagés, aucune session parent n’est conservée : les données locales sont purgées à la déconnexion du relais, après envoi.'] },
      { titre: 'Vos droits', paragraphes: ['Toute personne peut demander l’accès à ses données ou leur suppression, auprès de son relais ou à l’adresse {contact}. Le parent est retrouvé à partir de l’empreinte de son numéro ; la suppression est effectuée sous 30 jours.'] },
      { titre: 'Cookies', paragraphes: ['Uniquement des cookies techniques : session de connexion (HttpOnly, sécurisé), espace, langue et thème choisis. Aucun cookie publicitaire ni outil de mesure d’audience tiers.'] },
      { titre: 'Sous-traitants', paragraphes: ['Vercel (hébergement de l’application) et Neon (base PostgreSQL). Aucun service payant d’IA vocale : aucune voix n’est synthétisée.'] },
    ],
  },
  en: {
    titre: 'Privacy policy',
    maj: MAJ_EN,
    intro: 'TOKAM is designed to collect the bare minimum. No data identifies a child, and parents are never known by name.',
    sections: [
      { titre: 'Parents’ data', liste: ['Hashed phone number (salted SHA-256, computed on the facilitator’s phone): the plain number is never sent to or stored by the platform.', 'Municipality, child’s age band (0–2, 3–5, 6–11, 12–17), language, role (mother, father…), sex and disability if the person wishes to declare them.', 'Session attendance and end-of-cycle certificate.', 'Never: a child’s name, photo, date of birth or exact age. Fields outside the contract are ignored by the server.'] },
      { titre: 'Account data (facilitators, supervisors, administrators)', liste: ['Name and position, email, role and area (region, municipality); optional phone, kept only as a hash for sign-in.', 'Password kept as a scrypt hash: nobody, not even the administrator, can read it.', 'Audit log: sign-ins, exports, account and device management. No IP address is kept in clear.'] },
      { titre: 'Protection alerts', paragraphes: ['An alert (immediate danger, concern) is routed to a real person (social centre, health, police). The platform only keeps its level, municipality, recipient, status and response time; counts below 3 are masked in tables.'] },
      { titre: 'Purposes and access', liste: ['Run the guide’s sessions and follow groups’ progress.', 'Report to MINPROFF through aggregated indicators; exports are anonymised and aggregated, with no row per parent.', 'Each account only sees its own area: national, region, municipality or its own groups.'] },
      { titre: 'Retention', paragraphes: ['Session data is kept for 24 months, then deleted. Sign-in sessions expire after 7 days of inactivity (30 days at most).', 'On shared phones, no parent session is kept: local data is purged when the facilitator signs out, after sending.'] },
      { titre: 'Your rights', paragraphes: ['Anyone may request access to or deletion of their data, through their facilitator or at {contact}. Parents are found from the hash of their number; deletion is carried out within 30 days.'] },
      { titre: 'Cookies', paragraphes: ['Technical cookies only: sign-in session (HttpOnly, secure), chosen workspace, language and theme. No advertising cookies or third-party analytics.'] },
      { titre: 'Processors', paragraphes: ['Vercel (application hosting) and Neon (PostgreSQL database). No paid voice AI service: no voice is ever synthesised.'] },
    ],
  },
};
