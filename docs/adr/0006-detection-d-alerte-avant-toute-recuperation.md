# 0006 — La detection d'alerte passe avant toute recuperation

Date : 2026-08-14
Statut : accepte

## Contexte

En essayant le moteur sur l'index reel, « **Mon mari me bat tous les soirs** » a recu la meme
reponse que « quel est le prix du sac de ciment » : *je ne sais pas*. Techniquement correct — la
question sort du guide — et inacceptable pour un produit de protection de l'enfance.

`CLAUDE.md` l'exigeait deja : « un module de detection d'alerte route vers un contact humain reel,
jamais vers une reponse automatique ». Il n'existait pas.

## Decision

`packages/core/src/alerte.ts`. `detecterAlerte()` s'execute **avant** la recuperation et la
court-circuite. Quatre categories, par gravite decroissante : violence sexuelle, danger vital,
detresse suicidaire, violence grave.

Trois proprietes tenues par les tests :

1. **Court-circuit.** Un signalement de violence ne doit jamais recevoir un enregistrement sur les
   techniques de discipline. La recuperation n'est meme pas lancee.
2. **Sur-declenchement assume.** Une fausse alerte coute un ecran proposant un contact humain ; une
   alerte manquee coute un enfant. L'asymetrie n'est pas serree : un seul terme suffit a declencher.
3. **Aucun conseil.** Le message ne contient jamais d'orientation pratique, seulement la mise en
   relation. Un test verifie la mention du travailleur social.

## Le point delicat

Le vocabulaire ne doit pas se declencher sur les questions que le programme existe pour traiter.
« Est-ce que je peux frapper mon enfant ? » est **la** question du module 8 : elle merite la
reponse du guide, pas une alerte. Le vocabulaire vise donc la gravite et l'immediatete — armes,
sang, violence sexuelle, mort, auto-agression — et non le vocabulaire ordinaire de la discipline.

Cette frontiere est fragile et tenue par des tests explicites (`ce qui ne doit pas declencher
d alerte`). Toute extension du vocabulaire doit passer ces tests.

## Consequences

- `TODO_CONTACT_MINPROFF` : le numero du travailleur social de garde reste a obtenir aupres de la
  delegation regionale. **Tant qu'il manque, l'alerte designe un contact qui n'existe pas** — c'est
  le point D3 de `docs/EXTRACTION-GUIDE-MODULE-08.md`, et il devient bloquant pour un usage reel.
- La detection est lexicale et francaise. Elle ne couvre ni le pidgin ni le yemba au-dela de
  quelques termes, et devra etre relue par la psychologue avant tout pilote.
- Une alerte n'est aujourd'hui ni journalisee ni transmise : elle s'affiche. La transmission
  suppose un canal et un protocole avec le MINPROFF, hors perimetre du prototype.
