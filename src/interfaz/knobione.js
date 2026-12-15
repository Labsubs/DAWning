/* ============================================================================
   KNOBIONE · el mando grande
   El mismo `makeKnob` de todo el archivo, a `KO_TAM` px: hereda el doble clic
   al centro —su valor de fábrica—, el arrastre, la rueda, el teclado, el
   mapeo MIDI, la marca de automatización y el seguir al carril sonando. La
   clase `kogran` sólo le da sitio y agranda la cifra y el rótulo.
   ========================================================================== */
function koGranMando(dev, apply) {
  const def = (DEVICES.knobione.p || []).find(x => x.k === 'k');
  const w = makeKnob(Object.assign({}, def, { size: KO_TAM, aria: T('Mando de KnobiOne') }), +dev.params.k || 0,
    v => { dev.params.k = v; apply('k', v); }, () => H.push());
  w.classList.add('kogran');
  return w;
}
/* Las rutas pasan de ocho a dieciséis: sus nombres en inglés, los que falten
   (la cantidad es un carril de automatización y su nombre se lee). Se declaran
   uno a uno, como «Destino 1» y «Cantidad 1»: el nombre llega entero a `T()`. */
for (let i = 1; i <= KO_SLOTS; i++) {
  if (EN['Destino ' + i] === undefined) EN['Destino ' + i] = 'Destination ' + i;
  if (EN['Cantidad ' + i] === undefined) EN['Cantidad ' + i] = 'Amount ' + i;
}

function modPintar() {
  lefoVisores();
  if (typeof mmCabezal === 'function') mmCabezal();
}
/* Los dibujantes de visor, por tipo de dispositivo. Antes esto era el cuerpo
   de `lefoVisores` a pelo: dibujaba la onda de LeFou sobre CUALQUIER lienzo
   `.lefovis`, así que el segundo dispositivo que pidiera visor —EQDyn— se
   habría encontrado un LFO pintado encima de su medidor. Una tabla por tipo,
   como `DEVICES`. */
/* EL REPARTO DE LAS CUATRO COLUMNAS del visor de EQDyn, en unidades de
   LIENZO —que van a doble resolución, no a la de pantalla—. Lo usan el DIBUJO
   y el CLIC: dos repartos escritos aparte se separan el día que uno cambie de
   margen, y lo que se ve entonces es que señalas una banda y se selecciona la
   de al lado. `x0`/`x1` son la zona SENSIBLE —la celda entera, canalillos
   incluidos, para que no haya huecos muertos entre columnas— y `x`/`w` la
   barra que se pinta dentro. */
function eqdCols(W, H) {
  const pad = 10, anc = (W - pad * 2) / 4;
  const c = [0, 1, 2, 3].map(i => ({
    x: pad + anc * i + 3, w: anc - 6,
    x0: pad + anc * i, x1: pad + anc * (i + 1)
  }));
  c.pad = pad; c.alto = H - pad * 2;
  return c;
}

