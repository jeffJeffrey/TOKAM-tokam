# Extraction du guide MINPROFF — état au 28 novembre 2026

Source : *Guide du programme de parentalité positive — Guide du facilitateur*, MINPROFF / UNICEF,
119 pages (`docs/Guide programme de parentalite positive.pdf.pdf`). Pages = numérotation du PDF.

**Toutes les sessions du guide sont structurées** dans `packages/contenu/src/modules/` : la session
introductive (n° 0), les modules 1 à 10 (le module 4 est en deux sessions : 4 et 4.5, identifiants
`m04b-`) et le module de fin (n° 11). Soit 13 fichiers, exportés par `@tokam/contenu` (`MODULES`).

Règle appliquée (ADR 0002) : le texte vient du guide, mot pour mot quand c'est un script
d'animation. Ce que le guide ne donne pas est marqué `TODO_CONTENU_MINPROFF` ; une durée absente
vaut `null`. Les écarts internes au guide sont consignés dans les `notes` du module ou de la
séquence, jamais corrigés en silence. Le module 8, saisi sans accents en août, a été réaccentué.

## Les 13 sessions

« Durée » : somme du tableau du déroulement séquentiel. Le guide n'annonce de durée totale que pour
le module 6 (« 2 heures »). « Trous » : champs marqués `TODO_CONTENU_MINPROFF`.

| N° | Titre | Pages | Séq. | Durée | Fiches parent | Trous | Manques et incohérences à faire trancher par le MINPROFF |
|---|---|---|---|---|---|---|---|
| 0 | Session introductive au programme | 8-15 | 9 | 120 min | 4 | 0 | Devoir à domicile dans le corps mais absent du tableau (pas de durée). |
| 1 | La perception de l'enfance | 16-24 | 9 | 115 min | 5 | 4 | Accueil, évaluation du devoir et agenda sans script. Évaluation de la session hors tableau (pas de durée). **Aucun devoir**, alors que le module 2 évalue « les devoirs du module 1 ». Aucun message clé. |
| 2 | Rôle des familles et des communautés | 25-30 | 11 | 125 min | 4 | 5 | Deux brise-glace sans contenu ; accueil, évaluation des devoirs, agenda sans script. Seul module avec slogans (deux). |
| 3 | Développement de l'enfant et pratiques parentales | 31-39 | 8 | 113 min | 5 | 1 | Séquence 3 (actes de naissance) : **40 min au tableau, 25 min dans le corps**. Suivi des points d'action sans script. |
| 4 | Capital humain, 1000 premiers jours (1) | 40-49 | 7 | 113 min | 5 | 2 | Sous-parties de la séquence 2 = 55 min pour 50 min au tableau. **Images de la malnutrition absentes**. Réponses du questionnaire nutrition non fournies. |
| 4.5 | Capital humain, 1000 premiers jours (2) | 50-56 | 7 | 100 min | 5 | 0 | **Calendrier vaccinal annoncé mais non reproduit** (et dépendant du MINSANTE). **Encadré paludisme tronqué** (« Ce protozoaire est transmis »). |
| 5 | Planification des ressources | 57-63 | 8 | 120 min | 4 | 1 | Accueil sans script. Séquences en groupes confiées à l'animateur seul. |
| 6 | Prendre soin de soi | 64-73 | 11 | 125 min (annoncé 120) | 4 | 4 | **2 h annoncées, 125 min au tableau** ; brise-glace sans durée ni contenu ; devoir hors tableau ; deux séquences d'agenda (n° 2 et 4). |
| 7 | Communiquer avec les enfants selon leur âge | 74-85 | 8 | 120 min | 5 | 1 | **Encadré des règles du jeu absent** (le guide écrit lui-même « Où sont-elles ? »). Brise-glace demandé dans le corps, absent du tableau. |
| 8 | Discipline positive | 86-92 | 9 | 120 min | 5 | 0 | IGNORER : 25 min au tableau / 30 min dans le corps ; deux titres pour la séquence 2 ; responsable de la séquence 5. Boîte à images à obtenir. |
| 9 | Pratiques néfastes contre les enfants | 93-99 | 8 | 110 min | 3 | 2 | **Tableau des conséquences du mariage d'enfants imprimé vide.** Brise-glace sans contenu. Seulement 2 questions d'évaluation. Aucun message clé. |
| 10 | Défis de l'adolescence | 100-107 | 9 | 135 min | 5 | 1 | 135 min (au-delà des 2 h). Adolescence : 10-19 ans (OMS) ici, 12-17 ans au module 3, 11-16 ans dans la séquence 3. « Que feriez-vous si votre enfant est victime de violence ? » **sans réponse**. Témoignage public d'une adolescente victime de VBG à valider (protection). |
| 11 | Module de fin : engagement sur l'honneur | 108-111 | 7 | 90 min | 3 | 3 | Engagement sur l'honneur : 20 min au tableau / 15 min dans le corps. Réjouissances sans durée ; intermède sans contenu ; checklist du matériel non reproduite ; pas de devoir. |

