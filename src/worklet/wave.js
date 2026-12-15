/* ============================================================================
   WAVE · el oscilador de tabla de CHOMPI WAVE
   Port del firmware WAVE del CHOMPI (CHOMPI Club, 2026), `code/src/
   WavetableManager.h`, clase `wavetable`: una tabla de 33 formas de 2048
   muestras, leída con interpolación lineal y SIN limitar la banda —el agudo
   alia, y es parte de cómo suena el aparato—. Cambiar de forma o de tabla no
   salta: funde 960 muestras (20 ms a 48 kHz) desde lo que sonaba, y un cambio
   que llega antes de la mitad del fundido NO lo reinicia, sólo cambia el
   destino —si lo reiniciara desde la forma a medio camino, sonaría un clic—.
   La fase va en coma flotante de 32 bits, como en el aparato: con la de 64 la
   afinación sería otra por una millonésima y la comparación muestra a muestra
   contra el original, imposible.
   Comprobado contra la clase original compilada: `_pruebas/wave/`.

   Copyright (c) 2026 CHOMPI Club

   Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software and associated documentation files (the "Software"), to deal
   in the Software without restriction, including without limitation the rights
   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   copies of the Software, and to permit persons to whom the Software is
   furnished to do so, subject to the following conditions:

   The above copyright notice and this permission notice shall be included in all
   copies or substantial portions of the Software.

   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   SOFTWARE.
   ========================================================================== */
const WV_N = 2048, WV_FIL = 33, WV_TABLAS = 7;
/* Las siete tablas de fábrica, una detrás de otra y con una forma de ceros al
   final: en el aparato, una fase que vale justo 2048 lee la primera muestra de
   la forma SIGUIENTE —la memoria es contigua— y aquí también. Llegan del hilo
   principal una sola vez por contexto (`wvfab`), porque son las mismas para
   todos los Modulor. */
let WV_FAB = null;
function mdlWaveFab(d) { if (!WV_FAB && d && d.length >= WV_TABLAS * WV_FIL * WV_N) WV_FAB = d; }

class WvOsc {
  constructor(sr) {
    this.ph = 0; this.tw = 0;
    this.m = null; this.o = 0;                // la tabla que suena: memoria y desplazamiento
    this.lm = null; this.lo = 0;              // la que se va durante un fundido
    this.cur = 0; this.last = 0;
    this.xf = false; this.fc = 0;
    this.fl = Math.max(1, Math.round((sr || 48000) * 0.02));   // 960 a 48 kHz
    this.nuevo = true;
  }
  // `PopSample`
  pop() {
    const idx = this.ph | 0, frac = this.ph - idx;
    const m = this.m, r = this.o + this.cur * WV_N;
    const s1 = m[r + idx], s2 = m[r + ((idx + 1) % WV_N)];
    const cs = s1 + frac * (s2 - s1);
    let out = cs;
    if (this.xf) {
      const lm = this.lm, lr = this.lo + this.last * WV_N;
      const l1 = lm[lr + idx], l2 = lm[lr + ((idx + 1) % WV_N)];
      const ls = l1 + frac * (l2 - l1);
      const fa = Math.min(this.fc / this.fl, 1);
      out = (1 - fa) * ls + fa * cs;
      if (++this.fc >= this.fl) this.xf = false;
    }
    this.ph = Math.fround(this.ph + this.tw);
    if (this.ph > WV_N) this.ph = Math.fround(this.ph - WV_N);
    return out;
  }
  // `setFrequency`, en float como el original
  frec(f, sr) { this.tw = Math.fround(Math.fround(Math.fround(f) * WV_N) / Math.fround(sr)); }
  // `cycleThroughTable`
  fila(dir, directo, nF) {
    const re = this.xf && this.fc / this.fl < 0.5;
    if (!re) { this.last = this.cur; this.lm = this.m; this.lo = this.o; }
    if (directo) { this.cur = dir; if (this.cur < 0 || this.cur > nF - 1) this.cur = 0; }
    else { this.cur += dir; if (this.cur < 0) this.cur = 0; if (this.cur > nF - 1) this.cur = nF - 1; }
    this.xf = true;
    if (!re) this.fc = 0;
  }
  // `setTable`
  tabla(m, o) {
    if (m === this.m && o === this.o) return;
    const re = this.xf && this.fc / this.fl < 0.5;
    if (!re) { this.last = this.cur; this.lm = this.m; this.lo = this.o; this.fc = 0; }
    this.m = m; this.o = o;
    this.xf = true;
  }
}
/* La ranura de Modulor: el Modelo elige la tabla —las siete de fábrica y, en
   la octava posición, la propia del dispositivo si hay una cargada— y el
   Timbre, la forma. Una forma nueva es un `fila` directo y una tabla nueva un
   `tabla`, que es lo que hacía el aparato al girar sus mandos: aquí los mueve
   también la modulación, y por eso el fundido importa más. Al arrancar una
   nota desde el silencio la voz entra ya en su forma, sin fundido. */
function mdlWave(o, mod, f, tim, sr) {
  let w = o.wv;
  if (!w) w = o.wv = new WvOsc(sr);
  let m, off, nF;
  if (mod >= 7 && o.wvP) { m = o.wvP.d; off = 0; nF = o.wvP.n; }
  else {
    if (!WV_FAB) return 0;
    m = WV_FAB; off = (mod < 0 ? 0 : mod > 6 ? 6 : mod) * WV_FIL * WV_N; nF = WV_FIL;
  }
  const fil = Math.round(tim * (nF - 1));
  if (w.nuevo || !w.m) {
    w.m = m; w.o = off; w.cur = fil; w.xf = false; w.nuevo = false;
  } else {
    w.tabla(m, off);                          // la misma tabla no hace nada: lo mira `tabla`, como `setTable`
    /* `cycleThroughTable` funde siempre, aunque la forma sea la misma: aquí
       se llama cada muestra, así que sólo cuando la forma cambia. */
    if (fil !== w.cur) w.fila(fil, true, nF);
  }
  w.frec(f, sr);
  return w.pop();
}

/* El estado de UNA ranura de oscilador en UNA voz. */
class MdOsc {
  constructor() {
    this.rd = new RdOsc();
    this.ph = 0; this.phm = 0; this.fb = 0; this.fb2 = 0;
    this.so = null; this.bOs = null;          // el diezmador de la FM, perezoso
    this.pc = new Float32Array(4);           // las cuatro voces del acorde
    this.w = new Float32Array(8);            // pesos del aditivo
    this.niv = new Float32Array(8);
    this.pi = 0;                             // balance pares/impares del aditivo
    this.fTw = 0; this.fXm = 0;               // Twist y Cruzada de FOURMS
    this.fq = null;                           // el ensamble de FOURMS, perezoso
    this.rz = null;                           // el estado de ROISE, perezoso
    this.wv = null;                           // el oscilador de WAVE, perezoso
    this.wvP = null;                          // la tabla propia del dispositivo, { d, n }
    this.cnt = 0;
  }
  reset() {
    this.rd.reset(); this.ph = 0; this.phm = 0; this.fb = 0; this.fb2 = 0; if (this.so) this.so.limpiar();
    /* Las cuatro voces del acorde arrancan todas en fase, y aqui SI vale: el
       reparto cuadratico que hace falta en HarmOSC no sirve de nada en un
       acorde. Medido: factor de cresta 2,89 con las fases a cero y 2,79
       repartidas, o sea nada. La diferencia es que los ocho parciales de
       HarmOSC son multiplos ENTEROS y sus fases se quedan donde las pongas
       para siempre, mientras que cuatro voces afinadas a intervalos y encima
       desafinadas se separan en milisegundos: la fase de arranque deja de
       decir nada. */
    this.pc.fill(0);
    this.cnt = 0;
    if (this.fq) { this.fq.v.limpiar(); this.fq.i = FMS_BLOQUE; }
    if (this.rz) this.rz.limpiar();
    // WAVE: la fase a cero y la forma de la nota, sin fundido
    if (this.wv) { this.wv.nuevo = true; this.wv.ph = 0; this.wv.xf = false; }
  }
}

