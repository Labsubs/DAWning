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
Object.assign(globalThis, { modParado, clickEn, metronomo, calentarArranque, calentarFin });
Object.defineProperties(globalThis, { RELOJ_VENTANA: { get: () => RELOJ_VENTANA, enumerable: true, configurable: true }, ventana: { get: () => ventana, set: v => { ventana = v; }, enumerable: true, configurable: true }, pulso: { get: () => pulso, set: v => { pulso = v; }, enumerable: true, configurable: true }, relojArrancar: { get: () => relojArrancar, set: v => { relojArrancar = v; }, enumerable: true, configurable: true }, play: { get: () => play, set: v => { play = v; }, enumerable: true, configurable: true }, stop: { get: () => stop, set: v => { stop = v; }, enumerable: true, configurable: true } });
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

/* (26-dic-2026) EL COLCHÓN DE LA PÁGINA. Lo que suena lo calcula el motor con
   lo que ya tiene mandado; si la página se atasca más que la ventana, se
   calla. Dos cosas:
   · Se planifica cada PLAN_PASO, no en cada tic: recorrer 200 pistas para
     mandar 25 ms era la quinta parte del hilo de la página. Se manda la
     ventana y ese paso de más, así que nunca queda menos que antes.
   · La ventana crece si la página se atasca: cuatro veces el hueco más
     largo entre tics de hace poco, hasta COLCHON_MAX más, y vuelve a lo de
     siempre a los COLCHON_VIDA s. Un proyecto de más de cien pistas empieza
     ya con un cuarto de segundo. Lo que se edita sonando no espera por eso:
     lo mandado se retira y se vuelve a planificar (repicarClips, repicarMidi,
     CAMBIAR DE BUCLE y el Lanzador, por `schedLB`). */
const PLAN_PASO = 0.1, COLCHON_MAX = 0.65, COLCHON_VIDA = 30000;
const COLCHON = { t: 0, extra: 0, hasta: 0 };
function colchon(ahora) {
  const hueco = COLCHON.t ? ahora - COLCHON.t : 0; COLCHON.t = ahora;
  if (hueco > 80 && hueco < 5000) { COLCHON.extra = Math.min(COLCHON_MAX, Math.max(COLCHON.extra, hueco * 4 / 1000)); COLCHON.hasta = ahora + COLCHON_VIDA; }
  else if (COLCHON.extra && ahora > COLCHON.hasta) COLCHON.extra = 0;
  return Math.max(COLCHON.extra, P && P.tracks.length > 100 ? 0.25 : 0);
}
function planificar(v) {
  const queda = E.b2s(E.schedLB - E.linearBeat());
  if (queda >= v) return false;
  E.schedule(v + PLAN_PASO);
  return true;
}

function pulso() {
  if (!E || !E.playing) { COLCHON.t = 0; return; }
  natDirectas();
  const v = Math.max(ventana, E.ventanaMotor()) + colchon(performance.now());     // con búferes grandes, más (motor.js)
  planificar(v);
  E.pushTransporte();
  E.retempo();
  E.aplicarAutoDirecta();
  metronomo(v);
  if (DUSK) DK.pulso();
  CRUCES.pulso();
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
  relojVivo = false; COLCHON.t = 0;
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
  if (DUSK) DK.alTocar();
  CRUCES.alTocar();
  DK.suena();                // DAWNING Y DUSKING, UNO AL LADO DEL OTRO: suena uno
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
  if (DUSK) DK.parado();
  if (!wasPlaying) { E.startBeat = 0; setPlayhead(); }
  CRUCES.parado();
  cabezalPR(0);              // el cabezal del piano roll se retira con el transporte
  cabezalAE(0);              // y el del editor de audio, por lo mismo
  $('#bRec').classList.remove('on'); V.rec = false;
}

/* ---------- EL PLAY DE CALENTAR (19-dic-2026) ----------
   El primer play de un proyecto grande cortaba y el segundo no: con el de
   200 pistas (121 sonando a la vez), en el banco, de 117 a 194 bloques tarde
   en su primer segundo, y en la app el medidor de CPU al 70 % un momento.
   Lo frío no es sólo el código (eso ya lo calienta `calentar` del motor al
   cargar): cada nodo prepara lo suyo la primera vez que suena —las voces de
   warp y de los instrumentos, sus búferes, el camino de un compresor con
   señal— y eso sólo lo toca un play de verdad. Un ensayo con copias de los
   nodos, sin tocar los de verdad, no lo arreglaba; medio segundo de play y
   stop, sí: el play de después, 0 bloques tarde en 4 de 4 (en el banco,
   ver `claude/proyecto-grande.md`).
   Así que al abrir un proyecto con el motor nativo, en cuanto el motor está
   tranquilo, se toca CAL_MS desde el cabezal con la salida del aparato
   callada (`ctx.mudo`, hilo.js) y se para. Nadie más se entera: `E.playing`
   sólo vale true dentro de los tics de aquí, así que la interfaz, el
   cabezal, las superficies de control y el Lanzador lo ven parado;
   `E.calentando` calla la SALIDA MIDI y el reloj MIDI; no hay metrónomo; y
   los medidores no se mueven hasta que el motor suelta la salida, cuando
   las colas de reverb y delay ya no se oyen (como mucho CAL_COLA_MS).
   Pulsar play lo corta y la salida vuelve en el acto (`calentarFin('play')`,
   desde E.play); parar o abrir otro proyecto también lo corta, pero la
   salida vuelve cuando se apague (`'para'`).
   Para no hacerlo: localStorage `dawning.calentarPlay` = '0'. */
