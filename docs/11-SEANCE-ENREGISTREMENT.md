# 11 — Tenir la seance d'enregistrement

C'est le chemin critique du projet. Le code des deux livrables est fait ; **la voix
humaine, elle, n'existe pas encore**, et c'est la moitie visible de la these.

27 segments a enregistrer (9 sequences x francais, pidgin, yemba).
La liste exacte, prete a poser devant un locuteur : `corpus/module-08-a-enregistrer.md`,
regeneree par `pnpm corpus`.

## Le seul vrai blocage

**La formule de consentement.** Aucune voix ne peut entrer au corpus sans elle, et
elle ne peut pas etre redigee ici : elle engage le MINPROFF. A defaut d'une formule
validee, prendre celle du protocole de consentement eclaire de l'UNICEF et la faire
relire. C'est le point D1 de `docs/EXTRACTION-GUIDE-MODULE-08.md`.

Tant qu'elle manque, tout le reste attend.

## Ce qu'il faut, materiellement

- Un telephone recent ou un enregistreur, dans une piece sans echo — une chambre
  avec des tissus vaut mieux qu'un bureau vide.
- Le texte francais imprime, gros caracteres.
- De quoi consigner : pseudonyme, commune, langue, date, modalite du consentement.
  **Jamais de nom complet, jamais rien concernant un enfant.**

## La regle qui compte, a redire au locuteur

> Le locuteur **dit la phrase dans sa langue, avec ses propres tournures**.
> Il ne traduit pas mot a mot.

C'est ce qui distingue TOKAM d'une traduction automatique : ce qu'un parent entendra,
c'est ce qu'une mere de sa communaute lui dirait, avec le bon accent et les bons
proverbes. Un pidgin d'ecrit sonnerait faux et se verrait immediatement.

Corollaire : **le texte pidgin et yemba se cree pendant la seance**, il ne preexiste
pas. Il faut donc noter la transcription au fur et a mesure — c'est elle qui entrera
dans l'index de recuperation.

## Deroule propose

1. Recueillir et **enregistrer** le consentement, avant la premiere phrase.
2. Faire lire le texte francais une fois, en entier, pour que le locuteur comprenne
   de quoi il s'agit avant de le dire dans sa langue.
3. Enregistrer segment par segment. Une prise = un fichier = un identifiant.
   Nommer le fichier exactement comme l'identifiant : `m08-s02-science-ybb.wav`.
4. Noter la transcription de ce qui a ete dit, dans la langue.
5. Faire ecouter et valider par **un second locuteur natif** — c'est le mecanisme
   de validation du corpus, et la reponse a la Q12 sur la replicabilite.

Format : WAV 48 kHz mono a la prise, converti en Opus pour le pack de langue.

## Une fois les fichiers obtenus

```bash
# Deposer les .opus dans corpus/audio/ et dans apps/demo-voix/corpus-audio/
pnpm voix:index          # les segments enregistres passent a un lecteur audio
pnpm terrain:contenu     # synchronise le contenu vers l'app Flutter
```

Il restera a completer les transcriptions pidgin et yemba dans
`packages/contenu/src/modules/module-08.json` pour que la recherche fonctionne dans
ces langues — aujourd'hui l'index ne contient que le francais, et la page le dit.

## Priorite si le temps manque

La regle de coupe de `docs/08` s'applique aussi ici : garder **francais + yemba**.
Le francais fait fonctionner la demonstration ; le yemba prouve la these, parce que
c'est la langue pour laquelle aucune synthese vocale n'existe.

Et si vraiment il ne reste qu'une seance : **enregistrer le yemba**. Le francais, un
jury se l'imagine. Le yemba, non.
