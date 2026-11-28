#!/usr/bin/env bash
# Fetches the on-device runtime and models served by TOKAM Voix (vendor/, ~190 MB).
# One-off, needs network. Afterwards build and demo run fully offline.
#   bash apps/demo-voix/outils/telecharger-modeles.sh
set -euo pipefail
ici="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
v=3.8.1
mkdir -p "$ici/vendor/transformers"
for f in transformers.min.js ort-wasm-simd-threaded.jsep.mjs ort-wasm-simd-threaded.jsep.wasm; do
  [ -s "$ici/vendor/transformers/$f" ] || curl -sSfL --retry 5 -o "$ici/vendor/transformers/$f" "https://cdn.jsdelivr.net/npm/@huggingface/transformers@$v/dist/$f"
done
dl() { # repo file
  local cible="$ici/vendor/modeles/$1/$2"
  mkdir -p "$(dirname "$cible")"
  # Reuse a local copy (e.g. ~/.cache/tokam-modeles) before downloading.
  if [ ! -s "$cible" ] && [ -s "$HOME/.cache/tokam-modeles/$1/$2" ]; then cp "$HOME/.cache/tokam-modeles/$1/$2" "$cible"; fi
  [ -s "$cible" ] || curl -sSfL --retry 5 -C - -o "$cible" "https://huggingface.co/$1/resolve/main/$2"
}
for f in config.json special_tokens_map.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx; do dl Xenova/multilingual-e5-small "$f"; done
for f in added_tokens.json config.json generation_config.json merges.txt normalizer.json preprocessor_config.json \
         special_tokens_map.json tokenizer.json tokenizer_config.json vocab.json \
         onnx/encoder_model_quantized.onnx onnx/decoder_model_merged_quantized.onnx; do dl onnx-community/whisper-tiny "$f"; done
du -sh "$ici/vendor"
