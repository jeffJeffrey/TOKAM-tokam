#!/usr/bin/env bash
# Deploie la plateforme sur Vercel (projet tokam-plateforme) en mode « prebuilt » :
# le build se fait localement, seul le resultat (~6 Mo) est televerse — utile en 3G.
# Le projet Vercel a pour Root Directory apps/plateforme ; la CLI doit donc etre lancee
# depuis la racine du depot. Le lien .vercel de la racine est temporaire.
set -euo pipefail
ici="$(cd "$(dirname "$0")/.." && pwd)"
racine="$(cd "$ici/../.." && pwd)"
mkdir -p "$racine/.vercel"
cp "$ici/.vercel/project.json" "$racine/.vercel/project.json"
trap 'rm -rf "$racine/.vercel"' EXIT
cd "$racine"
vercel pull --yes --environment=production >/dev/null
vercel build --prod
vercel deploy --prebuilt --prod --yes
