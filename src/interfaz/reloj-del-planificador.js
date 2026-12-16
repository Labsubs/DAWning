/* ============================================================================
   Reloj del planificador
   El planificador vivía en un setInterval del hilo principal. Dos problemas:
   cualquier render largo le robaba el turno y el audio se cortaba; y con la
   pestaña en segundo plano Chrome estrangula setInterval a ~1 s, muy por encima
   de los 0,35 s de anticipación, así que la reproducción se paraba sola.
   El tic pasa a un Worker: no compite con el render ni lo estrangula el
   navegador. Si el Worker no se puede crear —file:// da origen opaco y Chrome
   bloquea los workers blob:— se cae a setInterval y se amplía la ventana en
   segundo plano, que es lo único que se puede hacer sin él.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { modParado, clickEn, metronomo });
Object.defineProperties(globalThis, { RELOJ_AUTO: { get: () => RELOJ_AUTO, enumerable: true, configurable: true }, RELOJ_VENTANA: { get: () => RELOJ_VENTANA, enumerable: true, configurable: true }, ventana: { get: () => ventana, set: v => { ventana = v; }, enumerable: true, configurable: true }, pulso: { get: () => pulso, set: v => { pulso = v; }, enumerable: true, configurable: true }, relojArrancar: { get: () => relojArrancar, set: v => { relojArrancar = v; }, enumerable: true, configurable: true }, play: { get: () => play, set: v => { play = v; }, enumerable: true, configurable: true }, stop: { get: () => stop, set: v => { stop = v; }, enumerable: true, configurable: true } });
/* RELOJ_TIC planifica audio con 350 ms de anticipación: 25 ms sobran.
   RELOJ_AUTO es otra cosa. Los parámetros de dispositivo que no tienen un
   AudioParam detrás se escriben en el momento, no se programan, así que su
   ritmo ES su resolución: medido, a 25 ms un barrido de seis octavas en cuatro
   segundos avanzaba 0,21 semitonos de mediana y casi uno en el peor caso, y
   eso en un filtro resonante se oye escalonado. Va por su propio intervalo,
   que sólo hace esa cuenta y no toca el planificador. */
const RELOJ_TIC = 25, RELOJ_AUTO = 5, RELOJ_VENTANA = 0.35;
let relojWorker = null, relojFallback = null, relojVivo = false;
let ventana = RELOJ_VENTANA;

function pulso() {
  if (!E || !E.playing) return;
  natDirectas();
  E.schedule(ventana);
  E.pushTransporte();
  E.retempo();
  E.aplicarAutoDirecta();
  metronomo(ventana);
}
function pulsoAuto() {
  if (!E || !E.playing) return;
  arecPulso();
  E.aplicarAutoDirecta();
  E.aplicarMods();
}
/* Un Lefo se mueve tambien con el transporte parado: es lo que deja ajustarlo
   de oido antes de grabar nada. El reloj del planificador solo tictaquea
   sonando, asi que parado lo mueve el rAF — 60 Hz en vez de 200, que para
   ajustar sobra y de todas formas no hay nada que cuadrar. */
function modParado() {
  if (!E || E.playing) return;
  try { E.aplicarMods(); } catch (e) { globalThis.calla?.(e) }
}
function relojFallbackOn(motivo) {
  if (relojFallback) return;
  if (motivo) console.warn('DAWning: reloj del planificador en el hilo principal —', motivo);
  if (relojWorker) { try { relojWorker.terminate(); } catch (e) { globalThis.calla?.(e) } relojWorker = null; }
  relojFallback = setInterval(() => { if (relojVivo) pulso(); }, RELOJ_TIC);
  setInterval(() => { if (relojVivo) pulsoAuto(); }, RELOJ_AUTO);   // para siempre, como el de arriba
}
try {
  /* Dos intervalos en el mismo Worker: el 0 es el del planificador y el 1 el de
     la automatización. Uno solo a 5 ms haría el trabajo del planificador cinco
     veces de más para nada. */
  const src = "let a=null,b=null;onmessage=e=>{const d=e.data||{};" +
    "clearInterval(a);clearInterval(b);a=b=null;" +
    "if(d.t==='go'){a=setInterval(()=>postMessage(0),d.ms||25);" +
    "b=setInterval(()=>postMessage(1),d.auto||5);}};";
  relojWorker = obreroDeTexto(src);
  relojWorker.onmessage = e => (e.data ? pulsoAuto() : pulso());
  relojWorker.onerror = e => relojFallbackOn((e && e.message) || 'error en el Worker');
} catch (e) {
  relojFallbackOn((e && e.message) || e);
}
function relojArrancar() {
  relojVivo = true;
  if (relojWorker) relojWorker.postMessage({ t: 'go', ms: RELOJ_TIC, auto: RELOJ_AUTO });
  else relojFallbackOn();
}
function relojParar() {
  relojVivo = false;
  if (relojWorker) relojWorker.postMessage({ t: 'stop' });
}
// Sin Worker, en pestaña oculta el intervalo se estrangula a ~1 s: se amplía la
// ventana para que un solo tic siga cubriendo el hueco.
document.addEventListener('visibilitychange', () => {
  ventana = (!relojWorker && document.hidden) ? 1.5 : RELOJ_VENTANA;
  if (relojVivo && !document.hidden) pulso();   // recupera el hueco al volver
});

