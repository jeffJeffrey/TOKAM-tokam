/**
 * Product pages: "How it works" (for institutional partners) and
 * "Privacy & legal notice". Bilingual, rendered from live index figures.
 */
import { FICHIER_CONSENTEMENT } from '../catalogue.js';
import { etatDuCorpus, indexVoix, NOMS_LANGUES } from '../donnees.js';
import { evenementsActifs } from '../evenements.js';
import { langueUi } from '../i18n.js';
import { urlAudio } from '../audio/lecteur.js';
import { TAILLE_ASR_MO, TAILLE_EMBEDDINGS_MO } from '../modeles/config.js';
import { PARAMETRES_FUSION } from '../recuperation/fusion.js';
import { liens } from '../liens.js';
import { ICONES } from './icones.js';

type Txt = { fr: string; en: string };
const T = (x: Txt) => x[langueUi()];

function noeud(x: number, y: number, l: number, titre: string, sous: string, couleur: string, texte = '#fff'): string {
  return `<g class="noeud"><rect x="${x}" y="${y}" width="${l}" height="92" rx="18" fill="${couleur}"/>
    <text x="${x + l / 2}" y="${y + 38}" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="22" fill="${texte}">${titre}</text>
    <text x="${x + l / 2}" y="${y + 66}" text-anchor="middle" font-family="Noto Sans, sans-serif" font-size="17" fill="${texte}" opacity="0.92">${sous}</text></g>`;
}

const fleche = (x1: number, y1: number, x2: number, y2: number, couleur = '#1f3a5f') =>
  `<path class="fleche" d="M${x1} ${y1} L${x2} ${y2}" stroke="${couleur}" stroke-width="4" marker-end="url(#pointe-${couleur.slice(1)})" fill="none"/>`;

function schema(): string {
  const fr = langueUi() === 'fr';
  return `<svg class="schema" viewBox="0 0 1180 380" role="img" aria-label="${fr ? 'Parcours d’un appel TOKAM' : 'Path of a TOKAM call'}">
    <defs>${['1f3a5f', 'c2452d', '2e7d5b'].map((c) => `<marker id="pointe-${c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#${c}"/></marker>`).join('')}</defs>
    <path d="M1080 76 C1080 6 590 6 590 72" stroke="#2e7d5b" stroke-width="4" stroke-dasharray="8 6" fill="none" marker-end="url(#pointe-2e7d5b)"/>
    <text x="835" y="56" text-anchor="middle" font-family="Noto Sans, sans-serif" font-size="18" fill="#2e7d5b">${fr ? 'le fichier audio enregistré est rejoué tel quel' : 'the recorded audio file is played back as is'}</text>
    ${noeud(10, 80, 190, 'Parent', fr ? 'téléphone simple' : 'basic phone', '#f2a516', '#12233a')}
    ${noeud(250, 80, 190, fr ? 'Opérateur' : 'Operator', fr ? 'numéro court' : 'short number', '#4f5b69')}
    ${noeud(490, 80, 200, fr ? 'Serveur vocal' : 'Voice server', fr ? 'touches + parole' : 'keys + speech', '#1f3a5f')}
    ${noeud(740, 80, 200, fr ? 'Recherche' : 'Retrieval', fr ? 'alerte → sens + mots' : 'alert → meaning + words', '#2a4c78')}
    ${noeud(990, 80, 180, fr ? 'Voix humaines' : 'Human voices', fr ? 'consenties, validées' : 'consented, approved', '#2e7d5b')}
    ${fleche(200, 126, 246, 126)}${fleche(440, 126, 486, 126)}${fleche(690, 126, 736, 126)}${fleche(940, 126, 986, 126)}
    ${fleche(800, 172, 660, 262, '#c2452d')}${fleche(880, 172, 980, 262, '#1f3a5f')}
    ${noeud(430, 266, 330, fr ? 'Travailleur social' : 'Social worker', fr ? 'alerte : une personne, tout de suite' : 'alert: a person, right away', '#c2452d')}
    ${noeud(820, 266, 340, fr ? 'Relais de la commune' : 'Commune relay', fr ? 'sous le seuil : « je ne sais pas »' : 'below threshold: “I don’t know”', '#e7e3db', '#12233a')}
  </svg>`;
}