class MdVoz {
  constructor() {
    this.on = false; this.id = null; this.age = 0; this.gate = 0;
    this.note = 60; this.vel = 1;
    this.freq = 440; this.tgt = 440; this.gN = 0; this.gStep = 1;
    this.osc = []; for (let i = 0; i < MDL_N_OSC; i++) this.osc.push(new MdOsc());
    /* Cuatro estados: dos secciones TPT del modelo LIMPIO, o las cuatro etapas
       de una escalera. En DOBLE precisión desde que hay escaleras: un lazo de
       realimentación sin retardo cerca de la auto-oscilación arrastra su propio
       error, y con `float` la escalera del 303 al 100 % no se queda oscilando
       limpia, deriva. Son seis por voz —el paso banda del MS-20 son dos secciones
       de tres—: veinticuatro por instrumento. */
    this.ic = new Float64Array(6);
    /* Los coeficientes del filtro y el corte con el que se hicieron. Se rehacen
       sólo cuando el corte o el modelo cambian: con un oscilador modulando el
       corte a velocidad de audio cambian en cada muestra y esto no ahorra nada,
       pero sin él —que es lo normal— el corte es constante dentro del bloque de
       control y se ahorra un `tan` por muestra y por voz, más las seis
       divisiones que necesita la escalera de diodos. */
    this.fco = filCoefsNuevo(); this.fcPrev = NaN; this.fmodPrev = -1;
    this.cb = null; this.cw = 0;             // linea del peine, perezosa
    /* Una envolvente por ranura: valor, etapa y tiempo dentro de la etapa. Y
       el vactrol de cada ranura, para cuando es un LPG: `{ y, h }`, la
       conductancia y la memoria, que es lo que pide `vactrolPaso` —la voz de
       HarmOSC lleva los mismos dos campos—. Se crean aquí, y no en
       `process()`. */
    this.ev = new Float32Array(MDL_N_MOD);
    this.es = new Int8Array(MDL_N_MOD);
    this.et = new Float32Array(MDL_N_MOD);
    this.vac = [];
    for (let k = 0; k < MDL_N_MOD; k++) this.vac.push({ y: 0, h: 0 });
    /* Estado del filtro de cada lowpass gate: dos por ranura. Un LPG no es una
       envolvente que se manda a un destino, es una PUERTA en el camino de la
       senal, y una puerta tiene su propio filtro. */
    this.lgz = new Float32Array(MDL_N_MOD * 2);
    this.lgg = new Float32Array(MDL_N_MOD);   // el `tan` del corte, cacheado
    /* Y el del modelo 292 (banner LPG 292): tres por puerta —Vx, Vout y la
       entrada anterior— y la resistencia de la LDR, a velocidad de control. */
    this.l2z = new Float64Array(MDL_N_MOD * 3);
    this.lgR = new Float64Array(MDL_N_MOD).fill(1e7);
    this.fin = 0;                             // amplitud final, para saber si la voz vive
    this.m = new Float32Array(MDL_D_N);      // lo que aportan SUS envolventes
    /* Y lo que aportan los OSCILADORES, que va por MUESTRA y no a velocidad de
       control: un oscilador usado de modulador esta en rango de audio y ahi 32
       muestras de retraso no son un detalle, son el efecto entero. Van dos
       arrays y se intercambian: cada oscilador lee lo de la muestra ANTERIOR,
       asi que el orden de las ranuras no cambia el resultado y una ranura puede
       modular a otra en los dos sentidos. Un lazo de una muestra es lo que hace
       cualquier FM digital. */
    this.ma = new Float32Array(MDL_D_N);
    this.mp = new Float32Array(MDL_D_N);
    /* Copia de la modulacion del bloque de control ANTERIOR. Hace falta porque
       una envolvente puede modular a otra: dentro del bucle que rellena `m` no
       se puede leer `m`, o el resultado dependeria del orden de las ranuras y
       ENV 1 → ENV 2 funcionaria mientras que ENV 2 → ENV 1 no. Un bloque de
       retraso —0,7 ms— no se nota en una envolvente. */
    this.mAnt = new Float32Array(MDL_D_N);
    this.xph = 0;                            // fase de la portadora del anillo
    this.xdx = 0; this.xdy = 0;              // bloqueador de continua del efecto
    /* LA EXPRESIÓN DE LA NOTA (MPE): inflexión (−1..1), deslizamiento y
       presión (0..1) tal como llegan, y suavizadas —la inflexión muestra a
       muestra, las otras dos a velocidad de control—: lo que llega de un clip
       son puntos cada 5 ms y de un teclado, mensajes sueltos. */
    this.xb = 0; this.xs = 0; this.xp = 0; this.xbs = 0; this.xss = 0; this.xps = 0; this.gr = 0;
    this.amp = 0; this.cnt = 0;
  }
  reset() {
    this.osc.forEach(o => o.reset());
    this.ic.fill(0); this.cw = 0; if (this.cb) this.cb.fill(0);
    this.fcPrev = NaN; this.fmodPrev = -1;
    this.ev.fill(0); this.es.fill(0); this.et.fill(0);
    for (let k = 0; k < MDL_N_MOD; k++) { this.vac[k].y = 0; this.vac[k].h = 0; }
    this.m.fill(0); this.ma.fill(0); this.mp.fill(0); this.mAnt.fill(0);
    this.lgz.fill(0); this.lgg.fill(0); this.l2z.fill(0);
    this.xph = 0; this.xdx = 0; this.xdy = 0;
    this.xb = 0; this.xs = 0; this.xp = 0; this.xbs = 0; this.xss = 0; this.xps = 0; this.gr = 0;
    this.amp = 0; this.fin = 0; this.cnt = 0;
  }
}

class ModulorProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = Object.assign({}, MDL_DEF);
    this.v = []; for (let i = 0; i < MDL_VOCES; i++) this.v.push(new MdVoz());
    this.q = []; this.n = 0;
    this.lph = new Float32Array(MDL_N_MOD);  // fase de cada LFO
    this.lsh = new Float32Array(MDL_N_MOD);  // ultimo valor del aleatorio retenido
    this.mg = new Float32Array(MDL_D_N);     // lo que aportan los LFOs, que son globales
    this.mgA = new Float32Array(MDL_D_N);    // y lo mismo del bloque anterior, para que un LFO mueva a otro
    this.cnt = 0; this.ultFreq = 0;
    this.dcx = 0; this.dcy = 0;              // bloqueador de continua de la salida
    this.desl = new Desliza(['fcut'], ['fres']);   // EL CORTE QUE SE DESLIZA
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') { if (!this.desl.toma(this.p, m.k, m.v)) this.p[m.k] = +m.v; return; }
      /* Las tablas de WAVE: las de fábrica son del contexto y se confirman,
         para que el hilo principal deje de mandarlas; la propia es de este
         dispositivo y va a todas sus ranuras. */
      if (m.t === 'wvfab') { mdlWaveFab(m.d); this.port.postMessage({ t: 'wvok' }); return; }
      if (m.t === 'wvp') {
        const tp = m.d && m.n ? { d: m.d, n: m.n } : null;
        this.v.forEach(v => v.osc.forEach(o => { o.wvP = tp; }));
        return;
      }
      if (m.t === 'panic') {
        this.q.length = 0;
        this.v.forEach(v => { v.on = false; v.gate = 0; v.id = null; v.reset(); });
        return;
      }
      this.q.push(m);
    };
  }

  alloc(id) {
    let v = this.v.find(x => !x.on);
    if (!v) v = this.v.reduce((a, b) => a.age < b.age ? a : b);
    v.on = true; v.id = id; v.age = ++this.n;
    return v;
  }
  /* Portamento de razon constante —lineal en semitonos—, como Raids y HarmOSC:
     interpolar en hercios corre distinto en graves que en agudos. */
  glide(v, f, gl) {
    v.tgt = f;
    if (!(gl > 1e-4) || !(v.freq > 0) || Math.abs(v.freq - f) < 1e-9) { v.freq = f; v.gN = 0; return; }
    const N = Math.max(1, Math.round(gl * sampleRate));
    v.gN = N; v.gStep = Math.pow(f / v.freq, 1 / N);
  }
  /* Las cinco formas del LFO, las mismas de Raids y Surgeon. */
  forma(ph, w, i) {
    const s = Math.round(w);
    if (s === 0) return mdlSin(ph);
    if (s === 1) return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
    if (s === 2) return 2 * ph - 1;
    if (s === 3) return ph < 0.5 ? 1 : -1;
    return this.lsh[i];
  }

  /* Un paso de envolvente, a velocidad de control. Devuelve 0..1.
     Las tres formas comparten los mismos cuatro mandos y cada una usa los que
     le hacen falta, que es lo que evita tres juegos de parametros:
       · ADSR — ataque, caida, sostenido y liberacion, por tramos RECTOS. Un
                tramo recto se mide exacto y es lo que espera cualquiera que
                haya tocado un sintetizador.
       · AD   — ataque y caida, y se acabo: ni sostiene ni espera a que sueltes.
       · LPG  — el vactrol de HarmOSC: sube deprisa y baja con memoria, que es
                lo que separa un lowpass gate de una envolvente con un filtro
                detras. Ahi SOSTENIDO es la memoria.
     CICLO reengancha al acabar MIENTRAS LA TECLA ESTE PULSADA, y entonces la
     envolvente es un LFO con forma propia. Que dependa de la tecla no es una
     limitacion sino lo que evita voces colgadas: una envolvente que cicla sin
     gate y manda en el VCA no llega nunca a cero y la voz no se libera. */
  envPaso(v, i, dt) {
    const p = this.p, n = i + 1;
    const tipo = Math.round(p['e' + n + 't']);
    /* Lo que la modulacion le hace a ESTA envolvente. Los tiempos se mueven en
       OCTAVAS y no sumando milisegundos: sumar 200 ms a un ataque de 5 lo
       multiplica por cuarenta y a uno de 2000 no le hace nada, asi que el mismo
       mando significaria cosas distintas segun donde estuviera puesto. El
       sostenido, que ya es un porcentaje, sí se suma. */
    const md = k => this.mg[k] + v.mAnt[k] + v.mp[k];
    const oct = m => m ? Math.pow(2, m * 3) : 1;
    const a = Math.max(1e-4, p['e' + n + 'atk'] / 1000 * oct(md(MDL_D_EATK + i)));
    const d = Math.max(1e-4, p['e' + n + 'dec'] / 1000 * oct(md(MDL_D_EDEC + i)));
    const sus = Math.max(0, Math.min(1, p['e' + n + 'sus'] / 100 + md(MDL_D_ESUS + i)));
    const r = Math.max(1e-4, p['e' + n + 'rel'] / 1000 * oct(md(MDL_D_EREL + i)));
    const ciclo = p['e' + n + 'lp'] > 0.5;
    const gate = v.gate > 0.5;

    if (tipo === 2) {                          // LOWPASS GATE
      /* Un lowpass gate se GOLPEA: no sostiene mientras la tecla este pulsada,
         que es lo que lo separa de una envolvente con un filtro detras. La
         primera version lo sostenia y la medida lo canto —el nivel se quedaba
         clavado en 0,14 durante toda la nota—.
         El vactrol es `vactrolPaso`, EL DE HarmOSC, con sus mismos mandos:
         CAIDA son los segundos hasta el 10 % y SOSTENIDO es la MEMORIA. El
         golpe es el del PULSO de HarmOSC, cuatro constantes de subida —12 ms
         con la de 3 ms—: con una sola la conductancia se quedaba en 0,3 y el
         gate no llegaba a abrirse.
         La envolvente se lee a velocidad de control, pero el vactrol se
         integra MUESTRA A MUESTRA dentro del bloque. Con un paso de 32
         muestras Euler se comeria las caidas cortas —con 5 ms la constante
         es de 0,9 ms, mas corta que el paso— y CAIDA dejaria de decir la
         verdad; y es el mismo modelo que HarmOSC solo si se integra igual.
         DISPARO, como en HarmOSC: PULSO es el golpe; PUERTA lo deja
         encendido mientras la tecla este pulsada, y asi una nota larga carga
         la MEMORIA —medido en `probar_lpg_modulor`—. En CICLO, PUERTA lo
         enciende la primera mitad de cada vuelta y lo apaga la segunda.
         Y la VELOCIDAD entra en el vactrol con el mando del VCA, `vvel`: una
         nota floja lo enciende menos, y suena mas baja y mas OSCURA, que es
         lo que la guia promete de un lowpass gate. A 0, todas igual. */
      let t = v.et[i];
      if (ciclo) {
        const per = Math.max(0.01, d * 2);
        if (t >= per) t -= per;
      } else {
        if (gate && v.es[i] === 0) { v.es[i] = 1; t = 0; }
        if (!gate) v.es[i] = 0;
      }
      const armado = ciclo ? gate : v.es[i] === 1;
      const s = v.vac[i], tSub = 0.003, dts = dt / MDL_CTRL;
      const vv = p.vvel > 0 ? Math.min(1, p.vvel / 100) : 0;
      const exc = 1 - vv + vv * v.vel;
      /* Hasta cuando esta encendido en esta vuelta: el golpe en PULSO; en
         PUERTA, la nota entera, o media vuelta en CICLO. */
      const hasta = p['e' + n + 'lg'] < 0.5 ? (ciclo ? Math.max(0.01, d * 2) / 2 : Infinity) : tSub * 4;
      for (let k = 0; k < MDL_CTRL; k++)
        vactrolPaso(s, armado && t + k * dts < hasta ? exc : 0, tSub, d, sus, dts);
      v.et[i] = t + dt;
      v.ev[i] = s.y;
      return v.ev[i];
    }
    /* La etapa 5 es «terminada, esperando a que sueltes». Sin ella, una AD que
       acaba con la tecla todavia pulsada volvia a la etapa 0 y el «si hay gate,
       ataca» la reenganchaba en el mismo paso: la envolvente se repetia sola
       para siempre. Medido: el nivel a medio segundo salia MAS ALTO que a
       sesenta milisegundos. */

    let x = v.ev[i], st = v.es[i];
    if (!gate && st === 5) st = 0;
    if (gate && st === 0) st = 1;
    // soltar la tecla corta a liberacion, salvo en AD, que es de un disparo
    if (!gate && tipo !== 1 && st !== 0 && st !== 4) st = 4;
    if (st === 1) { x += dt / a; if (x >= 1) { x = 1; st = 2; } }
    else if (st === 2) {
      const fin = tipo === 1 ? 0 : sus;
      x -= dt * (1 - fin) / d;
      if (x <= fin + 1e-6) { x = fin; st = (tipo === 1 || fin <= 0) ? 5 : 3; }
    } else if (st === 3) { x = sus; }
    else if (st === 4) { x -= dt / r; if (x <= 0) { x = 0; st = 0; } }
    else if (st === 5) { x = tipo === 1 ? 0 : x; }
    if (st === 5 && ciclo && gate) { st = 1; }          // CICLO: reengancha
    v.ev[i] = Math.max(0, Math.min(1, x)); v.es[i] = st;
    return v.ev[i];
  }

  /* El filtro. Dos secciones TPT en cascada —dos polos o cuatro— con LP, BP y
     HP saliendo de la misma estructura, y un peine aparte con su propia linea.
     `k` es el AMORTIGUAMIENTO, 1/Q, como en todo el archivo: sube el mando y
     BAJA k. Y la resonancia va SOLO en la primera seccion: repartida por las
     dos, el mismo valor de mando daria un pico el doble de alto. */
  /* ==========================================================================
     EL FILTRO · CINCO MODELOS
     Uno LIMPIO y cuatro analógicos. Los cuatro vienen de @audio/filter (MIT,
     Dmitry Iv.), que los escribe siguiendo a Zavalishin, «The Art of VA Filter
     Design» (2012): integradores TRAPEZOIDALES con la realimentación resuelta
     SIN RETARDO —ZDF—, que es lo que hace que la resonancia siga al corte hasta
     arriba en vez de desafinarse al acercarse a Nyquist, como pasa con una
     escalera hecha con un retardo de una muestra en el lazo.

     LA DIFERENCIA ENTRE LOS CINCO NO ES LA CURVA, ES DÓNDE SATURA. Los cinco
     dejan pasar lo mismo; lo que los separa es qué le hace cada uno a lo que no
     cabe, y por eso el EMPUJE es un mando y no un detalle:
       · LIMPIO   — no satura en ninguna parte. Es el SVF de dos secciones que
                    Modulor tenía, y sigue siendo el único con PEINE.
       · MOOG     — escalera de transistores: cuatro polos con UNA saturación a
                    la entrada del lazo. Redondea y engorda.
       · 303      — escalera de DIODOS: las etapas no llevan separadores, así
                    que cada una carga a la de al lado y las cuatro salen de un
                    sistema TRIDIAGONAL que hay que resolver en cada muestra
                    (Thomas). Además satura CADA etapa, no sólo la entrada: de
                    ahí el «squelch» que no sale de ninguna otra topología.
       · MS-20    — el Korg 35: la realimentación suma por un paso banda, con
                    la saturación EN el lazo. Sube a pico sin perder graves y
                    arriba del todo se dispara y chilla.
       · SEM      — variable de estado de dos polos, lineal en pequeña señal y
                    con un amortiguamiento que crece con el nivel. El más
                    redondo y el único que da las tres respuestas por
                    construcción.

     QUÉ RESPUESTAS TIENE CADA UNO lo dice `FIL_MOD_NT`, y son siempre las
     PRIMERAS de `MDL_FILTROS`: el conmutador genérico recorre `sw` entero, así
     que la única manera de recortarlo sin tocarlo es pasarle una copia con
     `slice(0, n)`, y eso obliga a que lo que sobra esté al final. Por eso el
     peine —que sólo tiene el LIMPIO— es el cuarto de la lista y no el segundo.
     El motor recorta igual: `Math.min(ftipo, nt - 1)`, para que un carril de
     automatización que apunte a una respuesta que este modelo no tiene caiga al
     paso bajo en vez de sonar a otra cosa.

     Y NO SE ALOJA NADA. La biblioteca original fabrica un `Float64Array` y una
     closure por bloque dentro del diodo; aquí eso serían cuatro voces por
     trescientas setenta y cinco llamadas por segundo de basura en el hilo de
     audio. El sistema tridiagonal se resuelve con variables sueltas.
     ========================================================================== */
  filtro(v, x, fc, res, tipo, polos, sr, modelo, drive) {
    if (tipo === 3) {                          // PEINE
      const largo = v.cb.length;
      const n = Math.max(2, Math.min(largo - 2, Math.round(sr / Math.max(20, fc))));
      const w = v.cw % n;
      const y = v.cb[w];
      const sg = polos > 0.5 ? -1 : 1;         // aqui 2/4 polos no significa nada: es el signo
      v.cb[w] = x + y * Math.min(0.97, res) * sg;
      v.cw = (w + 1) % n;
      return x + y * sg;
    }
    if (fc !== v.fcPrev || modelo !== v.fmodPrev) {
      v.fcPrev = fc; v.fmodPrev = modelo;
      filCoefs(v.fco, Math.tan(Math.PI * Math.max(20, Math.min(fc, sr * 0.49)) / sr), modelo);
    }
    const g = v.fco.g;
    const ic = v.ic;

    if (modelo === 0) {                        // ---------------- LIMPIO
      const k = Math.max(0.07, 1.4142 - res * 1.35);
      const secciones = polos > 0.5 ? 2 : 1;
      let y = x;
      for (let sct = 0; sct < secciones; sct++) {
        const kk = sct === 0 ? k : 1.4142;
        const a1 = 1 / (1 + g * (g + kk)), a2 = g * a1, a3 = g * a2;
        const lo = sct * 2, ic1 = ic[lo], ic2 = ic[lo + 1];
        const v3 = y - ic2;
        const v1 = a1 * ic1 + a2 * v3;
        const v2 = ic2 + a2 * ic1 + a3 * v3;
        ic[lo] = 2 * v1 - ic1; ic[lo + 1] = 2 * v2 - ic2;
        y = tipo === 0 ? v2 : tipo === 1 ? v1 : y - kk * v1 - v2;
      }
      return y;
    }

    /* Los cuatro analógicos viven FUERA, en `filAnalog`: los usan también
       Raids y Filtr, y tres copias de la misma escalera es justo lo que este
       archivo no hace en ningún otro sitio. Lo único propio de Modulor es el
       LIMPIO de dos secciones de arriba y el peine. */
    return filAnalog(ic, x, v.fco, res, tipo, drive, modelo, polos > 0.5);
  }

  /* LOS CUATRO EFECTOS, por voz y por muestra. No es un multiefectos: son los
     cuatro no lineales que lleva un modular, y lo que tienen en comun es que
     los cuatro CREAN armonicos donde no los habia, que es justo lo contrario
     de lo que hace el filtro. Por eso van en la misma cadena y se puede elegir
     de que lado del filtro: plegar y luego filtrar no se parece en nada a
     filtrar y luego plegar.
     LOS CUATRO CUMPLEN UNA REGLA: con la entrada a CERO, la salida es CERO.
     Parece obvio y no lo era: un plegador con la simetria fuera del centro, o
     un rectificador con sesgo, sacan un valor constante aunque no entre nada,
     y el bloqueador de continua lo convierte en un GOLPE al principio de cada
     nota. Lo devolvio Lord Labsubs —«en el momento que se inserta aparecen
     clics»— y el arreglo es restar exacto lo que sale con la entrada a cero,
     no esperar que un paso alto lo limpie. El bloqueador se queda de red, para
     la continua que SI depende de la senal. */
  efecto(v, x, tipo, modo, a, b, mix, fcar, tabla, sr, tv, af) {
    let z;
    if (tipo === 0) {
      /* PLEGADOR. Cuando la senal se sale de ±1 no se recorta: se PLIEGA, y
         cada pliegue anade armonicos altos en vez de comerselos —lo contrario
         de un saturador—. El triangulo de toda la vida, el del Buchla 259 y el
         Serge. SIMETRIA desplaza la senal ANTES de plegar, y ese desplazamiento
         es lo que saca los armonicos PARES: con la simetria en el centro solo
         hay impares. */
      const off = b * 2 - 1;
      z = mdlPlegar(x * (1 + a * 9) + off) - mdlPlegar(off);
    } else if (tipo === 1) {
      /* RECTIFICADOR. ONDA COMPLETA dobla la frecuencia —el valor absoluto de
         un seno tiene la mitad de periodo— y MEDIA ONDA deja la mitad de abajo
         en cero, que suena a la octava con la fundamental todavia dentro.
         SESGO es lo UNICO que le da forma, y conviene saber por que: un
         rectificador no tiene drive que valga, porque |g·x| = g·|x| y
         multiplicar la entrada por diez no cambia la forma de nada. Lo que si
         la cambia es desplazar la senal antes de doblarla: a cero dobla entera
         —la fundamental desaparece y sale la octava— y subiendolo dobla cada
         vez menos hasta dejar pasar la onda casi tal cual. Va de fabrica a
         cero, que es donde el aparato hace lo suyo.
         El ×2 del final es compensacion: rectificar y quitar la continua deja
         la senal 7 dB por debajo, y un efecto que solo baja el volumen parece
         que no hace nada. */
      const off = a * 1.2, e = b * 0.25;
      const rec = u => modo > 0.5 ? mdlAbs(u, e) : (u + mdlAbs(u, e)) * 0.5;
      z = (rec(x + off) - rec(off)) * 2;
    } else if (tipo === 2) {
      /* ANILLO. Multiplicar por una portadora deja la SUMA y la DIFERENCIA y
         se lleva por delante las dos originales —eso es lo que separa un
         anillo de un tremolo, que deja la portadora dentro—. SEGUIMIENTO ata
         la portadora a la nota: a fondo, las bandas caen en sitios armonicos y
         el resultado suena afinado; a cero se queda clavada y sale el timbre
         metalico y desafinado de siempre, que es para lo que se inventó. */
      v.xph += fcar / sr;
      if (v.xph >= 1) v.xph -= Math.floor(v.xph);
      z = x * mdlSin(v.xph);
    } else {
      /* MOLDEADOR · el waveshaper del 01/W. La TABLA decide la curva y los
         dos mandos deciden por donde se lee:
         · EMPUJE es cuanto de la tabla se recorre. Con poco se lee solo su
           centro —que en casi todas es casi recto, y por eso el efecto entra
           discreto— y a fondo se recorre entera y sale el caracter de la
           curva. Es lo mismo que pasaba en el aparato, donde lo que decidia
           cuanta tabla se leia era el NIVEL de la muestra.
         · SESGO es por donde se entra. Desplazar la señal antes de leer es lo
           que saca los armonicos PARES, igual que la simetria del plegador y
           el sesgo del rectificador: el sesgo es LO QUE HACE los pares en
           cualquier no linealidad, y aqui ademas mueve el timbre entero porque
           cada tramo de la tabla es otra curva.
         El mando de antes era «forma» —de la tangente hiperbolica al recorte
         duro— y se quito porque medido no hacia casi nada: con el empuje alto
         los dos acaban en la misma cuadrada y con el empuje bajo el recorte
         duro ni llega a tocar el techo. Lo devolvio Lord Labsubs. */
      const off = b * 2 - 1, u = x * (0.5 + a * 3.5) + off;
      z = wsLee(tabla, u) - wsLee(tabla, off);
      /* Al cambiar de TABLA, 10 ms con las dos: lo que queda de la vieja, `af`,
         baja de 1 a 0 y cada una se lee con su propio reposo en el sesgo. */
      if (af) z += (wsLee(tv, u) - wsLee(tv, off) - z) * af;
    }
    const o = z - v.xdx + 0.99929 * v.xdy;     // un polo a 5 Hz, el mismo de la salida
    v.xdx = z; v.xdy = o;
    return x + (o - x) * mix;
  }

  process(_, outputs) { return procCeldas(this, outputs[0]); }
  trozo(out, n, f0, ini, cn) {
    const p = this.p;
    if (ini !== false) this.desl.paso(this.p, cn || n);   // (6t) por celda: ver procCeldas
    const sr = sampleRate, dt = 1 / sr;
    for (let c = 0; c < out.length; c++) out[c].fill(0);

    /* NADA SE ALOJA EN `process()` SI NO HAY NADA QUE REPARTIR. Estos dos
       `filter` fabricaban dos arrays por bloque y por instancia también con la
       cola vacía, que es como está la inmensa mayoría de los bloques. No se
       mide más rápido —cronometrado, las dos nubes se solapan—: es la regla de
       la casa de no alojar en el hilo de audio, donde no hay dónde recoger la
       basura sin que se oiga. */
    let pend = SIN_EVENTOS;
    if (this.q.length) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0;

    const gOut = Math.pow(10, p.vol / 20);
    const rat = Math.pow(2, p.oct + p.fin / 1200);
    const glide = p.gl > 1e-4 ? p.gl : 0;
    const vvel = Math.max(0, Math.min(1, p.vvel / 100));
    const fon = p.fon > 0.5, fpol = p.fpol;
    /* El modelo recorta las respuestas: un carril de automatización guardado
       cuando el filtro era LIMPIO puede traer PEINE, y el 303 no lo tiene. Cae
       al paso bajo, que es la respuesta que tienen los cinco. */
    const fmod = Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(p.fmod) || 0));
    const ftipo = Math.min(Math.round(p.ft), FIL_MOD_NT[fmod] - 1);
    // El efecto, leido una vez por bloque como todo lo demas.
    const xon = p.xon > 0.5, xt = Math.round(p.xt),
      xmd = p.xmd, xaT = p.xa / 100, xbT = p.xb / 100, xmixT = p.xmix / 100, xfr = p.xfr,
      xtb = Math.max(0, Math.min(WS_N - 1, Math.round(p.xtb)));
    /* LOS TRES MANDOS DEL EFECTO NO SALTAN. Leídos una vez por bloque, un mando
       arrastrado los movía a escalones en la primera muestra de cada bloque, y
       en el MOLDEADOR, el PLEGADOR o el RECTIFICADOR un escalón en la curva se
       oye. Aquí van hacia lo que diga la ficha con 5 ms de constante de tiempo,
       muestra a muestra; el primer bloque arranca ya en su sitio, para que una
       nota o una exportación no empiecen deslizándose. La TABLA del moldeador,
       al cambiar, suena 10 ms a la vez que la vieja (`efecto`, `tv` y `af`). */
    if (this.sxa === undefined) {
      this.sxa = xaT; this.sxb = xbT; this.sxm = xmixT; this.xtbA = xtb; this.xtbV = xtb; this.xtbF = 0;
      this.kx = 1 - Math.exp(-1 / (0.005 * sr)); this.XTF = Math.round(0.01 * sr);
    }
    if (xtb !== this.xtbA) {
      if (!(this.xtbF > 0)) this.xtbV = this.xtbA;
      this.xtbA = xtb; this.xtbF = this.XTF;
    }
    const kx = this.kx, XTF = this.XTF, xtv = this.xtbV;
    const fcut = p.fcut, fres = p.fres / 100, fkey = p.fkey / 100;
    /* EL EMPUJE, de 1 a 12. Es la ganancia que entra en el `tanh`, así que 1 es
       la saturación propia del modelo —que no es nada— y 12 es el lazo comiendo
       la señal. En el LIMPIO no hay `tanh` en ninguna parte y el mando no
       aparece en el panel; si un proyecto lo trae puesto, no hace nada. */
    const fdrv = p.fdrv / 100;
    const bpm = p.bpm > 0 ? p.bpm : 120;
    const cdt = MDL_CTRL * dt;
    /* MPE: el rango de la inflexión, en octavas por unidad, y las tres piezas,
       leídas una vez por bloque como todo lo demás. */
    const mpR = (p.mpr == null ? 48 : p.mpr) / 12;
    const mpbD = p.mpbon > 0.5 ? Math.round(p.mpbd) || 0 : 0, mpbA = (p.mpba || 0) / 100;
    const mpsD = p.mpson > 0.5 ? Math.round(p.mpsd) || 0 : 0, mpsA = (p.mpsa || 0) / 100;
    const mppD = p.mppon > 0.5 ? Math.round(p.mppd) || 0 : 0, mppA = (p.mppa || 0) / 100;
    /* Y el PEDAL (CC 64), que no es de la nota: el mismo para todas las voces. */
    const mpuD = p.mpuon > 0.5 ? Math.round(p.mpud) || 0 : 0, mpuA = (p.mpua || 0) / 100;
    const kXb = 1 - Math.exp(-1 / (0.002 * sr)), kXc = 1 - Math.exp(-cdt / 0.004);

    /* Que ranuras estan encendidas, leido UNA vez por bloque: dentro del bucle
       de muestras serian cuatro concatenaciones de cadena por voz y por
       muestra, que es la leccion que dejaron escrita Raids y HarmOSC. */
    const oOn = [], oT = [], oM = [], oTim = [], oCol = [], oLvl = [], oRut = [],
      oOct = [], oSem = [], oFin = [], oPi = [], oTw = [], oXm = [], oDst = [], oAmt = [];
    for (let i = 1; i <= MDL_N_OSC; i++) {
      oOn.push(p['o' + i + 'on'] > 0.5);
      oT.push(Math.round(p['o' + i + 't']));
      oM.push(Math.round(p['o' + i + 'm']));
      oTim.push(p['o' + i + 'tim'] / 100);
      oCol.push(p['o' + i + 'col'] / 100);
      oLvl.push(p['o' + i + 'lvl']);
      oRut.push(Math.round(p['o' + i + 'rut']));      // 0 filtro · 1 VCA · 2 sin salida · 3 al efecto
      oOct.push(p['o' + i + 'oct'] || 0);
      oSem.push(p['o' + i + 'sem']);
      oFin.push(p['o' + i + 'fin']);
      oPi.push(p['o' + i + 'pi'] / 100);
      oTw.push(Math.max(0, Math.min(1, (p['o' + i + 'tw'] || 0) / 100)));
      oXm.push(Math.max(0, Math.min(1, (p['o' + i + 'xm'] || 0) / 100)));
      oDst.push(Math.round(p['o' + i + 'dst']));
      oAmt.push(p['o' + i + 'amt'] / 100);
    }
    /* ¿Alguna envolvente apunta al VCA? Si ninguna lo hace, manda la tecla.
       Los lowpass gates NO cuentan aqui: no modulan un destino, se aplican
       aparte sobre la senal de la voz, que es lo que son. */
    let hayVca = false;
    const lpg = [];
    /* Con un LPG VACTROL que cierra el VOLUMEN —AMBOS o SOLO VCA— la
       velocidad ya entra por su vactrol (`envPaso`), y su VCA la sigue en
       línea recta: aplicarla además a la salida la contaba dos veces —medido,
       40/127 con el mando al 100 % caía 24 dB en vez de 14—. Con SOLO FILTRO
       el LPG sólo quita brillo; y el 292 casi no baja el volumen con el
       vactrol a medio encender —lo que cierra es el brillo: −2 dB a la misma
       nota—, así que en los dos la salida la sigue contando. */
    let velLpg = false;
    for (let i = 1; i <= MDL_N_MOD; i++) {
      if (!(p['e' + i + 'on'] > 0.5)) continue;
      const tipo = Math.round(p['e' + i + 't']);
      if (tipo === 2 && Math.round(p['e' + i + 'md']) !== 2 && !(p['e' + i + 'lm'] > 0.5)) velLpg = true;
      if (tipo === 2) { lpg.push([i - 1, Math.round(p['e' + i + 'md']), p['e' + i + 'bri'], p['e' + i + 'lm'] > 0.5]); continue; }
      if (Math.round(p['e' + i + 'dst']) === MDL_D_VCA) hayVca = true;
    }
    /* Una pieza MPE apuntada al VCA también manda en él: la presión que abre
       el volumen es lo que se espera de un instrumento MPE. */
    const vcaEnv = hayVca;
    if (mpbD === MDL_D_VCA || mpsD === MDL_D_VCA || mppD === MDL_D_VCA || mpuD === MDL_D_VCA) hayVca = true;

    for (let i = 0; i < n; i++) {
      this.sxa += kx * (xaT - this.sxa); this.sxb += kx * (xbT - this.sxb); this.sxm += kx * (xmixT - this.sxm);
      const xa = this.sxa, xb = this.sxb, xmix = this.sxm, xaf = this.xtbF > 0 ? this.xtbF-- / XTF : 0;
      while (qi < pend.length && pend[qi].f <= f0 + i) {
        const e = pend[qi++];
        if (e.t === 'on') {
          const v = this.alloc(e.id);
          const fNota = 440 * Math.pow(2, (e.p - 69) / 12);
          const sonando = v.amp > 1e-4;
          /* Robar una voz que suena SIN reiniciar su fase ni el filtro: si no,
             chasquea. Es la leccion que costo un commit en Raids. */
          if (!sonando) v.reset();
          if (glide) v.freq = this.ultFreq || fNota; else if (!sonando) v.freq = fNota;
          this.glide(v, fNota, glide);
          v.on = true; v.id = e.id; v.age = ++this.n;
          v.note = e.p; v.vel = e.v / 127;
          v.gate = 1; v.cnt = 0;
          /* Las envolventes vuelven a disparar desde donde esten. Robando una
             voz con la tecla todavia pulsada, la etapa seguia en la de la nota
             vieja: el LPG no volvia a golpear —la nota nueva salia casi muda— y
             la ADSR seguia en su sostenido, o terminaba su release antes de
             atacar. */
          v.es.fill(0);
          // la nota nueva trae su expresión desde cero: lo que valga, llega detrás
          v.xb = 0; v.xs = 0; v.xp = 0; v.xbs = 0; v.xss = 0; v.xps = 0;
          this.ultFreq = fNota;
        } else if (e.t === 'off') {
          for (let k = 0; k < MDL_VOCES; k++) if (this.v[k].id === e.id) this.v[k].gate = 0;
        } else if (e.t === 'x') {
          /* La expresión de una nota: `k` es 'b', 's' o 'p' (ver EXPRESIÓN POR NOTA). */
          const kx = e.k === 'b' ? 'xb' : e.k === 's' ? 'xs' : e.k === 'p' ? 'xp' : null;
          if (kx) for (let k = 0; k < MDL_VOCES; k++) if (this.v[k].id === e.id) this.v[k][kx] = +e.v || 0;
        }
      }

      /* Los LFOs son GLOBALES —no uno por voz—, asi que se mueven aunque no
         haya ninguna nota sonando: si dependieran del bucle de voces, la
         primera nota los encontraria parados donde los dejo la anterior. */
      if (--this.cnt <= 0) {
        this.cnt = MDL_CTRL;
        /* Igual que con las envolventes: para que LFO 2 → LFO 1 funcione tan
           bien como LFO 1 → LFO 2, se lee lo del bloque ANTERIOR y no lo que
           van dejando los LFOs de indice mas bajo en este. */
        this.mgA.set(this.mg);
        this.mg.fill(0);
        for (let li = 1; li <= MDL_N_MOD; li++) {
          if (!(p['l' + li + 'on'] > 0.5)) continue;
          const sync = p['l' + li + 'sy'] > 0.5;
          /* La velocidad y la cantidad de un LFO solo las mueve OTRO LFO. Un LFO
             es global y una envolvente es por voz, asi que con cuatro notas
             pulsadas habria cuatro velocidades distintas para un solo LFO y
             ninguna seria la buena. El panel tampoco ofrece estos destinos a
             las envolventes ni a los osciladores: mejor no ofrecerlos que
             ofrecerlos muertos. */
          const mR = this.mgA[MDL_D_LR + li - 1];
          const base = sync
            ? bpm / 60 / Math.max(1e-6, RD_DIV[Math.round(p['l' + li + 'dv'])] || 1)
            : p['l' + li + 'r'];
          const hz = mR ? base * Math.pow(2, mR * 4) : base;
          let ph = this.lph[li - 1] + hz * cdt;
          if (ph >= 1) { ph -= Math.floor(ph); this.lsh[li - 1] = Math.random() * 2 - 1; }
          this.lph[li - 1] = ph;
          const dst = Math.round(p['l' + li + 'dst']);
          if (!dst) continue;
          const mA = this.mgA[MDL_D_LAMT + li - 1];
          this.mg[dst] += this.forma(ph, p['l' + li + 'w'], li - 1)
            * Math.max(-2, Math.min(2, p['l' + li + 'amt'] / 100 + mA));
        }
      }

      let s = 0;
      for (let vi = 0; vi < MDL_VOCES; vi++) {
        const v = this.v[vi];
        if (!v.on) continue;
        if (--v.cnt <= 0) {
          v.cnt = MDL_CTRL;
          v.mAnt.set(v.m);                 // lo del bloque anterior, para que una envolvente mueva a otra
          v.m.fill(0);
          for (let ei = 1; ei <= MDL_N_MOD; ei++) {
            if (!(p['e' + ei + 'on'] > 0.5)) continue;
            const x = this.envPaso(v, ei - 1, cdt);
            /* Un LPG no tiene destino: es una puerta. Su conductancia se aplica
               abajo, sobre la senal, y ahi cierra el volumen y el brillo a la
               vez —que es lo que separa un lowpass gate de una envolvente con
               un filtro detras—. */
            if (Math.round(p['e' + ei + 't']) === 2) {
              /* El corte sale de la conductancia con la misma ley que HarmOSC:
                 exponencial de 30 Hz a BRILLO. El `pow`+`tan` se paga una vez
                 por bloque de control y no por muestra: un vactrol es lento. */
              const mB = this.mg[MDL_D_EBRI + ei - 1] + v.mAnt[MDL_D_EBRI + ei - 1] + v.mp[MDL_D_EBRI + ei - 1];
              const bri = Math.max(60, p['e' + ei + 'bri'] * (mB ? Math.pow(2, mB * 4) : 1));
              // con el 292, lo que se guarda es la resistencia de la LDR
              if (p['e' + ei + 'lm'] > 0.5) { v.lgR[ei - 1] = l292Rf(x, bri, Math.round(p['e' + ei + 'md'])); continue; }
              const fc = 30 * Math.pow(bri / 30, x);
              v.lgg[ei - 1] = Math.tan(Math.PI * Math.min(0.47, Math.max(20, fc) / sr));
              continue;
            }
            const dst = Math.round(p['e' + ei + 'dst']);
            if (dst) v.m[dst] += x * (p['e' + ei + 'amt'] / 100);
          }
          /* Las tres piezas MPE, por voz como una envolvente. */
          v.xss += (v.xs - v.xss) * kXc; v.xps += (v.xp - v.xps) * kXc;
          if (mpbD) v.m[mpbD] += v.xbs * mpbA;
          if (mpsD) v.m[mpsD] += v.xss * mpsA;
          if (mppD) v.m[mppD] += v.xps * mppA;
          if (mpuD) v.m[mpuD] += (this.__susS || 0) * mpuA;
        }

        // el tono se lee por muestra: el glide y el vibrato no se escalonan
        if (v.gN > 0) { v.freq *= v.gStep; if (--v.gN === 0) v.freq = v.tgt; }
        const mp = v.mp;                       // lo que dejaron los osciladores
        const mTono = this.mg[MDL_D_TONO] + v.m[MDL_D_TONO] + mp[MDL_D_TONO];
        /* La inflexión MPE de la nota mueve SU tono, con el Rango MPE. */
        if (v.xbs !== v.xb) { v.xbs += (v.xb - v.xbs) * kXb; if (Math.abs(v.xb - v.xbs) < 1e-7) v.xbs = v.xb; }
        const fBase = v.freq * rat * (mTono ? Math.pow(2, mTono * 2) : 1) * (v.xbs && mpR ? Math.pow(2, v.xbs * mpR) : 1);

        let bFil = 0, bVca = 0, bEf = 0;
        v.ma.fill(0);
        for (let k = 0; k < MDL_N_OSC; k++) {
          if (!oOn[k]) continue;
          const ml = this.mg[MDL_D_LVL + k] + v.m[MDL_D_LVL + k] + mp[MDL_D_LVL + k];
          const dB = oLvl[k] + ml * 60;
          /* Una ranura callada pero PARCHEADA sigue calculandose: un oscilador
             usado solo de modulador no tiene por que oirse. Lo que se salta es
             la que no hace ninguna de las dos cosas. */
          /* SIN SALIDA no es lo mismo que el nivel al minimo: la ranura sigue
             calculandose y sigue modulando, simplemente no entra en la mezcla.
             Es lo que se hace con un operador de FM, y ahorra tener que
             acordarse de bajarle el volumen. */
          const suena = dB > -59.5 && oRut[k] !== 2;
          if (!suena && !oDst[k]) continue;
          const mf = this.mg[MDL_D_FIN + k] + v.m[MDL_D_FIN + k] + mp[MDL_D_FIN + k];
          /* La octava va SUMADA al exponente y no multiplicando la frecuencia:
             es lo mismo —una octava es un 2— pero así los tres mandos de
             afinación de la ranura entran por el mismo sitio y en las mismas
             unidades que la modulación, que también llega en octavas. */
          const f = fBase * Math.pow(2, oOct[k] + (oSem[k] + oFin[k] / 100) / 12 + mf);
          const tim = Math.max(0, Math.min(1, oTim[k] + this.mg[MDL_D_TIM + k] + v.m[MDL_D_TIM + k] + mp[MDL_D_TIM + k]));
          const col = Math.max(0, Math.min(1, oCol[k] + this.mg[MDL_D_COL + k] + v.m[MDL_D_COL + k] + mp[MDL_D_COL + k]));
          const o = v.osc[k];
          o.pi = oPi[k]; o.fTw = oTw[k]; o.fXm = oXm[k];
          const y0 = mdlOscRender(o, oT[k], oM[k], f, tim, col, sr) * MDL_GAN[oT[k]];
          /* Como modulador entra la onda CRUDA, sin el nivel de mezcla: la
             profundidad la decide su propio mando de cantidad y no cuanto se
             oye la ranura. Bajar su volumen no puede apagarle la modulacion. */
          if (oDst[k]) v.ma[oDst[k]] += y0 * oAmt[k];
          if (!suena) continue;
          const y = y0 * Math.pow(10, Math.min(6, dB) / 20);
          /* AL EFECTO solo existe si hay efecto puesto: si no lo hay —se quito,
             o lo dejo ahi un carril de automatizacion— la ranura cae al filtro,
             que es donde estaba antes de que el efecto existiera. */
          if (oRut[k] === 1) bVca += y;
          else if (oRut[k] === 3 && xon) bEf += y;
          else bFil += y;
        }
        { const t2 = v.mp; v.mp = v.ma; v.ma = t2; }     // lo de ahora es lo anterior de la siguiente

        /* El corte y la resonancia se sacan aparte porque ahora el filtro puede
           llamarse desde dos sitios, segun de que lado este el efecto. */
        let fc = 0, rs = 0, dv = 1;
        if (fon) {
          const mc = this.mg[MDL_D_CUT] + v.m[MDL_D_CUT] + mp[MDL_D_CUT];
          const key = fkey > 0 ? Math.log2(Math.max(20, fBase) / 261.63) * fkey : 0;
          fc = fcut * Math.pow(2, mc * 5 + key);
          rs = Math.max(0, Math.min(1, fres + this.mg[MDL_D_RES] + v.m[MDL_D_RES] + mp[MDL_D_RES]));
          dv = 1 + Math.max(0, Math.min(1, fdrv + this.mg[MDL_D_FDRV] + v.m[MDL_D_FDRV] + mp[MDL_D_FDRV])) * 11;
          if (ftipo === 3 && !v.cb) v.cb = new Float32Array(Math.ceil(sr / 20) + 4);
        }
        let y;
        if (!xon) y = fon ? this.filtro(v, bFil, fc, rs, ftipo, fpol, sr, fmod, dv) : bFil;
        else {
          const ma2 = this.mg[MDL_D_XA] + v.m[MDL_D_XA] + mp[MDL_D_XA];
          const xa2 = Math.max(0, Math.min(1, xa + ma2));
          const xb2 = Math.max(0, Math.min(1, xb + this.mg[MDL_D_XB] + v.m[MDL_D_XB] + mp[MDL_D_XB]));
          const xm2 = Math.max(0, Math.min(1, xmix + this.mg[MDL_D_XMIX] + v.m[MDL_D_XMIX] + mp[MDL_D_XMIX]));
          /* En el ANILLO el primer mando es la FRECUENCIA de la portadora, asi
             que ahi la modulacion va en OCTAVAS y no en tanto por uno: sumarle
             un tanto por uno a una frecuencia significa cosas distintas segun
             donde este puesta, que es la misma razon de siempre. SEGUIMIENTO
             la ata a la nota. */
          const fcar = xt === 2
            ? xfr * Math.pow(2, Math.log2(Math.max(20, fBase) / 261.63) * xb2 + ma2 * 5)
            : 0;
          /* POR EL EFECTO PASA SOLO LO QUE SE LE MANDA, que es `bEf`: las
             ranuras que tienen la ruta en AL EFECTO y ninguna mas. Poner un
             efecto no toca la señal de nadie; hay que encaminarlo a mano, y esa
             es la idea de un modular.
             Hubo una version en medio que lo metia en la cadena —por el pasaba
             todo lo que entrara— y Lord Labsubs la devolvio: «cargar uno de los
             4 efectos no afecta a la señal, sólo cuando voluntariamente
             encamino uno o varios osciladores». Aqui queda escrito para que no
             vuelva a colarse.
             Y VA SIEMPRE DELANTE DEL FILTRO: lo que sale del efecto entra en el
             filtro junto con lo que fue directo a el. Hubo un conmutador para
             ponerlo detras y se quito a peticion de Lord Labsubs. El motor
             hacia lo suyo —medido, el nivel pasaba de −19,38 a −13,41 dB con un
             paso bajo a 600 Hz—, pero ese conmutador decidia ademas DONDE se
             dibujaba la seccion y que decia su nota, asi que obligaba a
             repintar el panel entero en un clic; y la posicion de un modulo en
             una cadena de dos piezas no da para tanto. `xpos` se queda en la
             ficha, oculto, porque los proyectos guardados lo traen. */
          const ent = bFil + this.efecto(v, bEf, xt, xmd, xa2, xb2, xm2, fcar, xtb, sr, xtv, xaf);
          y = fon ? this.filtro(v, ent, fc, rs, ftipo, fpol, sr, fmod, dv) : ent;
        }
        y += bVca;

        /* El VCA. Si NINGUNA envolvente lo apunta, manda la tecla: la nota
           suena mientras este pulsada, con una rampa de 5 ms para que no
           chasquee. Es lo que hace un modular sin nada parcheado al VCA, y es
           lo que permite oir un oscilador nada mas insertarlo, sin tener que
           montar antes la envolvente. */
        let a;
        if (hayVca) {
          a = Math.max(0, Math.min(1, this.mg[MDL_D_VCA] + v.m[MDL_D_VCA] + mp[MDL_D_VCA]));
          /* Si al VCA sólo lo apunta una pieza MPE, la tecla sigue mandando
             encima: la presión de un dedo que se ha levantado se queda en su
             último valor, y sin la puerta la voz no callaría nunca. */
          if (!vcaEnv) { v.gr += ((v.gate > 0.5 ? 1 : 0) - v.gr) * (dt / 0.005); a *= v.gr; }
          v.amp = a;
        }
        else { const obj = v.gate > 0.5 ? 1 : 0; v.amp += (obj - v.amp) * (dt / 0.005); a = v.amp; }

        /* LOS LOWPASS GATES, que van aqui y no en la matriz de modulacion.
           MODO decide si cierran el volumen, el brillo o las dos cosas; AMBOS
           es el clasico y es la razon de ser del aparato: una nota floja suena
           ademas mas OSCURA, como en un instrumento de verdad. Sin el filtro,
           un LPG no es un LPG: es una envolvente. */
        for (let li = 0; li < lpg.length; li++) {
          const [ei, modo, , m292] = lpg[li];
          const cond = v.ev[ei];
          if (m292) {
            /* EL 292 (banner LPG 292): el mismo circuito cierra el volumen y el
               brillo, así que aquí no hay un VCA aparte; lo de `a` sólo dice
               cuándo la puerta ha dejado de sonar, para que la voz muera. */
            y = l292Paso(v.l2z, ei * 3, y, v.lgR[ei], modo, sr);
            if (modo !== 2 && cond <= L292_Y0) a = 0;
            continue;
          }
          if (modo !== 1) {                     // AMBOS o SOLO FILTRO
            const g2 = v.lgg[ei], lo = ei * 2;
            const b1 = 1 / (1 + g2 * (g2 + 1.4142)), b2 = g2 * b1, b3 = g2 * b2;
            const ic1 = v.lgz[lo], ic2 = v.lgz[lo + 1];
            const v3 = y - ic2;
            const u1 = b1 * ic1 + b2 * v3, u2 = ic2 + b2 * ic1 + b3 * v3;
            v.lgz[lo] = 2 * u1 - ic1; v.lgz[lo + 1] = 2 * u2 - ic2;
            y = u2;
          }
          if (modo !== 2) a *= cond;            // AMBOS o SOLO VCA
        }
        v.fin = a;
        s += y * a * (velLpg ? 1 : 1 - vvel + vvel * v.vel);

        /* La voz vive mientras suene: con una puerta abierta, la amplitud final
           puede seguir alta mucho despues de soltar la tecla. */
        if (!v.gate && v.amp < 2e-5 && v.fin < 2e-5) { v.on = false; v.id = null; }
      }
      /* BLOQUEADOR DE CONTINUA a la salida, y no es un adorno: varios modelos
         de Braids traen desplazamiento de continua —medido, el SAW/SQR deja
         −0,038— y un paso bajo lo deja pasar entero, asi que cerrar el filtro
         a 120 Hz parecia no hacer nada: la fundamental caia 27 dB y lo que
         quedaba en el medidor era la continua. Un polo a 5 Hz. */
      const x2 = s * gOut;
      const o2 = x2 - this.dcx + 0.99929 * this.dcy;
      this.dcx = x2; this.dcy = o2;
      out[0][i] += o2; if (out.length > 1) out[1][i] += o2;
    }
    return true;
  }
}
registerProcessor('modulor-proc', ModulorProcessor);

