/* ============================================================================
   DAWning para Mac · leer las entradas de otro aparato (fase 6k, 5-dic-2026)

   Las entradas de un aparato que no es el del motor (una Elektron por
   Overbridge, otra interfaz) las abre el addon con su propio IOProc
   (`abrirEntrada`, entradas.rs): cada bloque de ese aparato va a un anillo de
   memoria compartida con su marca de tiempo de Core Audio. La llamada del
   aparato del motor deja también la suya en el «reloj» (`registrarReloj`).
   Este lector, en el hilo que procesa el nodo `entradaAparato` (grafo.js),
   saca en cada bloque del motor las muestras del otro aparato que tocan.

   QUÉ MUESTRA TOCA. Las dos marcas dicen cuándo entró por su conector cada
   muestra, en el mismo reloj (el del Mac): la trama 0 del bloque del motor
   entró en  H0 − Lm  (H0, la marca de su entrada; Lm, lo que tarda el aparato
   del motor en dejarla en el búfer: su latencia y la del flujo), y la trama
   `ws` del anillo del otro, en  H − Ld.  Para que las dos entradas casen,
   la muestra del otro aparato que toca a la trama 0 es la que entró en
   H0 − Lm − D:  la del anillo en  ws + (H0 − Lm + Ld − D − H) / tpf,  con tpf
   lo que dura una trama del otro aparato en ese reloj (1/sr por su
   mRateScalar). D es lo que va por detrás, para que lo pedido ya haya llegado
   (el otro aparato entrega a su ritmo, en sus bloques): la latencia de más de
   esta entrada respecto de las del aparato del motor, la que la página suma
   a la de grabar.
   Sin colchón que crezca ni deriva que estimar: si los dos relojes se
   separan, lo dicen las marcas. Entre bloque y bloque, la posición sigue a
   ese objetivo con un lazo de primer orden (30 ms), que se salta los
   temblores de las marcas sin mover el tono; con más de 20 ms de error,
   salta (se acaba de abrir, o el aparato se paró).

   D. Empieza holgado (un bloque del otro aparato y 5 ms) y, al cabo de un
   segundo, se ajusta a lo medido. Lo que sobra en cada bloque (la holgura)
   depende de la fase entre las llamadas de los dos aparatos: es máxima justo
   después de una llamada del otro y un bloque suyo menor justo antes de la
   siguiente. Como los relojes se separan despacio, en un segundo puede no
   haberse visto todo el recorrido: lo peor que puede pasar es lo menos que
   sobró, o lo más menos un bloque del otro aparato si eso es menos. Se quita
   eso salvo un margen de 2 ms (con 1,5, la Analog Four se quedó corta una vez en 20 s,
   cuando su driver tropezó: cola 305). Si un bloque pide lo que todavía no ha llegado, D crece
   lo que faltó más medio milisegundo, y se avisa (la latencia ha cambiado).

   INTERPOLACIÓN. Hermite de cuatro puntos (Catmull-Rom), como el
   `entradas-proc` de antes: sirve para cualquier par de frecuencias (48 kHz
   de las Elektron con la Symphony a 96) y para el pequeño desvío de los
   relojes.

   Sirve en Node y en un Worker (sin require). `leer()` no reserva memoria.
   ========================================================================== */
