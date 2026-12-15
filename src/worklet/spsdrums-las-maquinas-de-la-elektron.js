/* ============================================================================
   SPSDRUMS · las máquinas de la Elektron Machinedrum en dieciséis pads
   Cada pad es una PISTA del aparato: una MÁQUINA —GND, TRX, EFM o E12— que
   escribe una voz mono, y detrás la SECCIÓN DE PISTA de la Machinedrum —la
   modulación de amplitud, el ecualizador, el filtro, la reducción de muestreo
   y la distorsión—. Al sumar a la mezcla entran la velocidad —lineal, con su
   sensibilidad—, el VOL y el LEVEL de la pista —cuadráticos, (v/127)², como
   los mandos del aparato—, el paneo de potencia constante con el 64 en el
   centro y el Volumen del instrumento en decibelios. Con VOL 127, LEVEL 100 y
   el pan en el centro, una máquina sale multiplicada por (100/127)²·cos(π/4),
   que es lo que hace la Machinedrum con una pista recién puesta.
   Las máquinas y la sección de pista NO se escriben aquí: viven en su propio
   bloque, entre las marcas `<<SPS_DSP>>`, y las pega `integrar.py` desde sus
   archivos —`nucleo.js`, los `maq_*.js` por orden alfabético y `pista.js`—,
   para poder volver a pegarlas cada vez que cambien. El contrato de una
   máquina (`SPS_DSP[id] = { disparar, bloque }`) está en su API.md. Una
   máquina sin entrada en `SPS_DSP` —la que todavía no se ha escrito— no
   suena: el pad se dispara y calla.
   Lo demás es lo de FMDrums: los pads por mensaje, la cola de disparos con su
   muestra, la salida 1 + i de cada pad para la Drum Aux (`ruta`), el campo
   suelto de la automatización (`pp`), el pánico y el choke con un fundido de
   8 ms. Lo que cambia es que la cola NO se reparte con `filter`: se busca el
   disparo más temprano y se quita en el sitio, así que `process()` no aloja
   nada tampoco cuando hay golpes.
   ========================================================================== */
/* Las muestras de las máquinas E12, que salen de la ROM del usuario (las saca
   `spsDatosRom`, del lado de la interfaz). Como el almacén de Romplakt
   (`RMP_ALMACEN`), viven en el ÁMBITO del worklet y no en el procesador:
   cruzan el puerto UNA vez por contexto —`{t:'e12'}`—, las comparten todos los
   SPSDrums del contexto y no se vuelven a mandar en cada `rebuild()`.
   LA FORMA, que es lo que leen las máquinas E12 desde su `bloque()`:
     SPS_E12.get('E12-SD') → { m, x, sr }
       m   Float32Array, la muestra de la máquina, de −1 a 1 (12 bits /2048)
       x   Float32Array | null, la SEGUNDA muestra que elige o mezcla su cuarto
           mando —SD RING, RC BELL, BR REAL, BC BC, SH SLEW—; en E12-RS es la
           de E12-SD/RING, que su RATL suma. Las demás, null
       sr  su frecuencia de muestreo: 44100 (con PTCH 64 suenan a 1:1)
   Sin ROM el mapa está vacío y una E12 no tiene qué leer: tiene que callar. */
const SPS_E12 = new Map();
/* <<SPS_DSP>> */
/* ---- SPSDrums · nucleo.js ---- */
/* ============================================================================
   SPSDRUMS · núcleo compartido por las máquinas (se pega TAL CUAL en el worklet
   de DAWning, detrás de FMDrums: `fmdSin` ya existe allí).
   Contrato de una máquina (ver API.md):
     SPS_DSP['TRX-BD'] = {
       disparar(v, p, sr)            // golpe nuevo: v = SpsVoz, p = Float64Array(8) en 0..127
       bloque(v, p, out, a, b, sr)   // ESCRIBE out[a..b) (=, no +=); v.vivo = false al callar
     }
   La salida está en la escala de la MÁQUINA: antes de velocidad, VOL, LEVEL y
   panorama, que pone la sección de pista.
   ========================================================================== */
const SPS_DSP = {};

