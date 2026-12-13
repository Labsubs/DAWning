#!/bin/bash
# Parches DAWning sobre una copia de rack 0.4.8 (fase 0 del motor nativo).
#   1. el escáner de VST3 no añade todos los del sistema si se le da carpeta
#   2. la ventana de un VST3 (rack_ventana_vst3.cpp, al final de vst3_instance.cpp)
#   3. Vst3Plugin::puntero_crudo(), para que el ayudante llegue a esas funciones
#   4. los búferes de canal de VST3 (parche_rack_buffers.pl): rack abortaba al destruir
# Uso: parche_rack.sh <rack original> <copia>     (rehace la copia desde cero)
set -e
ORIG="$1"; RP="$2"; AQUI="$(cd "$(dirname "$0")" && pwd)"
SDK=""; [ -d "$RP/rack-sys/external/vst3sdk" ] && SDK="$RP.sdk" && rm -rf "$SDK" && mv "$RP/rack-sys/external/vst3sdk" "$SDK"
rm -rf "$RP" && cp -R "$ORIG" "$RP" && chmod -R u+w "$RP"
[ -n "$SDK" ] && mkdir -p "$RP/rack-sys/external" && mv "$SDK" "$RP/rack-sys/external/vst3sdk"
perl "$AQUI/parche_rack.pl" < "$ORIG/rack-sys/src/vst3_scanner.cpp" > "$RP/rack-sys/src/vst3_scanner.cpp"
perl "$AQUI/parche_rack_buffers.pl" < "$ORIG/rack-sys/src/vst3_instance.cpp" > "$RP/rack-sys/src/vst3_instance.cpp"
cat "$AQUI/rack_ventana_vst3.cpp" >> "$RP/rack-sys/src/vst3_instance.cpp"
perl -0pi -e 's/impl Vst3Plugin \{\n/impl Vst3Plugin {\n    \/\/\/ Parche DAWning: el RackVST3Plugin de C++, para la ventana (rack_dwn_vst3_*).\n    pub fn puntero_crudo(&self) -> *mut std::ffi::c_void { self.inner.as_ptr() as *mut std::ffi::c_void }\n\n/ or die "no encaja"' "$RP/src/vst3/instance.rs"
grep -q "puntero_crudo" "$RP/src/vst3/instance.rs" && grep -q "rack_dwn_vst3_crear_vista" "$RP/rack-sys/src/vst3_instance.cpp" && grep -q "parche DAWning" "$RP/rack-sys/src/vst3_scanner.cpp" && grep -q "guardaE" "$RP/rack-sys/src/vst3_instance.cpp"
echo "rack parcheado en $RP (escáner, búferes, ventana de VST3, puntero_crudo)"
