/* ============================================================================
   DAWning para Mac · EL GRABADOR NATIVO (fase 6g, 4-dic-2026)

   Lord Labsubs: «pues vamos con el grabador nativo». Hasta ahora una toma
   pasaba entera por la memoria de la página: `rec-proc` mandaba bloques de
   8192 muestras por el puerto, al otro proceso, y la página los juntaba en
   un AudioBuffer al parar (una hora en estéreo, 1,4 GB, y otra vez al
   construir el búfer). Ahora va al disco desde el motor, y la página lee el
   archivo como lee un clip del disco. Lo decidió él:
   - DÓNDE: ~/Música/DAWning/Grabaciones (`DAWNING_GRABACIONES` la cambia,
     para las pruebas; la carcasa le pasa la misma que sirve).
   - CÓMO: WAV de 32 bits en coma flotante, el mismo que escribe la zona de
     trabajo de la página (`cabeceraWAV`).
   - LIMPIEZA: como la zona de trabajo. Cuando la toma se guarda dentro de un
     proyecto, la página pide borrar su archivo; lo que quede de un cierre
     inesperado se queda y la página lo ofrece al abrir.

   Las piezas:
   - El nodo `grabador` (grafo.js, en el hilo de audio) copia su entrada, en
     cada bloque, a un ANILLO de memoria compartida, y apunta cuánto lleva.
     No manda mensajes ni crea nada mientras graba.
   - Este archivo, en el proceso del motor (motor.js): un ESCRITOR por
     grabador, que vacía el anillo cada 40 ms en el archivo y pone la
     cabecera al día en cada vaciado. Si el motor cae a mitad, el WAV se abre
     con lo escrito hasta 40 ms antes.
   - La página manda al nodo `{on:true, f}`: grabar desde la trama `f` del
     motor (la del arranque más la compensación de la entrada, o la del
     arranque en una Drum Aux o un grupo); y `{on:false}`: hasta aquí (o
     `{on:false, f}`: hasta la trama `f`, si ya ha pasado; lo escrito de
     después se quita del archivo). El
     nodo traduce `f` a su cuenta y se lo dice al escritor (`desde`, `hasta`).
     Lo que ya ha pasado se coge del anillo (unos 5 s: el mensaje puede
     llegar tarde, y con Link el arranque puede caer un compás después).

   El anillo (Int32 de cabecera y los canales seguidos): [0] lo escrito, en
   tramas desde que nació el nodo, con 30 bits (el escritor lo completa con
   lo que lleva leído). R tramas por canal, potencia de dos (`anilloFrames`).

   Lo que el escritor le dice a la página (por el puerto del nodo, como
   `{t:'msg', id, d}`): `{archivo}` al crear el archivo; `{pk, pe, pd, n}`
   en cada vaciado, los picos de lo nuevo (uno cada 256 muestras: el pico, la
   media de x² y la de (Δx)², como `recPicos`) para la toma a la vista; y al
   acabar `{done: true, archivo, n, t, perdidas, error, lleno}`. Los mensajes
   del nodo (`desde`, `hasta`) no llegan a la página.

   LA ONDA Y LOS 4 GB (8-dic-2026, lo que quedaba de la fase 6):
   - El escritor saca también la ONDA FINA de lo que escribe (`onda`): un
     cubo cada 64 tramas (el nivel 0 de `PK_NIVELES`), con el mínimo, el
     máximo, la media de x² y la de (Δx)² de cada canal (dos como mucho),
     contado igual que el lector del disco de la página (`picosTrozo`), así
     que sale lo mismo bit a bit. Va a la página con los picos (`o: {i0, pk,
     ex}`) y, al acabar, lo que falte en `{done}` (`onda`). La página monta
     la onda de la toma con eso, sin volver a leer el archivo. Si al parar
     se recorta, el último cubo se rehace leyendo del archivo lo que queda de
     él (`io.leer`); sin `leer`, `onda: false` y la página la lee como antes.
   - MÁS DE 4 GB: la cabecera lleva, detrás de RIFF/WAVE, un bloque JUNK de
     28 bytes (80 en total, `CAB`). Mientras los datos caben en 32 bits es
     un WAV como cualquiera; cuando no, la cabecera pasa a RF64 (EBU Tech
     3306): `RF64`, el JUNK se vuelve `ds64` con los tamaños de 64 bits, y
     los de 32 bits a 0xFFFFFFFF.

   Lo usan motor.js (con el disco) y el banco (banco/grabador-prueba.js,
   banco/grabador-motor.js; en Chromium, con otro `io`).
   ========================================================================== */
