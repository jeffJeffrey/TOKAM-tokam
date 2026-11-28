#!/usr/bin/env bash
# Construit et publie le site de TOKAM (apps/vitrine) sur le projet Vercel « tokam-site ».
#
#   ./scripts/deployer-vercel.sh            construit puis publie en production
#   ./scripts/deployer-vercel.sh --local    construit seulement (deploiement/site)
#
# Site entièrement statique : pages HTML, images WebP/AVIF, deux enregistrements
# audio, polices. Aucun secret. Les adresses (plateforme, voix, dépôt, domaine)
# viennent de apps/vitrine/liens.env, surchargeables par variables d'environnement.
# Les raccourcis /cours, /pilotage, /connexion, /voix, /apk, /code sont des
# redirections définies dans deploiement/vercel.json (mêmes jetons).
set -euo pipefail

racine="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$racine"
# shellcheck source=../apps/vitrine/liens.env
. apps/vitrine/liens.env

projet="${TOKAM_PROJET_VERCEL:-tokam-site}"
equipe="${TOKAM_EQUIPE_VERCEL:-team_eOISN1REFLgrMvW1uyGfRaWW}"

sans_barre() { printf '%s' "${1%/}"; }
site="$(sans_barre "$TOKAM_URL_SITE")"
plateforme="$(sans_barre "$TOKAM_URL_PLATEFORME")"
voix="$(sans_barre "$TOKAM_URL_VOIX")"
depot="$(sans_barre "$TOKAM_URL_DEPOT")"

# « Se connecter » : la page de connexion si elle répond, sinon l'accueil.
connexion="$plateforme$TOKAM_CHEMIN_CONNEXION"
code="$(curl -s -o /dev/null -m 15 -w '%{http_code}' "$connexion" || true)"
case "$code" in
  2*|3*) ;;
  *) echo "Note : $connexion répond $code, « Se connecter » pointe vers l'accueil de la plateforme."
     connexion="$plateforme/" ;;
esac

sortie="$racine/deploiement/site"
rm -rf "$sortie"
mkdir -p "$sortie"
cp -r apps/vitrine/. "$sortie/"
rm -f "$sortie/liens.env" "$sortie/CREDITS.md"

# Les fichiers audio sont exclus de git (*.mp3, *.opus) : si la copie locale
# manque, on reprend les enregistrements du corpus de TOKAM Voix.
mkdir -p "$sortie/audio"
for f in m08-r01-frapper-ybb m08-r01-frapper-fr; do
  for ext in opus mp3; do
    [ -f "$sortie/audio/$f.$ext" ] || cp "apps/demo-voix/corpus-audio/$f.$ext" "$sortie/audio/"
  done
done
cp deploiement/vercel.json "$sortie/vercel.json"

# Remplacement des jetons, dans les pages et dans la configuration Vercel.
find "$sortie" -type f \( -name '*.html' -o -name '*.json' -o -name '*.xml' -o -name '*.txt' \) -print0 |
  xargs -0 sed -i \
    -e "s#{{APK}}#$plateforme/apk/tokam-terrain-arm64-v8a.apk#g" \
    -e "s#{{APK32}}#$plateforme/apk/tokam-terrain-armeabi-v7a.apk#g" \
    -e "s#{{CONNEXION}}#$connexion#g" \
    -e "s#{{PLATEFORME_HOTE}}#${plateforme#https://}#g" \
    -e "s#{{VOIX_HOTE}}#${voix#https://}#g" \
    -e "s#{{PLATEFORME}}#$plateforme#g" \
    -e "s#{{VOIX}}#$voix#g" \
    -e "s#{{SITE}}#$site#g" \
    -e "s#{{DEPOT}}#$depot#g" \
    -e "s#{{CONTACT}}#$TOKAM_CONTACT#g"
if grep -rl '{{[A-Z_0-9]*}}' "$sortie" --include='*.html' --include='*.json' --include='*.xml' --include='*.txt'; then
  echo "Jeton non remplacé dans les fichiers ci-dessus." >&2; exit 1
fi

echo "Site construit dans $sortie ($(du -sh "$sortie" --exclude=.vercel | cut -f1))."
if [ "${1:-}" = "--local" ]; then
  echo "Aperçu : (cd deploiement/site && python3 -m http.server 8080)"
  exit 0
fi

# Le lien du projet doit se trouver DANS le dossier déployé, sinon Vercel
# déduit le nom du projet du nom de dossier.
lien="$racine/deploiement/lien-vercel-site"
if [ ! -f "$lien/project.json" ]; then
  (cd "$sortie" && vercel link --yes --project "$projet" --scope "$equipe")
  mkdir -p "$lien" && cp "$sortie/.vercel/project.json" "$lien/"
fi
mkdir -p "$sortie/.vercel" && cp "$lien/project.json" "$sortie/.vercel/"

echo "Déploiement…"
(cd "$sortie" && vercel deploy --prod --yes --scope "$equipe")
echo
echo "En ligne : $site"
