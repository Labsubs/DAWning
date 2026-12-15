(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { fmdPadsDefecto, pkdPadsDefecto, obreroDeTexto });
Object.defineProperties(globalThis, { FMD_MAQ: { get: () => FMD_MAQ, enumerable: true, configurable: true }, FMD_FILTROS: { get: () => FMD_FILTROS, enumerable: true, configurable: true } });
/* ---- LOS ERRORES QUE SE CALLAN (14-dic-2026, auditoría) -----------------
   Había más de quinientos `catch (e) { }`: casi todos con razón (localStorage
   que no está, un nodo ya desconectado, un JSON a medias), pero cuando algo
   fallaba de verdad no quedaba rastro. Ahora llaman a `calla(e)`, que apunta
   cada error una vez —el mensaje y dónde, con cuántas veces y cuándo— en
   CALLADOS (hasta 300 distintos). `callados()` en la consola los lista, de más
   a menos veces; con localStorage['dawning.depurar'] = '1' además salen por la
   consola al primer aviso. No cambia lo que hace cada catch: sigue sin
   hacer nada más. */
const CALLADOS = new Map();
let CALLA_AVISAR = false;
try { CALLA_AVISAR = localStorage.getItem('dawning.depurar') === '1'; } catch (e) { }
globalThis.calla = function (e) {
  try {
    const msj = String(e && e.message !== undefined ? e.message : e).slice(0, 200);
    const donde = (String(e && e.stack || '').split('\n').find(l => /^\s*at /.test(l)) || '').trim().slice(0, 200);
    const k = msj + ' @ ' + donde, x = CALLADOS.get(k), t = Date.now();
    if (x) { x.n++; x.ult = t; return; }
    if (CALLADOS.size >= 300) return;
    CALLADOS.set(k, { n: 1, msj, donde, nombre: e && e.name || typeof e, primera: t, ult: t });
    if (CALLA_AVISAR) console.warn('[DAWning] error callado:', e);
  } catch (_) { }
};
globalThis.callados = () => [...CALLADOS.values()].sort((a, b) => b.n - a.n);
/* UN WORKER DESDE UN TEXTO (15-dic-2026, auditoría): la URL de Blob se suelta en
   cuanto el Worker existe. El navegador ya la ha resuelto al construirlo (también
   con file://), y si no se soltaba se quedaba apuntando al texto hasta cerrar la
   página. Las que se reutilizan (WORKLET_URL, MP3_URL) siguen vivas a propósito. */
function obreroDeTexto(texto, opciones) {
  const u = URL.createObjectURL(new Blob([texto], { type: 'text/javascript' }));
  try { return new Worker(u, opciones); } finally { URL.revokeObjectURL(u); }
}
const FMD_MAQ = ['BOMBO', 'CAJA', 'METAL', 'PERC', 'TONO', 'ACORDE'];
/* Las posiciones del filtro de cada pad. APAGADO no calcula nada. */
const FMD_FILTROS = ['APAGADO', 'PASO BAJO', 'PASO BANDA', 'PASO ALTO'];
/* Los ocho pads nacen ya en los parametros del instrumento, no a la primera
   vez que se abre el panel. Asi el secuenciador euclidico y el proyecto los
   ven desde el minuto cero. newDevice() clona los valores por defecto que son
   objetos, asi que dos FMDrums no comparten la tabla. */
function fmdPadsDefecto() {
  const o = {};
  for (let i = 0; i < FMD_N; i++) o[FMD_NOTA0 + i] = fmdPad(i);
  return o;
}
/* Los doce pads nacen con el instrumento, como en FMDrums: el secuenciador
   euclídeo y el proyecto los ven desde el primer momento. */
function pkdPadsDefecto() {
  const o = {};
  for (let i = 0; i < PKD_N; i++) o[PKD_NOTA0 + i] = pkdPad(i);
  return o;
}
})(); // ── fin de los nombres propios
