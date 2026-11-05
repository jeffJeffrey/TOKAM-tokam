# 04 — Identite visuelle

## Le brief de design

Le produit ne vit pas d'abord sur un ecran de designer. Il vit sur un Android a 45 000 FCFA,
en plein soleil, sous un manguier, entre les mains d'une relais communautaire, et sur des
cartes plastifiees imprimees en deux couleurs. **La charte est concue pour ces materiaux-la**,
pas pour une capture d'ecran de portfolio.

Reference visuelle assumee : les **enseignes peintes a l'email des marches camerounais** —
aplats francs, contours epais, deux ou trois couleurs, lisibles a vingt metres.

## Le symbole

Deux bulles de parole qui se chevauchent. La grande, indigo, est le parent. La petite, safran,
est l'enfant. Le chevauchement est la conversation — c'est tout le produit en une forme.

Trois raisons de le choisir :

- il tient a 16 px comme a 50 cm sur un t-shirt ;
- il fonctionne en une seule couleur, donc en serigraphie et en photocopie ;
- **il sert de bouton « ecouter » dans l'application**. Le logo est l'affordance. Pour un
  utilisateur non lettre, la marque et le mode d'emploi sont le meme objet.

Fichiers : `brand/logo-tokam.svg`, `brand/logo-tokam-mono.svg`.

## Couleurs

| Nom     | Hex       | Role                                                               |
| ------- | --------- | ------------------------------------------------------------------ |
| Indigo  | `#1F3A5F` | Couleur principale. La voix du parent, le registre institutionnel. |
| Encre   | `#12233A` | Texte. Contraste maximal sur fond papier.                          |
| Safran  | `#F2A516` | La voix de l'enfant. L'action. Le bouton ecouter.                  |
| Feuille | `#2E7D5B` | Validation, progression, certificat.                               |
| Brique  | `#C2452D` | Alerte, signalement de protection. Usage rare, jamais decoratif.   |
| Papier  | `#FDFCFA` | Fond.                                                              |
| Trame   | `#E7E3DB` | Separateurs et aplats secondaires.                                 |

L'indigo est volontairement plus profond et plus chaud que le bleu UNICEF : voisinage
institutionnel, sans mimetisme.

## Typographie

- **Display — Archivo**, graisse 800. Large, affichante, pensee pour l'affiche et le titre.
- **Texte — Noto Sans.** Ce choix est technique avant d'etre esthetique : Noto est la famille
  qui couvre correctement l'orthographe des langues camerounaises, caracteres speciaux et
  marques de ton compris. Une charte qui ne peut pas ecrire le yemba correctement
  contredirait la promesse du produit.
- **Donnees — Noto Sans Mono**, pour les tableaux de bord.

Plancher a 18 px dans toute interface destinee a un parent ou a un relais. Aucun texte plus
petit, nulle part.

## Regles d'interface

- Cible tactile minimale **64 px**. Doigt calleux, ecran raye, lumiere directe.
- **Une action par ecran.**
- Tout libelle est double d'une icone et d'un audio. Jamais d'ecran qui exige de savoir lire.
- Contraste minimal 7:1 sur le texte principal.
- Le bouton « ecouter » est toujours au meme endroit, toujours safran, toujours la meme forme.
- Mouvement reduit respecte (`prefers-reduced-motion`), navigation clavier visible sur le web.

## Iconographie

Puisee dans le materiel pedagogique du guide officiel plutot que dans une bibliotheque
generique : les deux lions, l'arbre des revenus et depenses, les aliments 5 etoiles, la
calebasse, le tabouret de veillee. Trait de 3 px, sans remplissage, coins arrondis.

Jetons machine : `brand/tokens.css`. Apercu : `brand/brand-preview.html`.
