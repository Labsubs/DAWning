#!/bin/bash
# La FFT y los productos de la convolución del motor en WebAssembly (rendimiento B4).
#   bash _fuentes/conv-wasm/hacer.sh          compila y deja conv.wasm aquí
#   bash _fuentes/conv-wasm/hacer.sh poner    además lo mete en _mac/motor/grafo.js
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."
T="${CARGO_TARGET_DIR:-$HOME/tmp/conv-wasm}"
RUSTFLAGS="-C target-feature=+simd128" cargo build --release --target wasm32-unknown-unknown --manifest-path "$AQUI/Cargo.toml" --target-dir "$T"
cp "$T/wasm32-unknown-unknown/release/conv.wasm" "$AQUI/conv.wasm"
[ "$1" = poner ] && python3 "$RAIZ/_parches/rendimiento/b4_conv.py" "$RAIZ/_mac/motor/grafo.js" "$AQUI/conv.wasm"
exit 0
