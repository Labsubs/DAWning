/* ============================================================================
   FMDRUMS · caja de ritmos FM de ocho partes
   Inspirado en el Elektron Model:Cycles: seis MÁQUINAS de topología fija con
   cuatro macros cada una —BOMBO, CAJA, METAL, PERC, TONO y ACORDE—. Un macro
   no significa lo mismo en dos máquinas, y eso es deliberado: cuatro mandos
   hacen algo útil en todas en vez de exponer treinta.

   EL OSCILADOR ES EL «FM DRUM» DE PEAKS —Émilie Gillet, Mutable Instruments,
   licencia MIT, `peaks/drums/fm_drum.cc`—, el algoritmo de los dos FM Drum de
   PeakDrums, escrito en coma flotante y repartido por las seis máquinas. Lo
   pidió Lord Labsubs el 3-oct-2026: no cambiar los sonidos de FMDrums por los
   de PeakDrums, sino reinterpretarlos con ese oscilador y con los mandos que
   ya tenía. Antes cada máquina era FM de OPERADORES —un modulador con su
   relación y su índice—; la de Peaks es FM de ALTURA:
     · un seno cuya altura cae con una envolvente propia —la `fm_envelope`, el
       BARRIDO— en la MITAD de la posición de la de amplitud en la escala de
       tiempos del módulo (`fm_decay = 8192 + decay/4` contra
       `am_decay = 16384 + decay/2`): así el barrido acompaña a la caída sin
       mando propio;
     · un golpe de altura de 20 ms al principio —la `aux_envelope`—, más
       fuerte cuanto más grave es el tambor: entero hasta la nota 42 y nada
       desde la 60. Aquí lo lleva la PEGADA, con un suelo de un cuarto para
       que también se oiga arriba;
     · la propia salida realimentada en la altura —`previous_sample >> 6`, ±4
       semitonos a fondo de escala en el módulo—, que es el gruñido;
     · y la saturación `tanh(5x)` mezclada en proporción del cuadrado del mando
       (`wav_overdrive`, `overdrive_`), que aquí también lleva la PEGADA.
   Las curvas son las de `peaks/resources/lookup_tables.py`: la exponencial
   1 − e^{−4x} normalizada, que llega a CERO justo en el tiempo pedido, y la
   lineal y la cuártica del mismo archivo, entre las que reparte el CONTORNO.

   Lo que no es de Peaks y se queda de FMDrums: las máquinas de más de un
   oscilador —dos cuerpos y ruido en CAJA, seis parciales en METAL, tres modos
   de membrana en PERC, cuatro voces en ACORDE—, el ruido por paso banda de la
   caja y el paso alto del metal.

   Ocho voces, una por pad, y MONOFÓNICAS. Al redisparar NO se pone la fase a
   cero —Peaks lo hace, y es un clic a mitad de oscilación—: la fase sigue y la
   amplitud rearranca desde donde esté con una rampa de 1,5 ms. Que la altura
   salte al redisparar no es un salto en la onda, porque la fase es continua.

   Detrás de cada voz, un FILTRO —paso bajo, banda o alto, de variables de
   estado trapezoidal— con su envolvente de ataque y caída. Apagado no se
   calcula, así que no toca la señal.
   ========================================================================== */
const FMD_T = 2048;
const FMD_TAB = new Float32Array(FMD_T + 1);
for (let i = 0; i <= FMD_T; i++) FMD_TAB[i] = Math.sin(i * 2 * Math.PI / FMD_T);
/* La fase se cuenta en CICLOS, de 0 a 1: la tabla se indexa con ella. */
function fmdSin(x) {
  const ph = x - Math.floor(x);
  const t = ph * FMD_T, i = t | 0, fr = t - i;
  return FMD_TAB[i] + (FMD_TAB[i + 1] - FMD_TAB[i]) * fr;
}
/* Las curvas de envolvente de Peaks, leídas como las lee el módulo: uno menos
   la curva, de 1 a 0 a lo largo del tiempo de la envolvente. */
