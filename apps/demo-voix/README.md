# TOKAM Voix

En ligne : **https://tokam-voix.vercel.app**

La ligne de la parentalité positive : « Appelez TOKAM depuis n'importe quel téléphone »
(numéro court en cours d'attribution) et « Essayez depuis le web ». **Aucune voix de
synthèse** : chaque réponse est un enregistrement humain (Jelf, locuteur natif yemba),
retrouvé par le moteur — jamais généré. Une voix non enregistrée s'affiche « bientôt disponible ».

**Aucun texte en yemba n'est affiché ni indexé** : personne dans l'équipe ne peut le transcrire
de façon fiable. Pour un clip yemba, la page montre « Ce que dit la voix (en français) » : le
texte de référence français remis au locuteur (`src/catalogue.ts`, miroir de
`scripts/studio-enregistrement/clips.json`). `voix:audio` refuse toute transcription.

| Écran | Ce qu'il montre |
|---|---|
| **Appeler depuis le navigateur** | Téléphone à touches. 8020 → accueil → langue (1 français, 4 yemba ; 2 et 3 « en cours d'enregistrement ») → menu (1 conseil de la semaine, 2 sujets, 9 enfant en danger, 0 relais) → sujets 1-4 → réponse. En français : « après le bip, parlez, puis # » (micro ou saisie). Clavier physique : 0-9 * #, Entrée, Échap. |
| **Question libre** | Texte ou voix (Whisper sur l'appareil ; pas de reconnaissance en yemba). Réponse dans la langue choisie, avec le « pourquoi » : jauges sens / mots-clés / confiance, seuil, texte retenu, source (module, page). |
| **Note vocale** | Comme sur une messagerie : note du parent → note vocale humaine validée en retour. Même moteur. |
| **Comment ça marche** (`#comment-ca-marche`) | Page partenaires : architecture, sécurité, protection de l'enfance, coût, voix, données. |
| **Confidentialité** (`#confidentialite`) | Politique de confidentialité et mentions légales. `404.html` pour les adresses inconnues. |

Liens directs : `?scene=question&q=...&langue=ybb`, `?scene=note`, `#comment-ca-marche`, `?ui=en`.

URL publiques (aucune en dur, lues au build par `outils/construire.mjs`) : `TOKAM_VOIX_URL`
(défaut https://tokam-voix.vercel.app, prévu https://voix.tokam.app), `TOKAM_PLATEFORME_URL`,
`TOKAM_VITRINE_URL` (lien masqué si vide), `TOKAM_SOURCE_URL`, `TOKAM_EVENEMENTS_URL`.

## Le moteur (src/recuperation/)

1. **Alerte d'abord** (`alerte-voix.ts`, ADR 0006) : détecteur de `@tokam/core` + motifs pidgin / anglais.
   Un signalement court-circuite tout → `ivr-07-alerte` + travailleur social.
2. **Fusion** (`fusion.ts`) : BM25 de `@tokam/core` (ADR 0005) + cosinus multilingual-e5-small.
   Sans modèle chargé, la décision est *exactement* la règle de `@tokam/core`.
3. **Seuil** 0,5 → sinon `ivr-06-je-ne-sais-pas` + relais de la commune. Une fiche parent
   du guide sans voix enregistrée n'est jamais lue : refus + mise en relation.

Calibrage (`tsx outils/calibrer.ts`) : 26 questions, aucune voix servie hors sujet, 16/17
questions du guide retrouvées (la 17ᵉ refusée).

Index (`index-voix.json`, `scripts/generer-index-voix.ts`) : fiches d'enregistrement, passages
du module 8, fiches parent des modules (packages/contenu `fichesParent`), formulations de
parents (fr / en / pcm) — aucune transcription, avec leurs vecteurs précalculés dans Chrome sans tête
(même bibliothèque que la page ; cache `outils/cache-embeddings.json`).

## Intégrer de nouveaux enregistrements — une commande

```bash
pnpm --filter @tokam/demo-voix voix:audio            # tout corpus/audio-brut/ -> corpus-audio/
pnpm --filter @tokam/demo-voix build && pnpm --filter @tokam/demo-voix deployer
```

- Entrée : `corpus/audio-brut/<identifiant>-<langue>.<webm|m4a|ogg|opus|mp3|wav|aac|3gp|amr>`.
  Les noms approximatifs sont reconnus (`R1 frapper yemba.m4a` → `m08-r01-frapper-ybb`).
  Aucune transcription n'est lue (un `.txt` ou `transcriptions.json` déposé est ignoré, avec un avertissement).
- **Mode « dans l'ordre de la fiche »** (fichiers non renommés) : `voix:audio --ordre fr,ybb`
  (ajouter `--consentement` si le 1er fichier est le consentement). Les fichiers sont triés par
  date d'enregistrement et attribués dans l'ordre de `corpus/SEANCE-PITCH-ENREGISTREMENT.md`
  (ivr-01 … ivr-08, m08-r01 … r05 ; pas d'ivr-05 en yemba). Vérifier d'abord avec `--essai`.
- Traitement ffmpeg : mono 48 kHz, silences de début/fin coupés, loudnorm -16 LUFS → `.opus`
  (32 kb/s) + `.mp3` de repli. Un fichier déjà converti et plus récent que la source est gardé
  (`--force` pour tout refaire). Le script régénère l'index et liste les clips manquants par langue.

## Construire, tester, capturer

```bash
bash outils/telecharger-modeles.sh                     # une fois : vendor/ (~190 Mo, non versionné)
pnpm --filter @tokam/demo-voix test                    # Vitest : machine DTMF, alerte, fusion, seuil
pnpm --filter @tokam/demo-voix voix:embeddings         # vecteurs des nouveaux textes (local)
pnpm --filter @tokam/demo-voix build                   # -> dist/ (statique)
pnpm --filter @tokam/demo-voix captures                # parcours + vérifications -> livrables/captures/voix-v3/
pnpm --filter @tokam/demo-voix captures -- --url https://tokam-voix.vercel.app   # en production
tsx outils/visuels.ts                                   # icônes PNG + og.png
tsx ../../scripts/generer-page-autonome.ts             # -> tokam-voix-autonome.html (7 Mo, hors-ligne, file://)
```

Hors-ligne : le service worker garde la page, l'index et les 52 fichiers audio dès la première
visite ; « Préparer le hors-ligne » charge en plus les deux modèles (118 + 41 Mo), servis par le
déploiement lui-même (`vendor/`), sans CDN. Statistiques anonymes : `POST` vers
`https://tokam-plateforme.vercel.app/api/voix/evenements` (désactiver : `TOKAM_EVENEMENTS_URL= pnpm build`).
