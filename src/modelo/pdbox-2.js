(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { pdPaquete });
Object.defineProperties(globalThis, { PD_LISTO: { get: () => PD_LISTO, set: v => { PD_LISTO = v; }, enumerable: true, configurable: true }, PD_LIB_CTX: { get: () => PD_LIB_CTX, enumerable: true, configurable: true } });
let PD_PAQ = null, PD_LISTO = null;
const PD_LIB_CTX = new WeakSet();
function pdPaquete() {
  return PD_PAQ || (PD_PAQ = (async () => {
    const bin = Uint8Array.from(atob(PD_PAQ_B64), c => c.charCodeAt(0));
    const flujo = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(flujo).arrayBuffer());
    const n = new DataView(buf.buffer).getUint32(0, true);
    const mod = await WebAssembly.compile(buf.subarray(4, 4 + n));
    /* El motor nativo necesita los bytes (ver NAT_WASM). */
    if (window.dawningNativo && typeof natRegistrarWasm === 'function') natRegistrarWasm(mod, buf.slice(4, 4 + n));
    const lib = JSON.parse(new TextDecoder().decode(buf.subarray(4 + n)));
    return (PD_LISTO = { mod, lib });
  })());
}
/* Los parches de fábrica: efectos de ELSE, cyclone y Pd envueltos para entrar
   por [adc~ 1 2], salir por [dac~ 1 2] y declarar sus macros. Los genera
   _fuentes/pd-wasm/gen_parches.py; cada uno lleva su autor y su licencia. */
})(); // ── fin de los nombres propios