/* ----------------------------------------------------------------------------
   LA RESPUESTA DE EQDYN, para su curva
   No sirve `eqMag`, que es de la ficha de EQ4, y no sirve la forma de sus
   bandas: aquí la ganancia de cada campana es la que la dinámica le da en cada
   momento, y en MULTIBANDA no hay campanas sino un árbol de cortes que se
   vuelve a sumar. Se evalúan los MISMOS filtros que aplica `EqDynProcessor`,
   con los coeficientes de la casa (`bqPeaking`, `bqShelf`, `bqPass`, que son
   los del `BQ` del worklet escritos en el hilo principal):
   · DINÁMICA — la cascada de las bandas que se mueven. Una banda quieta no
     monta filtro, así que con el movimiento a cero la curva es la raya del 0.
     Estante sólo en la primera y la última, como en el worklet.
   · MULTIBANDA — cada rama es un LR4 (dos Butterworth de Q 0,7071, que es
     `EQD_LRQ`) por cada corte que la separa, y se suman en MAGNITUD.
   · Y la MEZCLA y el NIVEL, como el worklet: x + (y·og − x)·mezcla.
   POR QUÉ EN MULTIBANDA BASTA LA MAGNITUD. El paso bajo y el paso alto de un
   LR4 salen en fase entre sí, las cuatro ramas salen con la MISMA fase —para
   eso están los allpass— y la señal seca también, porque el worklet la pasa
   por los allpass de los tres cortes: todo llega girado lo mismo y se suma
   como números. La magnitud de un LR4 es la de su Butterworth al cuadrado, y
   la de un allpass, uno. Hasta el 3-oct-2026 la seca no pasaba por ellos y
   esto se sumaba en complejo, para enseñar las muescas que salían en los
   cortes a media mezcla. En DINÁMICA el complejo sí hace falta: la campana
   gira la fase y la seca no.
   `mov` es lo que mueve cada banda, en dB: el signo del rango en DINÁMICA y la
   reducción, negativa, en MULTIBANDA. `probar_eqdyn_curva` compara esto con
   un render tono a tono. */
function eqdCortes(p, sr) {
  const c0 = Math.max(21, Math.min(sr * 0.45, +p.f2));
  const c1 = Math.max(c0 * 1.05, Math.min(sr * 0.45, +p.f3));
  return [c0, c1, Math.max(c1 * 1.05, Math.min(sr * 0.45, +p.f4))];
}
function eqdynRespuesta(p, f, sr, mov) {
  const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  let H = [1, 0];
  if (+p.modo > 0.5) {
    const lr = (fc, alto) => { const h = bqH(bqPass(fc, Math.SQRT1_2, sr, alto), f, sr); return h[0] * h[0] + h[1] * h[1]; };
    const [c0, c1, c2] = eqdCortes(p, sr);
    const alto01 = lr(c0, true) * lr(c1, true);
    const ramas = [lr(c0, false), lr(c0, true) * lr(c1, false), alto01 * lr(c2, false), alto01 * lr(c2, true)];
    H = [0, 0];
    ramas.forEach((r, i) => { H[0] += r * Math.pow(10, (+p['g' + (i + 1)] + (mov[i] || 0)) / 20); });
  } else {
    for (let i = 0; i < 4; i++) {
      const n = i + 1, m = mov[i] || 0;
      if (!(+p['on' + n] > 0.5) || +p['g' + n] === 0 || Math.abs(m) < 1e-4) continue;
      const est = +p['tipo' + n] > 0.5 && (i === 0 || i === 3);
      H = cm(H, bqH(est ? bqShelf(+p['f' + n], m, sr, i === 3)
        : bqPeaking(+p['f' + n], +p['q' + n], m, sr), f, sr));
    }
  }
  const og = Math.pow(10, (+p.out || 0) / 20), mx = Math.max(0, Math.min(1, +p.mix));
  const re = (1 - mx) + mx * og * H[0], im = mx * og * H[1];
  return 10 * Math.log10(Math.max(1e-30, re * re + im * im));
}
/* LA RESPUESTA DE UNA BANDA SOLA, en dB, para su curva de color (11-nov-2026).
   Las mismas cuentas que `eqdynRespuesta`, sin la mezcla ni el nivel de salida:
   en DINÁMICA, su campana o su estante con el movimiento `m`; en MULTIBANDA, su
   rama del árbol de cortes con su NIVEL más `m`. */