(function (G) {
'use strict';
const MASCARA = 0x3FFFFFFF, MITAD = 0x20000000;
const PICO = 256;                       // REC_PICO de la página
const CAB = 80;                         // la cabecera: RIFF/WAVE, JUNK (o ds64) de 28, fmt de 16 y data
const TOPE = 2 ** 44;                   // lo más que se escribe (RF64: 16 TB, sin límite de verdad)
const ONDA = 64;                        // tramas por cubo de la onda fina (PK_NIVELES[0] de la página)
const MARGEN = 8192;                    // lo que el nodo puede adelantar mientras se copia
const TROZO = 1 << 15;                  // tramas por escritura

/* Las tramas del anillo: unos 4 s o más, en potencia de dos. */
function anilloFrames(sr) { let R = 1 << 16; while (R < (sr || 48000) * 4) R *= 2; return R; }

/* La cabecera de un WAV de coma flotante de 32 bits, con sitio para pasar a
   RF64: RIFF/WAVE, JUNK de 28 (o ds64), fmt de 16 y data. */
const U64 = (v, o, x) => { v.setUint32(o, x % 4294967296, true); v.setUint32(o + 4, Math.floor(x / 4294967296), true); };
function cabecera(n, nc, sr) {
  const d = n * nc * 4, u = new Uint8Array(CAB), v = new DataView(u.buffer);
  const W = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); };
  const grande = CAB - 8 + d > 0xFFFFFFFF;
  W(0, grande ? 'RF64' : 'RIFF'); v.setUint32(4, grande ? 0xFFFFFFFF : CAB - 8 + d, true); W(8, 'WAVE');
  W(12, grande ? 'ds64' : 'JUNK'); v.setUint32(16, 28, true);
  if (grande) { U64(v, 20, CAB - 8 + d); U64(v, 28, d); U64(v, 36, n); }   // y la tabla, vacía
  W(48, 'fmt ');
  v.setUint32(52, 16, true); v.setUint16(56, 3, true); v.setUint16(58, nc, true);
  v.setUint32(60, sr, true); v.setUint32(64, sr * nc * 4, true); v.setUint16(68, nc * 4, true);
  v.setUint16(70, 32, true); W(72, 'data'); v.setUint32(76, grande ? 0xFFFFFFFF : d, true);
  return u;
}

/* El nombre de un archivo: sin lo que no puede ir en un nombre de macOS. */
function limpio(s) {
  const x = String(s || '').replace(/[\/\\:\x00-\x1f]+/g, '-').replace(/^[\s.]+|\s+$/g, '').slice(0, 120);
  return x || 'Toma';
}

/* El disco (motor.js). `dir` se crea al escribir el primero. */
function ioDisco(dir) {
  const fs = require('fs'), path = require('path');
  return {
    dir,
    abrir(base) {
      fs.mkdirSync(dir, { recursive: true });
      for (let k = 1; k < 1000; k++) {
        const nombre = (k === 1 ? base : base + ' (' + k + ')') + '.wav';
        try { return { h: fs.openSync(path.join(dir, nombre), 'wx+'), nombre }; }
        catch (e) { if (e.code !== 'EEXIST') throw e; }
      }
      throw new Error('demasiados archivos con el nombre «' + base + '»');
    },
    escribir(h, u8, pos) { let o = 0; while (o < u8.length) o += require('fs').writeSync(h, u8, o, u8.length - o, pos + o); },
    leer(h, u8, pos) { let o = 0; while (o < u8.length) { const k = fs.readSync(h, u8, o, u8.length - o, pos + o); if (!k) break; o += k; } return o; },
    truncar(h, n) { fs.ftruncateSync(h, n); },
    cerrar(h) { try { fs.fsyncSync(h); } catch (e) { globalThis.calla?.(e) } fs.closeSync(h); },
    mtime(h) { try { return Math.round(fs.fstatSync(h).mtimeMs); } catch (e) { return Date.now(); } }
  };
}

