/* ============================================================================
   TRANSIT · el modelador de transitorios por banda
   Pedido por Lord Labsubs el 12-dic-2026. El modelador es el Transient
   Designer de Calf Studio Gear, de Christian Holschuh y Markus Schmidt (la
   clase `transients` de `src/audio_fx.cpp` y su módulo en
   `src/modules_comp.cpp`), LGPL-2.1 o posterior, que entra en la GPL-3.0 de
   DAWning:

     Copyright (C) 2001-2013 Krzysztof Foltman, Markus Schmidt, Thor Harald
     Johansen, Christian Holschuh and others. This program is free software;
     you can redistribute it and/or modify it under the terms of the GNU
     Lesser General Public License as published by the Free Software
     Foundation; either version 2 of the License, or (at your option) any
     later version.

   TRES CURVAS sobre el nivel de la banda (la media de los dos canales):
     · la ENVOLVENTE sube con la señal —1 ms al 99 %— y cae en 200 ms;
     · la de ATAQUE la persigue despacio —el 70,7 % de lo que falta en el
       TIEMPO DE ATAQUE— y nunca pasa de ella;
     · la de SOSTENIDO se queda arriba y no baja hasta que la envolvente cae
       por debajo del UMBRAL de SOSTENIDO (relativo a la curva); entonces cae
       a la mitad en el TIEMPO DE SOSTENIDO, y nunca por debajo de la
       envolvente. Vuelve a esperar cuando la envolvente sube un 20 % sobre la
       de ataque: un golpe nuevo.
   La diferencia entre la envolvente y la de ataque es el GOLPE —grande al
   empezar una nota y nula al poco—; la de sostenido sobre la envolvente es
   la COLA. Las dos, en logaritmos, por el ATAQUE y el SOSTENIDO (con la ley
   de Calf: 0,25·(8a)² arriba y −0,25·(4a)² abajo; la cola sube el doble),
   dan la ganancia: 1 + lo que sale si sube, e^lo que sale si baja. Y nunca
   cambia más de ×4 en un milisegundo, para que no chasque.
   LO QUE ES DE DAWNING:
     · POR BANDA. Calf filtra sólo lo que escucha el detector. Aquí la banda
       (DESDE–HASTA) sale de dos Linkwitz-Riley de cuarto orden, con el
       pasatodo de HASTA en lo de abajo, igual que en OTTer: se moldea sólo
       esa banda y el resto pasa limpio, sumando plano. Con 20 Hz y 20 kHz es
       la señal entera.
     · LA ANTICIPACIÓN en milisegundos (Calf, en muestras: lo mismo a
       cualquier frecuencia): la banda y el resto pasan por la misma línea
       y el detector oye lo que llega sin retrasar. Es la latencia, y la
       declara la ficha (`transitLatencia`, la misma cuenta): cambiarla
       sonando funde las dos lecturas en 20 ms (`TRN_FUNDE`).
     · Sin ruido. Calf suma al nivel 1e-10 por un número al azar para que no
       sea cero; aquí 1e-10 fijo: así dos renders son iguales y en silencio
       el estado se queda quieto y el motor nativo lo duerme.
     · MEZCLA entre la banda limpia y la moldeada, ESCUCHAR la banda sola, y
       la red de seguridad de la casa.
   Al visor sube cada 256 muestras la ganancia más alta y la más baja del
   tramo, en dB (`TRN_VIS`).
   ========================================================================== */
