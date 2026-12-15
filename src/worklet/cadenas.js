/* ============================================================================
   CADENAS · EL REPARTO DE TRANSITORIO Y CUERPO (8-dic-2026)
   Lo usa una Cadena con el reparto «Transitorio y cuerpo» (banner RACKS · LOS
   REPARTOS). Dos envolventes de pico sobre el máximo de los dos canales, una
   rápida y una lenta: cuando la rápida se adelanta a la lenta más de lo que
   pide la SENSIBILIDAD (`tsen`, de 12 dB a 1 dB), empieza un golpe. La
   ganancia g sube en medio milisegundo y cae en DURACIÓN (`tdur`, ms). La
   salida 0 es x·g —el transitorio— y la 1, x·(1 − g) —el cuerpo—: las dos
   suman exactamente lo que entra. Sin mirar adelante, sin latencia.
   ========================================================================== */
class RepTransProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = (o && o.processorOptions) || {};
    this.sen = p.sen != null ? +p.sen : 50;
    this.dur = p.dur != null ? +p.dur : 80;
    this.ef = 0; this.es = 0; this.g = 0;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t !== 'p') return;
      if (m.k === 'tsen') this.sen = +m.v;
      else if (m.k === 'tdur') this.dur = +m.v;
    };
  }
  process(inputs, outputs) {
    const a = outputs[0], b = outputs[1];
    if (!a || !a.length || !b || !b.length) return true;
    const n = a[0].length, sr = sampleRate, inp = inputs[0];
    const L = inp && inp[0] ? inp[0] : null, R = inp && inp[1] ? inp[1] : L;
    const k = t => 1 - Math.exp(-1 / (t * sr));
    const caF = k(0.0003), crF = k(0.03), caS = k(0.012), crS = k(0.03);
    const caG = k(0.0005), crG = k(Math.max(0.002, (+this.dur || 80) / 1000));
    const sen = Math.min(1, Math.max(0, (+this.sen || 0) / 100));
    const thr = Math.pow(10, (12 - 11 * sen) / 20);
    let ef = this.ef, es = this.es, g = this.g;
    const aL = a[0], aR = a[1] || null, bL = b[0], bR = b[1] || null;
    for (let i = 0; i < n; i++) {
      const xl = L ? L[i] : 0, xr = R ? R[i] : 0;
      const x = Math.max(Math.abs(xl), Math.abs(xr));
      ef += (x - ef) * (x > ef ? caF : crF);
      es += (x - es) * (x > es ? caS : crS);
      let tg = ef > 1e-5 ? (ef / (es + 1e-9) / thr - 1) * 4 : 0;     // por debajo de −100 dB, ningún golpe
      tg = tg < 0 ? 0 : tg > 1 ? 1 : tg;
      g += (tg - g) * (tg > g ? caG : crG);
      aL[i] = xl * g; bL[i] = xl - aL[i];
      if (aR) { aR[i] = xr * g; bR[i] = xr - aR[i]; }
    }
    /* Un NaN se quedaría a vivir en las envolventes. */
    this.ef = ef >= 0 ? ef : 0; this.es = es >= 0 ? es : 0; this.g = g >= 0 ? g : 0;
    return true;
  }
}
registerProcessor('rep-trans-proc', RepTransProcessor);

