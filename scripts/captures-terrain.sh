#!/usr/bin/env bash
# Prend les captures d'ecran de TOKAM Terrain sur un appareil Android branche.
#
#   ./scripts/captures-terrain.sh [dossier-de-sortie]
#
# Sert a deux choses : verifier le rendu reel sur un ecran de telephone, et
# produire les images du dossier de candidature. Rien ici ne pilote l'application :
# les captures suivent la navigation faite a la main, ecran par ecran.
set -euo pipefail

DOSSIER="${1:-livrables/captures}"
PAQUET="cm.tokam.terrain"

mkdir -p "$DOSSIER"

capturer() {
  local nom="$1"
  adb exec-out screencap -p > "$DOSSIER/$nom.png"
  echo "  → $DOSSIER/$nom.png"
}

echo "Appareil :"
adb devices -l | sed -n '2p'

echo "Lancement de $PAQUET…"
adb shell monkey -p "$PAQUET" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 3

echo "Captures :"
capturer "01-accueil"

echo
echo "Navigue a la main sur le telephone, puis relance ce script avec un autre"
echo "nom de dossier pour capturer les ecrans suivants."