const bloc = (icone: string, titre: string, corps: string, classe = '') =>
  `<section class="bloc-page ${classe}"><h3><span class="pastille-icone">${icone}</span>${titre}</h3>${corps}</section>`;

export function rendreComment(): void {
  const zone = document.getElementById('contenu-comment');
  if (zone === null) return;
  const index = indexVoix();
  const voix = Object.keys(index.audio).length;
  const duree = Object.values(index.audio).reduce((s, a) => s + (a.dureeSecondes ?? 0), 0);
  const consentement = urlAudio(index.audio[FICHIER_CONSENTEMENT]);
  const { langues } = etatDuCorpus();
  const seuil = Math.round(PARAMETRES_FUSION.seuil * 100);
  const l = langueUi();

  zone.innerHTML = `
    <header class="page-entete">
      <p class="surtitre">${T({ fr: 'Pour les partenaires du programme', en: 'For programme partners' })}</p>
      <h2>${T({ fr: 'Comment fonctionne TOKAM Voix', en: 'How TOKAM Voix works' })}</h2>
      <p class="chapo">${T({
        fr: 'TOKAM Voix met le guide du programme national de parentalité positive à la portée de chaque parent, sur le plus simple des téléphones et dans sa langue. Son principe est non négociable : la machine ne parle jamais. Elle retrouve la bonne parole, enregistrée par un locuteur natif et validée, ou passe la main à une personne.',
        en: 'TOKAM Voix brings the national positive parenting programme guide within reach of every parent, on the simplest phone and in their own language. Its principle is non-negotiable: the machine never speaks. It finds the right words, recorded by a native speaker and approved, or hands over to a person.',
      })}</p>
    </header>

    <section class="bloc-page large">
      <h3>${T({ fr: 'Un appel, de bout en bout', en: 'One call, end to end' })}</h3>
      <div class="defilement-schema">${schema()}</div>
    </section>

    <div class="grille-page">
      ${bloc(ICONES.telephone, T({ fr: 'Trois canaux, un seul moteur', en: 'Three channels, one engine' }), `<ul>
        <li>${T({ fr: '<b>La ligne téléphonique</b> : menu aux touches, accessible depuis tout téléphone, sans internet.', en: '<b>The phone line</b>: keypad menu, reachable from any phone, no internet needed.' })}</li>
        <li>${T({ fr: '<b>Le navigateur</b> : le même parcours sur le web, pour les parents connectés et les relais.', en: '<b>The browser</b>: the same journey on the web, for connected parents and relays.' })}</li>
        <li>${T({ fr: '<b>La note vocale</b> : le parent enregistre sa question, il reçoit la note vocale humaine qui répond.', en: '<b>The voice note</b>: the parent records a question and receives the human voice note that answers.' })}</li></ul>`)}
      ${bloc(ICONES.bouclier, T({ fr: 'Aucune parole générée', en: 'No generated speech' }), `
        <p>${T({ fr: 'Chaque réponse servie est un fichier audio enregistré par une personne. Le modèle de langue ne sert qu’à comprendre la question et à choisir le bon enregistrement : c’est de la recherche, jamais de la génération.', en: 'Every answer served is an audio file recorded by a person. The language model only understands the question and picks the right recording: retrieval, never generation.' })}</p>
        <p>${T({ fr: `Sous un seuil de confiance de ${seuil} %, TOKAM répond « je ne sais pas » et transmet la demande au relais de la commune.`, en: `Below a ${seuil} % confidence threshold, TOKAM answers “I don’t know” and passes the request to the commune relay.` })}</p>`)}
      ${bloc(ICONES.personne, T({ fr: 'Protection de l’enfance', en: 'Child protection' }), `
        <p>${T({ fr: 'Avant toute recherche, chaque question passe par un détecteur d’alerte (violence grave, danger immédiat), en français, en pidgin et en anglais.', en: 'Before any search, every question goes through an alert detector (serious violence, immediate danger), in French, Pidgin and English.' })}</p>
        <p>${T({ fr: 'Une alerte n’obtient jamais de réponse automatique : elle est routée vers un travailleur social. Sur la ligne, la touche 9 y mène à tout moment.', en: 'An alert never gets an automated answer: it is routed to a social worker. On the line, key 9 leads there at any time.' })}</p>`, 'alerte')}
      ${bloc(ICONES.valide, T({ fr: 'Fiabilité mesurée', en: 'Measured reliability' }), `
        <p>${T({ fr: 'Calibrage sur 26 questions de parents : aucune voix servie hors sujet sur les 9 questions hors du guide ; 16 des 17 questions du guide retrouvées, la dernière refusée plutôt que devinée.', en: 'Calibrated on 26 parent questions: no voice served off-topic on the 9 off-guide questions; 16 of 17 guide questions found, the last one refused rather than guessed.' })}</p>
        <p>${T({ fr: 'Chaque réponse affiche son « pourquoi » : texte retenu, source dans le guide, niveau de confiance.', en: 'Every answer shows its “why”: matched text, source in the guide, confidence level.' })}</p>`)}
      ${bloc(ICONES.globe, T({ fr: 'Ce que coûte un appel', en: 'What a call costs' }), `
        <p class="chiffre">0 FCFA</p>
        <p>${T({ fr: 'de licence d’intelligence artificielle ou d’API vocale : des modèles ouverts tournent sur l’appareil ou sur notre serveur. Aucune voix de synthèse à payer.', en: 'in AI licences or voice APIs: open models run on the device or on our server. No synthetic voice to pay for.' })}</p>
        <p>${T({ fr: 'Seul coût réel : la minute opérateur. Le numéro court est en cours d’attribution ; en attendant, la note vocale et le rappel par le relais prennent le relais.', en: 'The only real cost: operator minutes. The short number is being assigned; meanwhile, voice notes and relay call-backs carry the service.' })}</p>`)}
      ${bloc(ICONES.hl, T({ fr: 'Pensé pour le terrain', en: 'Built for the field' }), `
        <p>${T({ fr: `Après un premier chargement, le service web fonctionne sans réseau : page, voix, compréhension du sens (${TAILLE_EMBEDDINGS_MO} Mo) et reconnaissance de la parole (${TAILLE_ASR_MO} Mo), sur l’appareil.`, en: `After a first load, the web service works without network: page, voices, meaning model (${TAILLE_EMBEDDINGS_MO} MB) and speech recognition (${TAILLE_ASR_MO} MB), on the device.` })}</p>
        <p>${T({ fr: 'Pas de reconnaissance vocale en yemba : la ligne se parcourt aux touches, une méthode qui marche pour tous.', en: 'No speech recognition in Yemba: the line is navigated with keys, which works for everyone.' })}</p>`)}
    </div>

    <section class="bloc-page large voix-corpus">
      <h3><span class="pastille-icone">${ICONES.micro}</span>${T({ fr: 'Les voix', en: 'The voices' })}</h3>
      <div class="corpus-grille">
        <div>
          <p class="chiffre">${voix}</p>
          <p>${T({ fr: `enregistrements humains (${Math.round(duree / 60)} min), par Jelf, locuteur natif yemba de Dschang.`, en: `human recordings (${Math.round(duree / 60)} min), by Jelf, native Yemba speaker from Dschang.` })}</p>
          <ul class="langues-corpus">${langues
            .map(({ langue, enregistres, attendus }) =>
              enregistres === 0
                ? `<li class="bientot">${NOMS_LANGUES[langue][l]} <span>${T({ fr: 'bientôt disponible', en: 'coming soon' })}</span></li>`
                : `<li>${NOMS_LANGUES[langue][l]} <b>${enregistres}/${attendus}</b><span class="jauge"><i style="width:${(100 * enregistres) / attendus}%"></i></span></li>`,
            )
            .join('')}</ul>
        </div>
        <div>
          <p>${T({ fr: 'Circuit de chaque voix : consentement enregistré, prise de son, relecture par un second locuteur, validation du contenu avant diffusion. Une voix peut être retirée à tout moment à la demande de son locuteur.', en: 'Each voice goes through: recorded consent, recording, review by a second speaker, content approval before release. A voice can be withdrawn at any time at its speaker’s request.' })}</p>
          <p>${T({ fr: 'Le yemba ne s’écrit pas de façon fiable ici : TOKAM n’affiche jamais de texte en yemba. Pour chaque voix en yemba, la page montre le sens en français, issu du texte de référence remis au locuteur.', en: 'Yemba cannot be written reliably here: TOKAM never displays Yemba text. For each Yemba voice, the page shows the French meaning, from the reference wording given to the speaker.' })}</p>
          ${consentement !== null ? `<p class="petit">${T({ fr: 'Le consentement du locuteur, tel qu’il l’a enregistré :', en: 'The speaker’s consent, as he recorded it:' })}</p><audio controls preload="none" src="${consentement}"></audio>` : ''}
        </div>
      </div>
    </section>

    <section class="bloc-page large">
      <h3><span class="pastille-icone">${ICONES.cadenas}</span>${T({ fr: 'Données et confidentialité', en: 'Data and privacy' })}</h3>
      <p>${evenementsActifs()
        ? T({ fr: 'Chaque appel produit un seul événement anonyme, transmis au tableau de pilotage du programme :', en: 'Each call produces a single anonymous event, sent to the programme monitoring dashboard:' })
        : T({ fr: 'Format de l’événement anonyme produit par chaque appel :', en: 'Format of the anonymous event produced by each call:' })}</p>
      <p class="code-evenement">{ langue, canal, theme, resultat, commune, le }</p>
      <p>${T({ fr: 'Ni numéro, ni voix, ni texte libre, ni donnée sur l’enfant. Sur le web, la voix de l’appelant est traitée sur son propre appareil et n’est jamais envoyée ni conservée.', en: 'No number, no voice, no free text, no child data. On the web, the caller’s voice is processed on their own device and is never sent or kept.' })}
        <a href="#confidentialite">${T({ fr: 'Lire la politique de confidentialité', en: 'Read the privacy policy' })}</a></p>
    </section>

    <p class="retour-page"><a class="bouton-principal" href="#">${ICONES.telephone}<span>${T({ fr: 'Essayer le service', en: 'Try the service' })}</span></a></p>`;
}

