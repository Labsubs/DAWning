#!/bin/bash
# Surgeon en WebAssembly (rendimiento B3, 10-dic-2026, `claude/plan-rendimiento.md`).
#   bash _fuentes/sg-wasm/hacer.sh          compila y deja sg.wasm aquí
#   bash _fuentes/sg-wasm/hacer.sh poner    además lo mete en dawning.html (cambia sólo el base64 si ya está)
# Después: node _pruebas/probar_cuanto.mjs dawning.html 2 solo=surgeon antes=<html de antes>
# y node _pruebas/probar_dormir.mjs dawning.html solo=surgeon (usa la huella genérica: sin firma que poner al día).
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."
T="${CARGO_TARGET_DIR:-$HOME/tmp/sg-wasm}"
RUSTFLAGS="-C link-arg=-zstack-size=65536" cargo build --release --target wasm32-unknown-unknown --manifest-path "$AQUI/Cargo.toml" --target-dir "$T"
cp "$T/wasm32-unknown-unknown/release/sg.wasm" "$AQUI/sg.wasm"
[ "$1" = poner ] && python3 "$RAIZ/_parches/rendimiento/b3_sg.py" "$RAIZ/dawning.html" "$AQUI/sg.wasm"
exit 0
