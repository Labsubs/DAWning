/* ============================ JUPITER ============================
   Distorsión MULTIBANDA. La señal se parte en cuatro bandas con los cruces de
   EQDyn en MULTIBANDA —tres Linkwitz-Riley de cuarto orden con sus allpass de
   compensación— y cada banda pasa por su propia distorsión, una de las que
   traen Saturn, RetrAmp, Uranus y MyCrush (`JUP_TIPOS`, en el bloque
   compartido). Después se suman.

       entrada ─► cruces ─► banda ─► distorsión ─► mezcla de la banda ─► solo ─┐
                         └► (las otras tres, igual)                            ├► MEZCLA ─► SALIDA
       entrada ─► allpass de los tres cruces ─► 36 muestras ─────── la seca ───┘

   · CADA DISTORSIÓN ES LA DE SU EFECTO, no una parecida: la de RetrAmp es la
     misma clase de previo (`PreClaseA`…); la de Uranus, el mismo bucle sobre
     `wsLee` con su bloqueador de continua; la de MyCrush, su retención, su
     cuantizador y su filtro de seis polos; la de Saturn, la misma curva
     (`satCurvaY`, la que llena la tabla del WaveShaper de Saturn). Lo que es
     del efecto suelto y no de la distorsión —el paso alto y la fase de
     RetrAmp; el drive, el dither, el corte y la resonancia de MyCrush— no
     está: MyCrush va con su filtro AL MUESTREO y el corte abierto, que es la
     regla del S950, y la resonancia en su 0,5 de fábrica. `probar_jupiter` lo
     comprueba muestra a muestra contra los procesadores de RetrAmp, Uranus y
     MyCrush.
   · LATENCIA FIJA, `SOBRE4_LAT`: Saturn corre a ×4 con `Sobre(4)` —el
     WaveShaper de Saturn sobremuestrea a ×4 en el navegador—, y los previos de
     RetrAmp también. Uranus y MyCrush no sobremuestrean, a propósito, como sus
     efectos: su banda les llega por una línea de las mismas 36 muestras. Así
     las cuatro bandas suman alineadas sea cual sea el tipo de cada una; la
     seca de cada banda y la de la MEZCLA van por su línea.
   · CAMBIAR DE TIPO SONANDO, como el MODELO de RetrAmp: el que entra arranca
     de cero, corre `JUP_PREVIO` sin oírse con la señal de verdad y se funde en
     `JUP_FUNDIDO`, dividido por la suma de los pesos. El peso corre en recta,
     como en RetrAmp, pero se oye en S —3w² − 2w³—, que suma uno con su
     simétrico y no tiene esquinas: en recta, el principio y el final del
     fundido eran un codo en la forma de onda. Todos tienen la misma latencia,
     así que se funden sin hueco. El que sale se queda con los mandos que
     tenía (`objetivo` sólo lo lee el que suena): los dos mandos de la banda
     cambian de significado con la familia, y el que se va no tiene por qué
     enterarse. Para eso el panel le manda al nodo EL TIPO ANTES que los dos
     mandos de la familia nueva (`jupPonerTipo`).
   · LOS MANDOS NO SALTAN: el Drive de Saturn, el Empuje, el Sesgo y los
     niveles se deslizan con `JUP_SUAVE`, igual que la mezcla de cada banda,
     la MEZCLA y la SALIDA; los previos de RetrAmp se deslizan solos; los
     cruces, en escala logarítmica bloque a bloque (`JUP_CORTE_TAU`), que
     ordenados al empezar y al acabar siguen ordenados por el camino; el SOLO,
     en recta en `JUP_RAMPA`.
   · SOLO: con alguna banda en solo, las otras se callan y la seca de la MEZCLA
     también. Es para oír una banda sola mientras se colocan los cruces.
   · SIN ENTRADA un segundo seguido, se calla y deja de calcular, como EQDyn:
     cuatro previos de RetrAmp en una pista parada no son gratis.
   · Al panel le manda el pico de cada banda, en dB, cada ocho bloques.
   ========================================================================== */
