#!/bin/bash
# TapeLab en WebAssembly (rendimiento B3, 10-dic-2026, `claude/plan-rendimiento.md`).
#   bash _fuentes/tpl-wasm/hacer.sh          compila y deja tpl.wasm aquí
#   bash _fuentes/tpl-wasm/hacer.sh poner    además lo mete en dawning.html (cambia sólo el base64 si ya está)
# Después: node _pruebas/probar_cuanto.mjs dawning.html 2 solo=tapelab antes=<html de antes>
# y node _pruebas/probar_dormir.mjs dawning.html solo=tapelab (la firma de su regla en _mac/motor/dormir.js).
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."
T="${CARGO_TARGET_DIR:-$HOME/tmp/tpl-wasm}"
RUSTFLAGS="-C link-arg=-zstack-size=65536" cargo build --release --target wasm32-unknown-unknown --manifest-path "$AQUI/Cargo.toml" --target-dir "$T"
cp "$T/wasm32-unknown-unknown/release/tpl.wasm" "$AQUI/tpl.wasm"
[ "$1" = poner ] && python3 "$RAIZ/_parches/rendimiento/b3_tpl.py" "$RAIZ/dawning.html" "$AQUI/tpl.wasm"
exit 0