const CAL_MS = 600, CAL_COLA_MS = 5000, CAL_ESPERA_MIN = 1500, CAL_ESPERA_MAX = 15000, CAL_CARGA = 25;
const CAL = { espera: 0, tic: 0, fin: 0, on: false, ocupado: false, cargaT: 0, tranquilas: 0 };
function calentarArranque() {
  calentarFin('para');
  const c = E && E.ctx;
  if (!c || E.offline || !c.__nativo || typeof c.mudo !== 'function') return;
  try { if (localStorage.getItem('dawning.calentarPlay') === '0') return; } catch (e) { globalThis.calla?.(e) }
  if (!P || !P.tracks.some(t => t.clips && t.clips.length)) return;   // nada en el arreglo: nada que tocar
  /* Tranquilo: dos medidas de carga seguidas (salen cada medio segundo) por
     debajo de CAL_CARGA %, y al menos CAL_ESPERA_MIN después de abrir —el
     motor aún está creando los nodos—. Si no se calma, a CAL_ESPERA_MAX. */
  const t0 = performance.now();
  CAL.tranquilas = 0; CAL.cargaT = c.cargaT || 0;
  const mirar = () => {
    CAL.espera = 0;
    if (!E || E.ctx !== c || E.playing || CAL.on) return;
    if (c.carga && c.cargaT > CAL.cargaT) { CAL.cargaT = c.cargaT; CAL.tranquilas = c.carga.m < CAL_CARGA ? CAL.tranquilas + 1 : 0; }
    const dt = performance.now() - t0;
    if (dt >= CAL_ESPERA_MAX || (dt >= CAL_ESPERA_MIN && CAL.tranquilas >= 2)) { calentarYa(); return; }
    CAL.espera = setTimeout(mirar, 250);
  };
  CAL.espera = setTimeout(mirar, 250);
}
function calPulso() { natDirectas(); E.schedule(Math.max(ventana, E.ventanaMotor())); E.pushTransporte(); E.retempo(); E.aplicarAutoDirecta(); }
function calentarYa() {
  CAL.espera = 0;
  const c = E && E.ctx;
  if (!c || !c.__nativo || typeof c.mudo !== 'function' || E.playing || CAL.on || c.state !== 'running' || V.rec) return;
  /* Con la ventana escondida, los temporizadores van a saltos: cuando se vea. */
  if (document.hidden) { CAL.espera = setTimeout(calentarYa, 1000); return; }
  /* Con algo del Lanzador lanzado o en escucha previa no: arrancar el
     transporte lo tocaría. */
  for (const st of E.lz.values()) if (st.enLanz || st.previa) return;
  CAL.on = true; CAL.ocupado = true;
  try { c.mudo(true); E.calentando = true; E.play(E.startBeat || 0); calPulso(); }
  catch (e) { globalThis.calla?.(e) }
  finally { E.playing = false; CAL.ocupado = false; }
  CAL.fin = performance.now() + CAL_MS;
  CAL.tic = setInterval(calTic, RELOJ_TIC);
}
function calTic() {
  if (!CAL.on) return;
  if (performance.now() >= CAL.fin) { calentarFin('para'); return; }
  CAL.ocupado = true; E.playing = true;
  try { calPulso(); } catch (e) { globalThis.calla?.(e) }
  finally { E.playing = false; CAL.ocupado = false; }
}
/* `modo` 'play': lo corta un play de verdad, y la salida vuelve ya (también
   si sólo quedaban colas); 'para': se acabó o lo corta un stop o abrir otro
   proyecto, y la salida vuelve cuando se apague. */
function calentarFin(modo) {
  if (CAL.ocupado) return;
  if (CAL.espera) { clearTimeout(CAL.espera); CAL.espera = 0; }
  const c = E && E.ctx;
  if (CAL.on) {
    clearInterval(CAL.tic); CAL.tic = 0; CAL.on = false;
    CAL.ocupado = true; E.playing = true;
    try { E.stop(); } catch (e) { globalThis.calla?.(e) }
    finally { E.playing = false; E.calentando = false; CAL.ocupado = false; }
    if (c && c.mudo) c.mudo(false, modo === 'play' ? 0 : CAL_COLA_MS);
  } else if (modo === 'play' && c && c.callado && c.mudo) c.mudo(false);
}

})(); // ── fin de los nombres propios
