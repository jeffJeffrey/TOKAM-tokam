# 08 — Perimetre du prototype : 13 → 31 aout 2026

## Le principe de ce decoupage

Tu dois produire **deux livrables de poids egal** : un prototype et un dossier de ~2 500 mots
argumentes avec budget et plan de travail. La plupart des candidats vont soigner le premier et
bacler le second. Le formulaire note les deux. **Repartition visee : 60 % du temps sur le code,
40 % sur le dossier.**

Stade declare au formulaire : **Functional prototype**.

## Ce qui doit reellement fonctionner

> **Revision du 13 aout 2026.** Le perimetre code est ramene de quatre briques a deux. Le code
> s'arrete le 26 aout, pas le 31 : treize jours ne portent pas quatre applications plus un
> corpus audio a enregistrer. C'est la regle de coupe ci-dessous, appliquee par anticipation
> plutot que subie en fin de course. Voir `docs/adr/0001-monorepo-pnpm-avec-deux-paquets.md`.

- **TOKAM Terrain** — Flutter, hors-ligne, **un seul module de bout en bout : le Module 8,
  Discipline positive** (le plus parlant : 87 % des Camerounais jugent la force physique
  justifiee). Deroule minute par minute, audio, boite a images, presences, fidelite, certificat.
- **TOKAM demo-voix** — page web unique, deployee sur le VPS. On pose une question en francais,
  en pidgin ou en yemba (saisie texte ou choix dans une liste de questions types), le systeme
  renvoie le **segment audio humain** le plus proche, avec son module d'origine et son score.
  Ni authentification, ni compte, ni tableau de bord.

## Ce qui reste maquette et video — et pourquoi c'est assume

- **TOKAM Studio** — maquette. Le mecanisme de collecte est demontre autrement, et mieux : par
  le corpus reellement enregistre (`corpus/module-08-a-enregistrer.md`) et par la fiche de
  consentement. C'est la reponse a la Q12 ; elle ne demande pas une interface web pour tenir.
- **TOKAM Pilotage** — maquette, avec le jeu de donnees du pilote simule. Premiere brique coupee
  par la regle ci-dessous.
- **L'API NestJS + pgvector** — hors perimetre code. `demo-voix` porte son index vectoriel
  pre-calcule : une dependance serveur de moins pour une demonstration qui doit tenir devant un
  jury, et une coherence de plus avec la these hors-ligne.
- Les neuf autres modules : maquettes.
- **Le SVI telecom reel (code court MTN / Orange)** : impossible en 18 jours, et c'est
  precisement la reponse a la **Q2** du formulaire — _« nous avons besoin que les organisateurs
  facilitent l'acces a un code court aupres de MTN et Orange Cameroun »_. Demander quelque chose
  de precis et realiste montre qu'on connait le terrain ; ne rien demander donne l'air naif.

## Calendrier

| Jours       | Chantier                                                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 13–14 aout  | Verification du formulaire en ligne (champ document legal). Contact des locuteurs yemba. Monorepo, `packages/core`, `packages/contenu`, fiche de corpus. |
| 15–17 aout  | **Extraction du Module 8 depuis le guide** (voir `docs/EXTRACTION-GUIDE-MODULE-08.md`). **Premieres seances d'enregistrement** : francais, pidgin, yemba. |
| 18–21 aout  | `apps/terrain` : moteur de session hors-ligne, lecture audio, presences, fidelite, certificat.                                                            |
| 22–24 aout  | `apps/demo-voix` : index vectoriel pre-calcule, recherche, restitution du segment audio humain.                                                           |
| 25–26 aout  | Deploiement VPS, APK de demonstration, captures. Durcissement, tests. **Le code s'arrete le 26 au soir.**                                                 |
| 27–28 aout  | **Redaction du dossier** : Q1 a Q15, budget, plan de travail.                                                                                             |
| 29–30 aout  | Tournage et montage de la video de demonstration (2–3 min). Relecture par la psychologue. Test utilisateur avec 2 ou 3 vrais parents.                     |
| **31 aout** | **Soumission avant 18 h**, pas 23 h. Le formulaire ferme a 23h59 et ne se rouvre pas.                                                                     |

## Regle de coupe

Pilotage et Studio sont deja coupes (revision du 13 aout). S'il reste du retard, on coupe dans
cet ordre : `demo-voix` (repli sur maquette video) → nombre de langues (garder francais + yemba).
**On ne coupe jamais Terrain hors-ligne** :
c'est la demonstration de la these.
