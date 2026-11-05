# 0002 — Le contenu officiel manquant est marque, jamais comble

Date : 2026-08-13
Statut : accepte

## Contexte

Le module 8 vient du guide du facilitateur du MINPROFF, document public. Le texte officiel n'est
pas encore transcrit dans le depot. Un modele de langue produit sans effort un script d'animation
plausible sur la discipline positive — et c'est precisement le danger : plausible, conforme au
ton du guide, et faux. Le concours evalue la conformite a un programme national existant, et le
corpus audio se grave a partir de ces textes. Une phrase inventee enregistree par une locutrice
yemba devient tres difficile a rattraper.

## Decision

Tout champ de contenu dont le texte officiel manque porte la chaine exacte
`TODO_CONTENU_MINPROFF`, suivie de la consigne d'extraction correspondante.

- `estATranscrire()` et `reperterLesTrous()` (`packages/core/src/marqueurs.ts`) reperent ces
  champs par programme.
- Les durees non relevees valent `null`, jamais une valeur plausible. `verifierMinutage()` les
  signale au lieu de les lisser.
- Le generateur de corpus refuse de produire une phrase a enregistrer pour un champ marque : il
  imprime un avertissement a la place.
- `docs/EXTRACTION-GUIDE-MODULE-08.md` tient la liste de ce qu'il reste a relever dans le PDF.

## Consequences

- Le module 8 est aujourd'hui structurellement complet et textuellement vide. C'est visible, et
  c'est voulu.
- Un test de `packages/contenu` verifie que les trous sont recenses. Il devra etre inverse
  (« aucun trou ne subsiste ») avant la mise sur le terrain.
- La seance d'enregistrement ne peut pas demarrer sur les sequences pedagogiques tant que le
  point B de la fiche d'extraction n'est pas rempli. C'est le chemin critique du projet.
