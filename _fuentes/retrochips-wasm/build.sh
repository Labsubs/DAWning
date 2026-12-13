#!/bin/sh
# RETROCHIPS-WASM · compila el motor de CRT-4 con su envoltorio (rc.c).
# clang 18 con wasm-ld, sin libc ni importaciones. Sale retrochips.wasm.
set -e
cd "$(dirname "$0")"
EXPS=""
for e in rc_init rc_consola rc_sonido rc_mando rc_mando_snd rc_efecto rc_pista rc_tempo rc_afinar rc_rueda_ex rc_sensib \
         rc_on rc_off rc_panico rc_vivas rc_bloque rc_sal_l rc_sal_r rc_texto rc_leer; do EXPS="$EXPS -Wl,--export=$e"; done
clang --target=wasm32 -O2 -ffp-contract=off -std=gnu99 -ffreestanding -nostdlib -fno-builtin-memset \
  -mbulk-memory -mnontrapping-fptoint -Isrc -Wall -Wno-unused-function -Wno-unused-variable -Wno-unused-but-set-variable \
  -Wl,--no-entry -Wl,-z,stack-size=65536 -Wl,--strip-all -Wl,--gc-sections $EXPS \
  -o retrochips.wasm rc.c
ls -l retrochips.wasm