class Escritor {
  /* o: { id, sab, nch, R, sr, archivo } */
  constructor(o, io, aPagina, log) {
    this.id = o.id; this.nch = o.nch | 0 || 1; this.R = o.R; this.sr = o.sr | 0 || 48000;
    this.base = limpio(o.archivo);
    this.hdr = new Int32Array(o.sab, 0, 4);
    this.an = []; for (let c = 0; c < this.nch; c++) this.an.push(new Float32Array(o.sab, 16 + c * this.R * 4, this.R));
    this.io = io; this.aPagina = aPagina; this.log = log || (() => { });
    this.activo = false; this.leidos = 0; this.fin = null;     // en tramas del nodo
    this.h = null; this.archivo = null; this.n = 0;              // el archivo y sus tramas
    this.perdidas = 0; this.error = null; this.lleno = false;
    this.tmp = null;
    /* los picos que van quedando, como `recPicos` */
    this.pr = 0; this.pm = 0; this.pse = 0; this.psd = 0; this.pant = 0;
    this.pk = []; this.pe = []; this.pd = [];
    /* la onda fina (`ondaPoner`): el cubo a medias y los hechos sin mandar */
    const n2 = Math.min(2, this.nch);
    this.n2 = n2; this.oc = 0; this.oi = 0;
    this.omn = new Float64Array(n2).fill(1); this.omx = new Float64Array(n2).fill(-1);
    this.ose = new Float64Array(n2); this.osd = new Float64Array(n2); this.oant = new Float64Array(n2).fill(NaN);
    this.opk = []; this.oex = []; this.oi0 = 0;
  }
  /* Lo que lleva escrito el nodo, en la cuenta de `leidos` (lo completa con
     los bits que le faltan; el nodo no va 2^29 tramas por delante ni por
     detrás). */
  escritos() {
    const w = Atomics.load(this.hdr, 0);
    let d = (w - (this.leidos & MASCARA)) & MASCARA;
    if (d >= MITAD) d -= MASCARA + 1;
    return this.leidos + d;
  }
  empezar(desde) { if (this.activo || this.fin != null) return; this.activo = true; this.leidos = Math.round(+desde || 0); }
  parar(hasta) {
    hasta = Math.round(+hasta || 0);
    if (!this.activo) { this.activo = true; this.leidos = hasta; }
    /* (6-dic) Hasta una trama que ya está en el archivo (el Lanzador para en
       el final del clip, y mientras llega el mensaje esto ha seguido
       vaciando): lo de después se quita (`acabar` recorta el archivo). */
    if (hasta < this.leidos && this.n > 0) { const k = Math.min(this.n, this.leidos - hasta); this.n -= k; this.leidos -= k; this.recortar = true; }
    this.fin = Math.max(this.leidos, hasta);
  }
  /* Vacía lo que haya en el anillo hasta `fin`. */
  drenar() {
    if (!this.activo) return;
    let w = this.escritos();
    if (this.fin != null) w = Math.min(w, this.fin);
    if (w <= this.leidos) return;
    /* Antes de que naciera el nodo: silencio. */
    if (this.leidos < 0) { const k = Math.min(w, 0) - this.leidos; this.ceros(k); this.leidos += k; }
    /* Lo que el nodo ya ha pisado (el motor estuvo parado más que el anillo):
       se pierde, y va como silencio para que lo demás siga en su sitio. */
    const vMin = this.escritos() - (this.R - MARGEN);
    if (this.leidos < vMin && this.leidos < w) { const k = Math.min(w, vMin) - this.leidos; this.ceros(k); this.perdidas += k; this.leidos += k; }
    const M = this.R - 1, nch = this.nch;
    while (this.leidos < w) {
      const m = Math.min(w - this.leidos, TROZO);
      if (!this.tmp || this.tmp.length < m * nch) this.tmp = new Float32Array(TROZO * nch);
      const x = this.tmp;
      for (let c = 0; c < nch; c++) {
        const a = this.an[c];
        for (let k = 0, i = this.leidos & M, o = c; k < m; k++, o += nch) { x[o] = a[i]; i = (i + 1) & M; }
      }
      this.leidos += m;
      this.poner(x, m);
    }
    this.cabeza();
    this.avisar();
  }
  ceros(k) {
    const nch = this.nch;
    while (k > 0) {
      const m = Math.min(k, TROZO);
      if (!this.tmp || this.tmp.length < m * nch) this.tmp = new Float32Array(TROZO * nch);
      this.tmp.fill(0, 0, m * nch);
      this.poner(this.tmp, m); k -= m;
    }
  }
  /* m tramas intercaladas al archivo, y a los picos. */
  poner(x, m) {
    const nch = this.nch;
    this.picos(x, m);
    if (this.error || this.lleno) { this.perdidas += m; return; }
    let cabe = m;
    if ((this.n + m) * nch * 4 > TOPE) { cabe = Math.max(0, Math.floor(TOPE / (nch * 4)) - this.n); this.lleno = true; this.perdidas += m - cabe; }
    if (!cabe) return;
    this.ondaPoner(x, cabe);
    try {
      if (this.h == null) {
        const a = this.io.abrir(this.base);
        this.h = a.h; this.archivo = a.nombre;
        this.io.escribir(this.h, cabecera(0, nch, this.sr), 0);
        this.aPagina({ t: 'msg', id: this.id, d: { archivo: this.archivo } });
      }
      this.io.escribir(this.h, new Uint8Array(x.buffer, x.byteOffset, cabe * nch * 4), CAB + this.n * nch * 4);
      this.n += cabe;
    } catch (e) {
      this.error = String(e && e.message || e);
      this.perdidas += cabe;
      this.log('grabador: «' + (this.archivo || this.base) + '» no se puede escribir: ' + this.error);
      this.aPagina({ t: 'msg', id: this.id, d: { aviso: this.error } });
    }
  }
  picos(x, m) {
    const nch = this.nch, dos = nch > 1;
    let r = this.pr, mx = this.pm, se = this.pse, sd = this.psd, ant = this.pant;
    for (let k = 0, o = 0; k < m; k++, o += nch) {
      const a = x[o], b = dos ? x[o + 1] : 0;
      let v = Math.abs(a); if (dos) { const w = Math.abs(b); if (w > v) v = w; }
      if (v > mx) mx = v;
      const u = dos ? (a + b) * 0.5 : a, du = u - ant;
      se += u * u; sd += du * du; ant = u;
      if (++r === PICO) { this.pk.push(mx); this.pe.push(se / PICO); this.pd.push(sd / PICO); r = 0; mx = 0; se = 0; sd = 0; }
    }
    this.pr = r; this.pm = mx; this.pse = se; this.psd = sd; this.pant = ant;
  }
  /* La onda fina de m tramas intercaladas, con las cuentas de `picosTrozo`
     (el lector del disco de la página): el mismo orden, en doble, así que
     da lo mismo bit a bit. */
  ondaPoner(x, m) {
    const nch = this.nch, n2 = this.n2, mn = this.omn, mx = this.omx, se = this.ose, sd = this.osd, ant = this.oant;
    let oc = this.oc;
    for (let k = 0, o = 0; k < m; k++, o += nch) {
      for (let c = 0; c < n2; c++) {
        const v = x[o + c];
        if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v;
        let p = ant[c]; if (p !== p) p = v;
        const dv = v - p; se[c] += v * v; sd[c] += dv * dv; ant[c] = v;
      }
      if (++oc === ONDA) { this.ondaCubo(oc); oc = 0; }
    }
    this.oc = oc;
  }
  ondaCubo(nb) {
    const n2 = this.n2;
    for (let c = 0; c < n2; c++) {
      this.opk.push(this.omn[c], this.omx[c]); this.oex.push(this.ose[c] / nb, this.osd[c] / nb);
      this.omn[c] = 1; this.omx[c] = -1; this.ose[c] = 0; this.osd[c] = 0;
    }
    this.oi++;
  }
  ondaSacar() {
    if (!this.opk.length) return null;
    const o = { i0: this.oi0, pk: Float32Array.from(this.opk), ex: Float32Array.from(this.oex) };
    this.oi0 = this.oi; this.opk = []; this.oex = [];
    return o;
  }
  /* Al acabar: el cubo a medias o, si se ha recortado, el último cubo otra
     vez, leído del archivo (con la muestra de antes, para su Δ). */
  ondaFinal() {
    if (!this.recortar) { if (this.oc) { this.ondaCubo(this.oc); this.oc = 0; } return this.ondaSacar() || { i0: this.oi, pk: new Float32Array(0), ex: new Float32Array(0) }; }
    const b = Math.floor(this.n / ONDA), a = b * ONDA, m = this.n - a, n2 = this.n2, nch = this.nch;
    const vacio = { i0: b, pk: new Float32Array(0), ex: new Float32Array(0) };
    if (!m) return vacio;
    if (!this.io.leer || this.h == null) return false;
    const a0 = Math.max(0, a - 1), u8 = new Uint8Array((this.n - a0) * nch * 4);
    if (this.io.leer(this.h, u8, CAB + a0 * nch * 4) !== u8.length) return false;
    const x = new Float32Array(u8.buffer);
    const pk = new Float32Array(2 * n2), ex = new Float32Array(2 * n2);
    for (let c = 0; c < n2; c++) {
      let mn = 1, mx = -1, se = 0, sd = 0, p = a > 0 ? x[c] : NaN;
      for (let r = (a - a0) * nch + c, z = x.length; r < z; r += nch) {
        const v = x[r]; if (v < mn) mn = v; if (v > mx) mx = v;
        if (p !== p) p = v; const dv = v - p; se += v * v; sd += dv * dv; p = v;
      }
      pk[c * 2] = mn; pk[c * 2 + 1] = mx; ex[c * 2] = se / m; ex[c * 2 + 1] = sd / m;
    }
    return { i0: b, pk, ex };
  }
  /* La cabecera, al día: así un cierre a mitad deja un WAV que se abre. */
  cabeza() {
    if (this.h == null || this.error) return;
    try { this.io.escribir(this.h, cabecera(this.n, this.nch, this.sr), 0); }
    catch (e) { this.error = String(e && e.message || e); }
  }
  avisar() {
    const o = this.ondaSacar();
    if (!this.pk.length && !o) return;
    const d = { pk: Float32Array.from(this.pk), pe: Float32Array.from(this.pe), pd: Float32Array.from(this.pd), n: this.n };
    if (o) d.o = o;
    this.aPagina({ t: 'msg', id: this.id, d });
    this.pk = []; this.pe = []; this.pd = [];
  }
  /* Hasta `fin` (o hasta lo escrito, si se cierra el motor), la cabecera y
     cerrar. */
  acabar() {
    if (this.fin == null && this.activo) this.fin = this.escritos();
    this.drenar();
    let t = 0, onda = null;
    if (this.h != null) {
      if (this.recortar && this.io.truncar) { try { this.io.truncar(this.h, CAB + this.n * this.nch * 4); } catch (e) { this.error = this.error || String(e && e.message || e); } }
      if (this.recortar) this.avisar();          // lo que quedaba sin mandar va antes; el último cubo, en `onda`
      try { onda = this.ondaFinal(); } catch (e) { onda = false; }
      this.cabeza();
      try { t = this.io.mtime(this.h); this.io.cerrar(this.h); } catch (e) { this.error = this.error || String(e && e.message || e); }
      this.h = null;
    }
    const d = { done: true, archivo: this.archivo, n: this.n, t, nch: this.nch, sr: this.sr, perdidas: this.perdidas, cab: CAB };
    if (this.archivo) d.onda = onda || false;
    if (this.error) d.error = this.error;
    if (this.lleno) d.lleno = true;
    if (this.archivo) this.log('grabador: «' + this.archivo + '» · ' + (this.n / this.sr).toFixed(1) + ' s' + (this.perdidas ? ' · ' + this.perdidas + ' tramas perdidas' : '') + (this.error ? ' · ' + this.error : ''));
    return d;
  }
}

