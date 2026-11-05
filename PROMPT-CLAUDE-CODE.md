# Prompt d'amorçage — à coller dans Claude Code

> Session neuve, à la racine du dossier `tokam/`, avec `CLAUDE.md` et `docs/` en place.
> Périmètre resserré : **deux livrables seulement d'ici le 26 août**.

---

Tu travailles sur **TOKAM**, un système numérique de mise à l'échelle du programme national
camerounais de parentalité positive, candidat au Concours d'Innovation « Parentalité Positive »
de l'UNICEF Cameroun et du MINPROFF. La soumission est prévue le **30 août 2026**, et le code
s'arrête le **26 août** — après cette date, plus une ligne, on rédige.

**Avant d'écrire quoi que ce soit, lis dans cet ordre :** `CLAUDE.md`, puis
`docs/02-CONCEPT-TOKAM.md`, `docs/03-ARCHITECTURE-TECHNIQUE.md`,
`docs/08-SCOPE-MVP-18-JOURS.md`. Résume-moi ensuite en dix lignes le principe fondateur du
produit et le périmètre exact de ce qu'on construit, et attends ma validation.

## Le périmètre. Deux choses, pas quatre.

Le document `docs/02` décrit quatre briques. **On n'en construit que deux d'ici le 26 août.**
Les deux autres (Studio, Pilotage) restent des maquettes. Ne les code pas, ne les échafaude pas,
ne crée pas leurs dossiers.

**Livrable 1 — `apps/terrain` : le lecteur de session hors ligne.**
Application Flutter Android, fonctionnant **entièrement en mode avion**, sur le **seul module 8,
Discipline positive**. Elle doit permettre à un relais communautaire de dérouler une séance
conforme au guide du MINPROFF : séquences enchaînées avec leurs minutages, lecture des
enregistrements audio en langue locale, boîte à images, saisie des présences, contrôle de
fidélité auto-renseigné, génération du certificat. C'est la démonstration de la thèse du projet.

**Livrable 2 — `apps/demo-voix` : la démo du moteur de récupération audio.**
Page web unique, déployable sur VPS. On pose une question en français, en pidgin ou en yemba
(saisie texte, et sélection dans une liste de questions types), le système renvoie **le segment
audio humain** le plus proche, avec son module d'origine et son score. Rien d'autre : pas
d'authentification, pas de tableau de bord, pas de compte utilisateur.

## Contraintes absolues, non négociables

- **Aucune synthèse vocale.** Le système _retrouve_ des enregistrements humains, il n'en génère
  jamais. Si une tâche semble exiger de générer de la voix en langue camerounaise, arrête-toi et
  signale-le-moi.
- **Aucune fonctionnalité qui suppose une connexion.** L'app doit être testable en mode avion dès
  le premier jour.
- **Aucune donnée identifiant un enfant.** Jamais, nulle part.
- **Aucun contenu inventé.** Le module 8 vient du guide officiel du MINPROFF. Si le texte te
  manque, mets `TODO_CONTENU_MINPROFF` et dis-moi précisément quoi extraire du guide. Ne comble
  jamais un trou par une invention : ce projet sera jugé sur son exactitude vis-à-vis d'un
  programme public existant.
- **Interfaces relais et parent :** cible tactile ≥ 64 px, texte ≥ 18 px, une action par écran,
  icône et audio en complément de tout libellé.

## Mission de cette première session — et rien d'autre

**1. Outillage.** Vérifie l'environnement et propose-moi une liste de skills à installer depuis
https://www.skills.sh en suivant `docs/09-OUTILLAGE-CLAUDE-CODE.md`. Cherche au minimum du
Flutter, du TDD et de l'accessibilité. N'installe rien sans mon accord, et montre-moi le
`SKILL.md` de chacun avant.

**2. Monorepo minimal.** pnpm workspaces, TypeScript strict, ESLint, Prettier, Vitest. Deux
paquets seulement : `packages/core` et `packages/contenu`. Les apps viendront après.

**3. `packages/core` — le modèle de domaine.** C'est la pièce la plus importante de la session,
parce que tout le reste en dépend, y compris les enregistrements audio qu'on démarre en
parallèle. Types et schémas Zod pour :

- `Module` : numéro, titre, objectifs, durée totale, slogan, devoir à domicile
- `Sequence` : ordre, durée en minutes, type (`accueil`, `evaluation_devoir`, `objectifs`,
  `brainstorming`, `conte`, `jeu_de_role`, `travaux_groupe`, `brise_glace`, `evaluation_session`,
  `devoir`, `cloture`), script d'animation, responsable (`animateur`, `participants`, `les_deux`),
  support optionnel (image, audio)
- `SegmentAudio` : identifiant, module, séquence, **langue** (`fr`, `en`, `pcm`, `ybb`),
  transcription, chemin du fichier, locuteur, consentement, statut de validation
- `Presence`, `ControleFidelite`, `Certificat`, `GroupeSoutienParental`

Le certificat n'est délivré que si le parent a assisté à **toutes** les sessions — c'est une
règle du guide, pas une option produit.

**4. `packages/contenu` — la structure du module 8** en JSON conforme aux schémas, champs de
contenu marqués `TODO_CONTENU_MINPROFF` là où le texte officiel me manque, avec la liste précise
de ce que je dois extraire du guide.

**5. Le script d'enregistrement du corpus.** Génère, à partir de la structure du module 8, un
fichier `corpus/module-08-a-enregistrer.md` : la liste numérotée des phrases à enregistrer, avec
leur identifiant de segment, prête à être posée devant un locuteur. J'en ai besoin **aujourd'hui**,
c'est le chemin critique du projet.

**6. Les tests du moteur de session** : enchaînement des séquences, cumul des durées, règle du
certificat, calcul du taux de fidélité.

## Les sessions suivantes, pour que tu saches où on va

- Session 2 — `apps/terrain` : navigation, lecteur de séquence, minuteur, lecture audio locale
- Session 3 — `apps/terrain` : présences, fidélité, certificat, base SQLite locale
- Session 4 — `apps/demo-voix` : index vectoriel, recherche, restitution du segment
- Session 5 — déploiement VPS, APK de démonstration, captures

## Méthode

- Propose ton plan, attends ma validation, puis exécute.
- Un commit par unité logique, message en français, impératif présent.
- Consigne chaque décision d'architecture dans `docs/adr/NNNN-titre.md`.
- Quand tu ne sais pas, demande.
