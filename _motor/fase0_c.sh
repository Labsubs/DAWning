#!/bin/bash
# FASE 0 (c) del motor nativo de DAWning (claude/motor-fase0.md): plugins
# CLAP, VST3 y AU en un ayudante (c/ayudante), con su ventana y con el audio
# pasando entre procesos por memoria compartida.
#   1. CMake (lo pide rack para su C++): el del sistema o, si no hay, el
#      oficial bajado a ~/tmp/dawning-motor0 (no se instala nada)
#   2. rack con un parche (c/parche_rack.pl: su escáner de VST3 cargaba TODOS
#      los VST3 del sistema) y el ayudante
#   3. CHOWTapeModel y FabFilter Pro-Q 3 en los tres formatos: procesar 2 s,
#      comparar lo que sale de cada formato, abrir su ventana unos segundos
#   4. el intercambio motor ↔ ayudante en dos procesos, con la ventana abierta
# Uso: bash fase0_c.sh          todo
#      bash fase0_c.sh repaso   sólo lo que falló en la primera pasada (VST3, AU de Pro-Q 3)
#      bash fase0_c.sh cabos2   que el VST3 ya no aborta al destruirse; OTT en VST3 y en AU
#      bash fase0_c.sh cabos    la ventana de VST3, las versiones de CHOW, otro FabFilter,
#                               y copia a registros/c/caidas los informes de caída de ayudante0
# Las ventanas se cierran solas. NO SUENA NADA. Registros en _motor/registros/c/.
RAIZ="$(cd "$(dirname "$0")" && pwd)"; REG="$RAIZ/registros/c"; OBRA="$HOME/tmp/dawning-motor0"; MODO="${1:-todo}"
mkdir -p "$REG" "$OBRA"
exec > >(tee "$REG/fase0_c-$MODO.txt") 2>&1
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
plazo() { perl -e 'alarm shift; exec @ARGV' "$@"; }   # macOS no trae `timeout`
# los avisos de clases duplicadas de algunos plugins (iZotope) no dicen nada aquí
limpio() { grep -vE '^objc\[[0-9]+\]: Class |^[0-9-]+ [0-9:.]+ ayudante0\[[0-9:]+\] file://'; }
echo "== 1 · cmake  $(date '+%Y-%m-%d %H:%M')"
if ! command -v cmake >/dev/null; then
  CV=3.31.6; CD="$OBRA/cmake-$CV-macos-universal"
  if [ ! -x "$CD/CMake.app/Contents/bin/cmake" ]; then
    curl -fL --progress-bar -o "$OBRA/cmake.tgz" "https://github.com/Kitware/CMake/releases/download/v$CV/cmake-$CV-macos-universal.tar.gz" || { echo "FALLA la descarga de CMake"; exit 1; }
    tar -xzf "$OBRA/cmake.tgz" -C "$OBRA" && rm "$OBRA/cmake.tgz"
  fi
  export PATH="$CD/CMake.app/Contents/bin:$PATH"
fi
cmake --version | head -1
echo "== 2 · rack parcheado y ayudante0"
RP="$OBRA/rack-parche"
# se rehace la copia parcheada cuando cambian los parches (c/parche_rack.*, c/rack_ventana_vst3.cpp)
MARCA=$(cat "$RAIZ/c/parche_rack.pl" "$RAIZ/c/parche_rack_buffers.pl" "$RAIZ/c/parche_rack.sh" "$RAIZ/c/rack_ventana_vst3.cpp" | md5)
if [ "$(cat "$RP/.parcheado" 2>/dev/null)" != "$MARCA" ]; then
  ORIG=$(ls -d "$HOME"/.cargo/registry/src/*/rack-0.4.8 2>/dev/null | head -1)
  [ -n "$ORIG" ] || { CARGO_TARGET_DIR="$OBRA/target-c" cargo fetch --manifest-path "$RAIZ/c/ayudante/Cargo.toml"; ORIG=$(ls -d "$HOME"/.cargo/registry/src/*/rack-0.4.8 | head -1); }
  if [ ! -d "$RP/rack-sys/external/vst3sdk" ]; then   # el SDK que bajó la primera pasada, para no bajarlo otra vez
    SDK=$(ls -d "$OBRA"/target-c/release/build/rack-*/out/vst3sdk 2>/dev/null | head -1)
    [ -n "$SDK" ] && mkdir -p "$RP/rack-sys/external" && cp -R "$SDK" "$RP/rack-sys/external/vst3sdk"
  fi
  bash "$RAIZ/c/parche_rack.sh" "$ORIG" "$RP" || { echo "FALLA el parche de rack"; exit 1; }
  rm -rf "$OBRA"/target-c/release/build/rack-* "$OBRA"/target-c/release/.fingerprint/rack-*   # que recompile su C++
  echo "$MARCA" > "$RP/.parcheado"
