# TOKAM — script oral du 1er décembre

5 min de présentation (slides 1 à 11) · 5 min de démo (puis slide 12) · 10 min de questions.
Rythme : environ 130 mots par minute. Parle lentement, regarde la salle, pas l'écran.
Pour avancer : flèche droite, Espace ou un clic. Pour reculer : flèche gauche.

---

## Slide 1 — TOKAM · 0:00 → 0:25

> Bonjour. Je m'appelle Jelf. Mon projet s'appelle TOKAM : en pidgin, « parle-lui ».
> Parler à son enfant, au lieu de le frapper. Écoutez d'abord.

**Geste :** clic sur « Écouter une vraie voix en yemba » (12 secondes). Laisse jouer.

> C'est une vraie voix, en yemba. Pas une machine.

## Slide 2 — Qui je suis · 0:25 → 0:50

> J'ai 23 ans. Je vis à Dschang et je parle yemba, la langue des parents de la Menoua.
> Je suis développeur, avec un master en intelligence artificielle de l'Université de Dschang.
> J'ai construit les quatre pièces de TOKAM. Avec moi : une psychologue pour la protection
> de l'enfant, l'Université de Dschang pour vérifier les langues, et des locuteurs natifs
> pour les voix, toujours avec leur accord.

## Slide 3 — Le problème (1) · 0:50 → 1:25

> Le programme du MINPROFF marche. Mais regardez comment. Un facilitateur formé. Vingt
> parents. Treize séances de deux heures.
> Visons un million de parents. Divisé par vingt : cinquante mille groupes. Fois treize :
> six cent cinquante mille séances. Et à chaque séance, une fiche de présence sur papier.
> Six cent cinquante mille fiches. Personne ne les additionne.

## Slide 4 — Le problème (2) et l'idée · 1:25 → 2:00

> Le message existe déjà. Le blocage, c'est le facilitateur. Il n'y en a pas assez. Une
> séance est longue à préparer. Le suivi est sur papier. Et beaucoup de parents ne lisent
> pas, n'ont pas de smartphone, parlent une langue locale.
> Mon idée : multiplier les facilitateurs. Donner à n'importe quel relais du village un
> outil qui le guide minute par minute, avec de vraies voix dans la langue des parents.
> Comme ça, il anime la séance comme un expert.

## Slide 5 — Les pièces 1 et 2 · 2:00 → 2:30

> TOKAM, c'est quatre pièces. Un : l'application du relais. Elle marche sans réseau. Elle
> lui dit quoi faire, minute par minute. Elle prend les présences et donne le certificat.
> Deux : TOKAM Voix. Le parent appelle depuis un téléphone simple. Il tape une touche, ou
> il pose sa question. Et il entend une vraie voix, dans sa langue.

(Ne clique pas sur « Écouter la réponse » : tu la fais entendre pendant la démo.)

## Slide 6 — Les pièces 3 et 4 · 2:30 → 2:55

> Trois : la plateforme. Les treize séances du guide, prêtes à animer, et le tableau de
> bord du ministère. Quatre : le studio des voix. Des mères et des pères enregistrent les
> réponses du guide dans leur langue. Leur accord est enregistré d'abord. Une deuxième
> personne vérifie. Puis le ministère valide.

## Slide 7 — La règle d'or · 2:55 → 3:20

> Et voici la règle d'or. L'IA ne fabrique jamais de voix ni de conseil. Le parent pose
> une question. L'IA choisit la bonne réponse dans le guide. Et le parent entend une vraie
> personne. Si elle ne sait pas, elle le dit, et elle passe la main à un humain. Enfant en
> danger : tout de suite, un humain.

## Slide 8 — Pour qui · 3:20 → 3:40

> TOKAM est fait pour les parents qu'on oublie souvent. Celui qui ne lit pas : tout est dit
> à voix haute. Celui qui n'a pas de smartphone : un simple appel. Celui qui parle yemba
> aujourd'hui, pidgin demain. Et celui qui vit avec un handicap : du son, des images, de
> gros boutons.

## Slide 9 — Impact et suivi · 3:40 → 4:00

> Et le ministère voit enfin ses chiffres. Les parents inscrits. Les présences. Les modules
> terminés. Les certificats. Les appels. Et les alertes d'enfants en danger. Tout remonte
> seul, dès que le réseau passe. Plus de fiches à additionner.

## Slide 10 — Faisable et pas cher · 4:00 → 4:35

> C'est faisable tout de suite. Douze semaines après la signature. Trois communes de la
> Menoua, soixante relais, deux mille quatre cents parents. Le budget : cinq millions
> vingt-quatre mille francs CFA. Environ deux mille quatre-vingt-treize francs par parent.
> Ensuite, environ six cents francs par parent dans une nouvelle région. Le code est
> ouvert, le ministère en est propriétaire, et il n'y a pas d'abonnement.

## Slide 11 — Démo · 4:35 → 4:45

> Assez parlé. Je vous montre, en trois temps : l'application en mode avion, un appel en
> yemba, et le tableau de bord.

