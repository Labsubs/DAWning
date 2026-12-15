/* ============================================================================
   GRANULIZER · cuatro voces granulares sobre una mesa de choques
   ----------------------------------------------------------------------------
   La versión de DAWning de Granulizer, la aplicación de la casa, sin sus
   efectos: sin modulación al aproximarse, sin limitador y sin grabador. Lo que
   queda es lo que hace sonar al original: cuatro esferas que ruedan por una
   mesa cuadrada y chocan entre sí, y cada una es una voz granular con su
   muestra. El oyente está en el centro: el eje X de la esfera es el panorama,
   el Y el brillo, la distancia al centro atenúa, y la velocidad con que se
   acerca o se aleja del centro es el Doppler.

   Lo que cambia respecto al original, y por qué:
   - Todo vive aquí, en el hilo de audio: la física y los granos. En el
     original la física iba con los fotogramas de la página y cada grano era un
     AudioBufferSourceNode; aquí tiene que salir igual al exportar, así que la
     mesa da pasos FIJOS de 1/60 s —los del original a 60 fotogramas— y todo el
     azar sale de un generador con semilla (`GrAzar`): dos renders del mismo
     tramo dan las mismas muestras.
   - La mesa vuelve a su sitio cada vez que DAWning arranca (`arrancar`): las
     esferas salen de donde dicen sus mandos de posición, con las velocidades
     de fábrica del original y la semilla de siempre. Por eso lo exportado es lo
     que se oye al darle al play desde el mismo sitio. Parado, la mesa se queda
     quieta y no suena.
   - El grano a 0 % de dispersión lee de UN punto del cabezal: igual que en el
     original, la Cantidad reparte los granos por la constelación, el estéreo y
     puntos de lectura por delante y por detrás.
   Sin entrada. Una salida estéreo. Manda al panel, sólo en el contexto vivo
   (`vivo`), dónde está cada esfera y los granos que acaban de salir.
   ========================================================================== */
const GR_N = 4;
const GR_ENVS = 6;                  // GAUSS, HANN, TRIÁNGULO, PERCUSIVA, CRECIENTE, TUKEY
const GR_ENV_L = 512;
const GR_MAXG = 96;                 // granos a la vez por esfera; los que no caben, se saltan
const GR_R = 0.046;                 // radio de una esfera, en unidades de la mesa
const GR_SONIDO = 1.5;              // la «velocidad del sonido» de la mesa
const GR_PASO = 1 / 60;             // la mesa avanza a pasos fijos: los del original
const GR_CELDA = 128;               // la rejilla de lo que se decide por bloque (ver `celda`)
const GR_INI = [[0.24, 0.24], [0.76, 0.24], [0.24, 0.76], [0.76, 0.76]];
/* Las constelaciones: los grados (en semitonos) por los que se reparten los
   granos de una esfera. El orden es el de los mandos; uno nuevo va AL FINAL. */
