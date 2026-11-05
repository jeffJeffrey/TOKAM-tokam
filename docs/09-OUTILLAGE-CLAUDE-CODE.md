# 09 — Outillage Claude Code

## Installation

```bash
npm install -g @anthropic-ai/claude-code
cd tokam
claude
```

## Skills

Les skills sont des fichiers `SKILL.md` que Claude Code charge automatiquement selon le
contexte. Installes dans `.claude/skills/` (portee projet, versionnee avec le depot) ou dans
`~/.claude/skills/` (portee globale).

Le registre public est **https://www.skills.sh**. La CLI s'utilise ainsi, depuis la racine
du projet :

```bash
# Installation d'un skill dans le projet (sans -g)
npx skills add <organisation>/<depot>@<nom-du-skill> -y

# Exemple, avec le depot officiel Anthropic
npx skills add anthropics/skills@tdd -y
```

Le depot officiel d'Anthropic peut aussi etre ajoute comme marketplace de plugins depuis
Claude Code :

```
/plugin marketplace add anthropics/skills
/plugin install document-skills@anthropic-agent-skills
```

### Ce qu'il faut chercher pour ce projet

Parcourir https://www.skills.sh et retenir, s'ils existent et sont a jour, des skills couvrant :

- **Flutter** — conventions, architecture hors-ligne, tests widget
- **NestJS** — modules, DTO, validation, tests e2e
- **Next.js App Router** — server components, mise en cache
- **PostgreSQL / pgvector** — schema d'index vectoriel, requetes de similarite
- **TDD** — le moteur de session doit etre couvert par des tests
- **Accessibilite (a11y)** — contraste, cibles tactiles, lecteurs d'ecran

Ne pas installer un skill sans avoir lu son `SKILL.md`. Un skill mal calibre degrade la
qualite des sorties plus qu'il ne l'ameliore. Verifier la date de derniere mise a jour :
un skill Flutter ou Next.js de 2024 est perime.

## Fichiers de configuration du depot

```
tokam/
├── CLAUDE.md              # lu automatiquement a chaque session
├── .claude/
│   ├── skills/            # skills installes, versionnes avec le depot
│   └── settings.json      # permissions d'outils, hooks
└── docs/                  # la documentation que CLAUDE.md pointe
```

## Discipline de session

- Commencer chaque session en demandant a Claude Code de lire `CLAUDE.md` et le document
  `docs/` pertinent avant d'ecrire du code.
- Une session = un chantier du calendrier de `08-SCOPE-MVP-18-JOURS.md`. Ne pas melanger.
- Consigner les decisions d'architecture dans `docs/adr/` au fil de l'eau : c'est ce qui
  nourrira les reponses Q9 et Q10 du formulaire.
