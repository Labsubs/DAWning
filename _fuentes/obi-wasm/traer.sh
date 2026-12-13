#!/bin/sh
# OBI-WASM · trae las bibliotecas de cabeceras que pide el motor de OB-Xf, en los commits
# con los que se compiló obi.wasm. src/engine ya está aquí, copiado de OB-Xf
# (surge-synthesizer/OB-Xf, commit 6c1d73f) y adaptado (ver LEEME.md).
set -e
cd "$(dirname "$0")"
mkdir -p libs
t() { [ -d libs/$1 ] || git clone -q https://github.com/$2 libs/$1; (cd libs/$1 && git -c advice.detachedHead=false checkout -q $3); }
t simde simd-everywhere/simde 71fd833d9666141edcd1d3c109a80e228303d8d7
t sst-basic-blocks surge-synthesizer/sst-basic-blocks 50cedabd79b863e530e1906da2826946f1039c15
t sst-cpputils surge-synthesizer/sst-cpputils ca88c2e02cef7142856bc8cf2ad4f0b298ed406a
echo listo