Total : 111 séquences, 57 fiches parent, 24 champs en attente du texte officiel.

## Champs ajoutés au schéma (`packages/core/src/module.ts`)

Tous optionnels : le module 8 d'origine reste valide.

- `pages` `{ debut, fin }` : position dans le PDF.
- `materiel` : matériel listé par le guide.
- `questionsEvaluation` : questions de fin de session, `reponsesAttendues` seulement si le guide les donne
  (il ne les donne jamais).
- `fichesParent` : « question d'un parent → réponse », au plus près du texte du guide, avec `sourcePages`
  et `sequenceOrdre`. Identifiants `mXX-rNN-slug` (`m04b-` pour 4.5). Ce sont les textes que les
  locuteurs natifs enregistrent pour la ligne vocale ; ceux du module 8 reprennent
  `corpus/SEANCE-PITCH-ENREGISTREMENT.md`.
- `notes` : manques et incohérences du module.
- `prefixeModule(numero)` donne `m08`, `m00`, `m04b`. Le format des identifiants de segment accepte `m04b-`.

Les types de séquence et les responsables n'ont pas changé (l'app Flutter rejette un code inconnu) :
« Tous » et « Leaders communautaires » sont portés comme `les_deux` avec une note ; l'intermède comme
`brise_glace` ; l'engagement et les réjouissances comme `cloture`.

## Ce qu'il faut demander au MINPROFF

1. Les supports visuels manquants : boîte à images (modules 2, 8), images du cerveau (3), images de la
   malnutrition (4), étapes du lavage des mains (4.5), calendrier vaccinal à jour (4.5).
2. Les textes manquants : encadré paludisme (4.5), règles du jeu (7), conséquences du mariage d'enfants (9),
   réponse à « que faire si votre enfant est victime de violence » (10) — dans TOKAM cette question part
   vers le module d'alerte et un humain, jamais vers une réponse automatique.
3. Les arbitrages de durée (modules 3, 4, 6, 8, 11) et le devoir du module 1.
4. Les scripts des séquences d'accueil / agenda / brise-glace, ou la confirmation qu'ils sont laissés
   au facilitateur.

## Les annexes (p. 111-119)

Fiche de complétude (contrôle de fidélité), fiche de présence, directives des groupes de soutien,
guide de visite à domicile, fiche d'évaluation d'une session : non transcrites en modules (ce ne sont
pas des séquences), mais ce sont les grilles naturelles du tableau de bord (fidélité, assiduité).

## Comment vérifier et régénérer

```bash
pnpm test              # un bloc de tests par module (packages/contenu/src/modules.test.ts)
pnpm terrain:contenu   # copie les 13 modules dans apps/terrain/assets/contenu/
pnpm voix:index        # index de la ligne vocale (fiches parent comprises)
pnpm corpus            # fiche d'enregistrement du module 8
```
