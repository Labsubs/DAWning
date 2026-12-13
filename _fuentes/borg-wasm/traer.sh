#!/bin/sh
# BORG-WASM · trae setBfree (github.com/pantherb/setBfree, GPL-2.0 o posterior) en
# el commit del wasm que lleva dawning.html, en ./sbf (sin versionar), con el
# cambio de DAWning en el altavoz (whirl.diff, ver LEEME). Después: sh build.sh
set -e
cd "$(dirname "$0")"
if [ ! -d sbf/src ]; then
  rm -rf sbf setbfree
  git clone -q https://github.com/pantherb/setBfree setbfree
  git -C setbfree checkout -q 39a2106
  mkdir -p sbf
  cp -r setbfree/src setbfree/b_whirl setbfree/b_overdrive setbfree/b_reverb setbfree/COPYING sbf/
  rm -rf setbfree
  (cd sbf && patch -p0 < ../whirl.diff)
fi
echo "listo: sbf/"