const FMD_CN = 256;
const FMD_CEXP = new Float32Array(FMD_CN + 2);
const FMD_CLIN = new Float32Array(FMD_CN + 2);
const FMD_CCUA = new Float32Array(FMD_CN + 2);
for (let i = 0; i <= FMD_CN; i++) {
  const u = i / FMD_CN;
  FMD_CEXP[i] = 1 - (1 - Math.exp(-4 * u)) / (1 - Math.exp(-4));
  FMD_CLIN[i] = 1 - u;
  FMD_CCUA[i] = 1 - Math.pow(u, 3.32);
}
function fmdCurva(c, x) {
  if (x >= 1) return 0;
  const t = x * FMD_CN, i = t | 0;
  return c[i] + (c[i + 1] - c[i]) * (t - i);
}
/* La escala de tiempos de las envolventes de Peaks (`lut_env_increments`): de
   0,5 ms a 8 s, lineal en t^0,175. Con ella la regla del módulo —el barrido en
   la mitad de la posición de la amplitud— vale para cualquier Caída. */
const FMD_G = 0.175, FMD_GA = Math.pow(0.0005, FMD_G), FMD_GB = Math.pow(8, FMD_G);
const fmdPos = t => (Math.pow(Math.max(0.0005, t), FMD_G) - FMD_GA) / (FMD_GB - FMD_GA);
const fmdTiempo = u => Math.pow(FMD_GA + (FMD_GB - FMD_GA) * Math.max(0, Math.min(1, u)), 1 / FMD_G);
const FMD_LN2_12 = Math.LN2 / 12;
const FMD_ODN = 1 / Math.tanh(5);

