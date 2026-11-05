# TOKAM

« Parle-lui » — pidgin camerounais.

Systeme numerique de mise a l'echelle du **programme national de parentalite positive** du
Cameroun (MINPROFF, appui UNICEF). Candidat au **Concours d'Innovation « Parentalite
Positive »**, depot avant le **31 aout 2026, 23h59 GMT+1**.

## La these

Le programme fonctionne. Ce qui ne passe pas a l'echelle, ce n'est pas le message — c'est le
facilitateur. TOKAM n'industrialise pas le contenu : il industrialise le facilitateur, et il
rend la parole au parent qui ne sait ni lire ni se connecter.

## Le principe fondateur

> L'IA ne genere jamais de parole en langue camerounaise. Elle retrouve la bonne parole,
> enregistree par un locuteur natif, validee par le MINPROFF.

## Les quatre briques

| Brique       | Pour qui                | Canal                           |
| ------------ | ----------------------- | ------------------------------- |
| **Terrain**  | Relais communautaires   | Android, 100 % hors-ligne       |
| **Voix**     | Parents sans smartphone | Appel vocal, SVI, notes vocales |
| **Studio**   | Locuteurs natifs        | Web leger — l'usine a langues   |
| **Pilotage** | MINPROFF, UNICEF        | Tableau de bord web             |

## Documentation

| Fichier                                     | Contenu                                                     |
| ------------------------------------------- | ----------------------------------------------------------- |
| `docs/00-CONTEXTE-CONCOURS.md`              | Regles, criteres, dates, choix declares                     |
| `docs/01-PROGRAMME-PARENTALITE-POSITIVE.md` | Le programme, ses 10 modules, ses contraintes, les chiffres |
| `docs/02-CONCEPT-TOKAM.md`                  | Le concept, le nom, le principe technique, le handicap      |
| `docs/03-ARCHITECTURE-TECHNIQUE.md`         | Architecture, moteur de recuperation audio, risques         |
| `docs/04-IDENTITE-VISUELLE.md`              | Charte, couleurs, typographie, regles d'interface           |
| `docs/05-DOSSIER-CANDIDATURE.md`            | Brouillons des 15 reponses du formulaire                    |
| `docs/06-BUDGET-PILOTE.md`                  | Budget chiffre, cout par parent, indicateurs                |
| `docs/07-PLAN-DE-TRAVAIL.md`                | Plan du pilote sur 3 mois, equipe, assurance qualite        |
| `docs/08-SCOPE-MVP-18-JOURS.md`             | Perimetre et calendrier jusqu'au 31 aout                    |
| `docs/09-OUTILLAGE-CLAUDE-CODE.md`          | Skills, configuration, discipline de session                |
| `PROMPT-CLAUDE-CODE.md`                     | Le prompt d'amorcage a coller dans Claude Code              |
| `CLAUDE.md`                                 | Instructions permanentes de l'agent                         |

Pieces du concours : `docs/assets/`.

## Demarrage

```bash
pnpm install
pnpm dev
```
