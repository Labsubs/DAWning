/* ============================ MODULOR ============================
   Un sintetizador modular: ranuras vacias que se llenan. Cuatro de oscilador,
   cuatro de envolvente, cuatro de LFO, un filtro y un VCA al final.

   POR QUE LAS RANURAS SON FIJAS POR DENTRO aunque se anadan de una en una: la
   tabla de parametros de un dispositivo es la que ven el guardado, la
   automatizacion y la guia, y esa tabla no puede crecer en tiempo de ejecucion
   sin dejar proyectos que no se abren. Asi que las doce ranuras existen
   siempre y lo que hace el boton «+» es encender la siguiente. Una ranura
   apagada no cuesta: el bucle se la salta entera.

   LOS OSCILADORES NO SON NUEVOS, y esa es la idea. El archivo ya tenia varios
   motores buenos, cada uno encerrado en su instrumento; aqui se sacan a ranura
   y se pueden mezclar entre ellos:
     · RAIDS   — `rdRender`, los 29 modelos de Braids, tal cual y sin copiar
                 una linea.
     · FM      — el par de operadores de Surgeon: la relacion sale de la MISMA
                 tabla `SG_RATIOS` —relaciones musicales exactas, no un mando
                 continuo—, con indice y realimentacion. Es tambien la topologia
                 de la maquina TONO de FMDrums, que es un 2-OP: en un oscilador
                 sostenido, sin las envolventes del pad, las dos son la misma
                 cosa, y eso se dice en la guia en vez de ofrecer dos veces lo
                 mismo con dos nombres.
     · ADITIVO — los ocho parciales de HarmOSC con su propio `hoPesos`, con
                 barrido y foco.
     · ACORDE  — la maquina CHORD del Model:Cycles, la unica que faltaba por
                 hacer: cuatro voces afinadas por tabla, con desafinacion y
                 brillo.
     · FOURMS  — el ensamble de FourMS, `fmsBloque`, el mismo codigo que suena
                 en el instrumento (25-sep-2026): ocho osciladores afinados
                 por escala, con la escala en el Modelo, la Dispersion en el
                 Timbre, el Warp en el Color y dos mandos propios, Twist y
                 Cruzada. Rinde en bloques de ocho muestras, como el original,
                 y la ranura los va sirviendo de uno en uno.
     · ROISE   — los treinta programas del Noise Plethora de Befaco, escritos
                 desde su manual (banner ROISE, 25-sep-2026): el programa en
                 el Modelo, la X en el Timbre y la Y en el Color. La nota
                 afina, y en los de ruido marca la velocidad.
     · WAVE    — el oscilador de tabla del firmware WAVE del CHOMPI, port de
                 su código (banner WAVE, 30-sep-2026): la tabla en el Modelo
                 —siete de fábrica y una propia— y la forma en el Timbre. No
                 usa el Color.

   EL ENRUTADO de cada oscilador —al filtro o directo al VCA— se resuelve
   sumando en DOS buses por voz, no con un `if` por muestra.

   LA MODULACION va a velocidad de control, un refresco cada 32 muestras, que
   es lo que hace HarmOSC con sus pesos: un LFO a 20 Hz se describe de sobra
   con 1378 puntos por segundo y calcularlo por muestra es pagar 32 veces mas
   por lo mismo. El TONO si se lee por muestra —un vibrato calculado cada 32 se
   escalona—: lo que va a velocidad de control es cuanto modula, no donde se
   aplica.
   ========================================================================== */
const MDL_N_OSC = 4, MDL_N_MOD = 4, MDL_VOCES = 4, MDL_CTRL = 32;
/* Los destinos, por indice. Son DATOS DEL PROYECTO —un carril de
   automatizacion guarda el numero— asi que no se reordenan nunca y lo que
   venga nuevo se anade al final. La tabla con sus nombres vive en el bloque
   compartido (`MDL_DEST`) y se inyecta al worklet. */
const MDL_D_TONO = 1, MDL_D_VCA = 2, MDL_D_CUT = 3, MDL_D_RES = 4,
      MDL_D_TIM = 5, MDL_D_COL = 9, MDL_D_LVL = 13, MDL_D_FIN = 17,
      /* Las envolventes y los LFOs entraron despues y van detras: los indices
         son datos del proyecto y no se reordenan. */
      MDL_D_EATK = 21, MDL_D_EDEC = 25, MDL_D_ESUS = 29, MDL_D_EREL = 33,
      MDL_D_EBRI = 37, MDL_D_LR = 41, MDL_D_LAMT = 45,
      MDL_D_XA = 49, MDL_D_XB = 50, MDL_D_XMIX = 51,
      /* El empuje del filtro, del 18-sep-2026. Al final, como todo lo que
         llega después: delante de él hay cincuenta y dos índices que están
         escritos en proyectos guardados y en carriles de automatización. */
      MDL_D_FDRV = 52, MDL_D_N = 53;

