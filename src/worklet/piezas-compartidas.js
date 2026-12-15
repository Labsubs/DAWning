/* ============================================================================
   PIEZAS COMPARTIDAS
   ========================================================================== */
/* EL AMPLIFICADOR: una curva sin memoria. El cruce por cero (sólo la clase
   AB, `cruce`), el codo con sesgo y el resto de la etapa, en ese orden. El
   resto va DETRÁS del codo, sobre una señal acotada: delante, un cúbico con
   GANANCIA +24 dejaba de ser monótono. El codo tiene pendiente 1 en reposo
   para cualquier sesgo y recorta en +s·(1 − S(b))/S'(b) y −s·(1 + S(b))/S'(b).
   `solS` con n = 4, 8 o 16: dos, tres o cuatro raíces, sin `pow` por muestra. */
function solS(v, n) {
  const v2 = v * v, v4 = v2 * v2;
  if (n === 4) return v / Math.sqrt(Math.sqrt(1 + v4));
  const v8 = v4 * v4;
  if (n === 8) return v / Math.sqrt(Math.sqrt(Math.sqrt(1 + v8)));
  return v / Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(1 + v8 * v8))));      // n = 16
}
class SolEtapa {
  constructor(s, n, b, c2, c3, cruce, cruceW) {
    this.is = 1 / s; this.n = n; this.b = b; this.c2 = c2; this.c3 = c3;
    this.S0 = solS(b, n);
    this.k = s * Math.pow(1 + Math.pow(Math.abs(b), n), (n + 1) / n);    // s / S'(b)
    this.kw = cruce * cruceW; this.iw = cruceW > 0 ? 1 / cruceW : 0;
  }
  /* El cruce se aplica a la frecuencia BASE, antes de subir: es un error de
     1e-5 de amplitud y lo que pliega queda 100 dB por debajo; a ×4 costaba
     seis `tanhR` más por muestra estéreo. */
  cruce(x) { return this.kw !== 0 ? x - this.kw * tanhR(x * this.iw) : x; }
  /* `solS` copiado dentro, con las mismas cuentas: llamado desde aquí, V8 no
     lo insertaba en línea y su número de vuelta iba al montón, cuatro veces
     por muestra y canal (29-nov-2026). */
  f(x) {
    const v = x * this.is + this.b, n = this.n, v2 = v * v, v4 = v2 * v2;
    let sv;
    if (n === 4) sv = v / Math.sqrt(Math.sqrt(1 + v4));
    else { const v8 = v4 * v4; sv = n === 8 ? v / Math.sqrt(Math.sqrt(Math.sqrt(1 + v8))) : v / Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(1 + v8 * v8)))); }
    const y = this.k * (sv - this.S0);
    return y + y * y * (this.c2 - this.c3 * y);
  }
}
/* EL PASO BAJO ULTRASÓNICO: dos polos, diseñado con el método de Vicanek
   («Matched Second Order Digital Filters», 2016) —polos por invarianza al
   impulso, ceros que igualan el módulo analógico en continua, en Nyquist y a
   20 kHz—. Va dentro del ×4: a 192 kHz sigue al analógico a 0,002 dB hasta
   20 kHz; a 48 kHz, con el corte por encima de Nyquist, se desviaba 0,25. */
