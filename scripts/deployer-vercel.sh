#!/usr/bin/env bash
# Publie la demo et les APK sur https://tokam-parentalite.vercel.app
#
#   ./scripts/deployer-vercel.sh
#
# Le site est entierement statique : la page, son index de recuperation et les
# deux APK. Aucune variable d'environnement, aucun secret.
set -euo pipefail

racine="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$racine"

echo "Regeneration de l'index et du bundle…"
pnpm voix:index
pnpm --filter @tokam/demo-voix build

if [ ! -f livrables/apk/tokam-terrain-arm64-v8a.apk ]; then
  echo "APK manquants. Lancer d'abord :" >&2
  echo "  cd apps/terrain && flutter build apk --release --split-per-abi" >&2
  echo "  cp build/app/outputs/flutter-apk/app-arm64-v8a-release.apk ../../livrables/apk/tokam-terrain-arm64-v8a.apk" >&2
  exit 1
fi

# Dossier de sortie fixe : Vercel tire le nom du projet du dossier deploye,
# donc un repertoire temporaire donnerait un nom de projet illisible.
sortie="$racine/deploiement/site"
rm -rf "$sortie"

mkdir -p "$sortie/apk" "$sortie/voix"
# La vitrine a la racine, la demonstration du moteur sous /voix/.
cp -r apps/vitrine/. "$sortie/"
cp apps/demo-voix/index.html apps/demo-voix/demo-voix.js apps/demo-voix/index-corpus.json "$sortie/voix/"
cp livrables/apk/*.apk "$sortie/apk/"
cp deploiement/vercel.json "$sortie/vercel.json"

echo "Deploiement…"
# Le lien du projet doit se trouver DANS le dossier deploye, sinon Vercel
# deduit le nom du projet du nom de dossier et en cree un nouveau.
cp -r "$racine/deploiement/lien-vercel" "$sortie/.vercel"
(cd "$sortie" && vercel deploy --prod --yes --archive=tgz)

echo
echo "En ligne : https://tokam-parentalite.vercel.app"