fi
echo "parches: escáner $(grep -c "parche DAWning" "$RP/rack-sys/src/vst3_scanner.cpp") · búferes $(grep -c guardaE "$RP/rack-sys/src/vst3_instance.cpp") · ventana VST3 $(grep -c rack_dwn_vst3_crear_vista "$RP/rack-sys/src/vst3_instance.cpp")"
CARGO_TARGET_DIR="$OBRA/target-c" cargo build --release --manifest-path "$RAIZ/c/ayudante/Cargo.toml" --config "patch.crates-io.rack.path=\"$RP\"" 2>&1 | grep -vE "^\s+(Compiling|Downloaded|Downloading|Locking|Adding)" | tail -25
AY="$OBRA/target-c/release/ayudante0"
[ -x "$AY" ] || { echo "FALLA la compilación del ayudante"; exit 1; }
P=/Library/Audio/Plug-Ins
prueba() {   # $1 = ruta relativa, $2 = segundos de ventana (0 = sin)
  local X="${1##*.}" T; T=$(basename "$1" ".$X" | tr -d ' ' | tr 'A-Z' 'a-z')
  echo "-- $1${2:+ · ventana $2 s}"
  if [ "${2:-0}" = 0 ]; then plazo 120 "$AY" prueba "$P/$1" "$REG/$T-$X.f32" 2>&1 | limpio
  else plazo 120 "$AY" prueba "$P/$1" "$REG/$T-v.f32" "$2" 2>&1 | limpio; fi
  local st=${PIPESTATUS[0]}; [ "$st" = 0 ] || echo "(salió con $st)"
}
comparar() {
  echo "-- $1: lo que sale de cada formato, comparado (misma entrada, mandos de fábrica)"
  python3 - "$REG/$1-clap.f32" "$REG/$1-vst3.f32" "$REG/$1-component.f32" <<'PY'
import sys, array, os, math
d = {}
for f in sys.argv[1:]:
    if os.path.exists(f):
        a = array.array('f'); a.frombytes(open(f, 'rb').read()); d[f.rsplit('-', 1)[1][:-4]] = a
for k, a in d.items(): print(f"{k:9} pico {max(abs(x) for x in a):.4f}  rms {math.sqrt(sum(x*x for x in a)/max(1,len(a))):.4f}")
ks = list(d)
for i in range(len(ks)):
    for j in range(i + 1, len(ks)):
        a, b = d[ks[i]], d[ks[j]]; n = min(len(a), len(b))
        m = max((abs(a[k] - b[k]) for k in range(n)), default=0); p = max((abs(x) for x in a), default=0) or 1
        print(f"{ks[i]} vs {ks[j]}: diferencia máxima {m:.2e} ({20*math.log10(m/p) if m > 0 else -999:.0f} dB bajo el pico)")
PY
}
intercambio() {   # $1 = ruta relativa, $2 = ventana 0/1
  echo "-- intercambio: $1 (ventana $2)"
  plazo 120 "$AY" intercambio "$P/$1" 10 "$2" 2>&1 | limpio
  local st=${PIPESTATUS[0]}; [ "$st" = 0 ] || echo "(salió con $st)"
}
if [ "$MODO" = cabos ]; then
  echo "== 3 · cabos sueltos"
  echo "-- versiones de CHOWTapeModel instaladas"
  for F in "CLAP/CHOWTapeModel.clap" "VST3/CHOWTapeModel.vst3" "Components/CHOWTapeModel.component"; do
    printf '%-38s %s\n' "$F" "$(plutil -extract CFBundleShortVersionString raw "$P/$F/Contents/Info.plist" 2>/dev/null || echo '?') ($(stat -f '%Sm' -t '%Y-%m-%d' "$P/$F/Contents/Info.plist" 2>/dev/null))"
  done
  prueba "VST3/CHOWTapeModel.vst3" 6
  prueba "VST3/FabFilter Pro-Q 3.vst3" 6
  echo "-- ¿el silencio de Pro-Q 3 es de FabFilter? otros dos suyos"
  prueba "CLAP/FabFilter Pro-C 2.clap"; prueba "CLAP/FabFilter Pro-L 2.clap"
  echo "-- informes de caída de ayudante0 (sólo los suyos) → registros/c/caidas"
  mkdir -p "$REG/caidas"; n=0
  for f in "$HOME"/Library/Logs/DiagnosticReports/ayudante0*; do [ -f "$f" ] && cp "$f" "$REG/caidas/" && n=$((n+1)); done
  echo "copiados: $n"
