#!/bin/sh
# ELEMENTS-WASM · trae el código de Elements y stmlib en los commits del wasm
# que lleva dawning.html, en ./src (sin versionar). Después: sh build.sh
set -e
cd "$(dirname "$0")"
if [ ! -d src/elements ]; then
  rm -rf src eurorack
  git clone -q https://github.com/pichenettes/eurorack eurorack
  git -C eurorack checkout -q f4cfa7697095a28d292bff758beb51deb49b5a86
  git clone -q https://github.com/pichenettes/stmlib eurorack/stmlib-git
  git -C eurorack/stmlib-git checkout -q d18def816c51d1da0c108236928b2bbd25c17481
  mkdir -p src
  mv eurorack/elements src/elements
  mv eurorack/stmlib-git src/stmlib
  rm -rf eurorack
fi
echo "listo: src/elements y src/stmlib"
