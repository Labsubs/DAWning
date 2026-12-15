/* ============================ CVOLTURA ============================
   El hilo de audio de CVoltura (11-oct-2026): TENSIONES DE CONTROL para un
   sistema Eurorack por las salidas de una interfaz DC acoplada. No suena:
   cada canal de su única salida es una tensión, en voltios, escalada al rango
   de la interfaz. Diez canales: los ocho del modo y, detrás, el RELOJ (8) y el
   REINICIO (9). El hilo principal decide por qué salida física va cada uno
   (ver CVOLTURA, en la interfaz).
     · SYNTH — 0 TONO (1 V/oct desde la nota de referencia, con la rueda de
       tono y el DESLIZAR), 1 PUERTA (alta mientras haya nota; una nota nueva
       con otra pulsada la baja 2 ms para volver a disparar las envolventes),
       2 MODULACIÓN (la rueda de modulación, CC1) y 3 PRESIÓN (la presión de
       canal). Monofónico, la última nota manda.
     · BEAT — ocho disparos, uno por pad (`CV_BEAT_NOTAS`, las del General
       MIDI), de DISPARO milisegundos y a la tensión de PUERTA —o a la de la
       velocidad, con POR VELOCIDAD—.
     · LFO — hasta ocho, libres o al tempo, con forma, amplitud, desplazamiento
       y fase. Las formas de azar se siembran con el número de vuelta: al tempo
       lo que sale es lo mismo cada vez que se reproduce.
   EL RELOJ va con el ancla del transporte (`tr`), como BeatFlux: un pulso cada
   1/24, 1/4, 1/2 o una negra, o uno por compás, sólo sonando; el REINICIO, un
   pulso al arrancar. Los pulsos duran DISPARO o media separación, lo menor.
   LA SALIDA: v = (V·escala + desplazamiento) / voltios a fondo de escala,
   recortada a ±1. La escala y el desplazamiento de cada canal —la calibración
   de cada salida— llegan ya resueltos para el modo puesto (`cal`).
   ========================================================================== */
