#!/bin/bash
# ============================================================================
# DAWning para Mac · ARA 2, fase A0 (`claude/ara2.md`): compila dawning-ara,
# la prueba de concepto, y la deja en _mac/motor/dawning-ara.
#
#   bash ~/Documents/Dawning\ Files/_mac/ara/hacer.sh
#
# Baja (una vez) el ARA_SDK de Celemony en la versión 2.3.0 —Apache 2.0— con
# sus SDK de VST3, Audio Units y CLAP, en ~/tmp/dawning-ara. El CMake de
# ARA_Examples sólo admite Xcode en Apple, y aquí no hay Xcode (sólo las
# herramientas de línea de órdenes): se quita esa comprobación de la copia,
# y al del SDK de VST3 se le dice qué Xcode hay (XCODE_VERSION).
# Necesita git y CMake (el del sistema o el que bajó _motor/fase0_c.sh).
# Después, por ejemplo:
#   _mac/motor/dawning-ara info   -vst3 /Library/Audio/Plug-Ins/VST3/Melodyne.vst3
#   _mac/motor/dawning-ara probar -vst3 /Library/Audio/Plug-Ins/VST3/Melodyne.vst3 -wav voz.wav -sal sal.wav
#   _mac/motor/dawning-ara probar -au aumf MPLG CLMY -wav voz.wav
# ============================================================================
set -o pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"; OBRA="$HOME/tmp/dawning-ara"; SDK="$OBRA/ARA_SDK"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v cmake >/dev/null; then
  CD=$(ls -d "$HOME"/tmp/dawning-motor0/cmake-*-macos-universal 2>/dev/null | head -1)
  [ -n "$CD" ] && export PATH="$CD/CMake.app/Contents/bin:$PATH"
fi
command -v cmake >/dev/null || { echo "FALTA cmake: bash _motor/fase0_c.sh lo baja"; exit 1; }
mkdir -p "$OBRA"

echo "== 1 · el ARA_SDK 2.3.0"
if [ ! -d "$SDK/ARA_Library" ]; then
  rm -rf "$SDK"
  git clone -q --depth 1 --branch releases/2.3.0 --recursive --shallow-submodules https://github.com/Celemony/ARA_SDK.git "$SDK" || { echo "FALLA bajar el ARA_SDK"; exit 1; }
fi
( cd "$SDK" && for s in vst3sdk:install_vst3sdk AudioUnitSDK:install_AudioUnitSDK CLAP:install_CLAP; do
    [ -d "${s%%:*}" ] || cmake -P "${s#*:}.cmake" >/dev/null 2>&1 || { echo "FALLA ${s#*:}"; exit 1; }
  done ) || exit 1
