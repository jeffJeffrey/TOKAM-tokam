#!/usr/bin/env bash
# Captures d'ecran de TOKAM Terrain.
#
#   ./scripts/captures-terrain.sh            # rendu Flutter, sans telephone
#   ./scripts/captures-terrain.sh --adb DIR  # capture du telephone branche
#
# Par defaut, les ecrans sont rendus par Flutter lui-meme (tests golden,
# apps/terrain/test_captures) a la taille d'un telephone bas de gamme :
# 360 x 800 dp, densite 3, soit 1080 x 2400 px, avec les vraies polices.
# Aucun emulateur, aucun reseau. Sortie : livrables/captures/v2/.
set -euo pipefail

RACINE="$(cd "$(dirname "$0")/.." && pwd)"

if [[ "${1:-}" == "--adb" ]]; then
  DOSSIER="${2:-$RACINE/livrables/captures/telephone}"
  mkdir -p "$DOSSIER"
  adb shell monkey -p cm.tokam.terrain -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep 3
  adb exec-out screencap -p > "$DOSSIER/$(date +%H%M%S).png"
  echo "Capture ecrite dans $DOSSIER"
  exit 0
fi

DOSSIER="$RACINE/livrables/captures/v2"
cd "$RACINE/apps/terrain"
flutter test test_captures --update-goldens
mkdir -p "$DOSSIER"
cp test_captures/v2/*.png "$DOSSIER/"
echo "Captures copiees dans $DOSSIER :"
ls "$DOSSIER"
