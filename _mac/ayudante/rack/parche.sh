#!/bin/bash
# Parches DAWning sobre una copia de rack 0.4.8, para el ayudante de plugins
# de DAWning para Mac (fase 5). Los de la fase 0 (_motor/c: el escáner de VST3
# con carpeta propia, los búferes de canal de VST3) y los de la fase 5:
#   · dwn_vst3.cpp al final de vst3_instance.cpp: la ventana de VST3 (con su
#     tamaño), el IComponentHandler (lo que se toca en la ventana llega al
#     procesador), el ProcessContext, la latencia y el MIDI de un instrumento
#     (fase 5b; con su bus de eventos activado); y antes de cada process()
#     de rack, `rack_dwn_vst3_antes` (lo tocado entra en el bloque);
#   · dwn_au.cpp al final de au_instance.cpp: latencia, transporte y MIDI del AU;
#   · en au_gui.mm, la vista AUv2 de la misma instancia antes que la de AUv3;
#   · puntero_crudo() en Vst3Plugin y en AudioUnitPlugin;
#   · fase 5b: process() sin entradas de audio (un instrumento);
#   · fase 2 (11-dic-2026): `dwn`, la ficha de DAWning de cada instancia.
# Uso: parche.sh <rack original> <copia>     (rehace la copia desde cero)
set -e
ORIG="$1"; RP="$2"; AQUI="$(cd "$(dirname "$0")" && pwd)"; F0="$AQUI/../../../_motor/c"
SDK=""; [ -d "$RP/rack-sys/external/vst3sdk" ] && SDK="$RP.sdk" && rm -rf "$SDK" && mv "$RP/rack-sys/external/vst3sdk" "$SDK"
rm -rf "$RP" && cp -R "$ORIG" "$RP" && chmod -R u+w "$RP"
[ -n "$SDK" ] && mkdir -p "$RP/rack-sys/external" && mv "$SDK" "$RP/rack-sys/external/vst3sdk"
perl "$F0/parche_rack.pl" < "$ORIG/rack-sys/src/vst3_scanner.cpp" > "$RP/rack-sys/src/vst3_scanner.cpp"
perl "$F0/parche_rack_buffers.pl" < "$ORIG/rack-sys/src/vst3_instance.cpp" \
  | perl -0pe 's{(\nint rack_vst3_plugin_process\()}{\nextern "C" void rack_dwn_vst3_antes(RackVST3Plugin* plugin);$1} or die "no encaja la declaración\n";
               s{(\n(\s*)// Process\n\s*tresult result = plugin->processor->process\(plugin->process_data\);)}{\n$2rack_dwn_vst3_antes(plugin); // parche DAWning: lo tocado en la ventana$1} or die "no encaja antes()\n";
               s{(\n\s*// Get bus configuration\n)}{\n    { // parche DAWning: estéreo en los buses principales, si el plugin lo acepta (antes de activar)\n      int32 ni = plugin->component->getBusCount(kAudio, kInput), no = plugin->component->getBusCount(kAudio, kOutput);\n      std::vector<SpeakerArrangement> ai(ni > 0 ? ni : 1, SpeakerArr::kStereo), ao(no > 0 ? no : 1, SpeakerArr::kStereo);\n      for (int32 i = 1; i < ni; ++i) plugin->processor->getBusArrangement(kInput, i, ai[i]);\n      for (int32 i = 1; i < no; ++i) plugin->processor->getBusArrangement(kOutput, i, ao[i]);\n      if (ni + no > 0) plugin->processor->setBusArrangements(ni > 0 ? ai.data() : nullptr, ni, no > 0 ? ao.data() : nullptr, no);\n      if (plugin->component->getBusCount(kEvent, kInput) > 0) plugin->component->activateBus(kEvent, kInput, 0, true); \/\/ fase 5b: las notas de un instrumento\n    }$1} or die "no encaja los buses\n";
               s{\n(\s*)if \(plugin->processor->setProcessing\(true\) != kResultOk\) \{\n\s*plugin->component->setActive\(false\);\n\s*return RACK_VST3_ERROR_GENERIC;\n\s*\}}{\n$1plugin->processor->setProcessing(true); // parche DAWning: kNotImplemented también vale (la especificación)} or die "no encaja setProcessing\n"' \
  > "$RP/rack-sys/src/vst3_instance.cpp"
# fase 2 (11-dic-2026): la ficha de DAWning de cada instancia (varios plugins por ayudante)
perl -0pi -e 's/struct RackVST3Plugin \{\n/struct RackVST3Plugin {\n    void* dwn = nullptr; \/\/ parche DAWning (fase 2): su ficha (dwn_vst3.cpp)\n/ or die "no encaja RackVST3Plugin\n"' "$RP/rack-sys/src/vst3_instance.cpp"
perl -0pi -e 's/struct RackAUPlugin \{\n/struct RackAUPlugin {\n    void* dwn = nullptr; \/\/ parche DAWning (fase 2): su ficha (dwn_au.cpp)\n/ or die "no encaja RackAUPlugin\n"' "$RP/rack-sys/src/au_instance.cpp"
# Windows (18-dic-2026): una ruta que acaba en .vst3 es el módulo mismo (allí no
# hay enlaces sin permisos para la carpeta temporal de un solo paquete)
perl -0pi -e 's/auto found_bundles = scan_directory_for_vst3\(search_path\);/auto found_bundles = (search_path.size() > 5 \&\& search_path.compare(search_path.size() - 5, 5, ".vst3") == 0) ? std::vector<std::string>{ search_path } : scan_directory_for_vst3(search_path); \/\/ parche DAWning: un .vst3 es el módulo/ or die "no encaja el módulo suelto\n"' "$RP/rack-sys/src/vst3_scanner.cpp"
# Windows (18-dic-2026): rack no compila con MSVC tal cual: las macros min/max
# de windows.h (NOMINMAX) y el char8_t de C++20 en module_win32.cpp del SDK
perl -0pi -e 's/(set\(CMAKE_CXX_STANDARD_REQUIRED ON\)\n)/$1if(MSVC) # parche DAWning: Windows\n    add_compile_definitions(NOMINMAX _CRT_SECURE_NO_WARNINGS)\n    add_compile_options(\/Zc:char8_t- \/utf-8 \/EHsc)\nendif()\n/ or die "no encaja CMakeLists\n"' "$RP/rack-sys/CMakeLists.txt"
cat "$AQUI/dwn_vst3.cpp" >> "$RP/rack-sys/src/vst3_instance.cpp"
cat "$AQUI/dwn_au.cpp" >> "$RP/rack-sys/src/au_instance.cpp"
perl "$AQUI/parche_au_gui.pl" "$RP/rack-sys/src/au_gui.mm"     # la ventana de AU: la vista AUv2 de la misma instancia primero
perl -0pi -e 's/impl Vst3Plugin \{\n/impl Vst3Plugin {\n    \/\/\/ Parche DAWning: el RackVST3Plugin de C++ (rack_dwn_vst3_*).\n    pub fn puntero_crudo(&self) -> *mut std::ffi::c_void { self.inner.as_ptr() as *mut std::ffi::c_void }\n\n/ or die "no encaja Vst3Plugin\n"' "$RP/src/vst3/instance.rs"
perl -0pi -e 's/impl AudioUnitPlugin \{\n/impl AudioUnitPlugin {\n    \/\/\/ Parche DAWning: el RackAUPlugin de C++ (rack_dwn_au_*).\n    pub fn puntero_crudo(&self) -> *mut std::ffi::c_void { self.inner.as_ptr() as *mut std::ffi::c_void }\n\n/ or die "no encaja AudioUnitPlugin\n"' "$RP/src/au/instance.rs"
# fase 5b: un instrumento sin entradas de audio (rack daba «Empty input or output channels»)
for f in "$RP/src/vst3/instance.rs" "$RP/src/au/instance.rs"; do
  perl -0pi -e 's/if inputs\.is_empty\(\) \|\| outputs\.is_empty\(\) \{/if outputs.is_empty() { \/\/ parche DAWning (fase 5b): un instrumento no tiene entradas/ or die "no encaja la comprobación de canales\n"' "$f"
done
grep -q "rack_dwn_vst3_antes(plugin); // parche" "$RP/rack-sys/src/vst3_instance.cpp" && grep -q "rack_dwn_au_latencia" "$RP/rack-sys/src/au_instance.cpp" \
  && grep -q "parche DAWning" "$RP/rack-sys/src/vst3_scanner.cpp" && grep -q "un .vst3 es el módulo" "$RP/rack-sys/src/vst3_scanner.cpp" && grep -q "parche DAWning: Windows" "$RP/rack-sys/CMakeLists.txt" && grep -q "guardaE" "$RP/rack-sys/src/vst3_instance.cpp" \
  && grep -q "parche DAWning: primero la vista AUv2" "$RP/rack-sys/src/au_gui.mm" && grep -q "fase 5b: las notas" "$RP/rack-sys/src/vst3_instance.cpp" \
  && grep -q "fase 5b): un instrumento" "$RP/src/vst3/instance.rs" && grep -q "fase 5b): un instrumento" "$RP/src/au/instance.rs" \
  && [ "$(grep -c puntero_crudo "$RP/src/vst3/instance.rs")" -ge 1 ] && [ "$(grep -c puntero_crudo "$RP/src/au/instance.rs")" -ge 1 ]
echo "rack parcheado en $RP (fase 0: escáner y búferes; fase 5: ventana, manejador, contexto y latencia de VST3; latencia, transporte y ventana de AU)"
