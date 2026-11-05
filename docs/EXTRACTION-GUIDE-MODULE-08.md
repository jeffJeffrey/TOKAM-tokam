# Module 8 — extraction du guide MINPROFF : etat au 13 aout 2026

Source : *Guide du programme de parentalite positive — Guide du facilitateur*, MINPROFF / UNICEF,
pages 86 a 92. Le PDF est dans `docs/Guide programme de parentalite positive.pdf.pdf`.

**Le module 8 est integralement transcrit.** `packages/contenu/src/modules/module-08.json` ne
porte plus aucun `TODO_CONTENU_MINPROFF`, et un test le verifie a chaque execution
(`ne laisse aucun champ en attente du texte officiel`).

## Ce que la lecture du guide a corrige

Mes hypotheses de structure, batties sur `docs/01`, etaient fausses sur trois points. Elles le
sont sans doute aussi pour les neuf autres modules : ne pas les reprendre telles quelles.

| Ce que je supposais | Ce que dit le guide |
|---|---|
| 10 sequences, squelette invariant accueil / evaluation du devoir / objectifs … cloture | **9 sequences**. L'accueil, le retour sur le devoir precedent et l'agenda sont **fondus dans une seule sequence de 10 min**. Il n'y a **pas de sequence de cloture** : le module finit sur l'evaluation. |
| Un slogan par module | **Le module 8 n'a pas de slogan.** Seul le module 2 en porte. Le champ vaut `null`, il n'est pas rempli au juge. |
| Les 4 questions generiques d'evaluation | Le module 8 pose **2 questions qui lui sont propres** : citer 3 methodes alternatives de discipline positive ; citer 4 consequences negatives de la sanction punitive. |

Le schema a du evoluer en consequence : ajout du type de sequence `expose` (le module 8 ouvre
sur « Science et discipline », un expose du facilitateur), et `slogan` devient nullable.

## Le deroulement reel, tel qu'il est maintenant code

| N° | Sequence | Duree | Type | Responsable |
|---|---|---|---|---|
| 1 | Accueil, mot de bienvenue et agenda | 10 min | `accueil` | Animateur |
| 2 | Sequence 1 : Science et discipline | 20 min | `expose` | Animateur |
| 3 | Sequence 2 : Brainstorming sur les techniques de discipline positive | 15 min | `brainstorming` | Les deux |
| 4 | Brise-glace : animation communautaire | 05 min | `brise_glace` | Les deux |
| 5 | Sequence 3 : Encouragement — Felicitations | 20 min | `jeu_de_role` | Les deux |
| 6 | Sequence 4 : IGNORER | 25 min | `jeu_de_role` | Les deux |
| 7 | Sequence 5 : Mettre en place des regles | 15 min | `travaux_groupe` | Animateur |
| 8 | Devoir a la maison | 05 min | `devoir` | Les deux |
| 9 | Evaluation de la session | 05 min | `evaluation_session` | Animateur |

Total : **120 minutes**, ce qui confirme la duree annoncee.

## Trois incoherences du guide, a faire trancher par le MINPROFF

Elles sont consignees dans les `notes` des sequences concernees, pas corrigees en silence.

1. **Sequence 4 (IGNORER) : 25 min ou 30 min ?** Le tableau du deroulement sequentiel dit
   25 min, le titre de la sequence dans le corps du module dit 30 min. J'ai retenu 25 min
   parce que c'est la seule des deux valeurs qui fait tomber le total a 120 min.
2. **Sequence 2 : deux titres.** « Brainstorming sur les bonnes pratiques de discipline
   positive » dans le tableau, « Brainstorming sur les techniques de discipline positive »
   dans le corps.
3. **Sequence 5 : responsable.** Le tableau designe l'animateur, alors que la pratique se
   deroule en groupes de 3 a 4 participants.

## Ce qui reste a obtenir, et qui bloque l'enregistrement

| # | A obtenir | Aupres de qui | Bloque quoi |
|---|---|---|---|
| D1 | Formule de consentement pour l'enregistrement d'une voix au corpus | MINPROFF, ou protocole UNICEF, a faire relire | **La premiere seance d'enregistrement** |
| D2 | Confirmation que le corpus audio derive du guide est diffusable | MINPROFF | La diffusion, pas la production |
| D3 | Contact du travailleur social de secours pour le routage d'alerte | Delegation regionale | Le module d'alerte |
| D4 | Boite a images du module 8 (papier conference, marqueurs, boite a images sont listes au materiel) | MINPROFF | L'affichage des supports visuels dans l'app |

D1 reste le seul blocage reel : sans lui, aucune voix ne peut entrer au corpus.

## Sur la traduction en pidgin et en yemba

**Je ne traduis pas le corpus.** La fiche `corpus/module-08-a-enregistrer.md` donne le texte
francais officiel ; le locuteur natif le **dit dans sa langue, avec ses propres tournures**, il ne
le traduit pas mot a mot. C'est le principe fondateur du projet : la parole en langue
camerounaise vient d'un humain de la communaute, jamais d'une machine — et cela vaut pour le
texte comme pour l'audio, puisque c'est le texte qui sera lu au micro.

Une traduction automatique en pidgin donnerait un pidgin d'ecrit, pas celui qu'une mere emploie.
Pour le yemba, la question ne se pose meme pas.

## Comment verifier

```bash
pnpm test            # « ne laisse aucun champ en attente du texte officiel »
pnpm corpus          # regenere corpus/module-08-a-enregistrer.md
pnpm terrain:contenu # copie le module dans les assets de l'app Flutter
```