function solPasoBajo(fc, Q, sr) {
  const w0 = 2 * Math.PI * fc / sr, z = 1 / (2 * Q), a2 = Math.exp(-2 * z * w0);
  const a1 = z <= 1 ? -2 * Math.exp(-z * w0) * Math.cos(Math.sqrt(1 - z * z) * w0)
    : -2 * Math.exp(-z * w0) * Math.cosh(Math.sqrt(z * z - 1) * w0);
  const H2 = f => { const r = f / fc; return 1 / ((1 - r * r) * (1 - r * r) + r * r / (Q * Q)); };
  const A0 = (1 + a1 + a2) * (1 + a1 + a2), A1 = (1 - a1 + a2) * (1 - a1 + a2), A2 = -4 * a2;
  const fm = Math.min(fc, 20000, 0.45 * sr), p1 = Math.pow(Math.sin(Math.PI * fm / sr), 2), p0 = 1 - p1, p2 = 4 * p0 * p1;
  const B0 = A0, B1 = A1 * H2(sr / 2), B2 = (H2(fm) * (A0 * p0 + A1 * p1 + A2 * p2) - B0 * p0 - B1 * p1) / p2;
  const W = 0.5 * (Math.sqrt(B0) + Math.sqrt(B1)), b0 = 0.5 * (W + Math.sqrt(W * W + B2));
  return { b0, b1: 0.5 * (Math.sqrt(B0) - Math.sqrt(B1)), b2: -B2 / (4 * b0), a1, a2 };
}
class SolBiquad {
  constructor(c) { this.c = c; this.reset(); }
  reset() { this.z1 = 0; this.z2 = 0; }
  paso(x) {                                      // forma directa II traspuesta
    const c = this.c, y = c.b0 * x + this.z1;
    this.z1 = c.b1 * x - c.a1 * y + this.z2;
    this.z2 = c.b2 * x - c.a2 * y;
    return y;
  }
}
/* PASO ALTO DE UN POLO (el corte de un transformador o de un acoplo), con el
   dieléctrico de Channel9: el coeficiente se multiplica por |1 − x·d|. Con
   d = 0 es lineal. */
class SolPasoAlto {
  constructor(hz, d, sr) { this.a = 1 - Math.exp(-2 * Math.PI * hz / sr); this.d = d; this.s = 0; }
  reset() { this.s = 0; }
  paso(x) {
    let a = this.a;
    if (this.d !== 0) { const m = 1 - x * this.d; a *= m < 0 ? -m : m; }
    const s = this.s + a * (x - this.s);
    this.s = s > 1e-30 || s < -1e-30 ? s : 0;
    return x - s;
  }
}
/* LO QUE CORRE A ×4: la curva del amplificador y el paso bajo ultrasónico
   (una o dos secciones), por canal. */
class SolNucleo {
  constructor(sr, etapa, lp1, lp2) {
    this.etapa = etapa;
    this.lp1 = new SolBiquad(lp1); this.lp2 = lp2 ? new SolBiquad(lp2) : null;
    this.sobre = SOL_OS === 4 ? new Sobre(4) : null;
    this.b = new Float64Array(4);
  }
  reset() { this.lp1.reset(); if (this.lp2) this.lp2.reset(); if (this.sobre) this.sobre.limpiar(); }
  paso(x) {
    const e = this.etapa, l1 = this.lp1, l2 = this.lp2;
    x = e.cruce(x);
    if (!this.sobre) { const y = l1.paso(e.f(x)); return l2 ? l2.paso(y) : y; }
    const b = this.b;
    this.sobre.sube(x, b);
    for (let k = 0; k < 4; k++) { const y = l1.paso(e.f(b[k])); b[k] = l2 ? l2.paso(y) : y; }
    return this.sobre.baja(b);
  }
  sano() { return Number.isFinite(this.lp1.z1 + this.lp1.z2 + (this.lp2 ? this.lp2.z1 + this.lp2.z2 : 0)); }
}

/* ============================================================================
   LOS CANALES: la cadena de cada aparato, para una sola señal.
   ========================================================================== */