class SpsVoz {
  constructor(i) {
    this.vivo = false;
    this.maq = '';
    // estado de uso libre para las máquinas: 64 dobles, ya reservados
    this.f = new Float64Array(64);
    // una semilla por voz, como FMDrums
    this.seed = (0x9E3779B1 ^ ((i + 1) * 2654435761)) >>> 0;
  }
  /* ruido blanco determinista, de −1 a 1 */
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
}

/* Coeficiente de un polo para que algo caiga a 1/1000 (−60 dB) en `t` segundos. */
function spsK60(t, sr) { return Math.exp(-6.907755 / (Math.max(1e-5, t) * sr)); }
/* Coeficiente de suavizado de un polo con constante de tiempo `tau` segundos. */
function spsKtau(tau, sr) { return 1 - Math.exp(-1 / (Math.max(1e-6, tau) * sr)); }

/* EL PASO ALTO DE SALIDA de la Machinedrum, medido por la familia GND sobre
   tres pulsos de GND-IM y confirmado por las E12 (sin él, la fase de los
   graves del BD no cuadra): dos biquads (6,88 Hz Q 0,753 y 8,82 Hz Q 0,458,
   bilineal con prewarp) y un polo de 5,75 Hz. Va DESPUÉS de la pista, en el
   procesador, por voz; no en las máquinas. Los coeficientes son de todos y se
   calculan una vez por frecuencia de muestreo; el estado —diez dobles— es de
   cada voz. */
const SPS_HP_SAL = { sr: 0, c: new Float64Array(8) };
function spsHpSalSec(c, o, fc, q, sr) {
  const w = Math.tan(Math.PI * fc / sr), k = w * w, r = w / q, a0 = 1 + r + k;
  c[o] = 1 / a0; c[o + 1] = 2 * (k - 1) / a0; c[o + 2] = (1 - r + k) / a0;
}
function spsHpSalPrep(sr) {
  const c = SPS_HP_SAL.c;
  if (SPS_HP_SAL.sr !== sr) {
    spsHpSalSec(c, 0, 6.8798, 0.7526, sr);
    spsHpSalSec(c, 3, 8.8195, 0.4584, sr);
    const e = Math.exp(-2 * Math.PI * 5.7517 / sr);
    c[6] = (1 + e) / 2; c[7] = e;
    SPS_HP_SAL.sr = sr;
  }
  return c;
}
/* Una muestra por el paso alto; estado en f[k..k+9]. */
function spsHpSal(f, k, c, x) {
  const y = c[0] * (x - 2 * f[k] + f[k + 1]) - c[1] * f[k + 2] - c[2] * f[k + 3];
  f[k + 1] = f[k]; f[k] = x; f[k + 3] = f[k + 2]; f[k + 2] = y;
  const w = c[3] * (y - 2 * f[k + 4] + f[k + 5]) - c[4] * f[k + 6] - c[5] * f[k + 7];
  f[k + 5] = f[k + 4]; f[k + 4] = y; f[k + 7] = f[k + 6]; f[k + 6] = w;
  const z = c[6] * (w - f[k + 8]) + c[7] * f[k + 9];
  f[k + 8] = w; f[k + 9] = z;
  return z;
}
/* Una envolvente que cae multiplicando por k se queda pegada en el menor
   subnormal y no llega nunca a cero, y en x86 cada operación con subnormales
   cuesta decenas de veces más (medido por TRX-A: de ×1300 a ×430 tiempo real
   en un seno solo). Lo que baje de 1e-25 se pone a cero, una vez por bloque. */