/* Los escritores del motor. `mensaje(m)` mira lo que mandan los hilos: lo
   que es de un grabador lo atiende y devuelve true (no va a la página). */
function crear(o) {
  const io = o.io || ioDisco(o.dir || process.env.DAWNING_GRABACIONES || require('path').join(require('os').homedir(), 'Music', 'DAWning', 'Grabaciones'));
  const aPagina = o.aPagina, log = o.log || (() => { }), MS = o.intervalo || 40;
  const E = new Map();
  let reloj = null;
  const vaciar = () => { for (const e of E.values()) { try { e.drenar(); } catch (x) { log('grabador: ' + (x && x.stack || x)); } } };
  const mirar = () => {
    if (E.size && !reloj && MS > 0) { reloj = setInterval(vaciar, MS); if (reloj.unref) reloj.unref(); }
    if (!E.size && reloj) { clearInterval(reloj); reloj = null; }
  };
  const acabar = e => { E.delete(e.id); mirar(); aPagina({ t: 'msg', id: e.id, d: e.acabar() }); };
  return {
    io,
    mensaje(m) {
      if (!m || typeof m !== 'object') return false;
      if (m.t === 'grab') {
        if (!E.has(m.id)) E.set(m.id, new Escritor(m, io, aPagina, log));
        mirar();
        return true;
      }
      if (m.t !== 'msg') return false;
      const e = E.get(m.id), d = m.d;
      if (!e || !d) return false;
      if (d.desde != null) { e.empezar(d.desde); return true; }
      if (d.hasta != null) { e.parar(d.hasta); acabar(e); return true; }
      return false;
    },
    vaciar,
    /* Al cerrar el motor: lo que haya, al archivo, y cerrado. */
    cerrarTodo() { for (const e of [...E.values()]) { try { acabar(e); } catch (x) { log('grabador: ' + (x && x.stack || x)); } } },
    activos: () => E.size
  };
}

G.Grabador = { crear, Escritor, ioDisco, anilloFrames, cabecera, limpio, MASCARA, PICO, CAB, ONDA };
})(typeof module !== 'undefined' && module.exports ? module.exports : self);
