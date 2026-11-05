# Livrables TOKAM

Concours d'innovation « Parentalite positive » — UNICEF Cameroun x MINPROFF.
Etat au 14 aout 2026.

## En ligne

**<https://tokam-parentalite.vercel.app>**

La demo du moteur de recuperation audio, et les deux APK en telechargement direct.
Site entierement statique : aucune API, aucune base de donnees, aucun secret.

Mise a jour : `./scripts/deployer-vercel.sh`

## Ce qui fonctionne reellement

| Livrable | Etat | Ou |
|---|---|---|
| **TOKAM Terrain** — app hors-ligne du relais | Fonctionnel, module 8 de bout en bout | `apk/` |
| **TOKAM demo-voix** — moteur de recuperation audio | Fonctionnel | `../apps/demo-voix` |
| TOKAM Studio — collecte du corpus | **Maquette** | — |
| TOKAM Pilotage — tableau de bord | **Maquette** | — |

Ce perimetre est celui de `docs/08` revise le 13 aout, et de `docs/adr/0001`.

## APK de demonstration

| Fichier | Appareils |
|---|---|
| `apk/tokam-terrain-armeabi-v7a.apk` | Android 32 bits, bas de gamme |
| `apk/tokam-terrain-arm64-v8a.apk` | Parc courant — **celui de la demonstration** |

`minSdk 21` (Android 5.0). Installation : `adb install -r <fichier>`, ou copie sur
le telephone et ouverture depuis le gestionnaire de fichiers.

**Ne pas distribuer l'APK universel** : il empile les trois architectures et pese
47 Mo pour rien.

## Captures

Voir `captures/README.md`. Prises sur Xiaomi M2101K9AG, Android 13, APK release.

## Pour la demonstration

Le deroule minute par minute est dans `docs/10-DEROULE-DEMONSTRATION.md`.
**A ne pas oublier :** appuyer une fois sur « Installer le jeu de demonstration »
avant de filmer, sinon le refus de certificat ne peut pas etre montre.

## Ce qui manque, honnetement

| Manque | Consequence | Qui le leve |
|---|---|---|
| **Aucun enregistrement au corpus** | Le bouton « Ecouter » identifie le bon segment mais ne joue rien. La moitie visible de la these manque. | Une seance d'enregistrement, des que la formule de consentement est validee |
| **Formule de consentement** | Bloque la premiere seance d'enregistrement | MINPROFF / protocole UNICEF |
| **Numero du travailleur social** | L'alerte de protection pointe vers un contact inexistant | Delegation regionale |
| **Boite a images du module 8** | Les supports visuels ne s'affichent pas | MINPROFF |
| **Sel de hachage de production** | Les numeros sont haches avec un sel public | A provisionner avant tout usage reel |

Les quatre premiers ne dependent plus du code.

## Documents

- `TOKAM-budget-pilote.pdf`
- `TOKAM-plan-de-travail.pdf`