function spsFz(x) { return (x < 1e-25 && x > -1e-25) ? 0 : x; }
/* ---- SPSDrums · maq_e12.js ---- */
/* ============================================================================
   SPSDRUMS · máquinas E12 de la Machinedrum (E12-BD … E12-BC)
   Todo sale de MEDIR el oráculo (ver NOTAS_e12.md); nada del firmware ni de
   Gearmulator. Las MUESTRAS no están aquí: DAWning las saca de la ROM que
   carga el usuario (spsE12Extraer, /home/claude/e12/e12_extraer.js) y deja en
   el worklet un mapa global
       SPS_E12 = { 'E12-BD': { m: Float32Array, x: Float32Array|null }, … }
   m = la muestra de la máquina, x = la segunda muestra que funde el 4.º mando
   (SD/RS: «ring», RC: «bell», BR: «real», BC: BC=0, SH: SLEW=0). Si falta la
   muestra de un id, la máquina no suena (v.vivo = false).

   La cadena medida de una E12 (golpe = muestra de 12 bits a 44,1 kHz):
     muestra a velocidad 2^(semitonos/12) (PTCH y BEND)
        · interpolación lineal y, si va más lenta que su origen, un paso bajo
          anti-imagen de 4.º orden que sigue al tono
        · BD: sin interpolar (muestra y retención) y sin paso bajo: así suena
          la MD a PTCH 0 y 32 (deja sus imágenes)
       → [BD: ganancia SNAP que se apaga según SPLN, y recorte a ±1]
       → caída DEC (exponencial pura, en tiempo)
       → paso alto de 2 polos (HP, HPQ) [todas menos BD]: con HP 0 sigue en
         46 Hz, su corte sigue al tono a medio paso (×√velocidad) y satura en
         ±2,3
       → suavizado de 4 coeficientes (SPS_E12_H) y nivel (0,473; BD 0,94)
       (→ paso alto de salida de la MD, 5.º orden 6–9 Hz: NO va aquí, lo pone el
          procesador detrás de la pista con spsHpSal del núcleo; sin él el BD no
          cuadra: SNR 5,6 dB sin él, 29,6 con él)
   El «barrido de tono del ataque» que parecía haber en BD/HT/LT no existe:
   era el desfase de esos dos pasos altos sobre los graves (la fase adelanta
   ~35° a 150 Hz y 90° a 50 Hz). Con ellos, la muestra cuadra con el oráculo
   a 24–36 dB de SNR, sin ningún barrido.
   Qué responde en marcha (se lee en cada bloque): PTCH, DEC, HP, HPQ, el
   4.º mando (fundidos, RATL, STOP, SPLN), SNAP, RTIM y BEND. Sólo al disparar:
   STRT y RTRG.
   ========================================================================== */

const SPS_E12_IDS = ['E12-BD', 'E12-SD', 'E12-HT', 'E12-LT', 'E12-CP', 'E12-RS', 'E12-CB', 'E12-CH',
  'E12-OH', 'E12-RC', 'E12-CC', 'E12-BR', 'E12-TA', 'E12-TR', 'E12-SH', 'E12-BC'];

/* Suavizado a la salida de la muestra, medido con mínimos cuadrados sobre
   TA, TR, SH, CC, RC y OH (suma 1): −3 dB a 8 kHz, −7 dB a 12 kHz. Es más
   fuerte que el de las GND/TRX (SPS_GND_H): aquí va también la interpolación
   del reproductor de muestras. */
const SPS_E12_H0 = 0.127, SPS_E12_H1 = 0.552, SPS_E12_H2 = 0.264, SPS_E12_H3 = 0.057;

/* Nivel de máquina (escala de SPSDrums: el oráculo dividido por (100/127)²·cos(π/4)).
   Medido a VOL 40 (por debajo del compresor del oráculo) con la cadena entera:
   0,461–0,485 en las 15 y 0,94 en BD (BD sale 6 dB más fuerte). */
const SPS_E12_A = 0.473, SPS_E12_ABD = 0.94;

/* Tono: semitonos = (PTCH − 64)·R/64 + (BEND − 64)·12/64. Lineal en semitonos,
   medido en CB con 17 valores (error < 0,05 st). R depende de la máquina:
   ±24 casi todas, ±20 los platos (CC, OH, RC, TR), ±12 TA y SH. BEND es un
   desplazamiento fijo de ±1 octava (no un barrido), igual en todas. */
const SPS_E12_R = { 'E12-CC': 20, 'E12-OH': 20, 'E12-RC': 20, 'E12-TR': 20, 'E12-TA': 12, 'E12-SH': 12 };

/* Corte del paso alto contra HP (Hz), cada 8 pasos (0, 8, … 128): biquad de
   2 polos ajustado a la función de transferencia medida en HT (graves) y CC
   (agudos). Con resonancia el pico clava el corte: 108 Hz a 16, 266 a 32,
   630 a 48, 1483 a 64, 3520 a 80, o sea ×2,38 cada 16 pasos (46 Hz con HP 0:
   el paso alto nunca se abre del todo). Arriba de 88 el filtro de la MD deja
   de parecerse a un biquad (realza los agudos); la tabla lleva ahí el corte
   «efectivo» ajustado sin resonancia, y se queda en ~7,9 kHz de 112 en
   adelante (HP 112 y 127 suenan igual). Entre medias, interpolación log. */
