#!/usr/bin/env bash
# Publie la vitrine sur https://tokam-parentalite.vercel.app
#
#   ./scripts/deployer-vercel.sh
#
# Site entièrement statique (apps/vitrine) : une page, ses images WebP, deux
# enregistrements audio et les polices. Rien à construire, aucun secret.
# Les anciennes adresses restent valides grâce aux redirections de
# deploiement/vercel.json :
#   /voix/  -> https://tokam-voix.vercel.app
#   /apk/*  -> https://tokam-plateforme.vercel.app/apk/*
#   /cours, /pilotage -> la Plateforme
# L'envoi pèse environ 1,5 Mo : il passe sur une connexion mobile limitée.
set -euo pipefail

racine="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$racine"

# Dossier de sortie fixe : Vercel tire le nom du projet du dossier déployé,
# donc un répertoire temporaire donnerait un nom de projet illisible.
sortie="$racine/deploiement/site"
rm -rf "$sortie"
mkdir -p "$sortie"

cp -r apps/vitrine/. "$sortie/"

# Les fichiers audio sont exclus de git (*.mp3, *.opus) : si la copie locale
# manque, on reprend les enregistrements du corpus de TOKAM Voix.
mkdir -p "$sortie/audio"
for f in m08-r01-frapper-ybb m08-r01-frapper-fr; do
  for ext in opus mp3; do
    [ -f "$sortie/audio/$f.$ext" ] || cp "apps/demo-voix/corpus-audio/$f.$ext" "$sortie/audio/"
  done
done
cp deploiement/vercel.json "$sortie/vercel.json"

# Le lien du projet doit se trouver DANS le dossier déployé, sinon Vercel
# déduit le nom du projet du nom de dossier et en crée un nouveau.
cp -r "$racine/deploiement/lien-vercel" "$sortie/.vercel"

echo "Contenu envoyé : $(du -sh "$sortie" --exclude=.vercel | cut -f1)"
echo "Déploiement…"
(cd "$sortie" && vercel deploy --prod --yes)

echo
echo "En ligne : https://tokam-parentalite.vercel.app"
