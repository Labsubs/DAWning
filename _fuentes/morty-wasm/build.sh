#!/bin/sh
# MORTY-WASM · compila el motor de Matrix-6000 con su envoltorio (morty.c).
# clang 18 y wasm-ld, sin libc ni sysroot: el motor es autónomo. Sale morty.wasm, sin importaciones.
set -e
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -ffp-contract=off -std=gnu11 -ffreestanding -nostdlib -mbulk-memory -mnontrapping-fptoint \
  -Wall -Wextra -Wno-unused-function -Wno-unused-variable -Wno-unused-const-variable \
  -Wl,--no-entry -Wl,-z,stack-size=65536 -Wl,--strip-all -Wl,--gc-sections \
  -o morty.wasm morty.c src/mx_board.c
ls -l morty.wasm