const SPS_E12_HPF = [46, 70, 108, 168, 266, 410, 630, 965, 1483, 2290, 3400, 4600, 5900, 7000, 7900, 7900, 7900];
function spsE12Hz(v) {
  const x = v < 0 ? 0 : (v > 127 ? 127 : v) / 8, i = x | 0, fr = x - i;
  return SPS_E12_HPF[i] * Math.pow(SPS_E12_HPF[i + 1] / SPS_E12_HPF[i], fr);
}

/* DEC: caída exponencial en TIEMPO (no depende de PTCH: medido a PTCH 32 y
   64), R = 2^(13,344 − 0,08883·DEC) dB/s: ×1,64 más lenta cada 8 pasos.
   DEC 0: 10 400 dB/s (un chasquido de ~6 ms); 64: 200 dB/s (−60 dB en 0,3 s);
   96: 28 dB/s; 127: 4,4 dB/s (casi sin caída). Ajuste sobre 17 valores en
   CC con error < 3 %. Devuelve el factor por muestra. */
function spsE12K(v, sr) {
  return Math.exp(-Math.pow(2, 13.3444 - 0.08883 * v) * 0.11512925 / sr);
}

/* RTIM → separación entre redisparos, en muestras a 44,1 kHz. La MD la cuenta
   en bloques de 32 muestras: 0,656·RTIM bloques hasta 64 (RTIM 64 = 42 bloques
   = 30,5 ms) y de ahí se dobla cada 32 pasos (127 = 166 bloques = 120 ms).
   RTIM 0 = un bloque: redispara cada 0,7 ms (con RTRG 16 suena 12 ms de
   zumbido y luego el golpe entero, medido). */
function spsE12Rtim(v) {
  const t = v <= 64 ? v * 0.65625 : 42 * Math.pow(2, (v - 64) / 32);
  return 32 * Math.max(1, Math.round(t));   // RTIM 0 = cada bloque (32 muestras): un zumbido
}

/* Biquad paso alto (RBJ, bilineal) en c[o..o+4] = b0, b1, b2, a1, a2.
   Seno y coseno con fmdSin (fase en ciclos). */
function spsE12HpCoef(c, o, fc, q, sr) {
  const fn = Math.min(fc / sr, 0.49);
  const s = fmdSin(fn), co = fmdSin(fn + 0.25), al = s / (2 * q), a0 = 1 + al;
  c[o] = (1 + co) / 2 / a0; c[o + 1] = -(1 + co) / a0; c[o + 2] = c[o];
  c[o + 3] = -2 * co / a0; c[o + 4] = (1 - al) / a0;
}

/* Biquad paso bajo (RBJ) en c[o..o+4] = b0, b1, b2, a1, a2. */
function spsE12LpCoef(c, o, fc, q, sr) {
  const fn = Math.min(fc / sr, 0.49);
  const s = fmdSin(fn), co = fmdSin(fn + 0.25), al = s / (2 * q), a0 = 1 + al;
  c[o] = (1 - co) / 2 / a0; c[o + 1] = (1 - co) / a0; c[o + 2] = c[o];
  c[o + 3] = -2 * co / a0; c[o + 4] = (1 - al) / a0;
}

/* ---------------------------------------------------------------------------
   Estado en v.f:
    0 posición en la muestra · 1 envolvente DEC · 2 kDEC · 3 DEC visto
    4 redisparos que quedan · 5 muestras hasta el siguiente · 6 posición de STRT
    7 tiempo desde el golpe (s, para SNAP) · 8 fuente acabada (0/1)
    9..12 estado del paso alto (x1 x2 y1 y2) · 13..17 coeficientes · 18 P3 visto · 19 P4 visto
    20..22 FIR · 23..32 libres · 33 bloques en silencio
    63 marca de máquina (si la voz venía de otra, se limpia el estado de filtros)
   v.e12m / v.e12x: referencias a las muestras (se fijan en disparar).
   --------------------------------------------------------------------------- */
