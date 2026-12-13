#!/bin/bash
# Jupiter en WebAssembly (rendimiento B3, 9-dic-2026, `claude/plan-rendimiento.md`).
#   bash _fuentes/jup-wasm/hacer.sh          compila y deja jup.wasm aquí
#   bash _fuentes/jup-wasm/hacer.sh poner    además lo mete en dawning.html
# Después: node _pruebas/probar_cuanto.mjs dawning.html 2 solo=jupiter antes=<html de antes>
# y node _pruebas/probar_dormir.mjs dawning.html solo=jupiter (la firma de su regla).
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."
T="${CARGO_TARGET_DIR:-$HOME/tmp/jup-wasm}"
RUSTFLAGS="-C link-arg=-zstack-size=65536" cargo build --release --target wasm32-unknown-unknown --manifest-path "$AQUI/Cargo.toml" --target-dir "$T"
cp "$T/wasm32-unknown-unknown/release/jup.wasm" "$AQUI/jup.wasm"
[ "$1" = poner ] && python3 "$RAIZ/_parches/rendimiento/b3_jup.py" "$RAIZ/dawning.html" "$AQUI/jup.wasm"
exit 0
