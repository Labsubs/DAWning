#!/bin/bash
# Warps en WebAssembly para Mars y Raids (rendimiento B2, 9-dic-2026,
# `claude/plan-rendimiento.md`). Compila lib.rs, deja marps.wasm aquí y prueba
# el Mars del html con el módulo contra el de JavaScript.
#   bash _fuentes/marps-wasm/hacer.sh          compila y prueba
#   bash _fuentes/marps-wasm/hacer.sh poner    además mete este .wasm en dawning.html
# Pide cargo y `rustup target add wasm32-unknown-unknown`. Tras cambiar lib.rs,
# además: probar_cuanto (solo=marps,raids antes=<html de antes>) y
# probar_dormir (solo=marps,raids), que mira las reglas de dormir.js.
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."
T="${CARGO_TARGET_DIR:-$HOME/tmp/marps-wasm}"
# pila de 64 KB (la de fábrica es 1 MB por instancia): el estado va al montón
RUSTFLAGS="-C link-arg=-zstack-size=65536" cargo build --release --target wasm32-unknown-unknown --manifest-path "$AQUI/Cargo.toml" --target-dir "$T"
cp "$T/wasm32-unknown-unknown/release/marps.wasm" "$AQUI/marps.wasm"
[ "$1" = poner ] && python3 "$RAIZ/_parches/rendimiento/b2_wasm.py" "$RAIZ/dawning.html" "$AQUI/marps.wasm"
node "$AQUI/probar_marps_wasm.mjs" "$RAIZ/dawning.html" "$AQUI/marps.wasm" 4