class SolCanalA {
  constructor(sr) {
    this.e = new Float64Array(3);       // entrada, ganancia y salida de pasoE
    const q = SOL_OS * sr;
    this.ent = new RaTrafo(sr); this.ent.set(SOL_A_ENT_HZ, SOL_A_ENT_LIM);
    this.hpEnt = new SolPasoAlto(SOL_A_ENT_HZ, 0, sr);
    this.acoplo = new SolPasoAlto(SOL_A_ACOPLO_HZ, SOL_A_DIELEC, sr);
    this.nuc = new SolNucleo(sr, SOL_ETAPA_A, solPasoBajo(SOL_A_LP_HZ, SOL_A_LP_Q, q));
    this.sal = new RaTrafo(sr); this.sal.set(SOL_A_SAL_HZ, SOL_A_SAL_LIM);
    this.hpSal = new SolPasoAlto(SOL_A_SAL_HZ, 0, sr);
  }
  reset() { this.ent.reset(); this.hpEnt.reset(); this.acoplo.reset(); this.nuc.reset(); this.sal.reset(); this.hpSal.reset(); }
  /* `x` es la fuente; `g`, la GANANCIA, que va detrás del transformador de
     entrada: con la misma fuente, subirla no le mete más flujo. */
  paso(x, g) { const e = this.e; e[0] = x; e[1] = g; this.pasoE(); return e[2]; }
  pasoE() {                            // ver SolPre.paso
    const e = this.e, g = e[1];
    let x = e[0];
    x = this.hpEnt.paso(this.ent.paso(x)) * g;
    x = this.nuc.paso(this.acoplo.paso(x));
    e[2] = this.hpSal.paso(this.sal.paso(x));
  }
  sano() { return this.nuc.sano() && Number.isFinite(this.ent.phi + this.sal.phi + this.hpEnt.s + this.acoplo.s + this.hpSal.s); }
}
class SolCanalD {
  constructor(sr) {
    this.e = new Float64Array(3);       // entrada, ganancia y salida de pasoE
    const q = SOL_OS * sr;
    this.acoplo = new SolPasoAlto(SOL_D_ACOPLO_HZ, SOL_D_DIELEC, sr);
    this.nuc = new SolNucleo(sr, SOL_ETAPA_D, solPasoBajo(SOL_D_LP_HZ, SOL_D_LP_Q, q));
    this.sal = new RaTrafo(sr); this.sal.set(SOL_D_SAL_HZ, SOL_D_SAL_LIM);
    this.hpSal = new SolPasoAlto(SOL_D_SAL_HZ, 0, sr);
  }
  reset() { this.acoplo.reset(); this.nuc.reset(); this.sal.reset(); this.hpSal.reset(); }
  paso(x, g) { const e = this.e; e[0] = x; e[1] = g; this.pasoE(); return e[2]; }
  pasoE() {                            // ver SolPre.paso
    const e = this.e;
    const x = this.nuc.paso(this.acoplo.paso(e[0] * e[1]));
    e[2] = this.hpSal.paso(this.sal.paso(x));
  }
  sano() { return this.nuc.sano() && Number.isFinite(this.sal.phi + this.acoplo.s + this.hpSal.s); }
}
class SolCanalC {
  constructor(sr) {
    this.e = new Float64Array(3);       // entrada, ganancia y salida de pasoE
    const q = SOL_OS * sr;
    this.nuc = new SolNucleo(sr, SOL_ETAPA_C, solPasoBajo(SOL_C_LP_HZ, SOL_C_LP_Q1, q), solPasoBajo(SOL_C_LP_HZ, SOL_C_LP_Q2, q));
    this.acoplo = new SolPasoAlto(SOL_C_ACOPLO_HZ, 0, sr);
  }
  reset() { this.nuc.reset(); this.acoplo.reset(); }
  paso(x, g) { const e = this.e; e[0] = x; e[1] = g; this.pasoE(); return e[2]; }
  pasoE() { const e = this.e; e[2] = this.acoplo.paso(this.nuc.paso(e[0] * e[1])); }      // ver SolPre.paso
  sano() { return this.nuc.sano() && Number.isFinite(this.acoplo.s); }
}
const SOL_ETAPA_A = new SolEtapa(SOL_A_S, SOL_A_N, SOL_A_B, SOL_A_C2, SOL_A_C3, 0, 0);
const SOL_ETAPA_D = new SolEtapa(SOL_D_S, SOL_D_N, SOL_D_B, SOL_D_C2, SOL_D_C3, SOL_D_CRUCE, SOL_D_CRUCE_W);
const SOL_ETAPA_C = new SolEtapa(SOL_C_S, SOL_C_N, SOL_C_B, SOL_C_C2, SOL_C_C3, 0, 0);