(function (G) {
'use strict';

const NS_MS = 1e6;

/* Lee la cabecera con su «seqlock»: la secuencia (el primer entero) es impar
   mientras el addon escribe; si cambia durante la lectura, otra vez. */
function leerSeq(ci, cf, dst, n) {
  for (let t = 0; t < 16; t++) {
    const s1 = Atomics.load(ci, 0);
    if (s1 & 1) continue;
    for (let i = 2; i < n; i++) dst[i] = cf[i];
    if (Atomics.load(ci, 0) === s1) return true;
  }
  return false;
}

class LectorAparato {
  /* o: { anillo, cab (SharedArrayBuffer del addon), reloj (el del motor:
          SharedArrayBuffer o Float64Array), nch (canales del anillo),
          canales (los que se sacan, desde el primero), srDev, srMain,
          latDev, latMain (s: hasta el búfer, sin el margen ni el bloque),
          bufferDev (tramas), avisar(m) (D ha cambiado: { extra }) } */
  constructor(o) {
    this.R = new Float32Array(o.anillo);
    this.nch = Math.max(1, o.nch | 0);
    this.N = Math.floor(this.R.length / this.nch);
    this.k = Math.max(1, Math.min(this.nch, (o.canales | 0) || this.nch));
    this.ci = new Int32Array(o.cab); this.cf = new Float64Array(o.cab);
    const rb = o.reloj instanceof SharedArrayBuffer ? o.reloj : o.reloj.buffer;
    this.ri = new Int32Array(rb); this.rf = new Float64Array(rb);
    this.srD = +o.srDev || 48000; this.srM = +o.srMain || 48000;
    this.Ld = (+o.latDev || 0) * 1e9; this.Lm = (+o.latMain || 0) * 1e9;
    this.bloqueD = (+o.bufferDev || 256) / this.srD * 1e9;
    this.D = this.bloqueD + 5 * NS_MS;
    this.margen = (o.margenMs != null ? +o.margenMs : 2) * NS_MS;
    this.tope = Math.min(500 * NS_MS, 0.7 * this.N / this.srD * 1e9);   // lo que cabe en el anillo, con holgura
    this.ajustarTras = Math.round(this.srM * (o.ajusteS != null ? +o.ajusteS : 1));
    this.avisar = typeof o.avisar === 'function' ? o.avisar : null;
    this.d = new Float64Array(16); this.r = new Float64Array(8);
    this.pos = 0; this.enFase = false; this.paso = 1;
    this.genAnt = -1; this.H0 = 0;
    this.hechas = 0; this.minHolgura = Infinity; this.maxHolgura = -Infinity; this.ajustado = false;
    /* lo que se cuenta (estado()) */
    this.faltas = 0; this.saltos = 0; this.sinDatos = 0; this.bloques = 0; this.holguraMin = Infinity;
    this.bAnt = -1; this.tCambio = 0; this.parado = 0; this.Dvivo = this.D;
  }
  /* Lo que esta entrada va por detrás de las del aparato del motor, en s. */
  extra() { return this.D / 1e9; }
  estado() {
    return { extra: this.D / 1e9, ajustado: this.ajustado, faltas: this.faltas, saltos: this.saltos, sinDatos: this.sinDatos, parado: this.parado, bloques: this.bloques,
             holguraMinMs: this.holguraMin === Infinity ? null : this.holguraMin / NS_MS, huecosAparato: this.d[9], bloquesAparato: this.d[8], paso: this.paso };
  }
  _aviso() { if (this.avisar) try { this.avisar({ extra: this.D / 1e9, ajustado: this.ajustado }); } catch (e) { globalThis.calla?.(e) } }
  /* Llena `sal` (canales del bloque, ya a cero) con n tramas. */
  leer(sal, n) {
    this.bloques++;
    const d = this.d, r = this.r;
    /* el reloj del motor: la marca de este bloque (si no ha cambiado, la de antes más un bloque) */
    const tpfM0 = 1e9 / this.srM;
    let H0, rM = 1;
    if (leerSeq(this.ri, this.rf, r, 6) && r[5] !== this.genAnt && r[2] > 0) { H0 = r[2]; rM = r[4] > 0 ? r[4] : 1; this.genAnt = r[5]; }
    else H0 = this.H0 + n * tpfM0;
    this.H0 = H0;
    if (Atomics.load(this.ci, 1) !== 1 || !leerSeq(this.ci, this.cf, d, 10) || !(d[8] > 0)) { this.sinDatos++; this.enFase = false; return false; }
    /* EL APARATO SE HA PARADO (desenchufado, apagado, o su driver se ha
       atascado): sin bloques nuevos en dos de los suyos y 3 ms, calla. Sin
       esto, lo que falta parecería una falta normal y D crecería hasta el
       tope; y al llegar al tope se volverían a leer las mismas muestras. */
    if (d[8] !== this.bAnt) { this.bAnt = d[8]; this.tCambio = H0; this.Dvivo = this.D; }
    else if (H0 - this.tCambio > 2 * this.bloqueD + 3 * NS_MS) {
      /* lo que creció D desde su último bloque fue por la parada, no por una
         falta de verdad: fuera */
      if (this.D !== this.Dvivo) { this.D = this.Dvivo; if (this.ajustado) this._aviso(); }
      this.parado++; this.enFase = false; return false;
    }
    const tpfD = 1e9 / this.srD * (d[6] > 0 ? d[6] : 1), tpfM = tpfM0 * rM;
    const w = d[2], ws = d[3], H = d[5];
    const x0 = ws + (H0 - this.Lm + this.Ld - this.D - H) / tpfD;
    const pasoNom = tpfM / tpfD;
    if (!this.enFase || Math.abs(x0 - this.pos) > 0.02 * this.srD) {
      if (this.enFase) this.saltos++;
      this.pos = x0; this.enFase = true;
    }
    const kap = 1 - Math.exp(-n / (this.srM * 0.03));
    let paso = pasoNom + kap * (x0 - this.pos) / n;
    let pos = this.pos;
    /* lo que hace falta: hasta pos + (n−1)·paso, y dos más para interpolar */
    let ult = pos + (n - 1) * paso + 2;
    const holg = (w - 1 - ult) * tpfD;
    if (holg < this.holguraMin) this.holguraMin = holg;
    if (!this.ajustado) { if (holg < this.minHolgura) this.minHolgura = holg; if (holg > this.maxHolgura) this.maxHolgura = holg; }
    if (holg < 0) {
      /* todavía no ha llegado: más atrás, para siempre (como mucho hasta el
         tope: de ahí, calla) */
      const mas = -holg + 0.5 * NS_MS;
      if (this.D + mas > this.tope) { this.sinDatos++; this.enFase = false; return false; }
      this.D += mas; pos -= mas / tpfD; this.pos = pos; ult = pos + (n - 1) * paso + 2;
      this.faltas++;
      if (this.ajustado) this._aviso(); else { this.minHolgura = Infinity; this.maxHolgura = -Infinity; }   // lo medido antes ya no vale
    }
    /* lo más viejo que se lee no puede haberse pisado */
    if (pos - 1 < w - this.N + 8 || ult > w - 1) { this.enFase = false; this.sinDatos++; return false; }
    const R = this.R, N = this.N, nch = this.nch, k = this.k;
    for (let i = 0; i < n; i++) {
      const x = pos + i * paso, j = Math.floor(x), t = x - j;
      let a = (j - 1) % N; if (a < 0) a += N;
      const b = a + 1 < N ? a + 1 : 0, c = b + 1 < N ? b + 1 : 0, e = c + 1 < N ? c + 1 : 0;
      const ia = a * nch, ib = b * nch, ic = c * nch, ie = e * nch;
      for (let q = 0; q < k; q++) {
        const xm = R[ia + q], x0q = R[ib + q], x1 = R[ic + q], x2 = R[ie + q];
        const c1 = 0.5 * (x1 - xm), c2 = xm - 2.5 * x0q + 2 * x1 - 0.5 * x2, c3 = 0.5 * (x2 - xm) + 1.5 * (x0q - x1);
        sal[q][i] = ((c3 * t + c2) * t + c1) * t + x0q;
      }
    }
    this.pos = pos + n * paso; this.paso = paso;
    /* al cabo de un segundo, D a lo medido (ver arriba) */
    if (!this.ajustado && (this.hechas += n) >= this.ajustarTras) {
      const peor = Math.min(this.minHolgura, this.maxHolgura - this.bloqueD), sobra = peor - this.margen;
      if (sobra > 0 && sobra < this.D) { this.D -= sobra; this.pos += sobra / tpfD; }
      this.ajustado = true; this.holguraMin = Infinity;
      this._aviso();
    }
    return true;
  }
}

const API = { LectorAparato, leerSeq };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.EntradaAparato = API;
})(typeof self !== 'undefined' ? self : globalThis);