/* Seno por tabla, la misma de Surgeon: con cuatro voces por cuatro ranuras y
   ocho parciales en el aditivo, `Math.sin` se llamaria mas de cuatro millones
   de veces por segundo. */
function mdlSin(ph) {
  const x = ph - Math.floor(ph);
  const f = x * SG_T, i = f | 0;
  const a = SG_SENO[i], b = SG_SENO[i + 1];
  return a + (b - a) * (f - i);
}
/* Las dos curvas de los efectos van SUELTAS y no dentro de `efecto` porque
   hay que llamarlas dos veces por muestra: una con la senal y otra con el
   sesgo a solas, para restar lo segundo de lo primero. Esa resta es lo que
   hace que con la entrada a CERO salga CERO, y es el arreglo del clic que
   encontro Lord Labsubs: un plegador con la simetria fuera del centro sacaba
   continua aunque no entrara nada, y el bloqueador la convertia en un golpe al
   principio de cada nota. Una no linealidad con sesgo NO puede apoyarse en un
   paso alto para quitarse su propio desplazamiento: hay que restarlo exacto. */
const mdlPlegar = u => 4 * (Math.abs(0.25 * u + 0.25 - Math.round(0.25 * u + 0.25)) - 0.25);
/* Valor absoluto con el codo redondeado: crudo la esquina es infinitamente
   aguda y alia, y `e` la redondea sin mover nada mas. */
const mdlAbs = (u, e) => e > 1e-6 ? Math.sqrt(u * u + e * e) - e : Math.abs(u);


/* COMPENSACION DE NIVEL ENTRE MOTORES.
   Con los mandos en el centro y el mismo nivel de ranura, los cuatro motores
   salian a alturas muy distintas: medido, RAIDS -11,85 dB, FM -5,34, ADITIVO
   -15,48 y ACORDE -20,24. Quince decibelios entre el mas fuerte y el mas flojo
   no es caracter, es un fallo de calibracion: cambiar de motor obligaba a
   recolocar el nivel de la ranura, y la FM ademas llegaba al techo del
   limitador del master.
   Se normaliza al RAIDS, que es el que hay que conservar —es el mismo
   `rdRender` que suena en Raids, y dos instrumentos no pueden sonar distinto
   con el mismo modelo—. Los numeros salen de la medida, no de la teoria.
   Lo que NO se toca: que los 29 modelos de Braids no suenen todos igual de
   fuerte —medido, entre -3,3 y -16,5 dB— es del aparato original y en Raids
   pasa lo mismo. */
/* FOURMS entró el 25-sep-2026, medido igual: con la Dispersión y el Warp en
   el centro, sin Twist ni Cruzada, salía a −16,0 dB, 4,2 por debajo del
   RAIDS; con 1,6 queda en −11,9. */
/* ROISE va a 1 aquí porque sus treinta programas no pesan igual y se
   igualan uno a uno, dentro del motor, con `RZ_GAN`. */
/* WAVE entró el 30-sep-2026, medido igual contra el RAIDS: con la tabla 1 y
   la Posición en el centro. */
const MDL_GAN = [1, 0.47, 1.5, 2.2, 1.6, 1, 0.72];

/* Los acordes de la maquina CHORD, en semitonos sobre la nota. */
const MDL_ACORDES = [
  [0, 7, 12, 19], [0, 3, 7, 10], [0, 4, 7, 11], [0, 5, 7, 12],
  [0, 3, 7, 14], [0, 4, 7, 14], [0, 3, 6, 9], [0, 12, 24, 36]
];
/* Valores de fabrica, para el instante anterior a que el motor empuje los
   suyos. Viven aqui Y en INSTS.modulor, como RD_DEF y HO_DEF: son dos ambitos
   distintos y no hay manera de compartir el objeto. */