/* ---------- metrónomo ----------
   Antes sondeaba E.position() cada 12 ms y creaba el oscilador 20 ms en el
   futuro: jitter de un fotograma de UI, clics perdidos con cualquier atasco, y
   el hilo despierto 83 veces por segundo aunque estuviera apagado. Ahora se
   planifica por adelantado dentro de la misma ventana que el resto del audio,
   recorriendo los pulsos enteros del proyecto y respetando los saltos de bucle. */
let metLB = 0;
function clickEn(t, pbEntero) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = (pbEntero % P.sigN === 0) ? 1600 : 900;
  g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  // al bus del metrónomo, no a la salida del sistema
  o.connect(g).connect((E && E.clickBus) || ctx.destination);
  o.start(t); o.stop(t + 0.06);
}
function metronomo(aheadSec) {
  const lbNow = E.linearBeat();
  if (!P._met) { metLB = lbNow; return; }
  const target = lbNow + E.s2b(aheadSec);
  let lb = Math.max(metLB, lbNow - 0.001), guard = 0;
  while (lb < target && guard++ < 256) {
    const pb = E.mapBeat(lb);
    // salto hasta el siguiente pulso entero del proyecto; el bucle no rompe la
    // rejilla porque mapBeat tiene pendiente 1 dentro de cada tramo
    const paso = Math.ceil(pb + 1e-9) - pb || 1;
    const nlb = lb + paso;
    if (nlb > target) break;
    /* El clic tiene que sonar con la música. Por el máster entra donde entra
       ella, que llega a esa entrada con la latencia de las pistas (`inM`);
       por la escucha previa se salta el máster y va con la de todo el
       sistema (`S`). Ver `retardoClic`. */
    clickEn(E.ctxTimeOf(nlb) + E.retardoClic(), Math.round(E.mapBeat(nlb)));
    lb = nlb;
  }
  metLB = Math.min(Math.max(metLB, lb), target);
}

function play() {
  if (ctx.state === 'suspended') ctx.resume();
  /* Con el bucle encendido esto valía P.loop.a, y entonces era imposible
     reproducir desde ningún otro punto: colocabas el cabezal en el compás 6,
     pulsabas Play y sonaba el 1. Peor, clicar la regla durante la reproducción
     movía el cabezal en pantalla mientras el transporte rebotaba al inicio del
     bucle, así que parecía que la aplicación no hacía caso.
     Manda el cabezal. El motor ya sabe entrar al bucle desde fuera: mapBeat()
     reproduce con normalidad hasta el final del bucle y a partir de ahí da la
     vuelta, que es lo que se espera al pulsar Play antes de la zona marcada. */
  const from = E.startBeat || 0;
  E.play(from, typeof linkT0 === 'function' ? linkT0(from) : undefined); $('#bPlay').classList.add('on');
  if (typeof linkArrancado === 'function') linkArrancado();
  midiClockArranque(from, E.t0);
  /* PATCHCALLER: el banco y el programa de las pistas que tocan un aparato,
     2 ms antes del arranque, para que lleguen delante de la primera nota. */
  E.nodes.forEach(h => { if (h.inst && h.inst._midiOut && h.inst.programa) h.inst.programa(E.t0 - 0.002); });
  metLB = 0; relojArrancar();
  pulso();   // primera ventana ya, sin esperar al primer tic
}
function stop() {
  if (!E) return;
  const wasPlaying = E.playing;
  if (wasPlaying) midiClockParar();
  if (wasPlaying && typeof linkParado === 'function') linkParado();
  arecCerrar(true);          // la grabación de automatización, antes de que el cabezal se vaya
  if (LZREC.size) lzRecPararTodo();   // lo que se graba en un hueco, aquí
  if (LZSOB.ses.size) lzSobreCerrarTodas();   // y lo que se graba en un clip que suena
  if (E.lzGrab) lzGrabarAviso(lzGrabCerrar());   // y la del Lanzador, antes de que el motor la olvide
  E.stop(); relojParar(); $('#bPlay').classList.remove('on');
  vivoParar();               // lo que retiene el Hold de lo tocado, también
  if (V.rec) finishRec();   // asíncrona: ensambla los clips cuando lleguen los últimos bloques
  if (!wasPlaying) { E.startBeat = 0; setPlayhead(); }
  cabezalPR(0);              // el cabezal del piano roll se retira con el transporte
  cabezalAE(0);              // y el del editor de audio, por lo mismo
  $('#bRec').classList.remove('on'); V.rec = false;
}

})(); // ── fin de los nombres propios
