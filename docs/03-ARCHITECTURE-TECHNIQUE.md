# 03 — Architecture technique

## Vue d'ensemble

```
   PARENT                    RELAIS COMMUNAUTAIRE            MINPROFF / UNICEF
 telephone a touches         Android bas de gamme                navigateur
        |                            |                                |
   [ TOKAM Voix ]              [ TOKAM Terrain ]              [ TOKAM Pilotage ]
   SVI / DTMF / note vocale     Flutter, hors-ligne            Next.js
        |                            |                                |
        +-------------+--------------+----------------+---------------+
                      |                               |
                 [ TOKAM API ]  NestJS               [ TOKAM Studio ]  Next.js
                      |                               collecte du corpus audio
        +-------------+-------------+
        |             |             |
  PostgreSQL     pgvector      Stockage objet
  (sessions,     (index du     (segments audio
   presences,     corpus)       humains)
   fidelite)
```

## Le moteur de recuperation audio — la piece originale

1. Chaque phrase du guide officiel est enregistree par un locuteur natif → un **segment audio**
   avec sa transcription, son module, sa sequence, sa langue et son consentement.
2. Les transcriptions sont vectorisees (embeddings Mistral) et indexees dans pgvector.
3. Un parent pose une question. Selon le canal :
   - francais / pidgin : transcription par Whisper auto-heberge ;
   - yemba : pas d'ASR — navigation par menu a touches et mots-cles courts.
4. La requete est vectorisee et confrontee a l'index, **filtree par langue**.
5. Le systeme **renvoie le fichier audio humain** le plus proche, avec son module d'origine.
6. Si le score de similarite est sous le seuil, le systeme ne devine pas : il propose la mise
   en relation avec un travailleur social.

Aucune synthese vocale. Aucune generation en langue locale. Jamais.

## Hors-ligne d'abord (apps/terrain)

- Base locale SQLite via Drift. Le module complet — script, minutages, images, audio — est
  telecharge en un pack et fonctionne ensuite sans reseau.
- Les packs de langue sont partageables **d'appareil a appareil** par fichier ou Wi-Fi Direct :
  un relais qui descend en ville peut ravitailler dix collegues.
- Ecritures locales horodatees, synchronisation delta opportuniste, resolution de conflit par
  derniere ecriture gagnante sur les presences, fusion sur les compteurs.
- APK vise sous 25 Mo hors packs audio. **Mesure du 13 aout 2026**, build release par ABI :
  14,2 Mo en `armeabi-v7a`, 16,9 Mo en `arm64-v8a`. `minSdk = 21` compile — Android 5.0 est
  couvert, alors que Flutter 3.44 propose 24 par defaut. Ne pas distribuer l'APK universel :
  il empile les trois ABI et pese 47,6 Mo.

## Risques techniques et parades (matiere pour la Q10)

| Risque                                           | Parade                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Connectivite absente ou intermittente            | Architecture hors-ligne d'abord ; le reseau n'est requis pour aucune activite pedagogique                         |
| Pas d'ASR pour le yemba                          | Menu a touches et mots-cles ; l'ASR n'est requis que pour francais et pidgin                                      |
| Appareils bas de gamme, memoire faible           | Flutter, APK leger, audio en Opus basse debit, packs par module                                                   |
| Acces au code court SVI dependant d'un operateur | Demande explicite d'appui aux organisateurs (Q2) ; repli sur notes vocales WhatsApp et rappel manuel              |
| Dependance a un fournisseur d'IA                 | Embeddings remplacables ; le corpus audio et l'index restent notre propriete et fonctionnent avec un autre modele |
| Conseil inapproprie servi a un parent            | Impossible par construction : rien ne sort qui n'ait ete enregistre et valide humainement                         |
| Signalement de danger pour un enfant             | Detection de mots-cles d'alerte → routage immediat vers un contact humain, jamais de reponse automatique          |

## Deploiement

VPS existant, Docker Compose : `api`, `postgres` (avec pgvector), `minio` (objets), `caddy`
(TLS), `whisper` (transcription). Sauvegardes chiffrees quotidiennes. Les fronts Next.js sur
Vercel ou en conteneur sur le meme VPS.