function spsE12Maq(id, k) {
  const R = SPS_E12_R[id] || 24;
  const esBD = id === 'E12-BD';
  const A = esBD ? SPS_E12_ABD : SPS_E12_A;
  // qué hace el 4.º mando: 'q' resonancia del paso alto, 'mezcla' funde x (sube con el
  // mando), 'mezclaInv' funde x al bajar el mando, 'ratl', 'stop', 'spln'
  const P4 = { 'E12-BD': 'spln', 'E12-SD': 'mezcla', 'E12-RS': 'ratl', 'E12-OH': 'stop', 'E12-RC': 'mezcla',
    'E12-BR': 'mezcla', 'E12-SH': 'mezclaInv', 'E12-BC': 'mezclaInv' }[id] || 'q';
  const marca = 1200.5 + k;
  return {
    disparar(v, p, sr) {
      /* En el worklet `SPS_E12` es un Map (lo llena el mensaje `e12`); en el arnés,
         un objeto. Se lee de las dos maneras: sólo al disparar. */
      const e = typeof SPS_E12 !== 'undefined' && SPS_E12 ? (typeof SPS_E12.get === 'function' ? SPS_E12.get(id) : SPS_E12[id]) : null;
      const f = v.f;
      if (!e || !e.m || e.m.length < 2) { v.vivo = false; v.e12m = null; v.e12x = null; return; }
      v.e12m = e.m; v.e12x = e.x && e.x.length > 1 ? e.x : null;
      if (f[63] !== marca) { f.fill(0, 9, 53); f[63] = marca; }
      f[18] = -1; f[19] = -1; f[34] = -999;
      // STRT: arranque en STRT/512 del largo de la muestra (medido en CB, TR y CC)
      const N = v.e12m.length;
      f[6] = p[4] * N / 512;
      f[0] = f[6]; f[1] = 1; f[3] = -1; f[7] = 0; f[8] = 0; f[33] = 0; f[54] = 0; f[55] = 0; f[56] = 0; f[57] = 0;
      // RTRG: número total de golpes (0 y 1 = uno; 127 = sin fin)
      const n = p[5] | 0;
      f[4] = n >= 127 ? 1e9 : (n > 1 ? n - 1 : 0);
      // el primer redisparo llega antes: la MD cuenta en bloques de 32 y la nota cae a
      // mitad de bloque (medido: 20–30 muestras antes, al azar); se toma la media, 16
      f[5] = (spsE12Rtim(p[6]) - 16) * sr / 44100;
      v.vivo = true;
    },
    /* `mira` (30-nov-2026, fase 1 del motor nativo): el tramo acaba en la
       rejilla de 128 o en un golpe —son los finales de tramo con bloques de
       128—. Sólo ahí se suma el tiempo a f[7], se rehace la caída del SNAP desde
       él y se cuenta el silencio; entre medias, lo pendiente va en f[54] (las
       muestras), f[55] (el SNAP), f[56] (que se sigue a mitad) y f[57] (el
       pico). Así da lo mismo con cualquier tamaño de bloque, y con 128, igual
       que siempre. */
    bloque(v, p, out, a, b, sr, mira = true) {
      const f = v.f, m = v.e12m;
      if (!m) { out.fill(0, a, b); v.vivo = false; return; }
      const x = v.e12x, Nm = m.length, Nx = x ? x.length : 0;
      // en marcha: tono, caída, filtro y 4.º mando
      const st = (p[0] - 64) * R / 64 + (p[7] - 64) * (p[7] < 64 ? 0.182 : 0.1875);
      const paso = Math.pow(2, st / 12) * 44100 / sr;
      if (p[1] !== f[3]) { f[2] = spsE12K(p[1], sr); f[3] = p[1]; }
      const kd = f[2];
      if (!esBD && (p[2] !== f[18] || (P4 === 'q' && p[3] !== f[19]) || st !== f[34])) {
        // Q sin resonancia: 0,5 en graves y ~0,8 arriba (la MD realza un poco los
        // agudos con HP alto: +2…+5 dB a 11–14 kHz con HP ≥ 96); HPQ suma 0,11 por paso.
        // Con resonancia el pico sigue la ley exponencial (46 Hz·2^(0,0782·HP)) y se
        // desvanece cuando ese corte pasa de ~9 kHz: con HP 112 y HPQ 64 la MD no
        // resuena (medido), el pico se le va por encima de Nyquist.
        let fc = spsE12Hz(p[2]), q, gq = 1;
        if (P4 === 'q' && p[3] > 0) {
          const fT = 46 * Math.pow(2, 0.0782 * p[2]);
          const w = fT < 9000 ? 1 : (fT > 14000 ? 0 : (14000 - fT) / 5000);
          fc = w * fT + (1 - w) * fc;
          q = 0.5 + 0.3 * Math.min(fc, 7900) / 7900 + 0.11 * p[3] * w;
          // y cuando no resuena, HPQ baja el nivel de lo que pasa (HP 112 + HPQ 64: −10 dB)
          gq = 1 / (1 + 0.033 * p[3] * (1 - w));
        } else q = 0.5 + 0.3 * fc / 7900;
        // el corte sigue al tono a medio paso: ×√(velocidad) (medido en HT a PTCH 0,
        // 32 y 96: 23, 33 y 65 Hz con HP 0; en CH a PTCH 0, 315 Hz en vez de 630)
        fc *= Math.pow(2, st / 24);
        spsE12HpCoef(f, 13, fc, q, sr);
        f[13] *= gq; f[14] *= gq; f[15] *= gq;
        f[18] = p[2]; f[19] = p[3];
      }
      // Anti-imagen: a velocidad lenta la MD no deja imágenes de la interpolación
      // (a PTCH 0 tiene 15–30 dB menos que la interpolación lineal por encima de
      // velocidad·22 kHz). Paso bajo de 4.º orden (dos biquads Butterworth) a
      // 0,9·velocidad·22,05 kHz, sólo cuando la muestra va más lenta que su origen.
      const lento = !esBD && paso * sr / 44100 < 0.97;   // BD no lo lleva (medido: a PTCH 0 deja sus imágenes)
      if (lento && st !== f[34]) {
        const fl = 0.9 * paso * sr * 0.5;
        spsE12LpCoef(f, 43, fl, 0.5412, sr); spsE12LpCoef(f, 48, fl, 1.3066, sr);
      }
      f[34] = st;
      // pesos de las dos muestras
      let wm = 1, wx = 0, corte = 1e12;
      if (x) {
        if (P4 === 'mezcla') { wx = p[3] / 127; wm = 1 - wx; }
        else if (P4 === 'mezclaInv') { wm = p[3] / 127; wx = 1 - wm; }
        else if (P4 === 'ratl') wx = p[3] > 64 ? 0.49 * Math.pow(2, (p[3] - 127) / 10.1) : 0;
      }
      // STOP: corta en la posición 256·STOP de la muestra (no en tiempo: a PTCH 96 corta antes);
      // STOP 0 deja pasar ~32 muestras (un clic)
      if (P4 === 'stop' && p[3] < 127) corte = p[3] > 0 ? 256 * p[3] : 32;
      // BD: SNAP = ganancia 1 + SNAP/64 antes de recortar a ±1; SPLN = cuánto dura
      // (el extra de ganancia cae con τ = 29,5 ms · 2^((SPLN−64)/7,4): 1,7 ms a 32,
      // 0,13 s a 80, ~0,6 s a 96 y más allá dura todo el golpe); SPLN 0 = sin SNAP.
      const tS = esBD && p[3] > 0 ? 0.0295 * Math.pow(2, (p[3] - 64) / 7.4) : 0;
      const gS = esBD ? p[2] / 64 : 0;
      const kS = tS > 0 ? Math.exp(-1 / (tS * sr)) : 0;
      let eS = tS > 0 ? (f[56] ? f[55] : Math.exp(-f[7] / tS)) : 0;
      const b0 = f[13], b1 = f[14], b2 = f[15], a1 = f[16], a2 = f[17];
      let pos = f[0], env = f[1], quedan = f[4], hasta = f[5], acabada = f[8];
      const ini = f[6], dt = spsE12Rtim(p[6]) * sr / 44100;
      let x1 = f[9], x2 = f[10], y1 = f[11], y2 = f[12], q1 = f[20], q2 = f[21], q3 = f[22];
      const l0 = f[43], l1 = f[44], l2 = f[45], l3 = f[46], l4 = f[47], m0 = f[48], m1 = f[49], m2 = f[50], m3 = f[51], m4 = f[52];
      let p1 = f[35], p2 = f[36], o1 = f[37], o2 = f[38], pp1 = f[39], pp2 = f[40], oo1 = f[41], oo2 = f[42];
      let pico = f[57];
      for (let i = a; i < b; i++) {
        // redisparo: vuelve a STRT sin tocar la envolvente (medido: la caída sigue)
        if (quedan > 0 && --hasta <= 0) { pos = ini; acabada = 0; quedan--; hasta += dt > 0 ? dt : 1e12; }
        let s = 0;
        if (!acabada) {
          const j = pos | 0, fr = esBD ? 0 : pos - j;   // BD: sin interpolación (medido a PTCH 0 y 32)
          if (j + 1 < Nm && wm !== 0) s = wm * (m[j] + (m[j + 1] - m[j]) * fr);
          if (x && wx !== 0 && j + 1 < Nx) s += wx * (x[j] + (x[j + 1] - x[j]) * fr);
          if (pos >= corte) {
            // STOP: la MD corta en seco y apaga la voz con su filtro (tras el corte
            // sólo queda la cola del paso alto de salida, a −90 dB): se vacía el
            // estado del paso alto de la máquina para que no suene su rebote
            s = 0; acabada = 1; x1 = x2 = y1 = y2 = 0;
          }
          pos += paso;
          if (pos >= (Nm > Nx ? Nm : Nx) - 1) acabada = 1;
        }
        if (lento) {
          const t1 = l0 * s + l1 * p1 + l2 * p2 - l3 * o1 - l4 * o2; p2 = p1; p1 = s; o2 = o1; o1 = t1;
          s = m0 * t1 + m1 * pp1 + m2 * pp2 - m3 * oo1 - m4 * oo2; pp2 = pp1; pp1 = t1; oo2 = oo1; oo1 = s;
        }
        if (esBD && gS !== 0) {
          s *= 1 + gS * eS; eS *= kS;
          if (s > 1) s = 1; else if (s < -1) s = -1;
        }
        s *= env; env *= kd;
        let y = s;
        if (!esBD) {
          // el filtro de la MD satura: con resonancia sobre la fundamental de LT el pico
          // se queda en 2,3 (en unidades de muestra), no en 3,9 como un biquad ideal
          y = b0 * s + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
          if (y > 2.3) y = 2.3; else if (y < -2.3) y = -2.3;
          x2 = x1; x1 = s; y2 = y1; y1 = y;
        }
        const hh = A * (SPS_E12_H0 * y + SPS_E12_H1 * q1 + SPS_E12_H2 * q2 + SPS_E12_H3 * q3);
        q3 = q2; q2 = q1; q1 = y;
        out[i] = hh;
        const az = hh < 0 ? -hh : hh; if (az > pico) pico = az;
      }
      f[35] = p1; f[36] = p2; f[37] = o1; f[38] = o2; f[39] = pp1; f[40] = pp2; f[41] = oo1; f[42] = oo2;
      f[0] = pos; f[1] = env; f[4] = quedan; f[5] = hasta; f[8] = acabada;
      f[54] += b - a;
      f[9] = x1; f[10] = x2; f[11] = y1; f[12] = y2; f[20] = q1; f[21] = q2; f[22] = q3;
      if (!mira) { f[55] = eS; f[56] = 1; f[57] = pico; return; }
      f[7] += f[54] / sr; f[54] = 0; f[56] = 0; f[57] = 0;
      // callarse: fuente acabada (o envolvente < −110 dB) y la cola del paso alto de la
      // máquina < 3e-6 durante 4 bloques; la del paso alto de salida la lleva el procesador
      if ((acabada || env < 3e-6) && quedan <= 0 && pico < 3e-6) {
        if (++f[33] > 4) { v.vivo = false; f[63] = 0; }
      } else f[33] = 0;
    }
  };
}
for (let k = 0; k < SPS_E12_IDS.length; k++) SPS_DSP[SPS_E12_IDS[k]] = spsE12Maq(SPS_E12_IDS[k], k);
/* ---- SPSDrums · maq_efm.js ---- */
