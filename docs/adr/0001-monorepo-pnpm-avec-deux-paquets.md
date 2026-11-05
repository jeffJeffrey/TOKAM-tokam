# 0001 — Monorepo pnpm reduit a deux paquets jusqu'au 26 aout

Date : 2026-08-13
Statut : accepte

## Contexte

`docs/02` decrit quatre briques (Terrain, Voix, Studio, Pilotage) et `docs/08` les promet toutes
pour le 31 aout. Le temps de code s'arrete le 26 aout. Tenir quatre applications web plus une
application Flutter en treize jours, avec un corpus audio a enregistrer en parallele, revient a
livrer quatre demonstrations fragiles au lieu d'une demonstration solide.

## Decision

Le depot ne contient, a ce stade, que `packages/core` et `packages/contenu`. Deux applications
seront ajoutees : `apps/terrain` (Flutter) et `apps/demo-voix` (page web unique). Studio et
Pilotage restent des maquettes et **n'ont pas de dossier dans le depot** : un dossier vide
suggere un chantier commence, ce qui est pire qu'une maquette assumee.

Turborepo n'est pas introduit : avec deux paquets, `pnpm -r` suffit et une dependance de moins
est une dependance de moins a expliquer au jury.

## Consequences

- `docs/08-SCOPE-MVP-18-JOURS.md` promet plus que ce qui sera livre. **A amender avant la
  redaction du dossier**, sinon le prototype et le dossier se contredisent.
- La regle de coupe de `docs/08` (Pilotage → Voix → langues, jamais Terrain) est appliquee par
  anticipation plutot que sous la contrainte.
- L'API NestJS et pgvector sortent du perimetre code. `apps/demo-voix` devra donc porter son
  index vectoriel, probablement pre-calcule et embarque. A trancher en session 4.