function eqdynBanda(p, f, sr, i, m) {
  m = +m || 0;
  if (+p.modo > 0.5) {
    const lr = (fc, alto) => { const h = bqH(bqPass(fc, Math.SQRT1_2, sr, alto), f, sr); return h[0] * h[0] + h[1] * h[1]; };
    const [c0, c1, c2] = eqdCortes(p, sr);
    const r = i === 0 ? lr(c0, false) : i === 1 ? lr(c0, true) * lr(c1, false)
      : i === 2 ? lr(c0, true) * lr(c1, true) * lr(c2, false) : lr(c0, true) * lr(c1, true) * lr(c2, true);
    return 20 * Math.log10(Math.max(1e-9, r * Math.pow(10, ((+p['g' + (i + 1)] || 0) + m) / 20)));
  }
  if (Math.abs(m) < 1e-4) return 0;
  const n = i + 1, est = +p['tipo' + n] > 0.5 && (i === 0 || i === 3);
  const h = bqH(est ? bqShelf(+p['f' + n], m, sr, i === 3) : bqPeaking(+p['f' + n], +p['q' + n], m, sr), f, sr);
  return 10 * Math.log10(Math.max(1e-30, h[0] * h[0] + h[1] * h[1]));
}
/* Lo que mueve cada banda AHORA, sacado de lo que el worklet manda para el
   medidor —`red`, el movimiento sin signo—. En DINÁMICA el signo es el del
   RANGO y nunca pasa de él; en MULTIBANDA es reducción. Se redondea a la
   décima: a esta escala una décima de decibelio es un cuarto de píxel, y es
   lo que deja a la firma del dibujo quedarse quieta mientras nada se ve
   moverse. */
function eqdMovimiento(p, red) {
  const multi = +p.modo > 0.5;
  return [0, 1, 2, 3].map(i => {
    const n = i + 1, v = red ? +red[i] || 0 : 0, g = +p['g' + n];
    if (!(+p['on' + n] > 0.5) || !(v > 0)) return 0;
    if (!multi && !g) return 0;
    const m = multi ? -v : Math.min(v, Math.abs(g)) * (g < 0 ? -1 : 1);
    return Math.round(m * 10) / 10 || 0;
  });
}
const EQD_CURVA_CLAVES = ['modo', 'banda', 'mix', 'out'].concat(
  [1, 2, 3, 4].reduce((l, n) => l.concat(['on', 'tipo', 'f', 'q', 'g'].map(k => k + n)), []));

/* LOS VISORES QUE ADEMÁS SE TOCAN. Tabla por tipo, hermana de `VISORES`: el
   que dibuja y el que recibe el clic miran la misma geometría, y separarlos
   por tipo evita lo que pasó con `lefoVisores` —un dibujo que se aplicaba a
   cualquier lienzo—.
   Recibe las coordenadas en unidades de LIENZO y devuelve `{ k, v }` —qué
   parámetro poner y con qué valor— o `null` si el clic cae fuera. Quien lo
   PONE es `hPanel`, con `H.push()`, el `hook` y el aplicar: así el siguiente
   visor que quiera clic no vuelve a escribir esas cuatro líneas. */
const VISOR_CLIC = {
  /* CHORAIL · pulsar el camino pone la vocal. */
  choirucca: (x, y, cv, dev) => crClic(x, y, cv, dev),
  /* BISHOP · pulsar un operador del dibujo lo elige. */
  bishop: (x, y, cv, dev) => bshClic(x, y, cv, dev),
  /* EQDYN · el medidor es el selector de banda.
     Cuatro columnas, una por banda, y la que se edita enmarcada: señalarla es
     el gesto obvio y hasta ahora había que ir pulsando BANDA de una en una.
     El botón se queda —un lienzo no entra en el tabulador ni lo anuncia un
     lector de pantalla—: esto es un atajo, no un sustituto.
     El recuadro ES el control: fuera de él no pasa nada, que es más fácil de
     explicar que un borde invisible. */
  eqdyn: (x, y, cv, dev) => {
    const C = eqdCols(cv.width, cv.height);
    if (y < C.pad || y > C.pad + C.alto) return null;
    const i = C.findIndex(c => x >= c.x0 && x < c.x1);
    return i < 0 ? null : { k: 'banda', v: i };
  }
};