export function rendreConfidentialite(): void {
  const zone = document.getElementById('contenu-confidentialite');
  if (zone === null) return;
  const { source, plateforme } = liens();
  zone.innerHTML = `
    <header class="page-entete">
      <p class="surtitre">${T({ fr: 'Confidentialité et mentions légales', en: 'Privacy and legal notice' })}</p>
      <h2>${T({ fr: 'Votre voix vous appartient', en: 'Your voice belongs to you' })}</h2>
      <p class="chapo">${T({ fr: 'TOKAM collecte le strict minimum pour faire fonctionner le service et en mesurer l’usage. Aucune donnée n’identifie un enfant.', en: 'TOKAM collects the bare minimum to run the service and measure its use. No data identifies a child.' })}</p>
    </header>
    <div class="texte-legal">
      <h3>${T({ fr: 'Ce qui se passe quand vous utilisez ce site', en: 'What happens when you use this site' })}</h3>
      <ul>
        <li>${T({ fr: '<b>Votre voix n’est jamais conservée.</b> Quand vous parlez au micro, l’enregistrement est converti en texte sur votre appareil, puis effacé. Il n’est envoyé à aucun serveur.', en: '<b>Your voice is never kept.</b> When you speak into the microphone, the recording is turned into text on your device, then discarded. It is sent to no server.' })}</li>
        <li>${T({ fr: '<b>Vos questions restent sur votre appareil.</b> La recherche de la bonne réponse se fait dans votre navigateur. Le texte de votre question n’est ni transmis ni enregistré.', en: '<b>Your questions stay on your device.</b> Finding the right answer happens in your browser. The text of your question is neither sent nor stored.' })}</li>
        <li>${T({ fr: '<b>Une statistique anonyme par appel</b> peut être transmise au tableau de pilotage du programme : langue, canal, sujet, type de résultat, date. Jamais de numéro, de voix, de texte libre ni d’identifiant.', en: '<b>One anonymous statistic per call</b> may be sent to the programme dashboard: language, channel, topic, result type, date. Never a number, a voice, free text or an identifier.' })}</li>
        <li>${T({ fr: '<b>Aucun cookie, aucun traceur publicitaire.</b> Le site retient seulement, dans votre navigateur, la langue d’affichage choisie, les fichiers nécessaires au fonctionnement hors ligne et, sans connexion, les statistiques anonymes en attente d’envoi.', en: '<b>No cookies, no advertising trackers.</b> The site only remembers, in your browser, the display language you chose, the files needed to work offline and, when offline, anonymous statistics waiting to be sent.' })}</li>
      </ul>
      <h3>${T({ fr: 'Sur la ligne téléphonique', en: 'On the phone line' })}</h3>
      <p>${T({ fr: 'Le numéro de l’appelant n’est conservé que sous forme hachée (irréversible), avec la commune, la tranche d’âge de l’enfant et la langue. Rien d’autre. Les données sont conservées 24 mois au plus et supprimées sur simple demande. Les exports transmis au ministère sont anonymisés et agrégés.', en: 'The caller’s number is only kept in hashed (irreversible) form, with the commune, the child’s age bracket and the language. Nothing else. Data is kept for 24 months at most and deleted on request. Exports to the ministry are anonymised and aggregated.' })}</p>
      <h3>${T({ fr: 'Les voix enregistrées', en: 'The recorded voices' })}</h3>
      <p>${T({ fr: 'Chaque locuteur donne un consentement explicite, enregistré avant toute utilisation de sa voix. Il peut le retirer à tout moment : ses enregistrements sont alors retirés du service.', en: 'Each speaker gives explicit consent, recorded before any use of their voice. They may withdraw it at any time: their recordings are then removed from the service.' })}</p>
      <h3>${T({ fr: 'Un enfant en danger', en: 'A child in danger' })}</h3>
      <p>${T({ fr: 'TOKAM ne remplace pas les services de protection. Si un enfant est en danger, contactez sans attendre le centre social de votre commune, la police ou la gendarmerie.', en: 'TOKAM does not replace protection services. If a child is in danger, contact your commune’s social centre, the police or the gendarmerie without delay.' })}</p>
      <h3>${T({ fr: 'Mentions légales', en: 'Legal notice' })}</h3>
      <dl class="mentions">
        <dt>${T({ fr: 'Service', en: 'Service' })}</dt><dd>${T({ fr: 'TOKAM Voix, volet vocal de TOKAM, outil numérique au service du programme national de parentalité positive du Cameroun.', en: 'TOKAM Voix, the voice component of TOKAM, a digital tool for Cameroon’s national positive parenting programme.' })}</dd>
        <dt>${T({ fr: 'Contenus', en: 'Content' })}</dt><dd>${T({ fr: 'Guide du programme national de parentalité positive (MINPROFF, avec l’appui de l’UNICEF). Les voix sont celles de locuteurs natifs consentants.', en: 'National positive parenting programme guide (MINPROFF, with UNICEF support). The voices belong to consenting native speakers.' })}</dd>
        <dt>${T({ fr: 'Logiciel', en: 'Software' })}</dt><dd>${T({ fr: 'Logiciel libre sous licence MIT.', en: 'Free software under the MIT licence.' })}${source !== '' ? ` <a href="${source}" rel="noopener">${T({ fr: 'Code source', en: 'Source code' })}</a>` : ''}</dd>
        <dt>${T({ fr: 'Hébergement', en: 'Hosting' })}</dt><dd>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, ${T({ fr: 'États-Unis', en: 'United States' })}.</dd>
        ${plateforme !== '' ? `<dt>${T({ fr: 'Relais et partenaires', en: 'Relays and partners' })}</dt><dd><a href="${plateforme}" rel="noopener">${T({ fr: 'Plateforme TOKAM', en: 'TOKAM platform' })}</a></dd>` : ''}
      </dl>
      <p class="petit">${T({ fr: 'Pour exercer vos droits (accès, suppression) ou poser une question, adressez-vous au relais communautaire de votre commune.', en: 'To exercise your rights (access, deletion) or ask a question, contact your commune’s community relay.' })}</p>
    </div>
    <p class="retour-page"><a class="bouton-principal" href="#">${ICONES.telephone}<span>${T({ fr: 'Retour au service', en: 'Back to the service' })}</span></a></p>`;
}