const JUP_NB = 4;
const JUP_LRQ = Math.SQRT1_2;                       // dos Butterworth = un LR4
const JUP_PREVIO = 0.03, JUP_FUNDIDO = 0.02;        // s, como RetrAmp
const JUP_RAMPA = 0.01, JUP_SUAVE = 0.005, JUP_CORTE_TAU = 0.02;   // s
const JUP_MC_CORTE = 20000, JUP_MC_RES = 0.5;       // el filtro de MyCrush: abierto y en su resonancia de fábrica
const JUP_DORMIR = 1;                               // s sin entrada antes de callarse
const JUP_MAPA = { x: 0, y: 0 };                    // `jupMapa` escribe aquí: un mando no aloja nada

/* Cada motor sabe cuatro cosas: `objetivo(B)` —leer los mandos de su banda—,
   `reset(B)` —empezar de cero con ellos puestos de golpe—, `bloque(B, cur)`
   —lo de cada bloque; sólo el que suena lee los mandos— y `paso(xL, xR, xdL,
   xdR, a)`, que deja `yL` e `yR`: `x` es la banda y `xd` la misma banda con las
   36 muestras de espera, para los que no sobremuestrean. */

/* SATURN · una de sus cuatro curvas, a ×4. */
class JupSat {
  constructor(t) {
    this.t = t; this.sL = new Sobre(4); this.sR = new Sobre(4); this.u = new Float64Array(4);
    this.k = 0.1; this.kT = 0.1; this.og = 1; this.ogT = 1; this.ver = -1; this.yL = 0; this.yR = 0;
  }
  objetivo(B) { jupMapa(0, B.a, B.b, JUP_MAPA); this.kT = JUP_MAPA.x * 24 + 0.1; this.ogT = B.og; this.ver = B.ver; }
  reset(B) {
    this.sL.limpiar(); this.sR.limpiar(); this.objetivo(B);
    this.k = this.kT; this.og = this.ogT; this.yL = 0; this.yR = 0;
  }
  bloque(B, cur) { if (cur && this.ver !== B.ver) this.objetivo(B); }
  paso(xL, xR, xdL, xdR, a) {
    const k = this.k += (this.kT - this.k) * a, og = this.og += (this.ogT - this.og) * a;
    const u = this.u, t = this.t;
    this.sL.sube(xL, u);
    u[0] = satCurvaY(t, k, u[0]); u[1] = satCurvaY(t, k, u[1]); u[2] = satCurvaY(t, k, u[2]); u[3] = satCurvaY(t, k, u[3]);
    this.yL = this.sL.baja(u) * og;
    this.sR.sube(xR, u);
    u[0] = satCurvaY(t, k, u[0]); u[1] = satCurvaY(t, k, u[1]); u[2] = satCurvaY(t, k, u[2]); u[3] = satCurvaY(t, k, u[3]);
    this.yR = this.sR.baja(u) * og;
  }
}

/* RETRAMP · uno de sus previos: 0 CLASE A, 1 DISCRETO, 2 VÁLVULA MODERNA,
   3 VÁLVULA CLÁSICA, 4 CONSOLA. El NIVEL de la banda es su SALIDA. La voz se
   pone aquí, en el constructor: rehacerla aloja, y en `process()` no se aloja
   nada. Los mandos van en un objeto que se reutiliza, por lo mismo. */
class JupPre {
  constructor(sr, n) {
    this.val = n === 2 || n === 3;
    this.M = n === 0 ? new PreClaseA(sr) : n === 1 ? new PreDiscreto(sr) : n === 4 ? new PreConsola(sr) : new PreValvula(sr);
    this.q = this.val ? { gan: 0, sal: 0, niv: 0, voz: n === 3 ? 1 : 0 } : { gan: 0, sal: 0 };
    if (this.val) this.M.set(this.q);
    this.ver = -1; this.yL = 0; this.yR = 0;
  }
  objetivo(B) {
    jupMapa(1, B.a, B.b, JUP_MAPA);
    const q = this.q; q.gan = JUP_MAPA.x; q.sal = B.n; if (this.val) q.niv = JUP_MAPA.y;
    this.M.set(q); this.ver = B.ver;
  }
  /* El primer `set` tras `reset` va de golpe: ver PREVIOS DE RETRAMP. */
  reset(B) { this.M.reset(); this.objetivo(B); this.yL = 0; this.yR = 0; }
  bloque(B, cur) { if (cur && this.ver !== B.ver) this.objetivo(B); if (this.val) this.M.sano(); }
  paso(xL, xR) { const M = this.M; M.paso(xL, xR); this.yL = M.yL; this.yR = M.yR; }
}

