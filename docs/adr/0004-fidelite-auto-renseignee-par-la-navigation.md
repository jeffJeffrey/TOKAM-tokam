# 0004 — La fidelite se renseigne par la navigation, pas par un formulaire

Date : 2026-08-13
Statut : accepte

## Contexte

Le guide demande au facilitateur de signer un **controle de fidelite du module** a chaque
seance. Aujourd'hui c'est une fiche papier remplie apres coup, souvent de memoire, souvent
complaisante — et c'est justement l'indicateur que le MINPROFF n'a aucun moyen d'agreger.

Le porter tel quel dans l'application donnerait un formulaire de dix cases a cocher, presente
en fin de session a un relais fatigue devant vingt parents qui se levent. Il serait rempli aussi
mal que le papier, avec en plus l'air de la rigueur.

## Decision

La fidelite se deduit de la navigation. `VueModeleSession` consigne une sequence au moment ou le
facilitateur la **quitte**, pas au moment ou il l'ouvre :

- « Sequence suivante » consigne la sequence quittee comme realisee, avec sa duree reelle
  mesuree par le minuteur ;
- « Passer » la consigne comme non realisee, sans duree ;
- une sequence seulement visitee, puis quittee vers l'arriere, n'est pas consignee du tout ;
- une sequence jamais atteinte compte comme non realisee dans `tauxFidelite`.

Aucune saisie supplementaire n'est demandee. Le relais deroule sa seance ; le releve s'ecrit tout
seul, avec les durees reelles que personne ne noterait a la main.

## Consequences

- Le taux de fidelite mesure ce qui s'est reellement passe, pas ce dont on se souvient.
- Un relais qui veut gonfler son score doit ouvrir chaque sequence et la traverser : c'est plus
  couteux que de cocher dix cases, et ca laisse une trace de duree incoherente.
- La signature du facilitateur, elle, reste a implementer (session 3) : le guide l'exige, et une
  mesure automatique ne remplace pas un engagement signe.
- `tauxFidelite` ignore les lignes portant sur une sequence etrangere au module et ne compte pas
  deux fois un doublon. Sans ces deux garde-fous, un releve mal fusionne apres synchronisation
  hors-ligne pourrait afficher une fidelite superieure a 100 %.
