/** "Under the hood", for the jury: one picture of the architecture, the cost, the safeguards. */
import { FICHIER_CONSENTEMENT } from '../catalogue.js';
import { indexVoix } from '../donnees.js';
import { evenementsActifs } from '../evenements.js';
import { langueUi } from '../i18n.js';
import { urlAudio } from '../audio/lecteur.js';
import { TAILLE_ASR_MO, TAILLE_EMBEDDINGS_MO } from '../modeles/config.js';
import { PARAMETRES_FUSION } from '../recuperation/fusion.js';

type Txt = { fr: string; en: string };
const T = (x: Txt) => x[langueUi()];

function noeud(x: number, y: number, l: number, titre: string, sous: string, couleur: string, texte = '#fff'): string {
  return `<g><rect x="${x}" y="${y}" width="${l}" height="92" rx="18" fill="${couleur}"/>
    <text x="${x + l / 2}" y="${y + 38}" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="22" fill="${texte}">${titre}</text>
    <text x="${x + l / 2}" y="${y + 66}" text-anchor="middle" font-family="Noto Sans, sans-serif" font-size="17" fill="${texte}" opacity="0.92">${sous}</text></g>`;
}

const fleche = (x1: number, y1: number, x2: number, y2: number, couleur = '#1f3a5f') =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${couleur}" stroke-width="4" marker-end="url(#pointe-${couleur.slice(1)})" fill="none"/>`;

function schema(): string {
  const fr = langueUi() === 'fr';
  return `<svg class="schema" viewBox="0 0 1180 380" role="img" aria-label="${fr ? 'Architecture de TOKAM Voix' : 'TOKAM Voix architecture'}">
    <defs>${['1f3a5f', 'c2452d', '2e7d5b'].map((c) => `<marker id="pointe-${c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#${c}"/></marker>`).join('')}</defs>
    <path d="M1080 76 C1080 6 590 6 590 72" stroke="#2e7d5b" stroke-width="4" stroke-dasharray="8 6" fill="none" marker-end="url(#pointe-2e7d5b)"/>
    <text x="835" y="56" text-anchor="middle" font-family="Noto Sans, sans-serif" font-size="18" fill="#2e7d5b">${fr ? 'le fichier audio enregistré est rejoué tel quel' : 'the recorded audio file is played back as is'}</text>
    ${noeud(10, 80, 190, 'Parent', fr ? 'téléphone simple' : 'basic phone', '#f2a516', '#12233a')}
    ${noeud(250, 80, 190, fr ? 'Opérateur' : 'Operator', fr ? 'numéro court 8020' : 'short code 8020', '#4f5b69')}
    ${noeud(490, 80, 200, 'SVI TOKAM', fr ? 'touches + Whisper' : 'keys + Whisper', '#1f3a5f')}
    ${noeud(740, 80, 200, fr ? 'Récupération' : 'Retrieval', fr ? 'alerte → sens + mots' : 'alert → meaning + words', '#2a4c78')}
    ${noeud(990, 80, 180, fr ? 'Voix humaines' : 'Human voices', fr ? 'consenties, validées' : 'consented, approved', '#2e7d5b')}
    ${fleche(200, 126, 246, 126)}${fleche(440, 126, 486, 126)}${fleche(690, 126, 736, 126)}${fleche(940, 126, 986, 126)}
    ${fleche(800, 172, 660, 262, '#c2452d')}${fleche(880, 172, 980, 262, '#1f3a5f')}
    ${noeud(430, 266, 330, fr ? 'Travailleur social' : 'Social worker', fr ? 'alerte : un humain, tout de suite' : 'alert: a human, right away', '#c2452d')}
    ${noeud(820, 266, 340, fr ? 'Relais de la commune' : 'Commune relay', fr ? 'sous le seuil : « je ne sais pas »' : 'below threshold: “I don’t know”', '#e7e3db', '#12233a')}
  </svg>`;
}

export function rendreCapot(): void {
  const index = indexVoix();
  const voix = Object.keys(index.audio).length;
  const duree = Object.values(index.audio).reduce((s, a) => s + (a.dureeSecondes ?? 0), 0);
  const consentement = urlAudio(index.audio[FICHIER_CONSENTEMENT]);
  const zone = document.getElementById('contenu-capot');
  if (zone === null) return;
  zone.innerHTML = `
    <h3 style="font:800 22px var(--display);color:var(--indigo);margin:8px 0 0">${T({ fr: 'Un appel, de bout en bout', en: 'One call, end to end' })}</h3>
    <div style="overflow-x:auto">${schema()}</div>
    <div class="grille-capot">
      <div class="bloc-capot"><h4>${T({ fr: 'Ce que coûte un appel', en: 'What a call costs' })}</h4>
        <p class="chiffre">0 FCFA</p>
        <p>${T({ fr: 'de licence d’IA ou d’API payante : modèles ouverts exécutés sur l’appareil ou sur notre serveur. Aucune voix de synthèse.', en: 'in AI licences or paid APIs: open models run on the device or our server. No synthetic voice.' })}</p>
        <p>${T({ fr: 'Seul coût réel : la minute opérateur — numéro vert à négocier (Q2). Repli : note vocale WhatsApp et rappel par le relais.', en: 'The only real cost: operator minutes — toll-free number to negotiate (Q2). Fallback: WhatsApp voice note and relay call-back.' })}</p></div>
      <div class="bloc-capot"><h4>${T({ fr: 'Le corpus de cette démo', en: 'This demo’s corpus' })}</h4>
        <p class="chiffre">${voix}</p>
        <p>${T({ fr: `enregistrements humains (${Math.round(duree / 60)} min), français et yemba, par Jelf, locuteur natif. Pidgin et anglais : à enregistrer.`, en: `human recordings (${Math.round(duree / 60)} min), French and Yemba, by Jelf, native speaker. Pidgin and English: to be recorded.` })}</p>
        <p>${index.documents.length} ${T({ fr: 'textes indexés (fiches, guide, fiches parent des modules 1 à 8, formulations).', en: 'indexed texts (sheets, guide, parent sheets of modules 1-8, phrasings).' })}</p></div>
      <div class="bloc-capot"><h4>${T({ fr: 'Consentement d’abord', en: 'Consent first' })}</h4>
        <p>${T({ fr: 'Aucune voix n’entre au corpus sans accord enregistré, révocable à tout moment.', en: 'No voice enters the corpus without recorded, revocable consent.' })}</p>
        ${consentement !== null ? `<audio controls preload="none" src="${consentement}"></audio>` : `<p><b>${T({ fr: 'Consentement manquant', en: 'Consent missing' })}</b></p>`}</div>
      <div class="bloc-capot"><h4>${T({ fr: 'Trois garde-fous', en: 'Three safeguards' })}</h4><ul>
        <li>${T({ fr: 'Détection d’alerte avant toute recherche → un humain.', en: 'Alert detection before any search → a human.' })}</li>
        <li>${T({ fr: `Seuil de confiance ${Math.round(PARAMETRES_FUSION.seuil * 100)} % → sinon « je ne sais pas ».`, en: `Confidence threshold ${Math.round(PARAMETRES_FUSION.seuil * 100)} % → otherwise “I don’t know”.` })}</li>
        <li>${T({ fr: 'Calibrage sur 26 questions : aucune voix servie hors sujet (9 questions hors guide) ; 16 des 17 questions du guide retrouvées, la dernière refusée plutôt que devinée.', en: 'Calibration on 26 questions: no voice served off-topic (9 off-guide questions); 16 of 17 guide questions found, the last one refused rather than guessed.' })}</li></ul></div>
      <div class="bloc-capot"><h4>${T({ fr: 'Hors-ligne', en: 'Offline' })}</h4>
        <p>${T({ fr: `Après un premier chargement, tout fonctionne sans réseau : page, voix, modèle de sens (${TAILLE_EMBEDDINGS_MO} Mo) et reconnaissance vocale (${TAILLE_ASR_MO} Mo), servis par le déploiement lui-même.`, en: `After a first load everything works without network: page, voices, meaning model (${TAILLE_EMBEDDINGS_MO} MB) and speech recognition (${TAILLE_ASR_MO} MB), served by the deployment itself.` })}</p></div>
      <div class="bloc-capot"><h4>${T({ fr: 'Données', en: 'Data' })}</h4>
        <p>${evenementsActifs() ? T({ fr: 'Chaque appel envoie un événement anonyme à la plateforme de pilotage :', en: 'Each call sends an anonymous event to the monitoring platform:' }) : T({ fr: 'Plateforme non configurée : aucun envoi. Format prévu :', en: 'Platform not configured: nothing sent. Planned format:' })}</p>
        <p style="font-family:var(--mono);font-size:18px;word-break:break-word">{ langue, canal, theme, resultat, commune, le }</p>
        <p>${T({ fr: 'Ni numéro, ni voix, ni texte libre, ni donnée sur l’enfant.', en: 'No number, no voice, no free text, no child data.' })}</p></div>
    </div>`;
}