---

## La démo — 5 minutes, geste par geste

### Avant de monter (à faire dans la salle, 15 min avant)

- [ ] Téléphone chargé, app TOKAM Terrain ouverte sur l'accueil, **mode avion activé**.
- [ ] Téléphone affiché à l'écran (câble + scrcpy, ou caméra de table). Sinon : tu le
      montres de près au premier rang et tu décris.
- [ ] Ordinateur, Chrome, 4 onglets dans cet ordre :
      1. la présentation (plein écran) ;
      2. https://tokam-voix.vercel.app (page chargée) ;
      3. https://tokam-plateforme.vercel.app/pilotage (**déjà connecté**) ;
      4. `secours/TOKAM-Voix-sans-internet.html` (ouvert d'un double-clic).
- [ ] Son de l'ordinateur au maximum, testé avec le bouton ▶ de la slide 1.
- [ ] Partage de connexion du téléphone prêt, au cas où le Wi-Fi de la salle tombe
      (mais attention : le téléphone de la démo reste en mode avion).

### Temps 1 — L'app du relais, en mode avion · 0:00 → 1:45

1. Montre l'icône avion en haut du téléphone.
   > « Le téléphone est en mode avion. Aucun réseau. »
2. Accueil → **Commencer la séance** (module 8, Discipline positive).
3. Liste de présence : touche 3 parents.
   > « Le relais touche le parent, c'est tout. Pas besoin d'écrire. »
4. **Démarrer la séance** → montre le minuteur et le texte de la séquence.
   > « L'app lui dit quoi dire et combien de temps. Il suit le guide, minute par minute. »
5. Avance d'une ou deux séquences, puis va à la fin de la séance.
6. Fin de séance : « Séance signée et enregistrée », certificats.
   > « La règle du guide est appliquée toute seule : certificat seulement pour qui a tout suivi. »
7. Onglet **Envoi** : la séance attend.
   > « Elle partira vers le ministère dès que le réseau revient. »

### Temps 2 — L'appel, en yemba · 1:45 → 3:15

1. Onglet 2 (TOKAM Voix) → **Appeler depuis le navigateur** → **Appeler**.
   > « Je suis une maman de Fongo-Tongo, avec un petit téléphone à touches. J'appelle. »
2. L'accueil joue. Tape **4** (yemba).
3. Le menu joue en yemba. Tape **2** (choisir un sujet), puis **1**.
4. La réponse en yemba joue : « Faut-il frapper un enfant qui désobéit ? ». Laisse
   15 secondes, puis :
   > « C'est la réponse du guide, module 8. Enregistrée par une vraie personne. Rien n'est inventé. »
5. Tape **9**.
   > « Le 9, c'est “enfant en danger”. Là, pas de machine : on passe à un humain. »
6. **Raccrocher**.

### Temps 3 — Le tableau de bord · 3:15 → 4:45

1. Onglet 3 (tableau de bord).
   > « Voici ce que voit le ministère. »
2. Montre en haut : parents inscrits, assiduité, certificats, fidélité au guide.
3. Clique sur **Dschang** : les chiffres d'une seule commune.
4. Descends : progression des parents, carte des communes, alertes.
5. Montre le bouton **Exporter (CSV MINPROFF)**.
   > « Le ministère exporte des totaux. Jamais le nom d'un parent ou d'un enfant. »
6. Si tu as le temps : **Espace cours** → module 8 → **Mode parent** (gros boutons, audio).

### Clôture · 4:45 → 5:00

Reviens à l'onglet 1, flèche droite → **slide 12**.

> On ne multiplie pas le message. On multiplie le facilitateur. TOKAM : parle-lui. Merci.

### Plan B sans réseau

| Si… | Alors… |
|---|---|
| Pas d'Internet dans la salle | Active le partage de connexion de **ton deuxième téléphone** (ou de l'ordinateur). |
| Toujours pas d'Internet pour l'appel | Onglet 4 : `secours/TOKAM-Voix-sans-internet.html`. Même appel, mêmes voix, sans Internet : 4, puis 2, puis 1, puis 9. |
| Toujours pas d'Internet pour le tableau de bord | Reviens à la **slide 9** (capture) : « Voici le tableau de bord, en ligne sur tokam-plateforme.vercel.app. » |
| Le téléphone ne s'affiche pas à l'écran | Montre la **slide 5** (captures de l'app), puis tends le téléphone au premier rang. L'app marche sans réseau : elle ne peut pas tomber en panne de connexion. |
| Pas de son | Montre le texte affiché à l'écran de l'appel et dis : « Une vraie voix lit cette réponse, en yemba. » |
| L'ordinateur plante | Ouvre `TOKAM-presentation.pdf` sur n'importe quel ordinateur (mode plein écran du lecteur PDF). |

## Pendant les questions

Après la slide 12, la flèche droite affiche 4 annexes :
**Annexe 1** budget détaillé · **Annexe 2** plan des 12 semaines · **Annexe 3** protection
des données · **Annexe 4** risques et réponses. Flèche gauche pour revenir.