/* ============================================================================
   FILTR · el filtro suelto, con sus cinco modelos
   Era un BiquadFilterNode nativo y ahora es esto, por una razón y una sola: los
   cuatro analógicos son NO LINEALES. No hay juego de coeficientes que se los
   pida a un biquad; hay que llevar la señal por su lazo muestra a muestra.

   Y EL LIMPIO SE VIENE CON ELLOS aunque el nodo nativo lo hiciera bien. Dejar un
   camino para el LIMPIO y otro para los cuatro obligaría a reconstruir el grafo
   al cambiar de modelo —desconectar un nodo y enchufar otro—, y eso se oye como
   un corte y se lleva por delante las rampas de automatización que estuvieran
   programadas en los parámetros del nodo que se va. Un camino, y el modelo es un
   número que viaja por el puerto.

   LOS COEFICIENTES DEL LIMPIO SON LOS DEL NODO NATIVO, no unos parecidos: los
   del Audio EQ Cookbook tal y como los escribe la especificación de Web Audio.
   Con la particularidad que se cuela si uno los copia de memoria: el paso bajo
   y el paso alto leen la resonancia en DECIBELIOS —10^(Q/20)— y el paso banda y
   la muesca en lineal. Leerla lineal en el paso bajo desafina la Q de todos los
   proyectos guardados, y no de una manera que se note a simple vista.
   Lo que no se puede clavar es el último bit —el orden de las operaciones dentro
   del nodo nativo no es observable desde fuera—, y por eso la diferencia está
   MEDIDA y contada en la guía en vez de prometida.
   ========================================================================== */

/* Los coeficientes del LIMPIO, ya normalizados por a0. `tipo` es el orden del
   nodo nativo —0 paso bajo, 1 paso alto, 2 paso banda, 3 muesca— y no el de la
   casa: aquí manda la lista de la ficha, que es dato de proyecto. */
function filtrRBJ(o, tipo, f0, Q, sr) {
  const c = Math.max(0, Math.min(1, f0 / (sr * 0.5)));   // corte normalizado a Nyquist
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  if (c <= 0 || c >= 1) {
    /* EN LOS TOPES EL FILTRO NO SE CALCULA, SE DECIDE. Con el corte en Nyquist
       un paso bajo deja pasar todo y un paso alto no deja pasar nada, y al
       revés en cero; la muesca pasa en los dos. Lo dice la especificación y hay
       que copiarlo: con el seguidor a ±12000 centésimas el corte se va diez
       octavas, así que aquí se llega de verdad. */
    if (!((tipo === 0 && c >= 1) || (tipo === 1 && c <= 0) || tipo === 3)) b0 = 0;
  } else {
    const w = Math.PI * c, cs = Math.cos(w), sn = Math.sin(w);
    const aQ = sn / (2 * Math.max(1e-6, Q));             // banda y muesca: Q lineal
    const aD = sn / (2 * Math.pow(10, Q / 20));          // bajo y alto: Q en decibelios
    if (tipo === 0) {
      const be = (1 - cs) / 2, a0 = 1 + aD;
      b0 = be / a0; b1 = 2 * be / a0; b2 = b0; a1 = -2 * cs / a0; a2 = (1 - aD) / a0;
    } else if (tipo === 1) {
      const be = (1 + cs) / 2, a0 = 1 + aD;
      b0 = be / a0; b1 = -2 * be / a0; b2 = b0; a1 = -2 * cs / a0; a2 = (1 - aD) / a0;
    } else if (tipo === 2) {
      const a0 = 1 + aQ;
      b0 = aQ / a0; b1 = 0; b2 = -aQ / a0; a1 = -2 * cs / a0; a2 = (1 - aQ) / a0;
    } else {
      const a0 = 1 + aQ;
      b0 = 1 / a0; b1 = -2 * cs / a0; b2 = b0; a1 = b1; a2 = (1 - aQ) / a0;
    }
  }
  o.b0 = b0; o.b1 = b1; o.b2 = b2; o.a1 = a1; o.a2 = a2;
}