const MDL_DEF = (() => {
  /* NADA PRECARGADO: Modulor se abre en blanco, con el tono y el VCA y ninguna
     ranura puesta. Es lo que se pidio y es lo que es: un modular vacio hasta
     que se parchea. Un instrumento que arranca sonando esconde justo lo que
     hay que aprender aqui, que es que cada pieza se anade. */
  const o = { vol: -6, oct: 0, fin: 0, gl: 0, vvel: 50, bpm: 120,
    fon: 0, fmod: 0, ft: 0, fpol: 0, fcut: 2000, fres: 20, fkey: 0, fdrv: 25,
    xon: 0, xt: 0, xpos: 0, xmd: 1, xa: 50, xb: 50, xfr: 200, xmix: 100, xtb: 0,
    // MPE (ver EXPRESIÓN POR NOTA en la interfaz)
    mpr: 48, mpbon: 0, mpbd: 0, mpba: 50, mpson: 0, mpsd: 5, mpsa: 50, mppon: 0, mppd: 3, mppa: 50, mpuon: 0, mpud: 3, mpua: 50 };
  for (let i = 1; i <= MDL_N_OSC; i++) {
    o['o' + i + 'on'] = 0; o['o' + i + 't'] = 0; o['o' + i + 'm'] = 2;
    o['o' + i + 'tim'] = 50; o['o' + i + 'col'] = 50; o['o' + i + 'pi'] = 0;
    o['o' + i + 'tw'] = 0; o['o' + i + 'xm'] = 0;
    o['o' + i + 'oct'] = 0;
    o['o' + i + 'sem'] = 0; o['o' + i + 'fin'] = 0; o['o' + i + 'lvl'] = -6;
    o['o' + i + 'rut'] = 0; o['o' + i + 'dst'] = 0; o['o' + i + 'amt'] = 30;
  }
  for (let i = 1; i <= MDL_N_MOD; i++) {
    o['e' + i + 'on'] = 0; o['e' + i + 't'] = 0; o['e' + i + 'atk'] = 5;
    o['e' + i + 'dec'] = 200; o['e' + i + 'sus'] = 70; o['e' + i + 'rel'] = 1;
    o['e' + i + 'bri'] = 6000; o['e' + i + 'md'] = 0; o['e' + i + 'lm'] = 0; o['e' + i + 'lg'] = 1;
    o['e' + i + 'lp'] = 0; o['e' + i + 'dst'] = MDL_D_VCA; o['e' + i + 'amt'] = 100;
    o['l' + i + 'on'] = 0; o['l' + i + 'w'] = 0; o['l' + i + 'sy'] = 0;
    o['l' + i + 'r'] = 2; o['l' + i + 'dv'] = 4; o['l' + i + 'dst'] = 0; o['l' + i + 'amt'] = 25;
  }
  return o;
})();

/* Un oscilador de una ranura, una muestra. El tipo decide de que motor sale, y
   los tres mandos —modelo, timbre y color— significan una cosa distinta en
   cada uno: es lo mismo que hacen los macros de FMDrums, y esta contado en la
   guia. Lo que NO cambia es el rotulo del mando, que es lo que permite
   aprenderlo una vez. */
function mdlOscRender(o, tipo, mod, freq, tim, col, sr) {
  /* El Modelo llega hasta 29 por las treinta escalas de FOURMS; Braids tiene
     veintinueve modelos y se queda en el último. */
  if (tipo === 0) return rdRender(o.rd, mod > 28 ? 28 : mod, freq, sr, tim, col);
  if (tipo === 4) return mdlFms(o, mod, freq, tim, col, sr);
  if (tipo === 5) return mdlRoise(o, mod, freq, tim, col, sr);
  if (tipo === 6) return mdlWave(o, mod, freq, tim, sr);

  if (tipo === 1) {                            // FM de dos operadores
    const rat = SG_RATIOS[Math.min(SG_RATIOS.length - 1, mod)] || 1;
    /* Sobremuestreada como los operadores de Surgeon, y por lo mismo: con el
       Timbre alto las bandas laterales pasaban de Nyquist y volvían plegadas
       entre los armónicos. */
    const dt = Math.min(0.45, freq / sr) / SG_OS;
    if (!o.so) { o.so = new Sobre(SG_OS); o.bOs = new Float32Array(SG_OS); }
    for (let z = 0; z < SG_OS; z++) {
    o.phm += dt * rat; if (o.phm >= 1) o.phm -= 1;
    o.ph += dt; if (o.ph >= 1) o.ph -= 1;
    /* La realimentacion se toma de la salida ANTERIOR del modulador: un lazo
       de una muestra, que es como se hace en cualquier FM digital. El indice
       va en CICLOS porque la tabla de seno cuenta en ciclos —el fallo de
       unidades que costo un commit en FMDrums—: dos ciclos son 12,6 radianes,
       de sobra para que cruja. */
    /* Y como en Surgeon, la MEDIA de las dos últimas (11-oct-2026): con una
       sola, el Color pasado el 30 % era ruido. */
    const m = mdlSin(o.phm + (o.fb + o.fb2) * 0.5 * col * 0.5);
    o.fb2 = o.fb; o.fb = m;
    o.bOs[z] = mdlSin(o.ph + tim * 2 * m);
    }
    return SG_OS > 1 ? o.so.baja(o.bOs) : o.bOs[0];
  }

  if (tipo === 2) {                            // ADITIVO: los ocho de HarmOSC
    const dt = Math.min(0.45, freq / sr);
    o.ph += dt; if (o.ph >= 1) o.ph -= 1;
    if (--o.cnt <= 0) {
      o.cnt = MDL_CTRL;
      /* El modelo elige la pendiente de la serie: a 0 es 1/n —un diente— y
         subiendo se apagan los agudos hasta quedarse casi en la fundamental. */
      const pend = 1 + mod * 0.15;
      for (let k = 0; k < 8; k++) o.niv[k] = Math.pow(1 / (k + 1), pend);
      hoPesos(o.niv, 1 + tim * 7, col, o.pi, freq, sr, o.w);
    }
    let s2 = 0;
    for (let k = 0; k < 8; k++) { const w = o.w[k]; if (w > 1e-4) s2 += w * mdlSin(o.ph * (k + 1)); }
    return s2 * 0.6;
  }

  // ACORDE: cuatro voces afinadas por tabla, la maquina CHORD del Model:Cycles
  const ac = MDL_ACORDES[mod % MDL_ACORDES.length];
  const det = tim * 0.06;                      // desafinacion entre las cuatro
  let s3 = 0;
  for (let k = 0; k < 4; k++) {
    const f = Math.min(sr * 0.45, freq * Math.pow(2, ac[k] / 12) * (1 + det * (k - 1.5)));
    const dt = f / sr;
    o.pc[k] += dt; if (o.pc[k] >= 1) o.pc[k] -= 1;
    /* El brillo mezcla seno con diente: el de `rdSaw` viene limitado en banda,
       asi que subir el color no trae aliasing. */
    const sn = mdlSin(o.pc[k]), sw = rdSaw(o.pc[k], dt);
    s3 += sn + (sw - sn) * col;
  }
  return s3 * 0.25;
}