const TRN_FUNDE = 0.020;
const TRN_VIS = 256;
const TRN_DEF = { desde: 20, hasta: 20000, atq: 0, tatq: 30, sos: 0, tsos: 300, usos: 0, ant: 0, mix: 100, out: 0, lis: 0 };
function trnCoefs(f, sr, c, o) {
  const w = 1 / Math.tan(Math.PI * Math.min(f, sr * 0.49) / sr), w2 = w * w, m = 1 / (1 + Math.SQRT2 * w + w2);
  const a1 = 2 * (1 - w2) * m, a2 = (1 - Math.SQRT2 * w + w2) * m;
  c[o] = m; c[o + 1] = 2 * m; c[o + 2] = m; c[o + 3] = a1; c[o + 4] = a2;
  c[o + 5] = w2 * m; c[o + 6] = -2 * w2 * m; c[o + 7] = w2 * m; c[o + 8] = a1; c[o + 9] = a2;
  c[o + 10] = a2; c[o + 11] = a1; c[o + 12] = 1; c[o + 13] = a1; c[o + 14] = a2;
}
class TransitProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = Object.assign({}, TRN_DEF);
    const ini = o && o.processorOptions && o.processorOptions.p;
    if (ini) for (const k in ini) if (k in this.p) this.p[k] = +ini[k];
    const sr = sampleRate;
    this.co = new Float64Array(30); this.fc = new Float64Array(2); this.fco = new Float64Array(2);
    /* Por canal: paso bajo de DESDE (4), paso alto de DESDE (4), paso bajo de
       HASTA (4), paso alto de HASTA (4), pasatodo de HASTA en lo de abajo (2). */
    this.z = new Float64Array(36);
    /* La línea: banda y resto, por canal, con sitio para la anticipación más
       larga y la muestra que se escribe. */
    this.N = transitLatencia(TRN_ANT_MAX, sr) + 2;
    this.lin = [new Float64Array(this.N), new Float64Array(this.N), new Float64Array(this.N), new Float64Array(this.N)];
    this.iw = 0;
    this.dA = transitLatencia(this.p.ant, sr); this.dB = this.dA; this.pend = -1; this.xf = 1;
    // las curvas de Calf
    this.env = 0; this.atk = 0; this.rel = 0; this.fin = false; this.gAnt = 1; this.gNue = 1;
    this.cEnvA = Math.exp(Math.log(0.01) / (0.001 * sr));
    this.cEnvR = Math.exp(Math.log(0.01) / (0.2 * sr));
    this.maxd = Math.pow(4, 1 / (0.001 * sr));
    this.gMax = 1; this.gMin = 1; this.nv = 0; this.vq = false; this.ceros = 0;
    this.vis = new Float64Array(2);
    this.cortes(true);
    this.port.onmessage = e => {
      const m = e.data;
      if (!m || m.t !== 'p' || !(m.k in this.p)) return;
      this.p[m.k] = +m.v;
      if (m.k === 'ant') this.pedirRetardo(transitLatencia(this.p.ant, sampleRate));
    };
  }
  pedirRetardo(d) {
    if (this.xf < 1) { this.pend = d; return; }
    if (d === this.dA) return;
    this.dB = d; this.xf = 0;
  }
  objetivo(k) {
    const a = Math.max(20, Math.min(20000, +this.p.desde || 20)), b = Math.max(20, Math.min(20000, +this.p.hasta || 20000));
    return k === 0 ? Math.min(a, b) : Math.max(a, b);
  }
  cortes(deGolpe, n) {
    const a = deGolpe ? 1 : 1 - Math.exp(-n / (0.02 * sampleRate));
    for (let k = 0; k < 2; k++) {
      const obj = this.objetivo(k), f = this.fc[k];
      let nf = deGolpe || !(f > 0) ? obj : Math.exp(Math.log(f) + (Math.log(obj) - Math.log(f)) * a);
      if (Math.abs(nf / obj - 1) < 1e-4) nf = obj;
      this.fc[k] = nf;
      if (nf !== this.fco[k]) { this.fco[k] = nf; trnCoefs(nf, sampleRate, this.co, 15 * k); }
    }
  }
  sano() {
    const z = this.z;
    let s = this.env + this.atk + this.rel + this.gNue;
    for (let i = 0; i < z.length; i++) { const v = z[i]; s += v; if (v < 1e-30 && v > -1e-30) z[i] = 0; }
    if (!Number.isFinite(s)) {
      z.fill(0); this.lin.forEach(l => l.fill(0));
      this.env = 0; this.atk = 0; this.rel = 0; this.fin = false; this.gAnt = 1; this.gNue = 1;
    }
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, inp = inputs[0], p = this.p, sr = sampleRate;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length > 1 ? inp[1] : iL;
    const oL = out[0], oR = out.length > 1 ? out[1] : null;
    this.sano(); this.cortes(false, n);
    const co = this.co, z = this.z, L = this.lin, N = this.N;
    /* `set_params` de Calf: los dos niveles y el factor de caída del sostenido. */
    const a = Math.max(-1, Math.min(1, p.atq / 100)), r = Math.max(-1, Math.min(1, p.sos / 100));
    const nA = a > 0 ? 0.25 * (a * 8) * (a * 8) : -0.25 * (a * 4) * (a * 4);
    const nR = r > 0 ? 0.5 * (r * 8) * (r * 8) : -0.25 * (r * 4) * (r * 4);
    const tA = Math.max(1, Math.min(500, p.tatq)), tR = Math.max(1, Math.min(5000, p.tsos));
    const kA = 0.707 / (sr * tA * 0.001), rf = Math.pow(0.5, 1 / (0.001 * tR * sr));
    const us = Math.pow(10, Math.max(-60, Math.min(0, p.usos)) / 20);
    const mix = Math.max(0, Math.min(100, p.mix)) / 100, gOut = Math.pow(10, Math.max(-24, Math.min(12, p.out)) / 20);
    const lis = p.lis >= 0.5, cEA = this.cEnvA, cER = this.cEnvR, maxd = this.maxd, imaxd = 1 / maxd;
    let env = this.env, atk = this.atk, rel = this.rel, fin = this.fin, gN = this.gNue;
    let gMax = this.gMax, gMin = this.gMin, iw = this.iw, xf = this.xf, ceros = this.ceros;
    const dxf = 1 / (TRN_FUNDE * sr);
    for (let i = 0; i < n; i++) {
      let banda0 = 0, resto0 = 0, banda1 = 0, resto1 = 0;
      for (let c = 0; c < 2; c++) {
        const x = c ? (iR ? iR[i] : 0) : (iL ? iL[i] : 0), zo = c * 18;
        let v, s;
        // DESDE: lo de abajo y lo de arriba
        v = co[0] * x + z[zo]; z[zo] = co[1] * x - co[3] * v + z[zo + 1]; z[zo + 1] = co[2] * x - co[4] * v; s = v;
        v = co[0] * s + z[zo + 2]; z[zo + 2] = co[1] * s - co[3] * v + z[zo + 3]; z[zo + 3] = co[2] * s - co[4] * v; let lo = v;
        v = co[5] * x + z[zo + 4]; z[zo + 4] = co[6] * x - co[8] * v + z[zo + 5]; z[zo + 5] = co[7] * x - co[9] * v; s = v;
        v = co[5] * s + z[zo + 6]; z[zo + 6] = co[6] * s - co[8] * v + z[zo + 7]; z[zo + 7] = co[7] * s - co[9] * v; const re = v;
        // HASTA, sobre lo de arriba de DESDE: la banda y lo de encima
        v = co[15] * re + z[zo + 8]; z[zo + 8] = co[16] * re - co[18] * v + z[zo + 9]; z[zo + 9] = co[17] * re - co[19] * v; s = v;
        v = co[15] * s + z[zo + 10]; z[zo + 10] = co[16] * s - co[18] * v + z[zo + 11]; z[zo + 11] = co[17] * s - co[19] * v; const bd = v;
        v = co[20] * re + z[zo + 12]; z[zo + 12] = co[21] * re - co[23] * v + z[zo + 13]; z[zo + 13] = co[22] * re - co[24] * v; s = v;
        v = co[20] * s + z[zo + 14]; z[zo + 14] = co[21] * s - co[23] * v + z[zo + 15]; z[zo + 15] = co[22] * s - co[24] * v; const hi = v;
        v = co[25] * lo + z[zo + 16]; z[zo + 16] = co[26] * lo - co[28] * v + z[zo + 17]; z[zo + 17] = co[27] * lo - co[29] * v; lo = v;
        if (c) { banda1 = bd; resto1 = lo + hi; } else { banda0 = bd; resto0 = lo + hi; }
      }
      /* LAS CURVAS DE CALF (`transients::process`), sobre la media de la banda. */
      const sb = (banda0 + banda1) * 0.5, sa = (sb < 0 ? -sb : sb) + 1e-10;
      env = sa > env ? cEA * (env - sa) + sa : cER * (env - sa) + sa;
      const dAt = (env - atk) * kA;
      if (fin && env / atk - 1 > 0.2) fin = false;
      atk += dAt;
      if (atk > env) atk = env;
      if (env / rel - us < 0 && !fin) fin = true;
      if (fin) rel *= rf;
      if (rel < env) rel = env;
      const dA = atk > 0 ? Math.log(env / atk) : 0, dR = env > 0 ? Math.log(rel / env) : 0;
      const f = dA * nA + dR * nR;
      const gV = gN;
      gN = 1 + (f < 0 ? Math.max(-1 + 1e-15, Math.exp(f) - 1) : f);
      if (gN / gV > maxd) gN = gV * maxd; else if (gN / gV < imaxd) gN = gV * imaxd;
      if (gN > gMax) gMax = gN; if (gN < gMin) gMin = gN;
      /* LA LÍNEA: se escribe lo de ahora y se lee lo de hace `d` muestras. */
      L[0][iw] = banda0; L[1][iw] = resto0; L[2][iw] = banda1; L[3][iw] = resto1;
      let jA = iw - this.dA; if (jA < 0) jA += N;
      let b0 = L[0][jA], r0 = L[1][jA], b1 = L[2][jA], r1 = L[3][jA];
      if (xf < 1) {
        let jB = iw - this.dB; if (jB < 0) jB += N;
        xf += dxf; if (xf > 1) xf = 1;
        const w = fundeS(xf);
        b0 += (L[0][jB] - b0) * w; r0 += (L[1][jB] - r0) * w; b1 += (L[2][jB] - b1) * w; r1 += (L[3][jB] - r1) * w;
        if (xf >= 1) {
          this.dA = this.dB;
          if (this.pend >= 0) { const d = this.pend; this.pend = -1; if (d !== this.dA) { this.dB = d; xf = 0; } }
        }
      }
      /* Con la línea entera a cero (N ceros seguidos escritos), la posición no
         se mueve: leer en cualquier sitio da cero, y el motor puede dormirlo. */
      if (banda0 === 0 && resto0 === 0 && banda1 === 0 && resto1 === 0) { if (ceros < N) ceros++; } else ceros = 0;
      if (ceros < N && ++iw >= N) iw = 0;
      const gm = 1 + (gN - 1) * mix;
      if (lis) { oL[i] = b0 * gm * gOut; if (oR) oR[i] = b1 * gm * gOut; }
      else { oL[i] = (r0 + b0 * gm) * gOut; if (oR) oR[i] = (r1 + b1 * gm) * gOut; }
    }
    /* Sin banda (la envolvente en su suelo de 1e-10), las tres curvas se
       juntan en él: el sostenido no tarda minutos en caer con un TIEMPO largo
       y la ganancia vuelve a 1 exacto. A −200 dB no cambia nada que se oiga. */
    if (env - 1e-10 < 1e-16) { env = 1e-10; atk = env; rel = env; fin = false; }
    this.env = env; this.atk = atk; this.rel = rel; this.fin = fin; this.gNue = gN; this.iw = iw; this.xf = xf; this.ceros = ceros;
    /* EL VISOR. Mandado el reposo (0 dB arriba y abajo), mientras siga en
       reposo el contador no corre. */
    const quieto = gMax === 1 && gMin === 1;
    if (quieto && this.vq) { this.gMax = gMax; this.gMin = gMin; return true; }
    this.nv += n;
    if (this.nv >= TRN_VIS) {
      const v = this.vis;
      v[0] = 20 * Math.log10(gMax); v[1] = 20 * Math.log10(Math.max(gMin, 1e-6));
      this.port.postMessage(v);
      this.nv = 0; this.vq = quieto; gMax = gN; gMin = gN;
    }
    this.gMax = gMax; this.gMin = gMin;
    return true;
  }
}
registerProcessor('transit-proc', TransitProcessor);

