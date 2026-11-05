# TOKAM demo-voix

Demonstration du moteur de recuperation audio. **Une page, aucun serveur applicatif,
aucun appel reseau** : l'index voyage avec la page, elle fonctionne hors connexion.

## Ce qu'elle demontre

1. Une question de parent trouve **le segment enregistre le plus proche**, avec son
   module d'origine, sa sequence, son score et les mots qui ont fait la correspondance.
2. Hors du guide, le systeme **refuse de deviner** et propose un contact humain.
3. Un signalement de violence **court-circuite la recuperation** et route vers un
   travailleur social (`docs/adr/0006`).

Aucune synthese vocale nulle part : le systeme retrouve une voix humaine, il n'en
fabrique jamais.

## Construire

```bash
pnpm voix:index                        # index depuis packages/contenu
pnpm --filter @tokam/demo-voix build   # bundle esbuild
```

## Essayer en local

```bash
cd apps/demo-voix && python3 -m http.server 8080
```

Puis <http://localhost:8080>. Un lien profond ouvre la page sur une reponse :
`?q=Est-ce%20que%20je%20peux%20frapper%20mon%20enfant%20%3F&langue=fr`

## Deployer sur le VPS

```bash
# depuis la racine du depot
pnpm voix:index && pnpm --filter @tokam/demo-voix build
rsync -av --delete apps/demo-voix/ vps:/srv/tokam/demo-voix/
ssh vps 'cd /srv/tokam/demo-voix && docker compose up -d --build'
```

Le conteneur ecoute sur `127.0.0.1:8081`. Le reverse proxy existant (Caddy) termine
le TLS et publie le domaine. Il n'y a **ni variable d'environnement, ni secret, ni
base de donnees** a provisionner.

## Etat du corpus

Deposer les enregistrements dans `corpus-audio/`, un fichier par identifiant de
segment (`m08-s02-science-ybb.opus`), puis relancer `pnpm voix:index` : les entrees
dont le fichier existe passent de « pas encore au corpus » a un lecteur audio.
