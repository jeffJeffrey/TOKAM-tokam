# 0003 — Moteur de session pur, regles du guide non configurables

Date : 2026-08-13
Statut : accepte

## Contexte

Le moteur de session decide de ce que le relais voit minute par minute et de qui recoit un
certificat. Il doit tourner hors-ligne sur un Android bas de gamme, et il porte des regles qui
viennent d'un programme public, pas de choix produit.

## Decision

`packages/core/src/moteur-session.ts` est **pur** : pas d'entree/sortie, pas d'horloge, pas de
base de donnees. Il prend un module et des releves, il rend des valeurs. `apps/terrain` fournira
la persistance (SQLite via Drift) et l'horloge.

Deux regles y sont ecrites en dur, sans reglage possible :

1. **Certificat** — un parent n'est eligible que s'il a assiste a *toutes* les sessions du cycle.
   Pas de seuil, pas de certificat partiel. Regle du guide.
2. **Taille des groupes** — 20 parents par facilitateur, 5 parents par groupe de soutien
   parental. Portees par le schema, pas par une configuration.

Le taux de fidelite compte les sequences *distinctes* effectivement realisees sur le total
prescrit par le module. Une ligne portant sur une sequence etrangere au module est ignoree, un
doublon n'est compte qu'une fois : sinon un releve mal saisi pourrait afficher une fidelite
superieure a la realite, et la fidelite d'execution est justement l'indicateur que le MINPROFF
n'a pas aujourd'hui.

## Consequences

- Le moteur est couvert par 19 tests Vitest sans aucun echafaudage.
- La meme logique devra etre portee en Dart pour `apps/terrain`. Les tests TypeScript servent de
  specification de reference ; les cas seront rejoues en `flutter test`.
- Un ecart entre le cumul des sequences et la duree annoncee par le guide est *signale*, jamais
  corrige : l'ecart indique une erreur de transcription, que seul un humain doit trancher.