/* URANUS · una de sus doce tablas. Su bucle, con las mismas cuentas en el
   mismo orden —por eso sale igual muestra a muestra—: la tabla leída en el
   sesgo se resta exacta y detrás va su bloqueador de continua. */
class JupUra {
  constructor(k) {
    this.k = k; this.dx = new Float64Array(2); this.dy = new Float64Array(2);
    this.g = 0.5; this.gT = 0.5; this.off = 0; this.offT = 0; this.og = 1; this.ogT = 1;
    this.bP = NaN; this.base = 0; this.ver = -1; this.yL = 0; this.yR = 0;
  }
  objetivo(B) {
    jupMapa(2, B.a, B.b, JUP_MAPA);
    this.gT = 0.5 + JUP_MAPA.x / 100 * 3.5; this.offT = JUP_MAPA.y / 100 * 2 - 1; this.ogT = B.og; this.ver = B.ver;
  }
  reset(B) {
    this.dx.fill(0); this.dy.fill(0); this.objetivo(B);
    this.g = this.gT; this.off = this.offT; this.og = this.ogT; this.bP = NaN; this.yL = 0; this.yR = 0;
  }
  bloque(B, cur) {
    if (cur && this.ver !== B.ver) this.objetivo(B);
    if (!Number.isFinite(this.dx[0] + this.dx[1] + this.dy[0] + this.dy[1])) { this.dx.fill(0); this.dy.fill(0); }
  }
  paso(xL, xR, xdL, xdR, a) {
    const g = this.g += (this.gT - this.g) * a, off = this.off += (this.offT - this.off) * a;
    const og = this.og += (this.ogT - this.og) * a;
    if (off !== this.bP) { this.bP = off; this.base = wsLee(this.k, off); }
    const k = this.k, base = this.base, DX = this.dx, DY = this.dy;
    let z = wsLee(k, xdL * g + off) - base;
    let y = z - DX[0] + 0.99929 * DY[0] + 1e-20;
    DX[0] = z; DY[0] = y; this.yL = y * og;
    z = wsLee(k, xdR * g + off) - base;
    y = z - DX[1] + 0.99929 * DY[1] + 1e-20;
    DX[1] = z; DY[1] = y; this.yR = y * og;
  }
}

/* MYCRUSH · REDONDEO o TRUNCADO. Su retención, su cuantizador y sus seis
   polos, con los mandos que no tiene una banda en los de fábrica de MyCrush
   —drive 0 dB, sin dither— salvo el filtro: AL MUESTREO y con el corte
   abierto, así que cae donde el S950, en el muestreo entre 2,5. Lo que MyCrush
   calcula por bloque se calcula aquí al cambiar un mando. */
