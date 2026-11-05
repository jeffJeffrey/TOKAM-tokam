# CLAUDE.md — TOKAM

## Ce qu'est ce projet

TOKAM (« parle-lui », en pidgin camerounais) est un systeme numerique destine a mettre a
l'echelle le **programme national de parentalite positive** du Cameroun (MINPROFF, appui
UNICEF). Il est developpe pour le **Concours d'Innovation « Parentalite Positive »**
(UNICEF Cameroun x MINPROFF), date limite de depot **31 aout 2026 a 23h59 GMT+1**.

Lire `docs/00-CONTEXTE-CONCOURS.md` et `docs/02-CONCEPT-TOKAM.md` avant toute chose.

## Le principe non negociable du produit

> **L'IA ne genere jamais de parole en langue camerounaise. Elle retrouve la bonne parole,
> enregistree par un locuteur natif, validee par le MINPROFF.**

Toute reponse audio servie a un parent est un fichier enregistre par un humain. Le role du
modele est de comprendre la demande et de selectionner le bon segment — c'est du _retrieval_,
jamais de la generation. Ce choix est a la fois une garantie de securite (aucun conseil
halluciné ne peut atteindre un parent), une garantie de cout (aucune API vocale payante) et
la reponse a la question Q8 du formulaire de candidature.

Corollaires que tu dois respecter dans le code :

- Aucun appel de synthese vocale (TTS) sur du contenu destine aux parents.
- Toute reponse textuelle generee doit etre ancree (RAG) sur le guide officiel et citer le
  module source. Hors du perimetre du guide, le systeme repond « je ne sais pas » et propose
  une mise en relation humaine.
- Un module de detection d'alerte (violence grave, danger immediat) route vers un contact
  humain reel — jamais vers une reponse automatique.

## Architecture

Monorepo pnpm + Turborepo.

```
apps/
  terrain/     Flutter — app Android hors-ligne du relais communautaire (facilitateur)
  voix/        Next.js — simulateur du parcours vocal (IVR) + connecteur notes vocales
  studio/      Next.js — collecte et validation du corpus audio par les locuteurs natifs
  pilotage/    Next.js — tableau de bord MINPROFF / UNICEF
  api/         NestJS — API unique, PostgreSQL + pgvector
packages/
  core/        types partages, schemas Zod, contrats d'API
  contenu/     les 10 modules du guide en JSON structure (sessions, sequences, minutages)
  ui/          composants partages web (jetons de brand/tokens.css)
```

## Stack et contraintes

- **Flutter** pour `terrain` : minSdk 21, hors-ligne d'abord, base locale SQLite (Drift),
  lecture audio `just_audio`, synchronisation delta opportuniste. L'app doit etre
  **entierement fonctionnelle sans reseau** : c'est le coeur de la proposition, pas une option.
- **NestJS + PostgreSQL + pgvector** pour `api`, sur VPS, deploiement Docker.
- **Mistral** pour les embeddings et la comprehension textuelle. Aucune autre API payante.
- **Whisper auto-heberge** pour la transcription francais / pidgin uniquement. Pour le
  yemba, pas d'ASR : navigation par menu a touches (DTMF) et mots-cles courts.
- Poids de l'APK vise : **< 25 Mo** hors pack audio ; les packs de langue se telechargent
  a la demande, par module, et se partagent entre appareils par Wi-Fi Direct / fichier.

## Regles de code

- Francais pour les libelles utilisateur, l'anglais pour le code et les commentaires techniques.
- Pas de texte en dur dans l'interface : tout passe par les cles i18n (`fr`, `en`, `pcm`, `ybb`).
  Codes ISO : `pcm` = pidgin camerounais, `ybb` = yemba.
- Toute interface destinee a un parent ou a un relais : cible tactile >= 64 px, texte >= 18 px,
  une action par ecran, icone + audio en complement de tout libelle. Jamais d'ecran qui exige
  de savoir lire.
- Tests : Vitest cote web, `flutter test` cote mobile. Le moteur de session (deroule minute par
  minute d'un module) doit etre couvert par des tests — c'est la piece critique.

## Donnees et protection

- Aucune donnee identifiant un enfant. Jamais de nom, de photo, d'age precis d'enfant.
- Cote parent : numero de telephone haché, commune, tranche d'age de l'enfant, langue. Rien d'autre.
- Consentement audio explicite et enregistre avant tout usage d'une voix dans le corpus.
- Appareils partages : aucune session parent persistante, purge a la fermeture.
- Retention 24 mois, suppression sur demande, export MINPROFF anonymise et agrege.

## Commandes

```bash
pnpm install
pnpm dev              # tous les apps web
pnpm --filter api dev
cd apps/terrain && flutter run
pnpm test
```

## Skills

Les skills du projet vivent dans `.claude/skills/`. Installation et mise a jour :
voir `docs/09-OUTILLAGE-CLAUDE-CODE.md`.

## Ce qu'il ne faut pas faire

- Ne pas transformer TOKAM en « chatbot WhatsApp de conseils parentaux ». L'UNICEF possede
  deja ParentText. Notre valeur est l'app hors-ligne du facilitateur et la voix humaine
  indexee, pas le clavardage.
- Ne pas ajouter de fonctionnalite qui suppose une connexion permanente.
- Ne pas ajouter de dependance a un service payant sans le porter au budget de `docs/06`.