/* FOURMS en una ranura: el ensamble de FourMS con `fmsBloque`, el mismo
   código. Lo que en el instrumento son mandos aquí queda fijo en lo de
   fábrica —ocho osciladores, Continuo 87 %, Desafinación 10 %, Balance al
   centro— y en los modos REALIMENTACIÓN, PLIEGUE y EN CADENA, que es lo que
   se decidió para que la ranura cupiera en una fila: la ESCALA va en el
   Modelo, la DISPERSIÓN en el Timbre, el WARP en el Color, y Twist y Cruzada
   en dos mandos propios (`o.fTw`, `o.fXm`, que pone el bucle como `o.pi`).
   Ocho y no dieciséis osciladores: con cuatro ranuras por cuatro voces serían
   quinientos senos por muestra.
   El original rinde en bloques de ocho muestras y aquí se le piden de una en
   una, así que la ranura rinde un bloque y lo va sirviendo: lo que la mueve
   —la altura, los macros, la modulación de otra ranura— entra cada ocho
   muestras, 0,17 ms. El estado se crea la primera vez que suena, sólo en la
   ranura que lo lleva: son treinta y tantos arrays que no tienen por qué
   existir en un Braids. Las dos salidas del ensamble se suman: la voz de
   Modulor es mono. */
function mdlFms(o, mod, freq, tim, col, sr) {
  let q = o.fq;
  if (!q) {
    q = o.fq = { v: new FmsVoz(), pp: [0, 0, 0], i: FMS_BLOQUE, cfCo: 1 - Math.pow(0.9, 48000 / sr),
      c: { n: 8, sc: null, tM: 0, wM: 0, xM: 1, est: 0, cfFac: (1 - 0.87 * 0.87) * 0.5, root: 0, pitch: 60,
        spread: 0, detune: Math.pow(0.1, 4) * 10 / FMS_OSC, balance: 1, tw: 0, wa: 0, xm: 0 } };
  }
  const v = q.v;
  if (q.i >= FMS_BLOQUE) {
    // las curvas de los mandos, las de FourMS con sus modos fijos
    const c = q.c, m = mod < 0 ? 0 : mod > 29 ? 29 : mod;
    c.sc = FMS_ESCALAS[m];
    c.pitch = 69 + 12 * Math.log2(Math.max(1, freq) / 440);
    c.spread = tim * (10 / FMS_OSC) * 12;
    const w = Math.max(0, (col - 0.01) / 0.99); c.wa = w * w * 0.9 + 0.004;
    const t = Math.max(0, (o.fTw - 0.01) / 0.99); c.tw = t * t * 0.7;
    const x = Math.max(0, (o.fXm - 0.01) / 0.99); c.xm = x * 6 / c.n * 0.9;
    fmsBloque(v, c, q.pp, q.cfCo);
    q.i = 0;
  }
  const j = q.i++;
  return v.oL[j] + v.oR[j];
}