# los parches de abajo van sobre los archivos tal cual vienen: se devuelven a su estado primero
git -C "$SDK/ARA_Examples" checkout -q -- CMakeLists.txt TestHost/ARADocumentController.cpp ExamplesCommon/PlugInHosting/VST3Loader.cpp || { echo "FALLA devolver ARA_Examples"; exit 1; }
git -C "$SDK/ARA_Library" checkout -q -- Debug/ARADebug.c || { echo "FALLA devolver ARA_Library"; exit 1; }
# sólo Xcode en Apple: fuera esa comprobación (en nuestra copia)
perl -0pi -e 's/\n\s*if\(NOT CMAKE_GENERATOR MATCHES "Xcode"\)\n\s*message\(FATAL_ERROR[^\n]*\n\s*endif\(\)//' "$SDK/ARA_Examples/CMakeLists.txt"
grep -q 'limited to Xcode' "$SDK/ARA_Examples/CMakeLists.txt" && { echo "FALLA el parche del CMake de ARA_Examples"; exit 1; }
# el TestHost espera el análisis durmiendo el hilo principal: en el Mac, Melodyne
# avisa de lo que termina por el bucle de eventos de ese hilo, así que hay que darle vueltas
perl -0pi -e 's{\n(\s*)// Sleep while we wait\n\s*std::this_thread::sleep_for \(std::chrono::milliseconds \{ 50 \}\);}{\n$1// Sleep while we wait (parche DAWning: con el bucle de eventos, en el Mac)\n#if defined (__APPLE__)\n$1CFRunLoopRunInMode (kCFRunLoopDefaultMode, 0.05, true);\n#else\n$1std::this_thread::sleep_for (std::chrono::milliseconds { 50 });\n#endif}' "$SDK/ARA_Examples/TestHost/ARADocumentController.cpp"
grep -q 'parche DAWning' "$SDK/ARA_Examples/TestHost/ARADocumentController.cpp" || { echo "FALLA el parche de la espera del análisis"; exit 1; }
# RX 11 (VST3) da su factoría ARA por dos caminos con dos punteros distintos (la
# misma factoría: el mismo factoryID); el TestHost exige el mismo puntero y aborta
perl -0pi -e 's{ARA_VALIDATE_API_CONDITION \(_documentController->getFactory \(\) == plugInEntry->getARAFactory \(\)\);}{ARA_VALIDATE_API_CONDITION (std::strcmp (_documentController->getFactory ()->factoryID, plugInEntry->getARAFactory ()->factoryID) == 0);   // parche DAWning: el mismo factoryID}' "$SDK/ARA_Examples/TestHost/ARADocumentController.cpp"
grep -q 'parche DAWning: el mismo factoryID' "$SDK/ARA_Examples/TestHost/ARADocumentController.cpp" || { echo "FALLA el parche de la factoría"; exit 1; }
perl -0pi -e 's{#include <thread>}{#include <thread>\n#include <cstring>}' "$SDK/ARA_Examples/TestHost/ARADocumentController.cpp"
# el registro de ARA, también por stderr (en el Mac sólo iba al registro del sistema)
perl -0pi -e 's{(os_log\(OS_LOG_DEFAULT, "%\{public\}s\\n", output\);)}{$1\n        fprintf(stderr, "%s\\n", output); fflush(stderr);   /* parche DAWning */}' "$SDK/ARA_Library/Debug/ARADebug.c"
grep -q 'parche DAWning' "$SDK/ARA_Library/Debug/ARADebug.c" || { echo "FALLA el parche del registro"; exit 1; }
# el cargador de VST3 del ARA_SDK no llama a setProcessing (la especificación lo pide
# después de setActive; RX 11 rinde silencio sin él) ni da tempo ni compás al plugin
F="$SDK/ARA_Examples/ExamplesCommon/PlugInHosting/VST3Loader.cpp"
perl -0pi -e '
  s{(\n(\s*)result = vst3Effect->component->setActive \(true\);\n\s*ARA_INTERNAL_ASSERT \(result == kResultOk\);)}{$1\n$2processor->setProcessing (true);   // parche DAWning: kNotImplemented también vale} or die "setActive(true)\n";
  s{(\n(\s*)tresult ARA_MAYBE_UNUSED_VAR \(result\);\n\s*result = vst3Effect->component->setActive \(false\);)}{\n$2FUnknownPtr<IAudioProcessor> (vst3Effect->component)->setProcessing (false);   // parche DAWning$1} or die "setActive(false)\n";
  s{\n\s*for \(int32_t i = 0; i < vst3Effect->channelCount; \+\+i\)\n\s*memset \(buffers\[i\], 0, static_cast<size_t> \(blockSize\) \* sizeof \(float\)\);}{\n    // parche DAWning: lo que traen los búferes es la entrada (dawning-ara los llena o los pone a cero)} or die "memset\n";
  s{inputs\.silenceFlags = 0xFFFFFFFFFFFFFFFFU;}{inputs.silenceFlags = 0;   // parche DAWning} or die "silenceFlags\n";
  s{(\n(\s*)context\.projectTimeSamples = samplePosition;)}{$1\n$2context.tempo = 120.0;   // parche DAWning: el tempo y el compás del contexto musical del TestHost\n$2context.timeSigNumerator = 4;\n$2context.timeSigDenominator = 4;\n$2context.projectTimeMusic = static_cast<double> (samplePosition) / sampleRate * 2.0;\n$2context.state |= ProcessContext::kTempoValid | ProcessContext::kTimeSigValid | ProcessContext::kProjectTimeMusicValid;} or die "context\n";
' "$F"
grep -q 'parche DAWning' "$F" || { echo "FALLA el parche del cargador de VST3"; exit 1; }
ls -d "$SDK"/vst3sdk "$SDK"/AudioUnitSDK "$SDK"/CLAP

echo "== 2 · dawning-ara"
# el CMake del SDK de VST3 pregunta a xcodebuild qué Xcode hay: sin Xcode, se le dice
export XCODE_VERSION=16
# y el de ARA_Examples quiere ver la versión en el nombre del SDK de macOS (MacOSX27.2.sdk, no MacOSX.sdk)
RAIZ=$(ls -d "$(xcode-select -p)"/SDKs/MacOSX[0-9]*.sdk 2>/dev/null | sort -V | tail -1)
[ -n "$RAIZ" ] || RAIZ=$(xcrun --sdk macosx --show-sdk-path)
export SDKROOT="$RAIZ"; echo "SDK de macOS: $RAIZ"
cmake -S "$AQUI" -B "$OBRA/obra" -G "Unix Makefiles" -DARA_SDK="$SDK" -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES="$(uname -m)" -DXCODE_VERSION=16 -DCMAKE_OSX_SYSROOT="$RAIZ" -Wno-dev > "$OBRA/cmake.log" 2>&1 \
  || { tail -30 "$OBRA/cmake.log"; echo "FALLA cmake"; exit 1; }
cmake --build "$OBRA/obra" -j "$(sysctl -n hw.ncpu)" --target dawning-ara > "$OBRA/build.log" 2>&1
CR=$?
grep -E "error|Error|warning: .*dwn_ara" "$OBRA/build.log" | head -40
B=$(find "$OBRA/obra" -name dawning-ara -type f -perm -u+x | head -1)
[ $CR -eq 0 ] && [ -n "$B" ] || { tail -30 "$OBRA/build.log"; echo "FALLA la compilación (cmake $CR)"; exit 1; }
cp "$B" "$AQUI/../motor/dawning-ara.nuevo" && mv -f "$AQUI/../motor/dawning-ara.nuevo" "$AQUI/../motor/dawning-ara"
echo "HECHO: _mac/motor/dawning-ara ($(stat -f%z "$AQUI/../motor/dawning-ara") bytes)"
