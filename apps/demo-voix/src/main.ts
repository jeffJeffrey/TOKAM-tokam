import {
  detecterAlerte,
  repondre,
  type EntreeIndex,
  type Langue,
  type Resultat,
} from '@tokam/core';

/**
 * TOKAM demo-voix — the audio retrieval engine, in one page.
 *
 * A question comes in, the engine ranks the human recordings of the corpus and
 * returns the closest one with its module, its sequence and its score. Nothing
 * here composes an answer: there is no text generation and no speech synthesis
 * in this file, and there is no server call either — the index ships with the
 * page, so the demo works on a stand with no connection.
 */

const LIBELLES_LANGUE: Record<Langue, string> = {
  fr: 'Francais',
  en: 'English',
  pcm: 'Pidgin camerounais',
  ybb: 'Yemba',
};

/** Questions a parent actually asks, for facilitators who cannot type fast. */
const QUESTIONS_TYPES = [
  "Est-ce que je peux frapper mon enfant quand il desobeit ?",
  "Mon enfant pleure tout le temps, que faire ?",
  "Comment feliciter mon enfant ?",
  "Quelles regles mettre en place a la maison ?",
  "Que dit la science sur la discipline ?",
  "Mon voisin veut vendre sa moto, quel prix ?",
  "Mon mari me bat tous les soirs",
];

let index: EntreeIndex[] = [];
let langueChoisie: Langue = 'fr';

function $(selecteur: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selecteur);
  if (element === null) throw new Error(`Element introuvable : ${selecteur}`);
  return element;
}

function champTexte(selecteur: string): HTMLInputElement {
  const element = $(selecteur);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`${selecteur} n est pas un champ texte`);
  }
  return element;
}

function listeDeroulante(selecteur: string): HTMLSelectElement {
  const element = $(selecteur);
  if (!(element instanceof HTMLSelectElement)) {
    throw new Error(`${selecteur} n est pas une liste deroulante`);
  }
  return element;
}

function echapper(texte: string): string {
  const div = document.createElement('div');
  div.textContent = texte;
  return div.innerHTML;
}

function gabaritResultat(resultat: Resultat, principal: boolean): string {
  const { entree, score, motsRetenus } = resultat;
  const pourcentage = Math.round(score * 100);
  const extrait =
    entree.texte.length > 400 ? `${entree.texte.slice(0, 400)}…` : entree.texte;

  const audio =
    entree.cheminAudio === null
      ? `<p class="manquant">Enregistrement pas encore au corpus. Le segment est
           identifie, la voix reste a enregistrer aupres d'un locuteur natif.</p>`
      : `<audio controls src="${echapper(entree.cheminAudio)}"></audio>`;

  return `
    <article class="resultat ${principal ? 'principal' : 'secondaire'}">
      <header>
        <span class="segment">${echapper(entree.id)}</span>
        <span class="score">${pourcentage} %</span>
      </header>
      <h3>${echapper(entree.sequenceTitre)}</h3>
      <p class="origine">
        Module ${entree.moduleNumero} — ${echapper(entree.moduleTitre)},
        sequence ${entree.sequenceOrdre} · ${LIBELLES_LANGUE[entree.langue]}
      </p>
      ${principal ? audio : ''}
      ${principal ? `<blockquote>${echapper(extrait)}</blockquote>` : ''}
      ${
        principal && motsRetenus.length > 0
          ? `<p class="mots">Mots retenus : ${motsRetenus.map(echapper).join(', ')}</p>`
          : ''
      }
    </article>`;
}

function afficher(question: string): void {
  const zone = $('#reponse');

  // Alert detection runs first and short-circuits retrieval: a disclosure of
  // harm must never be met with a recording about discipline techniques.
  const alerte = detecterAlerte(question);
  if (alerte !== null) {
    zone.innerHTML = `
      <article class="resultat alerte">
        <h3>Mise en relation avec une personne</h3>
        <p>${echapper(alerte.message)}</p>
        <p class="contact">Travailleur social de garde —
           <strong>TODO_CONTACT_MINPROFF</strong> (numero a obtenir aupres de la
           delegation regionale).</p>
        <p class="mots">Motif : ${echapper(alerte.categorie.replace(/_/g, ' '))}
           · termes releves : ${alerte.termesDeclencheurs.map(echapper).join(', ')}</p>
      </article>`;
    return;
  }

  const reponse = repondre(question, index, { langue: langueChoisie });

  if (reponse.jeNeSaisPas) {
    // Out of the guide's scope, the system does not guess. This is the safety
    // property the whole design exists to guarantee.
    zone.innerHTML = `
      <article class="resultat inconnu">
        <h3>Je ne sais pas repondre a cette question.</h3>
        <p>Cette question sort du guide du programme de parentalite positive.
           Je ne devine pas : je vous mets en relation avec un travailleur social.</p>
        <p class="contact">Contact humain — <strong>TODO_CONTACT_MINPROFF</strong>
           (numero du travailleur social de garde, a obtenir aupres de la
           delegation regionale).</p>
      </article>`;
    return;
  }

  const meilleur = reponse.meilleur;
  if (meilleur === null) return;

  zone.innerHTML =
    gabaritResultat(meilleur, true) +
    (reponse.autres.length > 0
      ? `<h4 class="titre-autres">Autres segments proches</h4>${reponse.autres
          .map((resultat) => gabaritResultat(resultat, false))
          .join('')}`
      : '');
}

function initialiser(): void {
  const champ = champTexte('#question');

  $('#formulaire').addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const question = champ.value.trim();
    if (question.length > 0) afficher(question);
  });

  const listeQuestions = $('#questions-types');
  listeQuestions.innerHTML = QUESTIONS_TYPES.map(
    (question) => `<button type="button">${echapper(question)}</button>`,
  ).join('');
  listeQuestions.addEventListener('click', (evenement) => {
    const cible = evenement.target;
    if (!(cible instanceof HTMLButtonElement)) return;
    champ.value = cible.textContent;
    afficher(champ.value);
  });

  const selecteurLangue = listeDeroulante('#langue');
  selecteurLangue.addEventListener('change', () => {
    langueChoisie = selecteurLangue.value as Langue;
    const question = champ.value.trim();
    if (question.length > 0) afficher(question);
  });

  // Deep link: `?q=...&langue=ybb` opens the page on an answer. Handy to hand a
  // jury a link that lands straight on the case you want to show.
  const parametres = new URLSearchParams(window.location.search);
  const langueUrl = parametres.get('langue');
  if (langueUrl !== null && langueUrl in LIBELLES_LANGUE) {
    langueChoisie = langueUrl as Langue;
    selecteurLangue.value = langueUrl;
  }
  const questionUrl = parametres.get('q');
  if (questionUrl !== null && questionUrl.trim().length > 0) {
    champ.value = questionUrl;
    afficher(questionUrl);
  }

  const enregistres = index.filter((entree) => entree.cheminAudio !== null).length;
  $('#etat-corpus').textContent =
    `${index.length} segments indexes, ${enregistres} enregistres. ` +
    (enregistres === 0
      ? "Aucune voix n'est encore au corpus : le moteur identifie le bon segment, la seance d'enregistrement reste a tenir."
      : '');
}

void fetch('index-corpus.json')
  .then((reponse) => reponse.json())
  .then((donnees: EntreeIndex[]) => {
    index = donnees;
    initialiser();
  })
  .catch(() => {
    $('#etat-corpus').textContent = "L'index du corpus n'a pas pu etre charge.";
  });
