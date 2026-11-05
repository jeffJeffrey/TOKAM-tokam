# 02 — TOKAM : le concept

## Le nom

**TOKAM** — pidgin camerounais, « parle-lui ».

Le pidgin est la seule langue reellement pan-camerounaise : parlee dans les dix regions, par
toutes les communautes, et seule langue qui traverse la frontiere anglophone/francophone.
Le nom est donc camerounais sans etre ethnique — un point defendable devant un jury national.

Et il nomme exactement le changement de comportement vise par tout le programme :
**parler a son enfant au lieu de le frapper**.

## La these

> Le programme de parentalite positive fonctionne. Ce qui ne passe pas a l'echelle, ce n'est
> pas le message — c'est le facilitateur. TOKAM n'industrialise pas le contenu : il
> industrialise le facilitateur, et il rend la parole au parent qui ne sait ni lire ni se
> connecter.

## Le principe technique fondateur

> **L'IA ne genere jamais de parole en langue camerounaise. Elle retrouve la bonne parole,
> enregistree par un locuteur natif, validee par le MINPROFF.**

La synthese vocale fiable en yemba ou en fulfulde n'existe pas, couterait cher, et surtout
une IA qui genere des conseils parentaux dans une langue que personne ne peut verifier est un
risque de protection de l'enfance inacceptable.

Alors on inverse : le corpus est humain, l'IA fait du _retrieval_. Consequences :

| Critere du concours | Ce que le principe apporte                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Cout et durabilite  | Aucune API vocale payante. Un micro et des locuteurs.                                                                          |
| Securite (Q8)       | Aucun conseil hallucine ne peut atteindre un parent. Tout ce qui sort a ete enregistre par un humain a partir du guide valide. |
| Pertinence locale   | C'est la voix d'une mere de la communaute, avec le bon accent et les bons proverbes.                                           |
| Replicabilite (Q12) | Ajouter une langue = organiser une session d'enregistrement. Pas de reentrainement.                                            |
| Innovation          | Un RAG audio multilingue en langues a tres faibles ressources, sans aucun modele a entrainer.                                  |

## Les quatre briques

### 1. TOKAM Terrain — l'app hors-ligne du facilitateur

**Pour qui** : relais communautaires, matrones, enseignants, chefs de quartier, leaders
religieux — toute personne alphabetisee que la communaute respecte.
**Support** : Android bas de gamme, **100 % hors-ligne**.

Elle transforme un volontaire en facilitateur certifie. Elle deroule le module minute par
minute : script d'animation, minuteur par sequence, contes joues en audio dans la langue du
groupe, boite a images, consignes de jeux de role, liste de presence, controle de fidelite
auto-renseigne, generation des certificats. Un copilote embarque repond aux questions
imprevues des parents en s'appuyant sur le guide, hors ligne. Synchronisation opportuniste
quand le reseau revient.

### 2. TOKAM Voix — le parent sur telephone a touches

**Pour qui** : le parent rural, peu ou non lettre, sans smartphone.
**Support** : appel vocal / SVI, notes vocales WhatsApp pour ceux qui en ont.

Il appelle (ou fait un appel en absence et on le rappelle), pose sa question dans sa langue,
et entend une reponse humaine. Rappel hebdomadaire, « defi de la semaine » tire du devoir a
domicile du module en cours, et un numero de secours vers un travailleur social reel.

### 3. TOKAM Studio — l'usine a langues

**Pour qui** : locuteurs natifs, associations communautaires, etudiants en linguistique.
Interface web tres legere de collecte : une phrase du guide s'affiche, le locuteur l'enregistre
dans sa langue, un second valideur ecoute et approuve, la piece entre au corpus avec sa
transcription et son consentement. **C'est le mecanisme concret de la mise a l'echelle
linguistique** — et la reponse a la Q12 du formulaire.

### 4. TOKAM Pilotage — le tableau de bord institutionnel

**Pour qui** : MINPROFF, UNICEF, delegations regionales.
Couverture geographique, nombre de sessions tenues, **fidelite d'execution des modules**,
taux de completion, taux de delivrance des certificats, retours des parents agreges,
indicateurs de changement declare de pratique. C'est ce que le programme n'a pas aujourd'hui,
puisque tout repose sur des fiches papier signees a la main.

## Le handicap traite par construction, pas par rustine

Le critere 7 vaut un septieme de la note et le formulaire liste sept types de handicap.
Notre architecture les couvre nativement :

| Besoin                                                | Ce qui repond, dans le produit principal                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Deficience visuelle, cecite                           | Le canal Voix est audio integral, sans aucune interface visuelle                                                               |
| Surdite                                               | Terrain est visuel : boite a images, pictogrammes, textes courts ; les sessions sont animees en presentiel avec support visuel |
| Illettrisme, handicap intellectuel ou d'apprentissage | Navigation par icones, audio systematique sur chaque libelle, une seule action par ecran                                       |
| Handicap moteur, eloignement                          | La session vient au village ; le canal Voix ne demande aucun deplacement                                                       |
| Trouble de la parole                                  | Navigation par touches (DTMF) sans obligation de parler                                                                        |

Le Module 1 du guide officiel traite deja explicitement de la perception des enfants en
situation de handicap : le pilote peut en faire un point de mesure.

## Ce que TOKAM n'est pas

- Ce n'est pas un chatbot de conseils parentaux. L'UNICEF possede deja ParentText.
- Ce n'est pas une plateforme e-learning qui suppose un smartphone et de la data.
- Ce n'est pas un produit qui remplace le facilitateur humain. Il le multiplie.