class FiltrProcessor extends AudioWorkletProcessor {
  /* Los cuatro son PARÁMETROS y no mensajes por el puerto, que es lo que deja
     que la automatización programe rampas exactas en el hilo de audio. `detune`
     es además donde se conecta el seguidor de envolvente, que sigue siendo su
     propio worklet: en centésimas, igual que en el nodo nativo y por lo mismo,
     porque el barrido se oye en octavas. */
  static get parameterDescriptors() {
    return [
      { name: 'freq', defaultValue: 20000, minValue: 0, maxValue: 24000, automationRate: 'a-rate' },
      { name: 'q', defaultValue: 0.7, minValue: 0.0001, maxValue: 1000, automationRate: 'a-rate' },
      /* ±120000 no es el recorrido de ningún mando: es sitio de sobra para que
         la suma del mando y la envolvente no se recorte antes de llegar. */
      { name: 'detune', defaultValue: 0, minValue: -120000, maxValue: 120000, automationRate: 'a-rate' },
      { name: 'drv', defaultValue: 0, minValue: 0, maxValue: 100, automationRate: 'a-rate' }
    ];
  }
  constructor() {
    super();
    this.tipo = 0; this.mod = 0;
    this.st = [];
    /* Los coeficientes van FUERA del canal: dependen del corte y del modelo, y
       los dos canales comparten los dos. Lo que es por canal es el ESTADO. */
    this.co = filCoefsNuevo();
    this.rbj = { b0: 1, b1: 0, b2: 0, a1: 0, a2: 0 };
    this.fPrev = NaN; this.qPrev = NaN; this.tPrev = -1; this.mPrev = -1;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t !== 'p') return;
      /* Los dos van al bucle y el bucle los compara con los de la muestra
         anterior, así que aquí no hace falta invalidar nada: una línea que
         invalidara sería una que no se puede romper para comprobar que sirve. */
      if (m.k === 'type') this.tipo = Math.max(0, Math.min(3, Math.round(+m.v) || 0));
      else if (m.k === 'mod') this.mod = Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(+m.v) || 0));
    };
  }
  canal(c) {
    let s = this.st[c];
    /* `sobre` y `b4`: los cuatro modelos analógicos corren a ×4 (ver abajo).
       `ret`: el LIMPIO es lineal y no se sobremuestrea, pero sale con el mismo
       retraso, para que cambiar de modelo no mueva la pista. */
    if (!s) s = this.st[c] = { ic: new Float64Array(6), x1: 0, x2: 0, y1: 0, y2: 0,
      sobre: new Sobre(4), b4: new Float32Array(4), ret: new WpRetardo(SOBRE4_LAT) };
    return s;
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nCh = out.length, sr = sampleRate;
    const fP = params.freq, qP = params.q, dP = params.detune, vP = params.drv;
    const mod = this.mod;
    const tipo = this.tipo;
    /* `filAnalog` usa el orden de la casa —0 bajo, 1 banda, 2 alto— y el de aquí
       es el del nodo nativo: bajo, alto, banda, muesca. La traducción es de este
       dispositivo, y de paso es la que deja el NOTCH en el paso bajo, que es lo
       que tiene que sonar cuando el modelo no la tiene.
       AQUÍ NO HAY RECORTE Y NO HACE FALTA: `filAnalog` sólo sabe devolver lo que
       cada modelo tiene —el 303 devuelve su paso bajo le pidas lo que le pidas—,
       así que un carril guardado con NOTCH suena a paso bajo por construcción y
       no porque alguien lo recorte. Se intentó poner el recorte aquí también y
       resultó no ser comprobable: la construcción rota que lo quitaba sonaba
       exactamente igual que la buena. Donde el recorte SÍ hace falta es en el
       botón del panel, que es lo único que podría enseñar una cosa mientras
       suena otra. */
    const tAna = tipo === 1 ? 2 : tipo === 2 ? 1 : 0;
    /* Un parámetro sin automatización ni conexión llega como un array de UNO, y
       uno con cualquiera de las dos, entero. `detune` tiene el seguidor de
       envolvente enchufado SIEMPRE, así que siempre llega entero aunque la
       Cantidad esté a cero y sean 128 ceros. */
    const fN = fP.length > 1, qN = qP.length > 1, dN = dP.length > 1, vN = vP.length > 1;
    const est = this.estB || (this.estB = []), ent = this.entB || (this.entB = []);   // los mismos, no unos por bloque
    est.length = ent.length = nCh;
    for (let c = 0; c < nCh; c++) {
      est[c] = this.canal(c);
      ent[c] = inp && inp.length ? (inp[c] || inp[0]) : null;
    }
    for (let i = 0; i < n; i++) {
      const ct = dN ? dP[i] : dP[0];
      const f0 = (fN ? fP[i] : fP[0]) * (ct ? Math.pow(2, ct / 1200) : 1);
      const q = qN ? qP[i] : qP[0];
      /* LOS COEFICIENTES SÓLO SE REHACEN CUANDO ALGO SE MUEVE, y eso es lo único
         de aquí que sale en el reloj: medido con treinta segundos de audio, el
         LIMPIO tarda 225 ms con esta comparación y 351 sin ella —un 35 % menos—
         y la escalera de diodos 945 contra 1032, un 10 %.
         Lo que NO se ahorra es el modelo en sí: la escalera cuesta cuatro veces
         el filtro limpio pase lo que pase, y con el seguidor barriendo el corte
         —donde esta comparación ya no puede saltarse nada— sube otro 20 %.
         También se intentó sacar el `Math.pow` de aquí mirando si el bloque de
         `detune` era todo el mismo valor. No se midió NADA: dos tandas, una a
         favor y otra en contra, las dos dentro del ruido. Fuera. */
      if (f0 !== this.fPrev || q !== this.qPrev || tipo !== this.tPrev || mod !== this.mPrev) {
        this.fPrev = f0; this.qPrev = q; this.tPrev = tipo; this.mPrev = mod;
        if (mod === 0) filtrRBJ(this.rbj, tipo, f0, q, sr);
        /* A ×4: el corte, sujeto donde estaba —0,49 de la frecuencia BASE—,
           se prewarpa contra la frecuencia a la que corre el modelo. */
        else filCoefs(this.co, Math.tan(Math.PI * Math.min(0.49, Math.max(20, f0) / sr) / 4), mod);
      }
      /* La resonancia del mando va de 0,1 a 20 —la del nodo nativo— y la de los
         analógicos de 0 a 1; el empuje, de 1 a 12, que es lo que entra al `tanh`.
         Los dos son cuatro operaciones y se hacen aquí: sacarlos del bucle no se
         midió tampoco. */
      const res = Math.max(0, Math.min(1, (q - 0.1) / 19.9));
      const dv = 1 + Math.max(0, Math.min(1, (vN ? vP[i] : vP[0]) / 100)) * 11;
      for (let c = 0; c < nCh; c++) {
        const s = est[c], src = ent[c];
        const x = src ? src[i] : 0;
        let y;
        if (mod === 0) {
          const r = this.rbj;
          y = r.b0 * x + r.b1 * s.x1 + r.b2 * s.x2 - r.a1 * s.y1 - r.a2 * s.y2;
          s.x2 = s.x1; s.x1 = x; s.y2 = s.y1; s.y1 = y;
          y = s.ret.process(y);
        } else {
          /* LOS CUATRO ANALÓGICOS, A ×4. Su saturación está DENTRO de la
             realimentación, así que no basta con sobremuestrear una curva: el
             modelo entero corre cuatro veces por muestra. Medido con el propio
             modelo: el MOOG a 3 kHz con Q 8 y el drive a fondo aliasaba 5 dB
             POR ENCIMA de la señal con una nota a 7,3 kHz; a ×4, −56. A ×8
             serían −80, pero hasta un cuarto de núcleo por Filtr. */
          const b4 = s.b4;
          s.sobre.sube(x, b4);
          for (let z = 0; z < 4; z++) b4[z] = filAnalog(s.ic, b4[z], this.co, res, tAna, dv, mod, true);
          y = s.sobre.baja(b4);
        }
        /* Un NaN en un filtro con realimentación no se va solo: se queda a
           vivir en el estado y calla el canal para siempre. Se atrapa y se
           reinicia el canal, que es lo que hace el resto del archivo. */
        if (!(y === y)) { y = 0; s.x1 = s.x2 = s.y1 = s.y2 = 0; s.ic.fill(0); s.sobre.limpiar(); }
        out[c][i] = y;
      }
    }
    return true;
  }
}
registerProcessor('filtr-proc', FiltrProcessor);