const GR_CONSTEL = [
  [0, -0.14, 0.11, -0.07, 0.18],          // unísono
  [0, 12, -12, 24],                       // octavas
  [0, 7, 12, 19, -5],                     // quintas
  [0, 5, 10, 12, 17],                     // cuartas
  [0, 3, 7, 12, 15, 19],                  // tríada menor
  [0, 4, 7, 12, 16, 19],                  // tríada mayor
  [0, 1, 5, 7, 8, 12, 13],                // frigio
  [0, 12, 19.02, 24, 27.86, 31.02, 33.69, 36],   // serie armónica
  [0, 3, 5, 7, 10, 12, 15],               // pentatónica
  [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2]     // racimo
];
const GR_ENV = (() => {
  const t = [];
  for (let e = 0; e < GR_ENVS; e++) {
    const c = new Float32Array(GR_ENV_L + 1);
    for (let i = 0; i <= GR_ENV_L; i++) {
      const x = i / GR_ENV_L; let y;
      switch (e) {
        case 1: y = 0.5 * (1 - Math.cos(2 * Math.PI * x)); break;
        case 2: y = 1 - Math.abs(2 * x - 1); break;
        case 3: y = x < 0.02 ? x / 0.02 : Math.exp(-6.5 * (x - 0.02) / 0.98); break;
        case 4: y = x > 0.98 ? (1 - x) / 0.02 : Math.pow(x / 0.98, 2.2); break;
        case 5: { const a = 0.18; y = x < a ? 0.5 * (1 - Math.cos(Math.PI * x / a)) : x > 1 - a ? 0.5 * (1 - Math.cos(Math.PI * (1 - x) / a)) : 1; break; }
        default: y = Math.exp(-Math.pow(x - 0.5, 2) / (2 * 0.16 * 0.16));
      }
      c[i] = y;
    }
    c[0] = 0; c[GR_ENV_L] = 0;
    t.push(c);
  }
  return t;
})();
/* El azar, con semilla (xorshift32): lo exportado es lo que se oye. */
class GrAzar {
  constructor(s) { this.s = (s >>> 0) || 0x9E3779B9; }
  u() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 4294967296; }
  r() { return this.u() * 2 - 1; }
}
const grClamp = (v, a, b) => v < a ? a : v > b ? b : v;

class GranulizerProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const po = (o && o.processorOptions) || {};
    this.vivo = !!po.vivo;
    this.p = Object.assign({}, po.p || {});
    this.on = false; this.f0 = 0;
    this.acc = 0;                       // tiempo que le falta a la mesa para el paso siguiente
    this.agarre = -1;                   // la esfera que lleva el puntero, en vivo
    this.cada = Math.max(1, Math.round(sampleRate / 30)); this.cuenta = 0;
    this.chispas = [];
    this.V = [];
    for (let i = 0; i < GR_N; i++) {
      this.V.push({
        L: null, R: null, sr: sampleRate, len: 0,
        gPos: new Float64Array(GR_MAXG), gRate: new Float64Array(GR_MAXG), gN: new Float64Array(GR_MAXG),
        gDur: new Float64Array(GR_MAXG), gWait: new Float64Array(GR_MAXG), gL: new Float32Array(GR_MAXG),
        gR: new Float32Array(GR_MAXG), gEnv: new Uint8Array(GR_MAXG), gAct: new Uint8Array(GR_MAXG), nAct: 0,
        next: 0, head: 0, x: 0, y: 0, vx: 0, vy: 0, dop: 1,
        lpL: [0, 0], lpR: [0, 0], hpL: 0, hpR: 0, hpXL: 0, hpXR: 0, sh: 0, sx: 0,
        g: 0, cut: 9000, lvl: 0,
        c: new Float64Array(8)          // lo de su celda: nivel de/a, anchura, filtro, pico, callada
      });
    }
    this.bL = new Float32Array(BLOQUE_MAX); this.bR = new Float32Array(BLOQUE_MAX);
    this.cLista = false; this.cN = GR_CELDA; this.cQ = 0; this.cVol = 1; this.cVivo = false; this.cAbierta = false; this.cSuena = false; this.fr = -1;   // la celda en curso y la trama
    this.colocar();
    this.port.onmessage = e => this.msg(e.data);
  }
  q(k, i, d) {
    let c;
    if (i !== undefined) { const t = GR_QK[k] || grQK(k); c = t[i + 1]; if (c === undefined) c = k + (i + 1); }
    const v = this.p[i === undefined ? k : c];
    return v === undefined || v === null || isNaN(+v) ? d : +v;
  }
  /* Las esferas, a la posición de sus mandos y con las velocidades de fábrica
     del original. */
  colocar() {
    this.azar = new GrAzar(0x5EED + 7919);
    for (let i = 0; i < GR_N; i++) {
      const v = this.V[i];
      v.x = grClamp(this.q('px', i, GR_INI[i][0]), GR_R, 1 - GR_R);
      v.y = grClamp(this.q('py', i, GR_INI[i][1]), GR_R, 1 - GR_R);
      v.vx = Math.cos(i * 1.9 + 0.7) * 0.11; v.vy = Math.sin(i * 1.9 + 0.7) * 0.11;
      v.dop = 1;
    }
  }
  arrancar() {
    this.colocar(); this.acc = 0;
    for (let i = 0; i < GR_N; i++) {
      const v = this.V[i], reg = this.region(v);
      v.head = reg.a; v.next = 0;
      /* La voz entera, como recién hecha: los granos de antes se callan y los
         filtros y la ganancia vuelven a empezar. */
      v.gAct.fill(0); v.nAct = 0; v.g = 0; v.cut = 9000; v.lvl = 0;
      v.lpL[0] = v.lpL[1] = v.lpR[0] = v.lpR[1] = 0; v.hpL = v.hpR = v.hpXL = v.hpXR = v.sh = v.sx = 0;
    }
  }
  msg(m) {
    if (!m) return;
    if (m.t === 'p') {
      this.p[m.k] = m.v;
      if (!this.on && /^p[xy]\d$/.test(m.k)) this.colocar();
      return;
    }
    if (m.t === 'muestra') {
      const v = this.V[m.s]; if (!v) return;
      v.L = m.L || null; v.R = m.R || m.L || null; v.sr = m.sr || sampleRate; v.len = v.L ? v.L.length : 0;
      v.gAct.fill(0); v.nAct = 0;
      const reg = this.region(v); v.head = reg.a;
      return;
    }
    if (m.t === 'tr') {
      const on = !!m.on;
      if (on && !this.on) { this.arrancar(); this.f0 = Math.max(currentFrame, Math.round((+m.ct || 0) * sampleRate)); }
      this.on = on;
      return;
    }
    if (m.t === 'arr') {                 // el puntero lleva una esfera (sólo en vivo)
      const v = this.V[m.i]; if (!v) return;
      this.agarre = m.suelta ? -1 : m.i;
      v.x = grClamp(+m.x, GR_R, 1 - GR_R); v.y = grClamp(+m.y, GR_R, 1 - GR_R);
      if (m.suelta) { v.vx = grClamp(+m.vx || 0, -0.6, 0.6); v.vy = grClamp(+m.vy || 0, -0.6, 0.6); }
      return;
    }
    if (m.t === 'panic') { for (const v of this.V) { v.gAct.fill(0); v.nAct = 0; } }
  }
  /* La región que se lee, en tramas de la muestra. */
  region(v) {
    const i = this.V.indexOf(v), n = Math.max(1, v.len);
    let a = grClamp(this.q('ini', i, 0) / 100, 0, 0.995), b = grClamp(this.q('fin', i, 100) / 100, 0, 1);
    if (b < a) { const t = a; a = b; b = t; }
    if (b - a < 0.005) b = Math.min(1, a + 0.005);
    if (b - a < 0.005) a = b - 0.005;
    const r = v.reg || (v.reg = { a: 0, b: 0, l: 0 });   // la de cada voz, no una por llamada
    r.a = a * n; r.b = b * n; r.l = Math.max(1, (b - a) * n);
    return r;
  }
  suena(i) { const v = this.V[i]; return !!v.L && this.q('son', i, 1) > 0.5; }
  fija(i) { return this.q('fija', i, 0) > 0.5 || this.agarre === i; }
  /* Un paso de la mesa: el del original, a 60 por segundo. */
  mesa(dt) {
    const s = this.q('vel', undefined, 0.35), rb = this.q('reb', undefined, 0.98), der = this.q('der', undefined, 12) / 100;
    const dopK = this.q('dop', undefined, 35) / 100, V = this.V, az = this.azar, R = GR_R, D = 2 * R;
    if (s > 0) {
      for (let i = 0; i < GR_N; i++) {
        const v = V[i];
        if (this.fija(i)) { if (this.agarre !== i) { v.vx *= Math.pow(0.86, dt * 60); v.vy *= Math.pow(0.86, dt * 60); } continue; }
        if (der > 0) { v.vx += az.r() * 0.0011 * der * dt * 60; v.vy += az.r() * 0.0011 * der * dt * 60; }
        const damp = Math.pow(0.9994, dt * 60); v.vx *= damp; v.vy *= damp;
        const sp = Math.hypot(v.vx, v.vy);
        if (sp > 0.6) { v.vx = v.vx / sp * 0.6; v.vy = v.vy / sp * 0.6; }
        if (sp < 0.012) { const a = az.u() * Math.PI * 2; v.vx += Math.cos(a) * 0.008; v.vy += Math.sin(a) * 0.008; }
        v.x += v.vx * dt * s; v.y += v.vy * dt * s;
      }
      for (let i = 0; i < GR_N; i++) {
        const v = V[i]; if (this.fija(i)) continue;
        if (v.x < R) { v.x = R; v.vx = Math.abs(v.vx) * rb; }
        if (v.x > 1 - R) { v.x = 1 - R; v.vx = -Math.abs(v.vx) * rb; }
        if (v.y < R) { v.y = R; v.vy = Math.abs(v.vy) * rb; }
        if (v.y > 1 - R) { v.y = 1 - R; v.vy = -Math.abs(v.vy) * rb; }
      }
      for (let i = 0; i < GR_N; i++) for (let j = i + 1; j < GR_N; j++) {
        const a = V[i], b = V[j];
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d === 0) { dx = 1e-4; dy = 0; d = 1e-4; }
        if (d >= D) continue;
        const fa = this.fija(i), fb = this.fija(j);
        if (fa && fb) continue;
        const nx = dx / d, ny = dy / d, ov = D - d;
        if (!fa) { a.x -= nx * ov * (fb ? 1 : 0.5); a.y -= ny * ov * (fb ? 1 : 0.5); }
        if (!fb) { b.x += nx * ov * (fa ? 1 : 0.5); b.y += ny * ov * (fa ? 1 : 0.5); }
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const imp = -(1 + rb) * vn * ((fa || fb) ? 1 : 0.5);
          if (!fa) { a.vx -= imp * nx; a.vy -= imp * ny; }
          if (!fb) { b.vx += imp * nx; b.vy += imp * ny; }
        }
      }
    }
    for (let i = 0; i < GR_N; i++) {
      const v = V[i], dx = v.x - 0.5, dy = v.y - 0.5, dist = Math.hypot(dx, dy) || 1e-6;
      const vr = (v.vx * dx / dist + v.vy * dy / dist) * s;          // + se aleja, − se acerca
      const obj = grClamp(1 - (vr / GR_SONIDO) * dopK, 0.55, 1.8);
      v.dop += (obj - v.dop) * Math.min(1, dt * 9);
    }
  }
  /* Un grano nuevo de la esfera i, que empieza `espera` muestras después del
     principio del bloque. Las cuentas son las de `scheduleGrain` del original. */
  grano(i, espera) {
    const v = this.V[i], az = this.azar;
    let k = -1;
    for (let j = 0; j < GR_MAXG; j++) if (!v.gAct[j]) { k = j; break; }
    if (k < 0) return;
    const amt = grClamp(this.q('can', i, 35) / 100, 0, 1);
    const set = GR_CONSTEL[Math.round(grClamp(this.q('con', i, 0), 0, GR_CONSTEL.length - 1))];
    let idx = 0;
    if (amt > 0 && az.u() < amt) idx = 1 + Math.floor(az.u() * (set.length - 1));
    let semis = set[idx];
    const ext = Math.round(grClamp(this.q('ext', i, 1), 1, 4));
    if (idx > 0 && ext > 1) { const oc = Math.floor(az.u() * ext); semis += oc * 12 * (az.u() < 0.72 ? 1 : -1); }
    const det = az.r() * amt * 0.09;
    const rate = Math.pow(2, (this.q('tra', i, 0) + this.q('fino', i, 0) / 100 + semis + det) / 12) * v.dop * (v.sr / sampleRate);
    const reg = this.region(v), win = Math.min(reg.l * 0.5, 1.2 * v.sr);
    const dir = az.u() < 0.5 ? -1 : 1;
    let off = v.head + dir * (idx / Math.max(1, set.length)) * win * amt + az.r() * amt * win * 0.28;
    off = reg.a + (((off - reg.a) % reg.l) + reg.l) % reg.l;
    let layerPan = 0;
    if (idx > 0) { const kk = idx - 1, m = Math.max(1, Math.ceil((set.length - 1) / 2)); layerPan = (kk % 2 ? 1 : -1) * (Math.floor(kk / 2) + 1) / m; }
    const pan = grClamp((v.x * 2 - 1) * (1 - amt * 0.55) + layerPan * amt + az.r() * amt * 0.18, -1, 1);
    const dur = Math.max(16, this.q('tam', i, 120) / 1000 * sampleRate);
    const jit = amt * Math.min(0.3 * sampleRate, dur * 1.6);
    const amp = 0.9 * Math.pow(0.5, Math.max(0, semis) / 24);
    /* El panorama de un StereoPannerNode, el que llevaba cada grano del original:
       con una muestra mono reparte a potencia constante; con una estéreo, mueve
       un canal hacia el otro. Se guarda como dos ganancias y una bandera. */
    v.gPos[k] = off; v.gRate[k] = rate; v.gN[k] = 0; v.gDur[k] = dur;
    v.gWait[k] = espera + jit + az.r() * jit;
    if (v.gWait[k] < espera) v.gWait[k] = espera;
    v.gL[k] = pan * amp; v.gR[k] = amp;
    v.gEnv[k] = Math.round(grClamp(this.q('env', i, 0), 0, GR_ENVS - 1));
    v.gAct[k] = 1; v.nAct++;
    if (this.vivo && this.chispas.length < 96) this.chispas.push(i, pan, semis, dir);
  }
  /* LA REJILLA DE 128 (5-dic-2026, fase 6 del Mac). Lo que se decidía una vez
     por bloque —los pasos de la mesa, los granos que empiezan, el brillo y el
     nivel de cada esfera con su deslizamiento— se decide al empezar cada celda
     de 128 muestras contadas desde la trama 0 (`celda`), y lo que va muestra a
     muestra se hace por tramos dentro de la celda (`tramo`). Con bloques de 128
     cada bloque es una celda y suena igual que siempre, bit a bit; con
     cualquier otro tamaño, cada decisión cae en la misma muestra y se toma con
     lo mismo: el render (bloques de 128) da lo que se oye con bloques de 64.
     Antes, con 64, el azar de los granos se repartía de otra manera y la
     exportación sonaba a otra nube. Lo encontró `probar_cuanto` en cuanto
     corrió Granulizer con el transporte en marcha. Si un nodo nace a mitad de
     celda, o vuelve a sonar después de callar, su primera celda es lo que
     queda de ella. */
  celda(f, n) {
    this.cLista = true; this.cAbierta = true; this.cSuena = false; this.cN = n;
    const dt = n / sampleRate, vivo = this.on && f + n > this.f0;
    this.cVivo = vivo;
    if (vivo) {
      this.acc += (f + n - Math.max(f, this.f0)) / sampleRate;
      while (this.acc >= GR_PASO) { this.acc -= GR_PASO; this.mesa(GR_PASO); }
    }
    this.cVol = Math.pow(10, this.q('vol', undefined, 0) / 20);
    for (let i = 0; i < GR_N; i++) {
      const v = this.V[i], c = v.c;
      /* Los granos que tocan. */
      if (vivo && this.suena(i)) {
        const den = grClamp(this.q('den', i, 12), 0.5, 240), spr = grClamp(this.q('can', i, 35) / 100, 0, 1);
        const scan = this.q('avn', i, 100) / 100;
        let t0 = Math.max(0, this.f0 - f);
        if (v.next < t0) v.next = t0;
        let guarda = 0;
        while (v.next < n && guarda++ < 400) {
          this.grano(i, v.next);
          const paso = (1 / den) * Math.max(0.3, 1 + this.azar.r() * spr * 0.32);
          v.head += paso * scan * v.sr;
          const reg = this.region(v);
          if (v.head >= reg.b || v.head < reg.a) v.head = reg.a + (((v.head - reg.a) % reg.l) + reg.l) % reg.l;
          v.next += paso * sampleRate;
        }
        v.next -= n;
      } else v.next = 0;
      if (!v.nAct) { v.lvl *= 0.9; c[7] = 1; continue; }
      c[7] = 0; this.cSuena = true;
      /* La voz: brillo por la altura en la mesa y el aire, la distancia, la
         densidad y la anchura, como en el original. */
      const dx = v.x - 0.5, dy = v.y - 0.5, dc = Math.min(1, Math.hypot(dx, dy) / 0.66);
      const cut = grClamp(180 * Math.pow(70, 1 - v.y) * (1 - 0.5 * dc), 110, Math.min(17000, sampleRate * 0.45));
      v.cut += (cut - v.cut) * Math.min(1, dt / 0.09);
      const den = grClamp(this.q('den', i, 12), 0.5, 240);
      const gObj = Math.pow(10, this.q('niv', i, -2) / 20) / (1 + 1.05 * dc) * Math.min(1, Math.sqrt(9 / Math.max(1, den)));
      const g0 = v.g, g1 = v.g + (gObj - v.g) * Math.min(1, dt / 0.05); v.g = g1;
      const tg = Math.tan(Math.PI * v.cut / sampleRate), kq = 2, a1 = 1 / (1 + tg * (tg + kq)), a2 = tg * a1, a3 = tg * a2;
      c[0] = g0; c[1] = g1; c[2] = grClamp(this.q('anc', i, 100) / 100, 0, 2); c[3] = a1; c[4] = a2; c[5] = a3; c[6] = 0;
    }
  }
  /* Las muestras [a, b) del bloque, que caen en la celda a partir de su
     muestra `q` (contada desde donde empezó a decidirse, `cQ`). */
  tramo(oL, oR, a, b, q, fin) {
    const vol = this.cVol, cN = this.cN;
    const bL = this.bL, bR = this.bR;
    for (let i = 0; i < GR_N; i++) {
      const v = this.V[i], c = v.c;
      if (c[7]) continue;
      bL.fill(0, a, b); bR.fill(0, a, b);
      const L = v.L, R = v.R, len = v.len, est = L !== R;
      if (L) for (let k = 0; k < GR_MAXG; k++) {
        if (!v.gAct[k]) continue;
        const tab = GR_ENV[v.gEnv[k]], dur = v.gDur[k], rate = v.gRate[k];
        let pos = v.gPos[k], cc = v.gN[k], w = v.gWait[k];
        const pan = v.gL[k] / (v.gR[k] || 1), amp = v.gR[k];
        let aL, aR, cruz;
        if (!est) { const x = (pan + 1) * Math.PI / 4; aL = Math.cos(x) * amp; aR = Math.sin(x) * amp; cruz = 0; }
        else if (pan <= 0) { const x = (pan + 1) * Math.PI / 2; aL = amp; aR = Math.sin(x) * amp; cruz = Math.cos(x) * amp; }
        else { const x = pan * Math.PI / 2; aL = Math.cos(x) * amp; aR = amp; cruz = -Math.sin(x) * amp; }
        let j = a;
        if (w > 0) { const s = Math.min(b - a, Math.ceil(w)); j = a + s; w -= s; }
        for (; j < b; j++) {
          if (cc >= dur) { v.gAct[k] = 0; v.nAct--; break; }
          const e = cc / dur * GR_ENV_L, ei = e | 0, ef = e - ei;
          const env = tab[ei] + (tab[ei + 1] - tab[ei]) * ef;
          const p0 = pos | 0, fr = pos - p0, p1 = p0 + 1 >= len ? 0 : p0 + 1;
          const l = L[p0] + (L[p1] - L[p0]) * fr;
          if (!est) { const s = l * env; bL[j] += s * aL; bR[j] += s * aR; }
          else {
            const r = R[p0] + (R[p1] - R[p0]) * fr;
            if (cruz >= 0) { bL[j] += (l * aL + r * cruz) * env; bR[j] += r * aR * env; }
            else { bL[j] += l * aL * env; bR[j] += (r * aR - l * cruz) * env; }
          }
          pos += rate; if (pos >= len) pos -= len; else if (pos < 0) pos += len;
          cc++;
        }
        v.gPos[k] = pos; v.gN[k] = cc; v.gWait[k] = w;
      }
      const g0 = c[0], g1 = c[1], wAnc = c[2], a1 = c[3], a2 = c[4], a3 = c[5];
      const hpA = Math.exp(-2 * Math.PI * 28 / sampleRate), shA = Math.exp(-2 * Math.PI * 140 / sampleRate);
      const sL = v.lpL, sR = v.lpR, d0 = q - this.cQ - a;
      let pk = c[6];
      for (let j = a; j < b; j++) {
        let xl = bL[j], xr = bR[j];
        // paso bajo de dos polos (Q 0,5), TPT
        let v3 = xl - sL[1], v1 = a1 * sL[0] + a2 * v3, v2 = sL[1] + a2 * sL[0] + a3 * v3;
        sL[0] = 2 * v1 - sL[0]; sL[1] = 2 * v2 - sL[1]; xl = v2;
        v3 = xr - sR[1]; v1 = a1 * sR[0] + a2 * v3; v2 = sR[1] + a2 * sR[0] + a3 * v3;
        sR[0] = 2 * v1 - sR[0]; sR[1] = 2 * v2 - sR[1]; xr = v2;
        // paso alto de 28 Hz
        const yl = hpA * (v.hpL + xl - v.hpXL); v.hpXL = xl; v.hpL = yl;
        const yr = hpA * (v.hpR + xr - v.hpXR); v.hpXR = xr; v.hpR = yr;
        // anchura: los graves de la diferencia se quedan en el centro
        const g = g0 + (g1 - g0) * ((j + d0) / cN);
        const m = (yl + yr) * 0.5, sd = (yl - yr) * 0.5;
        const sh = shA * (v.sh + sd - v.sx); v.sx = sd; v.sh = sh;
        const ol = (m + wAnc * sh) * g, or = (m - wAnc * sh) * g;
        oL[j] += ol * vol; oR[j] += or * vol;
        const aa = Math.abs(ol) > Math.abs(or) ? Math.abs(ol) : Math.abs(or);
        if (aa > pk) pk = aa;
      }
      c[6] = pk;
      if (fin) {
        v.lvl = Math.max(pk, v.lvl * 0.9);
        if (!isFinite(sL[0] + sL[1] + sR[0] + sR[1] + v.hpL + v.hpR + v.sh)) { sL[0] = sL[1] = sR[0] = sR[1] = v.hpL = v.hpR = v.hpXL = v.hpXR = v.sh = v.sx = 0; }
      }
    }
  }
  process(inputs, outputs) {
    const out = outputs[0], oL = out[0], oR = out[1] || out[0], n = oL.length;
    oL.fill(0); if (oR !== oL) oR.fill(0);
    /* PARADO Y CALLADO —sin transporte, sin granos y sin celda sonando—, lo de
       una celda callada, sin rejilla: ni se lee el reloj ni se mueve nada,
       como antes, y así puede dormirse en silencio con el motor nativo (lo
       que lee el tiempo, o mueve un contador, no duerme). Al volver a sonar
       se decide una celda nueva donde caiga. */
    let quieta = !this.on && !(this.cAbierta && this.cSuena);
    for (let i = 0; quieta && i < GR_N; i++) if (this.V[i].nAct) quieta = false;
    if (quieta) {
      for (let i = 0; i < GR_N; i++) { const v = this.V[i]; v.next = 0; v.lvl *= 0.9; v.c[7] = 1; }
      this.cLista = false; this.cAbierta = false; this.cVivo = false;
    } else {
      /* La trama, para la rejilla: con el transporte en marcha, la de verdad
         (como antes); parado y con algo sonando todavía, una cuenta que sigue
         de bloque en bloque. */
      if (this.on || this.fr < 0) this.fr = currentFrame;
      const f = this.fr; this.fr += n;
      for (let a = 0; a < n;) {
        const q = (f + a) % GR_CELDA;
        if (q === 0 || !this.cLista) { this.cQ = q; this.celda(f + a, GR_CELDA - q); }
        const b = Math.min(n, a + GR_CELDA - q), fin = q + (b - a) === this.cQ + this.cN;
        this.tramo(oL, oR, a, b, q, fin);
        if (fin) this.cAbierta = false;
        a = b;
      }
    }
    if (this.vivo && (this.cuenta += n) >= this.cada) {
      this.cuenta = 0;
      const e = this.eEst || (this.eEst = new Float32Array(GR_N * 7));   // postMessage lo copia
      for (let i = 0; i < GR_N; i++) {
        const v = this.V[i], reg = this.region(v);
        const o = i * 7;
        e[o] = v.x; e[o + 1] = v.y; e[o + 2] = v.dop; e[o + 3] = v.lvl; e[o + 4] = v.len ? v.head / v.len : 0;
        e[o + 5] = (this.cVivo && this.suena(i)) ? 1 : 0; e[o + 6] = this.fija(i) ? 1 : 0;
      }
      this.port.postMessage({ t: 'est', e, ch: this.chispas.length ? Float32Array.from(this.chispas) : null, on: this.on });
      this.chispas.length = 0;
    }
    return true;
  }
}
const GR_QK = {};
function grQK(k) { const t = []; for (let j = 0; j <= GR_N; j++) t.push(k + j); return (GR_QK[k] = t); }
registerProcessor('granulizer-proc', GranulizerProcessor);

/* ---- el wasm, preparado al cargar (14-dic-2026) ------------------------
   Descodificar el base64 y crear el WebAssembly.Module de un motor grande
   (RTC 470 KB, OBI, BORG, ELM, LXR…) tardaba hasta ~10 ms, y se hacía al
   crear la primera instancia: en el hilo de audio, con la canción sonando,
   un corte al insertar el primer instrumento de cada clase. Ahora se hace
   aquí, al cargar el worklet, antes de que haya nada que sonar; el Module
   se compila perezoso (cada función la primera vez que se llama), así que
   sólo pesa ~2 MB más por hilo. No se usa WebAssembly.compile: compila
   entero y en este V8 gasta 16 MB por hilo. xModulo() sigue igual: si aquí
   ha fallado algo, lo hace como antes. Con `document` es la página leyendo
   los parámetros (natDescriptores), y no hace falta. `DAWNING_WASM_AL_USAR`
   lo apaga. */
if (typeof WebAssembly !== 'undefined' && typeof document === 'undefined' && !globalThis.DAWNING_WASM_AL_USAR) {
  for (const f of [pkdModulo, lxrModulo, elmModulo, bshModulo, rtcModulo, obiModulo, borgModulo]) { try { f(); } catch (e) { } }
}