elif [ "$MODO" = cabos2 ]; then
  echo "== 3 · cabos (2): el VST3 se destruye sin abortar; OTT en VST3 y en AU"
  echo "-- VST3/CHOWTapeModel.vst3, destruyéndolo al salir"
  AYUDANTE_DESTRUIR=1 plazo 60 "$AY" prueba "$P/VST3/CHOWTapeModel.vst3" "$REG/chowtapemodel-vst3.f32" 2>&1 | limpio; echo "(salió con ${PIPESTATUS[0]})"
  comparar chowtapemodel
  prueba "VST3/OTT.vst3"; prueba "Components/OTT.component"; comparar ott
elif [ "$MODO" = repaso ]; then
  echo "== 3 · repaso: VST3 con el escáner parcheado, el AU de Pro-Q 3 y el silencio de su CLAP"
  prueba "VST3/CHOWTapeModel.vst3"; comparar chowtapemodel
  prueba "CLAP/FabFilter Pro-Q 3.clap"; prueba "VST3/FabFilter Pro-Q 3.vst3"; prueba "Components/FabFilter Pro-Q 3.component"; comparar fabfilterpro-q3
  prueba "Components/FabFilter Pro-Q 3.component" 8
  prueba "Components/CHOWTapeModel.component" 4
  echo "== 4 · intercambio (bloques de 64, 10 s)"
  intercambio "VST3/CHOWTapeModel.vst3" 0; intercambio "Components/FabFilter Pro-Q 3.component" 1
else
  for N in "CHOWTapeModel" "FabFilter Pro-Q 3"; do
    T=$(echo "$N" | tr -d ' ' | tr 'A-Z' 'a-z')
    echo; echo "== 3 · $N"
    prueba "CLAP/$N.clap"; prueba "VST3/$N.vst3"; prueba "Components/$N.component"; comparar "$T"
    prueba "CLAP/$N.clap" 8; prueba "Components/$N.component" 8
  done
  echo; echo "== 4 · intercambio (bloques de 64, 10 s)"
  intercambio "CLAP/CHOWTapeModel.clap" 1; intercambio "Components/CHOWTapeModel.component" 1
  intercambio "VST3/CHOWTapeModel.vst3" 0; intercambio "CLAP/FabFilter Pro-Q 3.clap" 1
fi
rm -f "$REG"/*-v.f32
echo "== fin · $(date '+%H:%M') · registros en $REG"
