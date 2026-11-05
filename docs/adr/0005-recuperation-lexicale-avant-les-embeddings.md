# 0005 — Recuperation lexicale embarquee, embeddings ensuite

Date : 2026-08-14
Statut : accepte

## Contexte

`CLAUDE.md` et `docs/03` prevoient des embeddings Mistral indexes dans pgvector. L'ADR 0001 a
sorti l'API NestJS du perimetre code : il n'y a plus de serveur pour porter pgvector, et aucune
cle Mistral n'est disponible dans l'environnement de developpement.

Il fallait donc trancher entre une demonstration qui depend d'une API payante et d'un serveur, ou
une demonstration qui tient dans une page.

## Decision

Le moteur de recuperation est **lexical (BM25)** et **embarque dans la page** :
`packages/core/src/recherche.ts`, index pre-calcule dans `apps/demo-voix/index-corpus.json`.

- Aucune cle d'API, aucun appel reseau, aucun modele : la page fonctionne sur un stand sans
  connexion, ce qui est coherent avec la these hors-ligne du projet.
- `EntreeIndex.vecteur` reste ouvert pour des embeddings Mistral : le passage au vectoriel change
  la fonction de score, pas la forme de l'index ni l'interface `repondre()`.
- Une **racinisation francaise legere** est indispensable, pas cosmetique : le guide est ecrit a
  l'imperatif (« quand vous **frappez** votre enfant ») et le parent demande a l'infinitif
  (« est-ce que je peux **frapper** mon enfant »). Sans racine commune, le bon enregistrement
  n'est jamais trouve.

## Le seuil de confiance : ce qui a ete corrige

La premiere version placait le seuil sur le score **normalise**. C'etait inutile, et le defaut
est apparu sur l'index reel : « mon voisin veut vendre sa moto, quel prix ? » recevait le segment
sur la discipline **a 100 %**, parce que « veut » figure dans « une bonne discipline ne veut pas
dire chatiment ». Le meilleur resultat vaut toujours 1 apres normalisation, meme lorsqu'il ne doit
son rang qu'a un mot incident.

Le refus repose donc desormais sur deux mesures absolues :

- **la couverture** — la part des mots utiles de la question que le segment couvre reellement ;
- **un plancher de score brut**, pour ecarter une correspondance sur un seul mot tres frequent.

## Consequences

- Le passage aux embeddings reste possible sans toucher aux appelants, et devra etre reevalue si
  le corpus depasse quelques centaines de segments : BM25 ne rapproche pas « chatiment » et
  « fessee » s'ils ne partagent aucune racine.
- Le seuil est un reglage de securite, pas de confort : il vaut mieux dire « je ne sais pas » que
  servir un segment plausible. Tout ajustement doit se juger sur les faux positifs, pas sur le
  taux de reponse.
- Les transcriptions pidgin et yemba n'existent pas encore et **ne sont pas traduites par machine** :
  l'index ne contient donc que le francais, et la page l'affiche.
