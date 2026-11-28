# Séance d'enregistrement — démo du pitch (TOKAM Voix)

Locuteur : Jelf (natif yemba, parle français, pidgin, anglais). 12 clips par langue, 20 à 45 s chacun.
**Priorité : français → yemba → pidgin → anglais.** Si le temps manque, l'anglais peut attendre.

## Avant de commencer (2 minutes)

1. **Le consentement d'abord** — fichier `consentement-jelf` : dis, en français :
   « Je m'appelle Jelf, je suis locuteur natif du yemba. J'accepte que ma voix soit enregistrée
   et utilisée dans TOKAM pour accompagner les parents dans le cadre du programme national de
   parentalité positive. Je sais que je peux retirer mon accord à tout moment. Nous sommes le
   [date]. » C'est ce fichier qui prouve au jury qu'aucune voix n'entre au corpus sans accord.
2. Pièce calme, avec des tissus (une chambre vaut mieux qu'un salon vide). Téléphone à 20 cm,
   mode avion. N'importe quel format convient (m4a, ogg, wav, mp3) : je convertis.
3. **Ne traduis pas mot à mot.** Dis-le comme tu le dirais à une maman de Dschang, avec tes
   tournures et tes proverbes. Ton chaleureux, posé, pas de lecture monotone.
4. Nom de fichier = identifiant + langue : `m08-r01-frapper-ybb.m4a`. Si c'est trop long à
   renommer sur le téléphone, enregistre **dans l'ordre de cette liste** et envoie-moi les
   fichiers : je renomme.

Suffixes : `fr` français · `ybb` yemba · `pcm` pidgin · `en` anglais.

---

## A. La ligne téléphonique (le « serveur vocal »)

| # | Identifiant | Ce qu'il faut dire (référence en français) |
|---|---|---|
| 1 | `ivr-01-accueil` | « Bonjour, et bienvenue sur TOKAM, la ligne de la parentalité positive du ministère de la Promotion de la Femme et de la Famille. Ici, ce sont de vraies voix de chez nous qui vous parlent. » |
| 2 | `ivr-02-langue` | **Une seule phrase, dans la langue du clip** : fr « Pour le français, tapez 1. » · en « For English, press 2. » · pcm « For pidgin, press 3. » · ybb « Pour le yemba, tapez 4. » (dit en yemba) |
| 3 | `ivr-03-menu` | « Pour écouter le conseil de la semaine, tapez 1. Pour choisir un sujet, tapez 2. Si un enfant est en danger, tapez 9. Pour parler à un relais de votre commune, tapez 0. » |
| 4 | `ivr-04-themes` | « Choisissez votre sujet. Tapez 1 : mon enfant désobéit, est-ce que je dois le frapper ? Tapez 2 : comment féliciter mon enfant. Tapez 3 : mon enfant fait des caprices. Tapez 4 : mettre des règles à la maison. » |
| 5 | `ivr-05-question` | « Vous pouvez aussi poser votre question avec vos mots. Après le bip, parlez, puis tapez dièse. » *(pas en yemba : pas de reconnaissance vocale en yemba, on navigue par touches)* |
| 6 | `ivr-06-je-ne-sais-pas` | « Je n'ai pas encore de réponse validée par le ministère pour cette question. Je ne veux pas vous dire n'importe quoi. Je transmets votre demande au relais de votre commune, qui va vous rappeler. » |
| 7 | `ivr-07-alerte` | « Merci d'avoir appelé. Si un enfant est en danger, restez en ligne : nous vous mettons tout de suite en relation avec un travailleur social du centre social de votre commune. Vous n'êtes pas seul. » |
| 8 | `ivr-08-au-revoir` | « Merci d'avoir appelé TOKAM. Parlez-lui, écoutez-le : c'est comme ça qu'un enfant grandit bien. À bientôt. » |

## B. Les réponses — Module 8 « Discipline positive » (fidèles au guide MINPROFF, p. 86-92)

| # | Identifiant | Ce qu'il faut dire (référence en français) |
|---|---|---|
| 9 | `m08-r01-frapper` | « Frapper un enfant n'arrête pas les mauvais comportements. Une bonne discipline ne veut pas dire châtiment. Les punitions qui font mal abîment le développement de l'enfant : son corps, son esprit et ses émotions. Les enfants ne naissent pas en connaissant les règles : ils ont droit à l'erreur, et c'est à nous de les guider. Il existe d'autres méthodes qui marchent mieux : féliciter les bons comportements, ignorer les caprices, et mettre des règles claires à la maison. » |
| 10 | `m08-r02-feliciter` | « Les enfants répètent les comportements pour lesquels on les félicite. Quand votre enfant fait quelque chose de bien, dites-le-lui tout de suite, avec chaleur. Par exemple, s'il revient avec 16 de moyenne alors que vous espériez 18, dites : "Félicitations champion ! Je sais que tu as donné le meilleur de toi-même. Je suis fier de toi !" La louange et l'amour aident son cerveau à bien se développer. » |
| 11 | `m08-r03-ignorer` | « Quand un jeune enfant fait un caprice, il cherche votre attention. Il y a trois étapes. Un : ignorez le mauvais comportement — ne le regardez pas, ne lui parlez pas, occupez-vous à autre chose. Deux : tenez bon jusqu'au bout, même s'il crie plus fort au début ; c'est lui qui va se lasser. Trois : dès qu'il s'arrête, félicitez-le : "J'aime vraiment quand tu es tranquille. Je suis fier de toi, mon enfant." » |
| 12 | `m08-r04-regles` | « Pour les règles à la maison, trois conseils. Un : asseyez-vous en famille, fixez des limites claires, et expliquez ce qui se passe si on ne les respecte pas. Deux : si votre enfant fait une bêtise, restez calme et dites-lui clairement d'arrêter et quoi faire à la place, par exemple : "Arrête de casser les choses, va puiser de l'eau." Félicitez-le s'il arrête. Trois : ayez des attentes réalistes : enfants comme adultes, on fait tous des erreurs. » |
| 13 | `m08-r05-conseil-semaine` | « Le conseil de la semaine : félicitez vos enfants pour leurs bons comportements. Ne les tapez pas : nous l'avons vu, c'est inutile pour arrêter les mauvais comportements. Ignorez les caprices. Et mettez en place des règles à la maison. » |

Total : 1 consentement + 13 clips × 4 langues (12 en yemba, sans le n° 5) = **52 fichiers**.
Version minimale pour la démo : consentement + n° 1, 2, 3, 4, 6, 7, 9, 10 en **français et yemba**.

## Après la séance

Mets tous les fichiers dans un dossier (ou envoie-les sur le PC) : je les convertis en Opus
48 kHz mono normalisés, je les range dans `apps/demo-voix/corpus-audio/` et l'index est
régénéré automatiquement. Note aussi, si tu peux, la transcription approximative de ce que tu
as dit en yemba et en pidgin : elle sert à la recherche (les mots-clés).