class FmdVoz {
  constructor(i) {
    this.on = false; this.maq = 0; this.gan = 1;
    this.ph = new Float64Array(6);     // una fase por oscilador: METAL usa las seis
    this.pr = new Float32Array(4);     // la última muestra de cada voz de ACORDE
    this.prev = 0;                     // la última muestra: realimenta la altura
    this.amp = 0;                      // la envolvente que sonó en la última muestra
    this.ea = 0; this.atkN = 0; this.aStep = 0;     // rampa de 1,5 ms
    this.xA = 1; this.iA = 0;          // amplitud: posición en su curva y paso
    this.xF = 1; this.iF = 0;          // barrido (fm_envelope)
    this.xX = 1; this.iX = 0;          // golpe (aux_envelope)
    this.xB = 1; this.iB = 0;          // ruido de CAJA, modos altos de PERC, brillo de TONO
    this.cut = 1; this.kcut = 1;       // silenciado por grupo
    this.am = 0;                       // amplitud de los modos altos de PERC
    this.f0 = 100; this.auxK = 1;
    this.bp1 = 0; this.bp2 = 0;        // paso banda del ruido (Chamberlin)
    this.hp = 0; this.hpx = 0;         // paso alto del metal
    // el filtro: estado, envolvente de ataque y caída, y coeficientes
    this.s1 = 0; this.s2 = 0;
    this.fe = 0; this.fAtkN = 0; this.fStep = 0; this.xD = 1; this.iD = 0;
    this.fn = 0; this.fa1 = 1; this.fa2 = 0; this.fa3 = 0; this.fk = 2;
    // una semilla por voz: dos charles seguidos no comparten la misma tirada
    this.seed = (0x9E3779B1 ^ ((i + 1) * 2654435761)) >>> 0;
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  callar() {
    this.on = false; this.amp = 0; this.ea = 0; this.atkN = 0; this.prev = 0; this.pr.fill(0);
    this.xA = this.xF = this.xX = this.xB = this.xD = 1; this.fe = 0; this.fAtkN = 0;
    this.s1 = this.s2 = this.bp1 = this.bp2 = this.hp = this.hpx = this.am = 0; this.cut = 1; this.kcut = 1;
  }
}

class FmDrumsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { vol: -6 };
    this.pads = [];
    for (let i = 0; i < FMD_N; i++) this.pads.push(fmdPad(i));
    this.voces = [];
    for (let i = 0; i < FMD_N; i++) this.voces.push(new FmdVoz(i));
    this.queue = [];
    /* DRUM AUX: `ruta` son los pads pedidos a su propia salida —la 1 + i— y
       `rt` los que salen de verdad en este bloque, que exige que la salida
       exista. `dL/dR`, dónde escribe cada uno. */
    this.ruta = new Uint8Array(FMD_N); this.rt = new Uint8Array(FMD_N);
    this.dL = new Array(FMD_N).fill(null); this.dR = new Array(FMD_N).fill(null);
    this.port.onmessage = e => {
      const m = e.data;
      if (!m) return;
      if (m.t === 'p') { this.p[m.k] = m.v; return; }
      if (m.t === 'pads') {
        /* La tabla del proyecto llega con las notas por clave. Se MEZCLA sobre
           los valores de fábrica en vez de sustituirla: a un proyecto viejo al
           que le falte un campo nuevo —el filtro— no se le queda el hueco en
           undefined. */
        const v = m.v || {};
        for (const nota in v) {
          const i = fmdIndice(+nota);
          if (i < 0) continue;
          Object.assign(this.pads[i], v[nota]);
        }
        return;
      }
      /* Un solo campo de un pad. Lo usa la automatización, que escribe cada
         pocos milisegundos: mandar la tabla entera a ese ritmo sería clonar
         ocho objetos doscientas veces por segundo para cambiar un número. */
      if (m.t === 'pp') { const pd = this.pads[m.i]; if (pd) pd[m.k] = m.v; return; }
      if (m.t === 'ruta') { const i = m.i | 0; if (i >= 0 && i < FMD_N) this.ruta[i] = m.on ? 1 : 0; return; }
      if (m.t === 'on') { this.queue.push(m); return; }
      if (m.t === 'panic') {
        this.queue.length = 0;
        this.voces.forEach(v => v.callar());
      }
    };
  }

  disparar(nota, vel) {
    const i = fmdIndice(nota);
    if (i < 0) return;
    const pd = this.pads[i], v = this.voces[i];
    const sr = sampleRate;
    const maq = Math.round(pd.maq) % FMD_BASE.length;
    v.maq = maq;
    v.f0 = Math.max(8, FMD_BASE[maq] * Math.pow(2, pd.ton / 12));
    const vn = Math.max(0, Math.min(1, vel / 127));
    v.gan = 1 - pd.vsens + pd.vsens * (0.15 + 0.85 * vn);
    const cai = Math.max(0.01, pd.cai), tim = pd.tim / 100, con = pd.con / 100;
    // amplitud: rampa de 1,5 ms desde lo que suena, y luego la curva de Peaks
    v.atkN = Math.max(1, Math.round(0.0015 * sr));
    v.ea = v.amp; v.aStep = (1 - v.amp) / v.atkN;
    v.xA = 0; v.iA = 1 / (cai * sr);
    v.cut = 1; v.kcut = 1;
    /* El barrido, en la mitad de la posición de la amplitud, que es la regla
       de Peaks. En BOMBO el Timbre la mueve: de un chasquido seco (0,2) a un
       láser largo (0,8), con la de Peaks en el centro. */
    const kF = maq === 0 ? 0.2 + tim * 0.6 : 0.5;
    v.xF = 0; v.iF = 1 / (Math.max(0.0005, fmdTiempo(fmdPos(cai) * kF)) * sr);
    v.xX = 0; v.iX = 1 / (0.02 * sr);
    /* La tercera envolvente: el ruido de la CAJA —su CONTORNO lo reparte
       contra el cuerpo—, los modos altos de PERC —que callan antes que la
       fundamental, como en una membrana— y el brillo de TONO, que su Timbre
       alarga desde un ataque brillante hasta la nota entera. */
    const tB = maq === 1 ? cai * (0.2 + con * 1.8)
      : maq === 3 ? cai * 0.35
      : cai * (0.1 + tim * 0.9);
    v.xB = 0; v.iB = 1 / (Math.max(0.004, tB) * sr);
    // el golpe, más fuerte en lo grave: entero hasta la nota 42, un cuarto desde la 60
    const nota0 = 69 + 12 * Math.log2(v.f0 / 440);
    v.auxK = Math.max(0.25, Math.min(1, (60 - nota0) / 18));
    // filtro: ataque desde donde esté la envolvente, y caída con la curva de Peaks
    // en milisegundos, como los enseña el panel
    const fat = Math.max(0.0005, (pd.fat == null ? 2 : pd.fat) / 1000);
    const fde = Math.max(0.005, (pd.fde == null ? 250 : pd.fde) / 1000);
    v.fAtkN = Math.max(1, Math.round(fat * sr)); v.fStep = (1 - v.fe) / v.fAtkN;
    v.xD = 0; v.iD = 1 / (fde * sr);
    v.fn = 0;
    v.on = true;
    /* Silenciado por grupo, como el charles cerrado sobre el abierto. No se
       corta en seco —eso chasquea— sino que se le pone encima un fundido de
       8 ms, que es lo mismo que hace Drammar. */
    const g = Math.round(pd.choke || 0);
    if (g > 0) {
      const kc = Math.exp(-4.6 / (0.008 * sr));
      for (let k = 0; k < FMD_N; k++) {
        if (k === i) continue;
        const o = this.voces[k];
        if (!o.on || Math.round(this.pads[k].choke || 0) !== g) continue;
        o.kcut = kc;
      }
    }
  }

  /* Suma la voz en L/R entre las muestras [a, b). Todo lo que no cambia por
     muestra se calcula aquí arriba, una vez por segmento. */
  render(v, pd, a, b, L, R, mirar) {
    const sr = sampleRate, dt = 1 / sr, fMax = sr * 0.45;
    const maq = v.maq;
    const tim = pd.tim / 100, frm = pd.frm / 100, con = pd.con / 100, peg = pd.peg / 100;
    const gTot = Math.pow(10, (this.p.vol + pd.niv) / 20) * v.gan * FMD_GAN[maq];
    const pan = Math.max(-1, Math.min(1, pd.pan));
    const ang = (pan + 1) * 0.25 * Math.PI;
    const gL = Math.cos(ang) * gTot, gR = Math.sin(ang) * gTot;

    /* CONTORNO: la forma de la caída, de la exponencial de Peaks (0) a la
       recta (50) y a la cuártica (100), que aguanta arriba y cae al final. La
       duración es siempre la Caída: cambia la forma, no el tiempo. ACORDE va
       en recta, porque su Contorno desafina. */
    const cc = maq === 5 ? 0.5 : con;
    const wE = cc < 0.5 ? 1 - cc * 2 : 0, wQ = cc > 0.5 ? cc * 2 - 1 : 0, wL = 1 - wE - wQ;
    const barSt = pd.bar / 100 * 48;                   // ±4 octavas
    const auxSt = (maq === 4 || maq === 5) ? 0 : peg * 12 * v.auxK;
    const od = peg * peg;
    /* La realimentación de Peaks, en semitonos por unidad de salida: el
       módulo pone 4. El Forma la lleva de 0 a 16 —de 0 a 36 en METAL, donde
       lo que se busca es que se rompa—; la CAJA lleva la de Peaks tal cual. */
    const fbSt = maq === 1 ? 4 : maq === 2 ? frm * 36 : maq === 5 ? tim * 16 : frm * 16;
    let gbp = 0, mixN = 0;
    if (maq === 1) {
      mixN = tim;
      const fc = Math.min(sr / 5, 300 * Math.pow(28, frm));
      gbp = 2 * Math.sin(Math.PI * fc / sr);
    }
    const kq = 0.625, kSuave = 1 - Math.exp(-dt / 0.0007);
    const spread = 0.3 + tim * 1.7;                    // METAL: inarmonicidad
    const ac = MDL_ACORDES[Math.max(0, Math.min(7, Math.floor(frm * 8)))];
    const det = con * 0.03;                            // ACORDE: desafinación
    const fti = Math.round(pd.fti || 0);
    const fco = pd.fco || 1200, fre = Math.max(0, Math.min(1, (pd.fre || 0) / 100));
    const fen = Math.max(-1, Math.min(1, (pd.fen || 0) / 100));
    if (!fti) { v.s1 = 0; v.s2 = 0; }

    for (let i = a; i < b; i++) {
      // amplitud
      let env;
      if (v.atkN > 0) { v.ea += v.aStep; v.atkN--; env = v.ea; }
      else {
        const x = v.xA;
        env = x < 1 ? wE * fmdCurva(FMD_CEXP, x) + wL * fmdCurva(FMD_CLIN, x) + wQ * fmdCurva(FMD_CCUA, x) : 0;
        v.xA += v.iA;
      }
      env *= v.cut; v.cut *= v.kcut;
      v.amp = env;
      // barrido y golpe, en semitonos
      const stB = barSt * fmdCurva(FMD_CEXP, v.xF) + auxSt * fmdCurva(FMD_CEXP, v.xX);
      v.xF += v.iF; v.xX += v.iX;
      const eB = fmdCurva(FMD_CEXP, v.xB) * v.cut; v.xB += v.iB;

      let x;
      if (maq === 5) {                                   // ACORDE
        // cuatro voces, cada una con SU realimentación: así el acorde no se ensucia
        let s = 0;
        for (let k = 0; k < 4; k++) {
          let f = v.f0 * Math.exp((stB + ac[k] + fbSt * v.pr[k]) * FMD_LN2_12) * (1 + det * (k - 1.5));
          if (f > fMax) f = fMax;
          v.ph[k] += f * dt; if (v.ph[k] >= 1) v.ph[k] -= 1;
          const o = fmdSin(v.ph[k]) * env;
          v.pr[k] = o; s += o;
        }
        x = s * 0.35;
      } else {
        const fb = maq === 4 ? fbSt * eB : fbSt;          // TONO: el brillo se apaga con su envolvente
        let f = v.f0 * Math.exp((stB + fb * v.prev) * FMD_LN2_12);
        if (f > fMax) f = fMax;
        if (maq === 0 || maq === 4) {                    // BOMBO · TONO
          v.ph[0] += f * dt; if (v.ph[0] >= 1) v.ph[0] -= 1;
          x = fmdSin(v.ph[0]) * env;
          v.prev = x;
        } else if (maq === 1) {                          // CAJA
          v.ph[0] += f * dt; if (v.ph[0] >= 1) v.ph[0] -= 1;
          const f2 = Math.min(fMax, f * 1.63);
          v.ph[1] += f2 * dt; if (v.ph[1] >= 1) v.ph[1] -= 1;
          const cuerpo = (fmdSin(v.ph[0]) + fmdSin(v.ph[1]) * 0.7) * 0.6 * env;
          v.prev = cuerpo;                               // realimenta el cuerpo, no el ruido
          const hpv = v.rnd() - v.bp2 - kq * v.bp1;
          v.bp1 += gbp * hpv; v.bp2 += gbp * v.bp1;
          x = cuerpo * (1 - mixN) + v.bp1 * mixN * eB * 1.6;
        } else if (maq === 2) {                          // METAL
          let s = 0;
          for (let k = 0; k < 6; k++) {
            let fk = f * (1 + (FMD_METAL[k] - 1) * spread);
            if (fk > fMax) fk = fMax;
            v.ph[k] += fk * dt; if (v.ph[k] >= 1) v.ph[k] -= 1;
            s += fmdSin(v.ph[k]);
          }
          s *= 0.3;
          const y = s - v.hpx + 0.985 * v.hp; v.hpx = s; v.hp = y;
          x = y * env;
          v.prev = x;
        } else {                                         // PERC
          const f2 = Math.min(fMax, f * FMD_MEMB[1]), f3 = Math.min(fMax, f * FMD_MEMB[2]);
          v.ph[0] += f * dt; if (v.ph[0] >= 1) v.ph[0] -= 1;
          v.ph[1] += f2 * dt; if (v.ph[1] >= 1) v.ph[1] -= 1;
          v.ph[2] += f3 * dt; if (v.ph[2] >= 1) v.ph[2] -= 1;
          /* Los modos altos con SU envolvente, más corta, y llevados por un
             polo de 0,7 ms: al redisparar su envolvente vuelve a 1 de golpe, y
             un seno que cambia de amplitud de una muestra a otra es un clic. */
          v.am += (tim * eB - v.am) * kSuave;
          const altos = (fmdSin(v.ph[1]) * 0.6 + fmdSin(v.ph[2]) * 0.4) * v.am;
          x = (fmdSin(v.ph[0]) * env + altos) / (1 + 0.6 * tim);
          v.prev = x;
        }
      }
      // PEGADA: la saturación de Peaks, tanh(5x) mezclada en proporción del cuadrado del mando
      if (od > 1e-6) x += od * (Math.tanh(5 * x) * FMD_ODN - x);

      // FILTRO, con su envolvente de ataque y caída
      if (fti) {
        if (v.fAtkN > 0) { v.fe += v.fStep; v.fAtkN--; }
        else { v.fe = fmdCurva(FMD_CEXP, v.xD); v.xD += v.iD; }
        if (--v.fn <= 0) {
          v.fn = 8;
          let fc = fco * Math.exp(fen * 7 * Math.LN2 * v.fe);
          if (fc < 20) fc = 20; else if (fc > fMax) fc = fMax;
          const g = Math.tan(Math.PI * fc / sr);
          v.fk = 2 - 1.96 * fre;
          v.fa1 = 1 / (1 + g * (g + v.fk)); v.fa2 = g * v.fa1; v.fa3 = g * v.fa2;
        }
        const v3 = x - v.s2, v1 = v.fa1 * v.s1 + v.fa2 * v3, v2 = v.s2 + v.fa2 * v.s1 + v.fa3 * v3;
        v.s1 = 2 * v1 - v.s1; v.s2 = 2 * v2 - v.s2;
        x = fti === 1 ? v2 : fti === 2 ? v.fk * v1 : x - v.fk * v1 - v2;
      }
      L[i] += x * gL; R[i] += x * gR;
    }
    /* La red de seguridad de todo lo recursivo: una muestra mala no se queda
       a vivir en el estado. */
    if (!Number.isFinite(v.s1 + v.s2 + v.prev + v.bp1 + v.bp2 + v.hp + v.pr[0] + v.pr[1] + v.pr[2] + v.pr[3])) v.callar();
    /* Si ya ha acabado, se calla; se mira donde se miraba con bloques de 128
       —al acabar un tramo de 128 o antes de un golpe— (`mirar`, ver process). */
    if (!mirar) return;
    const fin = v.cut < 2e-5 || (v.atkN === 0 && v.xA >= 1 && (v.maq !== 1 || v.xB >= 1));
    if (fin && Math.abs(v.s1) + Math.abs(v.s2) < 1e-5) v.callar();
  }

  process(_, outputs) {
    const out = outputs[0], n = out[0].length;
    const L = out[0], R = out[1] || out[0];
    L.fill(0); if (out[1]) R.fill(0);
    for (let k = 0; k < FMD_N; k++) {
      const o = this.ruta[k] ? outputs[1 + k] : null;
      if (!o || !o[0]) { this.rt[k] = 0; continue; }
      this.rt[k] = 1; this.dL[k] = o[0]; this.dR[k] = o[1] || o[0];
      o[0].fill(0); if (o[1]) o[1].fill(0);
    }
    const f0 = currentFrame;
    /* Los disparos caen en la muestra que les toca: el bloque se parte en
       segmentos y el evento se aplica en la frontera. Es lo mismo que hacen
       Raids y Surgeon, sin el repartidor de voces porque aquí la voz la elige
       la nota. */
    /* NADA SE ALOJA EN `process()` SI NO HAY NADA QUE REPARTIR. Estos dos
       `filter` fabricaban dos arrays por bloque y por instancia también con la
       cola vacía, que es como está la inmensa mayoría de los bloques. No se
       mide más rápido —cronometrado, las dos nubes se solapan—: es la regla de
       la casa de no alojar en el hilo de audio, donde no hay dónde recoger la
       basura sin que se oiga. */
    let pend = SIN_EVENTOS;
    /* (18-dic-2026) Y tampoco con la cola llena de notas que aún no tocan (las
       de un clip llegan por delante): sólo si alguna cae en este bloque. */
    let hayYa = false;
    for (let k = 0; k < this.queue.length; k++) if (this.queue[k].f < f0 + n) { hayYa = true; break; }
    if (hayYa) {
      pend = this.queue.filter(e => e.f < f0 + n);
      this.queue = this.queue.filter(e => e.f >= f0 + n);
      pend.sort((x, y) => x.f - y.f);
    }
    let qi = 0, seg = 0;
    while (seg < n) {
      while (qi < pend.length && pend[qi].f - f0 <= seg) { this.disparar(pend[qi].p, pend[qi].v); qi++; }
      let hasta = n;
      if (qi < pend.length) {
        const h = pend[qi].f - f0;
        if (h < hasta) hasta = h;
      }
      /* LA REJILLA DE 128 (5-dic-2026, fase 6 del Mac). Una voz que ya ha
         acabado se calla al final de cada `render`, y cada `render` acababa
         donde acababa el bloque: con bloques de 32 se callaba antes, con 1024
         después, y su cola (por debajo de 1e-5) se oía o no. Ahora los tramos
         se parten también en la rejilla de 128 contada desde la trama 0, y la
         voz se mira sólo al acabar un tramo de 128 o antes de un golpe: donde
         se miraba con bloques de 128, que dan lo mismo que antes. */
      const c128 = seg + 128 - ((f0 + seg) % 128);
      if (c128 < hasta) hasta = c128;
      const mirar = (f0 + hasta) % 128 === 0 || (qi < pend.length && pend[qi].f - f0 === hasta);
      for (let k = 0; k < FMD_N; k++) {
        const v = this.voces[k];
        if (!v.on) continue;
        if (this.rt[k]) this.render(v, this.pads[k], seg, hasta, this.dL[k], this.dR[k], mirar);
        else this.render(v, this.pads[k], seg, hasta, L, R, mirar);
      }
      seg = hasta;
    }
    return true;
  }
}
registerProcessor('fmdrums-proc', FmDrumsProcessor);