class JupCrush {
  constructor(trunc) {
    this.tr = trunc; this.cnt = new Float64Array(2); this.hold = new Float64Array(2);
    this.z = [new Float32Array(6), new Float32Array(6)];
    this.a1 = new Float64Array(3); this.a2 = new Float64Array(3); this.a3 = new Float64Array(3);
    this.bits = 12; this.srate = 26040; this.pasoD = 1; this.q = 2048; this.un = false;
    this.og = 1; this.ogT = 1; this.ver = -1; this.yL = 0; this.yR = 0;
  }
  objetivo(B) {
    jupMapa(3, B.a, B.b, JUP_MAPA);
    this.bits = JUP_MAPA.x; this.srate = JUP_MAPA.y; this.ogT = B.og; this.ver = B.ver;
    const sr = sampleRate;
    this.pasoD = Math.min(1, Math.max(this.srate, 20) / sr);
    const nb = Math.max(1, Math.min(16, Math.round(this.bits)));
    this.q = Math.pow(2, nb - 1); this.un = nb < 2;
    const techo = Math.max(this.srate, 20) / 2.5;
    const fc = Math.max(40, Math.min(Math.min(JUP_MC_CORTE, techo), sr * 0.49));
    const gg = Math.tan(Math.PI * fc / sr);
    const k0 = Math.max(0.26, 1.4142 - Math.max(0, Math.min(1, JUP_MC_RES)) * 1.15), kB = 1.4142;
    for (let sct = 0; sct < 3; sct++) {
      const k = sct === 0 ? k0 : kB, d = 1 / (1 + gg * (gg + k));
      this.a1[sct] = d; this.a2[sct] = gg * d; this.a3[sct] = gg * gg * d;
    }
  }
  reset(B) {
    this.cnt.fill(0); this.hold.fill(0); this.z[0].fill(0); this.z[1].fill(0);
    this.objetivo(B); this.og = this.ogT; this.yL = 0; this.yR = 0;
  }
  bloque(B, cur) {
    if (cur && this.ver !== B.ver) this.objetivo(B);
    for (let c = 0; c < 2; c++) {
      const z = this.z[c];
      let malo = !Number.isFinite(this.hold[c]) || !Number.isFinite(this.cnt[c]);
      for (let k = 0; !malo && k < 6; k++) if (!Number.isFinite(z[k])) malo = true;
      if (malo) { z.fill(0); this.hold[c] = 0; this.cnt[c] = 0; }
    }
  }
  canal(c, x) {
    this.cnt[c] += this.pasoD;
    if (this.cnt[c] >= 1) { this.cnt[c] -= 1; this.hold[c] = x; }
    let y = this.hold[c];
    y = Math.max(-1, Math.min(1, y));
    if (this.un) y = y >= 0 ? 1 : -1;
    else { y *= this.q; y = (this.tr ? Math.floor(y) : Math.round(y)) / this.q; }
    const z = this.z[c], a1 = this.a1, a2 = this.a2, a3 = this.a3;
    for (let sct = 0; sct < 3; sct++) {
      const lo = sct * 2, ic1 = z[lo], ic2 = z[lo + 1];
      const v3 = y - ic2, v1 = a1[sct] * ic1 + a2[sct] * v3, v2 = ic2 + a2[sct] * ic1 + a3[sct] * v3;
      z[lo] = 2 * v1 - ic1; z[lo + 1] = 2 * v2 - ic2;
      y = v2;
    }
    return y;
  }
  paso(xL, xR, xdL, xdR, a) {
    const og = this.og += (this.ogT - this.og) * a;
    this.yL = this.canal(0, xdL) * og; this.yR = this.canal(1, xdR) * og;
  }
}

/* --- Jupiter en WebAssembly (rendimiento B3, 9-dic-2026) ---
   El árbol de los tres cruces (dieciocho biquads), las esperas de las bandas
   y de la seca, y el motor de SATURN, en Rust compilado a WebAssembly
   (`_fuentes/jup-wasm`): las mismas cuentas en el mismo orden, IGUAL BIT A
   BIT. `tanh` y `sin` son los de este `Math`, importados. Lo demás —RetrAmp,
   Uranus, MyCrush, los fundidos y la mezcla— sigue aquí. El estado vive en
   la memoria del módulo y los objetos de siempre lo ven: los `z1`/`z2` de
   cada `BQ`, el `b` de cada `WpRetardo` y los `zs`/`zb` de cada `SobreMB` son
   vistas de ella (la huella de dormir y `limpiar` siguen igual); los índices
   y los deslizados van y vuelven por `k`. Sin WebAssembly, si algo falla o
   con `globalThis.DAWNING_JUP_JS`, null: el JavaScript. Rehacer el base64:
   `_fuentes/jup-wasm/hacer.sh poner`. */