const CV_N = 10, CV_RELOJ = 8, CV_REINICIO = 9;
const CV_BEAT_NOTAS = [36, 38, 39, 42, 46, 45, 50, 49];
const CV_RELOJ_PPQ = [24, 4, 2, 1, 0];          // 0: uno por compás
const CV_DIVS = [32, 16, 8, 4, 2, 1, 0.5, 0.25, 0.125];   // LFO al tempo, en pulsos por vuelta
function cvHash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
class CVolturaProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = { modo: 0, vfs: 10, ref: 60, pbr: 2, gl: 0, gv: 5, trg: 10, velv: 0, mv: 5, av: 5, ckr: 1, nlfo: 4 };
    for (let i = 1; i <= 8; i++) Object.assign(p, { ['l' + i + 'f']: 0, ['l' + i + 's']: 1, ['l' + i + 'r']: 1, ['l' + i + 'd']: 5, ['l' + i + 'a']: 5, ['l' + i + 'o']: 0, ['l' + i + 'p']: 0 });
    this.p = p;
    const p0 = o && o.processorOptions && o.processorOptions.p;
    if (p0) for (const k in p0) if (k in p && +p0[k] === +p0[k]) p[k] = +p0[k];
    this.cal = new Float64Array(CV_N * 2);
    for (let k = 0; k < CV_N; k++) this.cal[k * 2] = 1;
    this.q = [];
    this.notas = [];                               // [{p, id}] pulsadas, la última manda
    this.nota = 60; this.pv = null;                // la nota que suena y el tono deslizado (V)
    this.bend = 0; this.mod = 0; this.at = 0;
    this.huecoHasta = 0;                           // la puerta, baja hasta aquí (redisparo)
    this.tHasta = new Float64Array(8); this.tDesde = new Float64Array(8); this.tV = new Float64Array(8);
    /* Nacer con el transporte en marcha —un rebuild sonando— no es arrancar:
       sin esto, cada rebuild mandaba un reinicio al rack. */
    this.tr = null; this.ckHasta = 0; this.rsDesde = 0; this.rsHasta = 0; this.ultTic = null;
    this.antOn = !!(o && o.processorOptions && o.processorOptions.sonando);
    this.fase = new Float64Array(8);
    this.port.onmessage = e => this.msg(e.data);
  }
  /* Un 'lote' son varios mensajes en uno: lo que sale junto del hilo
     principal (una ráfaga de notas de un segmento) llega junto. */
  msg(m) {
    {
      if (m.t === 'lote') { for (const x of m.ev) this.msg(x); return; }
      if (m.t === 'p') { if (m.k in this.p) this.p[m.k] = +m.v; }
      else if (m.t === 'cal') this.cal.set(m.v);
      else if (m.t === 'on' || m.t === 'off' || m.t === 'cc') { this.q.push(m); this.q.sort((a, b) => a.f - b.f); }
      else if (m.t === 'x') this.cc(m.k, m.v);
      else if (m.t === 'tr') {
        if (m.on && !this.antOn) this.arranque = true;
        this.antOn = !!m.on;
        this.tr = { b: m.b, ct: m.ct, spb: m.spb, on: !!m.on, cb: m.cb || 0, bpb: m.bpb || 4 };
      }
      else if (m.t === 'panic') { this.q.length = 0; this.notas.length = 0; this.tHasta.fill(0); }
    }
  }
  cc(k, v) {
    if (k === 'bend') this.bend = v; else if (k === 'mod') this.mod = v; else if (k === 'at') this.at = v;
  }
  evento(e, f) {
    const sr = sampleRate, p = this.p, modo = Math.round(p.modo);
    if (e.t === 'cc') { this.cc(e.k, e.v); return; }
    if (e.t === 'on') {
      if (modo === 1) {
        const i = CV_BEAT_NOTAS.indexOf(e.p); if (i < 0) return;
        /* Un golpe con el anterior todavía alto: 1 ms abajo, para que el
           módulo vea un flanco nuevo. */
        const hueco = f < this.tHasta[i] ? Math.round(0.001 * sr) : 0;
        this.tDesde[i] = f + hueco;
        this.tHasta[i] = f + hueco + Math.max(1, Math.round(p.trg / 1000 * sr));
        this.tV[i] = p.velv > 0.5 ? p.gv * Math.max(0, Math.min(1, e.v / 127)) : p.gv;
        return;
      }
      if (modo !== 0) return;
      if (this.notas.length) this.huecoHasta = f + Math.round(0.002 * sr);
      this.notas.push({ p: e.p, id: e.id });
      this.nota = e.p;
      return;
    }
    if (e.t === 'off') {
      const k = this.notas.findIndex(x => x.id === e.id);
      if (k < 0) return;
      const ultima = k === this.notas.length - 1;
      this.notas.splice(k, 1);
      if (ultima && this.notas.length) this.nota = this.notas[this.notas.length - 1].p;
    }
  }
  /* El pulso en el que cae una trama, con el ancla del transporte. */
  pulso(f) {
    const a = this.tr;
    return a.b + (f / sampleRate - a.ct) / a.spb;
  }
  onda(forma, ph, i, vuelta) {
    const x = ph - Math.floor(ph);
    switch (forma) {
      case 0: return Math.sin(2 * Math.PI * x);
      case 1: return x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4;
      case 2: return 1 - 2 * x;                       // sierra que baja
      case 3: return x < 0.5 ? 1 : -1;
      case 4: return cvHash(i + 1, vuelta) * 2 - 1;   // azar: un valor por vuelta
      default: {                                      // deriva: azar suavizado
        const a = cvHash(i + 1, vuelta) * 2 - 1, b = cvHash(i + 1, vuelta + 1) * 2 - 1;
        const s = 0.5 - 0.5 * Math.cos(Math.PI * x);
        return a + (b - a) * s;
      }
    }
  }
  process(inputs, outputs) {
    const out = outputs[0], n = out[0].length, sr = sampleRate, p = this.p;
    const modo = Math.round(p.modo), vfs = Math.max(0.1, p.vfs), cal = this.cal;
    const nl = Math.max(1, Math.min(8, Math.round(p.nlfo)));
    const kg = p.gl > 0 ? 1 - Math.exp(-1 / (p.gl / 1000 * sr / 4)) : 1;
    const ppq = CV_RELOJ_PPQ[Math.max(0, Math.min(4, Math.round(p.ckr)))];
    const V = this.V || (this.V = new Float64Array(CV_N));   // se pone a cero en cada muestra
    for (let i = 0; i < n; i++) {
      const f = currentFrame + i;
      while (this.q.length && this.q[0].f <= f) this.evento(this.q.shift(), f);
      V.fill(0);
      if (modo === 0) {
        const obj = (this.nota - p.ref) / 12 + this.bend * p.pbr / 12;
        this.pv = this.pv == null || kg >= 1 ? obj : this.pv + (obj - this.pv) * kg;
        V[0] = this.pv;
        V[1] = this.notas.length && f >= this.huecoHasta ? p.gv : 0;
        V[2] = this.mod * p.mv;
        V[3] = this.at * p.av;
      } else if (modo === 1) {
        for (let k = 0; k < 8; k++) V[k] = f >= this.tDesde[k] && f < this.tHasta[k] ? this.tV[k] : 0;
      } else {
        const sonando = this.tr && this.tr.on;
        const b = sonando ? this.pulso(f) : 0;
        for (let k = 0; k < nl; k++) {
          /* Los nombres de los mandos de cada LFO, hechos una vez: componerlos
             aquí eran siete cadenas nuevas por LFO y por muestra (14-dic-2026). */
          const K = CV_LFO_K[k], forma = Math.round(p[K.f]);
          let ph;
          if (p[K.s] > 0.5 && sonando) {
            const per = CV_DIVS[Math.max(0, Math.min(CV_DIVS.length - 1, Math.round(p[K.d])))];
            ph = b / per;
            this.fase[k] = ph - Math.floor(ph);      // parado, sigue desde aquí
          } else {
            const hz = p[K.s] > 0.5 && this.tr
              ? 1 / (this.tr.spb * CV_DIVS[Math.max(0, Math.min(CV_DIVS.length - 1, Math.round(p[K.d])))])
              : p[K.r];
            this.fase[k] += hz / sr;
            if (this.fase[k] > 1e6) this.fase[k] -= 1e6;
            ph = this.fase[k];
          }
          ph += p[K.p];
          V[k] = p[K.o] + p[K.a] * this.onda(forma, ph, k, Math.floor(ph));
        }
      }
      // el reloj y el reinicio
      if (this.tr && this.tr.on) {
        const b = this.pulso(f);
        const q = ppq ? b * ppq : (b - this.tr.cb) / this.tr.bpb;
        const tic = Math.floor(q + 1e-9), sep = ppq ? this.tr.spb / ppq : this.tr.spb * this.tr.bpb;
        const ancho = Math.max(1, Math.round(Math.min(p.trg / 1000, sep / 2) * sr));
        if (this.arranque) {
          /* Al arrancar: el reinicio, en la trama del ancla —o ahora, si el
             mensaje llega tarde—, y el primer pulso si el ancla cae justo en
             la rejilla. Se decide con el ancla y no con la trama de ahora: el
             mensaje puede llegar unas tramas después y entonces ya no se
             estaría «en» la rejilla. */
          this.arranque = false;
          const a = this.tr, qa = ppq ? a.b * ppq : (a.b - a.cb) / a.bpb;
          this.rsDesde = Math.max(f, Math.round(a.ct * sr)); this.rsHasta = this.rsDesde + ancho;
          this.ultTic = Math.ceil(qa - 1e-6) - 1;
        }
        /* Sólo hacia delante. El ancla se corrige cada 25 ms: un paso atrás de
           un pulso es ese ajuste, y uno grande es el bucle que vuelve —su
           pulso ya salió al llegar al final, que cae en la misma rejilla—. En
           los dos se vuelve a contar desde aquí sin disparar. */
        if (this.ultTic !== null && tic > this.ultTic) this.ckHasta = f + ancho;
        this.ultTic = tic;
      } else this.ultTic = null;
      V[CV_RELOJ] = f < this.ckHasta ? p.gv : 0;
      V[CV_REINICIO] = f >= this.rsDesde && f < this.rsHasta ? p.gv : 0;
      for (let k = 0; k < CV_N && k < out.length; k++) {
        const v = (V[k] * cal[k * 2] + cal[k * 2 + 1]) / vfs;
        out[k][i] = v > 1 ? 1 : v < -1 ? -1 : v;
      }
    }
    return true;
  }
}
const CV_LFO_K = Array.from({ length: 8 }, (_, k) => { const j = k + 1, o = {}; for (const c of 'fsdrpoa') o[c] = 'l' + j + c; return o; });
registerProcessor('cvoltura-proc', CVolturaProcessor);


