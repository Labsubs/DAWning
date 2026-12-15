/* ============================ RIIIVERB ============================
   Reverb ALGORÍTMICA, que es otra cosa que la Revolution de al lado. Aquella
   convoluciona una cola ya generada; ésta la produce sobre la marcha, con
   líneas de retardo realimentadas. La diferencia se nota en dos sitios: aquí
   los mandos se pueden mover mientras suena —el tamaño de la sala es un
   parámetro vivo y no un búfer que hay que rehacer— y cada algoritmo tiene su
   propia topología, o sea que cambiar de algoritmo cambia el aparato y no sólo
   la forma de la cola.

   LOS SEIS, y de dónde sale cada uno. Ninguno está copiado de un programa:
   están implementados desde el artículo que los publicó, que es para lo que
   se publican.

   · PLACA y HALL — el «tanque» de Jon Dattorro, «Effect Design Part 1:
     Reverberator and Other Filters», JAES 1997. Cuatro difusores de entrada
     y un lazo en forma de ocho: dos mitades que se alimentan la una a la
     otra, cada una con un paso-todo MODULADO, un retardo largo, un filtro de
     amortiguación, un segundo paso-todo y otro retardo. La salida son siete
     tomas cruzadas de las dos mitades, que es lo que le da el estéreo sin
     tener dos reverbs. Es el diseño «al estilo de Griesinger», o sea el
     linaje del Lexicon 224.
     Las constantes del artículo están en muestras A 29761 Hz —la frecuencia
     de la máquina en la que lo escribió—, así que aquí se reescalan a la del
     contexto. Con el HALL lo que cambia son las PROPORCIONES: los retardos
     largos se estiran y los difusores no, que es la diferencia entre una
     placa de acero y una nave. El artículo publica la placa; el hall es el
     mismo tanque con medidas de nave, y se dice en la guía.

   · SALA P, SALA M y SALA G — los tres reverberadores de William Gardner,
     «The Virtual Acoustic Room», MIT 1992. No son un tanque sino paso-todos
     ANIDADOS —un paso-todo cuyo retardo contiene a otro paso-todo— dentro de
     un único lazo con su filtro. Esa anidación es lo que hace que la densidad
     de ecos suba deprisa sin que se oiga el metal de una cadena de paso-todos
     en serie. Las tres salas no son la misma con otro tamaño: son tres
     topologías distintas, con más secciones cuanto más grande es la sala.

   · FDN 8 — red de retardo realimentada de ocho líneas con matriz de
     Hadamard, que es el planteamiento de Stautner-Puckette y Jot. Ocho
     retardos primos entre sí, cada uno con su amortiguación, y una matriz
     ortogonal que los mezcla a todos con todos en cada vuelta. La matriz de
     Hadamard tiene la gracia de que se aplica con mariposas —tres etapas de
     sumas y restas— en vez de sesenta y cuatro multiplicaciones.

   LO QUE SE LE AÑADE A TODOS, y va dicho en la guía porque no es de los
   artículos: pre-delay, un mando de MEZCLA, bloqueador de continua a la
   salida y la red de seguridad contra NaN que lleva todo procesador con
   estado recursivo de la casa.
   ========================================================================== */

/* NIVEL DE CADA ALGORITMO. Medido con un impulso y los mandos de fábrica, los
   seis salían con 19 dB entre el más flojo y el más fuerte —la placa a 0,070
   de pico y la sala grande a 0,633—, porque cada topología tiene sus propias
   tomas y no hay razón para que coincidan. Cambiar de algoritmo no puede ser
   cambiar de volumen: es la regla que calibró los cuatro motores de Modulor.
   Los números salen de medir; la referencia es la PLACA, que es el algoritmo
   publicado tal cual. */
const RV_NIVEL = [1, 1.0546, 2.0578, 1.4984, 1.2337, 0.8782];
/* CORRECCIÓN DEL TIEMPO DE VUELTA, por algoritmo. La suma de los retardos no es
   el recorrido real: los paso-todos añaden camino, y cuántos añaden depende de
   la topología. Estos seis números son lo que hace falta para que el mando de
   Caída diga la verdad en los seis, y salen de medir el RT60 con el mando en
   2,5 s y dividir. No se estiman. */
const RV_LAZO = [1.3543, 1.3717, 1.222, 1.0328, 2.376, 0.864];
/* EL TECHO DE LA DIFUSIÓN, y por qué no es 1 (16-sep-2026, lo encontró Lord
   Labsubs subiendo el mando a tope). El mando escala los coeficientes
   publicados desde el valor de fábrica —`0,75 · dif / 0,7` en el difusor de
   entrada—, así que pasa de 1 en cuanto `dif` supera 0,9333. Un paso-todo con
   |g| ≥ 1 no es un paso-todo, es un oscilador, y éste está ANTES del lazo: lo
   que crece no cae nunca, se acopla y se come el sonido.
   Medido seis segundos después del impulso, la cola pasaba de −89 dB con el
   mando a 0,9 a −17,9 en la PLACA, −20,1 en el HALL y −13,6 en la FDN. Las tres
   salas de Gardner aguantaban porque sus coeficientes ya salían acotados a
   0,85 al usarlos; es lo que se hace ahora también en los otros dos sitios.
   A 0,80 el difusor de entrada sale a 0,857, prácticamente ese mismo techo.
   RV_DIF_MAX aparece TRES veces a propósito: aquí manda sobre el sonido —un
   proyecto guardado con 1,00 no puede sonar roto—, en la ficha del parámetro
   manda sobre el mando, y `RV_AP_MAX` defiende el invariante |g| < 1 en el
   punto de uso, que es donde se rompe. El literal de la ficha vive en el otro
   `<script>` y no puede leer éste: `probar_riiiverb` comprueba que coinciden. */
const RV_DIF_MAX = 0.8;
const RV_AP_MAX = 0.87;

/* Línea de retardo. La lectura fraccionaria hace falta para los paso-todos
   modulados del tanque de Dattorro: un retardo que salta de muestra en muestra
   chasquea, y lo que quita el timbre metálico es precisamente que se mueva
   suave. El tamaño se redondea a potencia de dos para poder envolver con una
   máscara en vez de con un módulo. */
class RvLinea {
  constructor(max) {
    let n = 2; while (n < max + 4) n <<= 1;
    this.b = new Float32Array(n); this.m = n - 1; this.w = 0;
  }
  escribe(x) { this.b[this.w] = x; this.w = (this.w + 1) & this.m; }
  lee(d) { return this.b[(this.w - d) & this.m]; }
  leeF(d) {
    const i = Math.floor(d), f = d - i;
    const a = this.b[(this.w - i) & this.m], b = this.b[(this.w - i - 1) & this.m];
    return a + (b - a) * f;
  }
  cero() { this.b.fill(0); this.w = 0; }
  sano() { return Number.isFinite(this.b[this.w]) && Number.isFinite(this.b[(this.w - 1) & this.m]); }
}

/* Paso-todo de Schroeder con la línea por fuera, para poder anidar: lo que se
   escribe en la línea es `v`, así que metiendo OTRO paso-todo entre `v` y la
   escritura sale el paso-todo anidado de Gardner sin escribir una clase nueva.
   `g` es la difusión: a 0 es un retardo puro y a 0,7 ya no se oyen ecos. */
function rvAp(ln, d, g, x) {
  const z = ln.lee(d);
  const v = x + g * z;
  ln.escribe(v);
  return z - g * v;
}
function rvApF(ln, d, g, x) {        // el mismo, con retardo fraccionario
  const z = ln.leeF(d);
  const v = x + g * z;
  ln.escribe(v);
  return z - g * v;
}

/* El nombre visible es REVIVAL desde el 16-sep-2026; la clase y el
   `registerProcessor` siguen diciendo Riiiverb a propósito, del mismo lado que
   la clave `riiiverb` que guardan los proyectos: lo que no se ve no se
   renombra, porque renombrarlo sí cuesta. */
class RiiiverbProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { alg: 0, size: 1, decay: 2.5, damp: 0.35, pre: 0.02, mix: 0.3,
               bw: 0.8, diff: 0.7, mod: 0.3, refl: 0.5 };
    this.algAnt = -1;
    this.sr = sampleRate;
    /* Las constantes de Dattorro están en MUESTRAS a 29761 Hz y las de Gardner
       en MILISEGUNDOS. Dos unidades distintas en el mismo procesador es
       exactamente el descuido que costó una tarde con el índice de FM, así que
       cada tabla lleva su conversión al lado y ninguna se mezcla con la otra. */
    this.kD = this.sr / 29761;                 // muestras de Dattorro → de aquí
    this.kM = this.sr / 1000;                  // milisegundos → muestras
    this.construir();
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') {
        this.p[m.k] = +m.v;
        /* Cambiar de algoritmo es cambiar de aparato: lo que hubiera sonando en
           las líneas del anterior no tiene nada que ver con las del nuevo y, si
           se queda, sale como un golpe. Se vacían todas. */
        if (m.k === 'alg') this.limpiar();
      }
    };
  }

  /* ---------------------------------------------------------------- memoria */
  construir() {
    const D = this.kD, M = this.kM, T = 2.2;   // T: margen para el mando de Tamaño
    /* LAS LÍNEAS DE DATTORRO NO PUEDEN USAR ESE MARGEN (11-oct-2026). El HALL
       estira el tanque ×1,9 encima del Tamaño (`esc`), así que a Tamaño 2 pide
       3,8 veces los retardos del artículo, y con 2,2 la línea más larga se
       quedaba corta a partir de Tamaño 1,16: `RvLinea` envuelve con una
       máscara, leer más atrás de lo que mide es leer MÁS CERCA, y la vuelta
       del lazo salía más corta de lo que la Caída suponía. La cola se acortaba
       justo al pedir una sala más grande. TD cubre el HALL a tope y la
       excursión de la modulación del primer paso-todo. */
    const TD = 2 * 1.9 + 0.1;
    const ln = n => new RvLinea(Math.ceil(n));
    // pre-delay, hasta 200 ms
    this.pre = ln(0.25 * this.sr);
    /* DATTORRO. Cuatro difusores de entrada y las dos mitades del ocho. Los
       difusores NO se escalan con el tamaño —son el grano del aparato, no la
       sala— y los retardos largos sí. */
    this.dIn = [ln(142 * D), ln(107 * D), ln(379 * D), ln(277 * D)];
    this.dAp1 = [ln((672 + 16) * D * TD), ln((908 + 16) * D * TD)];
    this.dDl1 = [ln(4453 * D * TD), ln(4217 * D * TD)];
    this.dAp2 = [ln(1800 * D * TD), ln(2656 * D * TD)];
    this.dDl2 = [ln(3720 * D * TD), ln(3163 * D * TD)];
    this.dLp = [0, 0]; this.dBw = 0; this.dFase = 0;
    /* GARDNER. Tres topologías distintas, no la misma con otro tamaño: la sala
       pequeña lleva un anidado doble y un paso-todo; la grande, dos paso-todos
       en cascada, un anidado simple y un anidado doble con más retardo entre
       ellos. Cuanto más grande la sala, más secciones. */
    this.g = [];
    const GS = [
      // sala pequeña — retardos en ms
      /* El peso de la toma de salida de la sala pequeña es 0,1 y NO cero: con
         cero, y como sus otros dos pesos son iguales, los dos lados salían bit
         a bit idénticos —medido, diferencia media 0,0—, o sea que la sala
         pequeña era MONO y no se veía por ninguna parte. */
      { pre: 24, nid: [35, 22, 8.3], gid: [0.3, 0.4, 0.6], ap: [30], gap: [0.4], sal: 66, lp: 4200, lpIn: 6000, w: [0.5, 0.5, 0.1] },
      // sala media
      { pre: 15, nid: [35, 8.3, 22], gid: [0.3, 0.7, 0.5], ap: [9.8, 39], gap: [0.6, 0.3], sal: 108, lp: 2500, lpIn: 6000, w: [0.5, 0.5, 0.5] },
      // sala grande
      { pre: 12, nid: [120, 76, 30], gid: [0.5, 0.25, 0.25], ap: [8, 62], gap: [0.3, 0.25], sal: 87, lp: 2600, lpIn: 4000, w: [0.34, 0.14, 1.5] }
    ];
    this.GS = GS;
    for (const q of GS) {
      this.g.push({
        pre: ln(q.pre * M * T),
        n0: ln(q.nid[0] * M * T), n1: ln(q.nid[1] * M * T), n2: ln(q.nid[2] * M * T),
        ap: q.ap.map(v => ln(v * M * T)),
        sal: ln(q.sal * M * T), lp: 0, lpIn: 0
      });
    }
    /* FDN. Ocho longitudes PRIMAS ENTRE SÍ. Que sean primas es lo que impide
       que los ecos de dos líneas coincidan y se sumen en un eco audible: con
       longitudes con divisor común, una red de ocho líneas suena a ocho ecos. */
    this.fPrim = [1153, 1523, 1759, 2029, 2311, 2621, 2927, 3209];
    this.f = this.fPrim.map(v => ln(v * (this.sr / 44100) * T * 1.6));
    this.fLp = new Float32Array(8);
    this.fFase = 0;
    this.fz = new Float32Array(8);
    this.fDif = [ln(142 * D), ln(107 * D), ln(379 * D), ln(277 * D)];
    // bloqueador de continua a la salida, un polo a 5 Hz
    this.dcX = [0, 0]; this.dcY = [0, 0];
    this.oL = 0; this.oR = 0;
  }
  limpiar() {
    this.pre.cero();
    for (const a of [this.dIn, this.dAp1, this.dDl1, this.dAp2, this.dDl2, this.f, this.fDif])
      for (const l of a) l.cero();
    for (const r of this.g) { r.pre.cero(); r.n0.cero(); r.n1.cero(); r.n2.cero(); r.sal.cero(); r.ap.forEach(l => l.cero()); r.lp = 0; r.lpIn = 0; }
    this.dLp = [0, 0]; this.dBw = 0; this.fLp.fill(0); this.fz.fill(0);
    this.dcX = [0, 0]; this.dcY = [0, 0];
  }

  /* ------------------------------------------------------------------ audio */
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const L = out[0], R = out[1] || out[0], n = L.length;
    /* Con la fuente callada, Web Audio puede entregar la entrada VACÍA. Un
       filtro puede rendirse ahí; una reverb no: la cola tiene que seguir
       saliendo después de que el sonido pare, que es para lo que existe. Así
       que se sigue procesando con ceros. */
    if (!this.cero || this.cero.length !== n) this.cero = new Float32Array(n);
    const iL = (inp && inp[0]) ? inp[0] : this.cero;
    const iR = (inp && inp[1]) ? inp[1] : iL;

    const p = this.p, sr = this.sr;
    const alg = Math.max(0, Math.min(5, Math.round(p.alg)));
    const sz = Math.max(0.25, Math.min(2, p.size));
    /* LA CAÍDA VA EN SEGUNDOS, y eso obliga a lo que viene debajo. Medido con
       la realimentación como mando abstracto de 0 a 1, los seis daban RT60 de
       2,35 a 5,91 segundos con el mando en el mismo sitio: un lazo de Dattorro
       dura medio segundo y una línea de la FDN, cuarenta milisegundos, así que
       la misma ganancia significa caídas completamente distintas. Un mando que
       significa una cosa en un algoritmo y otra en el de al lado es lo mismo
       que los quince decibelios entre los motores de Modulor.
       Así que el mando dice SEGUNDOS y cada algoritmo saca su ganancia de su
       propio tiempo de vuelta: mil veces menos energía —60 dB— en lo pedido. */
    const rt = Math.max(0.2, Math.min(12, p.decay));
    const ganLazo = (tLazo, veces) => Math.pow(10, -3 * tLazo / (rt * Math.max(1, veces)));
    const mix = Math.max(0, Math.min(1, p.mix));
    const dif = Math.max(0, Math.min(RV_DIF_MAX, p.diff));
    /* AMORTIGUACIÓN en frecuencia, no en «cantidad». El mando dice cuánto se
       come la sala los agudos en cada rebote, y eso es un corte: al cubo,
       porque el oído oye el corte en octavas y no en hercios. */
    const uno = a => 1 - Math.exp(-2 * Math.PI * Math.max(20, a) / sr);
    const fcDamp = 400 + Math.pow(1 - Math.max(0, Math.min(1, p.damp)), 3) * 17000;
    /* Y LA AMORTIGUACIÓN, igual. Un polo puesto una vez por vuelta oscurece
       tanto más cuanto más corta sea la vuelta: medido, con el mando en el
       mismo sitio el centroide de la cola era 1267 Hz en la placa y 633 en la
       FDN, una octava de diferencia por culpa de la topología y no del mando.
       Lo que se iguala es lo que la cola pierde EN UN SEGUNDO, no lo que pierde
       en una vuelta: se busca el corte que, repetido `v` veces, atenúa a 4 kHz
       lo mismo que el corte del mando repetido dos veces, que son las vueltas
       que da la placa. Un primer intento multiplicó los polos entre sí —así no
       se cascadean dos filtros de un polo— y dejó la FDN en un centroide de
       132 Hz, o sea muda de medios para arriba. */
    const F0 = 4000;
    const corteA = (fc, v2) => {
      /* El exponente se ACOTA, y la razón es física. Igualar del todo lo que se
         pierde por segundo es lo que NO hay que hacer: en una sala real la
         absorción ocurre en cada reflexión, y una nave grande rebota menos
         veces por segundo que una habitación — por eso su cola se mantiene
         clara más tiempo, y eso es justo lo que la hace sonar a nave. Sin
         acotar, el HALL salía a un corte de ocho hercios con el mando a tope
         —o sea mudo— y la FDN a un centroide de 132. Lo que se corrige es el
         disparate, no la diferencia. */
      const e = Math.max(0.35, Math.min(2.5, 2 / Math.max(0.2, v2)));
      const r = Math.pow(1 + Math.pow(F0 / Math.max(20, fc), 2), e) - 1;
      return r <= 1e-9 ? sr * 0.49 : Math.max(120, Math.min(sr * 0.49, F0 / Math.sqrt(r)));
    };
    const dampPara = v2 => Math.min(1, uno(corteA(fcDamp, v2)));
    const cBw = Math.min(1, uno(400 + Math.pow(Math.max(0, Math.min(1, p.bw)), 3) * 19000));
    const preD = Math.max(0, Math.min(0.25, p.pre)) * sr;
    const seco = 1 - mix, moj = mix;

    /* --------------------------------------------------- DATTORRO: PLACA y HALL */
    if (alg === 0 || alg === 1) {
      const D = this.kD;
      /* El HALL es el MISMO tanque con otras proporciones: los retardos largos
         se estiran y los difusores de entrada no. Estirar el grano además del
         tamaño convierte una nave en una placa lenta, que no es lo que se
         busca; lo que separa una nave de una placa es que sus ecos tempranos
         están más separados, no que su difusión sea más gruesa. */
      const esc = sz * (alg === 1 ? 1.9 : 1);
      /* Los retardos, en los mismos cuatro pares de cada instancia: eran
         cuatro arrays nuevos por bloque (14-dic-2026). */
      const R4 = this.dDat || (this.dDat = [new Float64Array(2), new Float64Array(2), new Float64Array(2), new Float64Array(2)]);
      const d1 = R4[0], dM = R4[1], d2 = R4[2], dS = R4[3];
      d1[0] = 672 * D * esc; d1[1] = 908 * D * esc;
      dM[0] = 4453 * D * esc; dM[1] = 4217 * D * esc;
      d2[0] = 1800 * D * esc; d2[1] = 2656 * D * esc;
      dS[0] = 3720 * D * esc; dS[1] = 3163 * D * esc;
      /* La difusión de entrada del artículo son 0,75 y 0,625; el mando la
         escala desde ahí, así que a 0,7 —el valor de fábrica— sale el aparato
         tal como está publicado. */
      /* Acotados AL USARLOS, igual que los de Gardner: el invariante es
         |g| < 1 y se defiende donde se rompe, no sólo donde se origina. */
      const gi1 = Math.min(RV_AP_MAX, 0.75 * dif / 0.7), gi2 = Math.min(RV_AP_MAX, 0.625 * dif / 0.7);
      /* Y la del tanque NO puede ser fija: Dattorro avisa de que con caídas
         largas la primera difusión del tanque tiene que bajar, o el lazo deja
         de ser estable. Se acota como dice el artículo. */
      const gd1 = Math.max(0.25, Math.min(0.5, 0.7 - Math.min(1, rt / 8) * 0.25));
      const gd2 = 0.5;
      /* El lazo en ocho pasa por los cuatro retardos largos y la ganancia está
         puesta en cuatro sitios, así que la vuelta entera vale fb⁴. El 1,35 es
         corrección medida: los paso-todos del tanque alargan el recorrido por
         encima de lo que suman los retardos. */
      const tLazo = (dM[0] + dS[0] + dM[1] + dS[1]) / sr * RV_LAZO[alg];
      const fb = Math.min(0.9995, ganLazo(tLazo, 4));
      const cDamp = dampPara(1 / tLazo);
      const gOut = RV_NIVEL[alg];
      const exc = 16 * D * esc * Math.max(0, Math.min(1, p.mod));
      const wL = 2 * Math.PI * 0.97 / sr, wR = 2 * Math.PI * 1.13 / sr;
      const De = this.dDe || (this.dDe = [0, 0]); De[0] = D; De[1] = esc;
      const tap = this.dTap || (this.dTap = (ln, k) => ln.lee(Math.max(1, Math.round(k * this.dDe[0] * this.dDe[1]))));
      for (let i = 0; i < n; i++) {
        const x = (iL[i] + iR[i]) * 0.5;
        this.pre.escribe(x);
        let c = this.pre.lee(Math.max(1, Math.round(preD)));
        this.dBw += (c - this.dBw) * cBw; c = this.dBw;          // ancho de banda
        c = rvAp(this.dIn[0], Math.round(142 * D), gi1, c);
        c = rvAp(this.dIn[1], Math.round(107 * D), gi1, c);
        c = rvAp(this.dIn[2], Math.round(379 * D), gi2, c);
        c = rvAp(this.dIn[3], Math.round(277 * D), gi2, c);
        this.dFase += 1;
        const eL = Math.sin(this.dFase * wL) * exc, eR = Math.sin(this.dFase * wR) * exc;
        // mitad A
        let a = c + this.dDl2[1].lee(Math.round(dS[1])) * fb;
        a = rvApF(this.dAp1[0], Math.max(2, d1[0] + eL), -gd1, a);
        this.dDl1[0].escribe(a);
        let za = this.dDl1[0].lee(Math.round(dM[0]));
        this.dLp[0] += (za - this.dLp[0]) * cDamp; za = this.dLp[0] * fb;
        za = rvAp(this.dAp2[0], Math.round(d2[0]), gd2, za);
        this.dDl2[0].escribe(za);
        // mitad B
        let b = c + this.dDl2[0].lee(Math.round(dS[0])) * fb;
        b = rvApF(this.dAp1[1], Math.max(2, d1[1] + eR), -gd1, b);
        this.dDl1[1].escribe(b);
        let zb = this.dDl1[1].lee(Math.round(dM[1]));
        this.dLp[1] += (zb - this.dLp[1]) * cDamp; zb = this.dLp[1] * fb;
        zb = rvAp(this.dAp2[1], Math.round(d2[1]), gd2, zb);
        this.dDl2[1].escribe(zb);
        /* LAS SIETE TOMAS de la tabla 2 del artículo, cruzadas: la izquierda
           lee sobre todo la mitad B y la derecha sobre todo la A. Eso —y no un
           ensanchador detrás— es lo que hace que una entrada mono salga en
           estéreo, y es la razón de que el tanque tenga forma de ocho. */
        const yl = 0.6 * (tap(this.dDl1[1], 266) + tap(this.dDl1[1], 2974)
          - tap(this.dAp2[1], 1913) + tap(this.dDl2[1], 1996)
          - tap(this.dDl1[0], 1990) - tap(this.dAp2[0], 187) - tap(this.dDl2[0], 1066));
        const yr = 0.6 * (tap(this.dDl1[0], 353) + tap(this.dDl1[0], 3627)
          - tap(this.dAp2[0], 1228) + tap(this.dDl2[0], 2673)
          - tap(this.dDl1[1], 2111) - tap(this.dAp2[1], 335) - tap(this.dDl2[1], 121));
        L[i] = iL[i] * seco + this.dc(0, yl * gOut) * moj;
        R[i] = iR[i] * seco + this.dc(1, yr * gOut) * moj;
      }
    }
    /* ------------------------------------------------- GARDNER: las tres salas */
    else if (alg >= 2 && alg <= 4) {
      const M = this.kM, q = this.GS[alg - 2], r = this.g[alg - 2];
      const dP = Math.max(1, Math.round(q.pre * M * sz));
      const d0 = Math.max(2, Math.round(q.nid[0] * M * sz));
      const d1 = Math.max(2, Math.round(q.nid[1] * M * sz));
      const d2 = Math.max(2, Math.round(q.nid[2] * M * sz));
      const dA = (this.gDA || (this.gDA = []))[alg] || (this.gDA[alg] = new Float64Array(q.ap.length));   // uno por sala, no por bloque
      let sA = 0;
      for (let k = 0; k < dA.length; k++) { dA[k] = Math.max(2, Math.round(q.ap[k] * M * sz)); sA += dA[k]; }
      const dS = Math.max(2, Math.round(q.sal * M * sz));
      /* El paso bajo del lazo es lo que le da a cada sala su color, y el
         artículo le pone uno distinto a cada una —4,2 kHz la pequeña, 2,5 la
         media, 2,6 la grande—. El mando no lo sustituye: lo DESPLAZA en
         octavas, y en su valor de fábrica (0,35) cae exactamente donde lo dejó
         Gardner. Así el mando sirve y la sala sigue siendo la suya. */
      const fcR = q.lp * Math.pow(4, 0.35 - Math.max(0, Math.min(1, p.damp)));
      /* El recorrido de la vuelta son TODOS los retardos que hay dentro del
         lazo, incluidos los dos de dentro del anidado: contar sólo el de fuera
         dejaba la estimación tan corta que la corrección medida subía a 2,66 en
         la sala grande, que ya no es una corrección sino tapar un error. */
      const tLazo = (dP + d0 + d1 + d2 + sA + dS) / sr * RV_LAZO[alg];
      const fb = Math.min(0.9995, ganLazo(tLazo, 1));
      const cR = Math.min(1, uno(corteA(fcR, 1 / tLazo)));
      /* Y un paso bajo A LA ENTRADA, que el diseño también lleva —6 kHz en las
         dos salas pequeñas, 4 en la grande—. No es un adorno: sin él el mando
         de Amortiguación casi no se oía en la SALA G, porque su lazo dura
         setecientos milisegundos y en los dos segundos de cola apenas da tres
         vueltas, así que el filtro del lazo no llega a teñir nada — medido, el
         centroide se quedaba en 2432 Hz con el mando a cero y a tope. */
      const cEnt = Math.min(1, uno(q.lpIn * Math.pow(4, 0.35 - Math.max(0, Math.min(1, p.damp)))));
      const gOut = RV_NIVEL[alg];
      /* La difusión escala los paso-todos del artículo desde su valor
         publicado, igual que en Dattorro: a 0,7 sale la sala tal cual. */
      const kg = dif / 0.7;
      const g0 = Math.min(0.85, q.gid[0] * kg), g1 = Math.min(0.85, q.gid[1] * kg), g2 = Math.min(0.85, q.gid[2] * kg);
      const gA = (this.gGA || (this.gGA = []))[alg] || (this.gGA[alg] = new Float64Array(q.gap.length));
      for (let k = 0; k < gA.length; k++) gA[k] = Math.min(0.85, q.gap[k] * kg);
      const refl = Math.max(0, Math.min(1, p.refl));
      const w0 = q.w[0] * refl * 2, w1 = q.w[1] * refl * 2, w2 = q.w[2] * (1 - refl * 0.5);
      for (let i = 0; i < n; i++) {
        const x = (iL[i] + iR[i]) * 0.5;
        this.pre.escribe(x);
        const xp = this.pre.lee(Math.max(1, Math.round(preD)));
        r.lpIn += (xp - r.lpIn) * cEnt;
        const u = r.lpIn + r.lp * fb;
        r.pre.escribe(u);
        const a0 = r.pre.lee(dP);
        /* PASO-TODO ANIDADO: un paso-todo cuyo retardo lleva dentro OTRO
           paso-todo. Es la pieza de Gardner y la razón de que sus salas se
           llenen de ecos deprisa sin el tintineo de una cadena de paso-todos
           en serie: la recursión de fuera vuelve a pasar por la de dentro en
           cada vuelta, así que los ecos se multiplican en vez de sumarse.
           Se escribe aquí desplegado, y no con una función que reciba otra,
           porque esto corre una vez por muestra y por canal. */
        const z0 = r.n0.lee(d0);
        const v0 = a0 + g0 * z0;
        let dentro = rvAp(r.n1, d1, g1, v0);
        dentro = rvAp(r.n2, d2, g2, dentro);
        r.n0.escribe(dentro);
        const A = z0 - g0 * v0;
        let B = A;
        for (let k = 0; k < dA.length; k++) B = rvAp(r.ap[k], dA[k], gA[k], B);
        r.sal.escribe(B);
        const C = r.sal.lee(dS);
        r.lp += (C - r.lp) * cR;
        /* Las salas de Gardner son MONO: un lazo, un filtro, unas tomas. El
           estéreo se saca leyendo la línea de salida en dos sitios distintos y
           repartiendo los pesos al revés en cada lado — es decorrelación, no
           un ensanchador, y va dicho en la guía como añadido nuestro. */
        const C2 = r.sal.lee(Math.max(2, Math.round(dS * 0.63)));
        L[i] = iL[i] * seco + this.dc(0, (w0 * A + w1 * B + w2 * C) * gOut) * moj;
        R[i] = iR[i] * seco + this.dc(1, (w1 * A + w0 * B + w2 * C2) * gOut) * moj;
      }
    }
    /* ------------------------------------------------------------ FDN de ocho */
    else {
      const D = this.kD;
      const esc = this.sr / 44100 * sz;
      /* AQUÍ HUBO UN MANDO DE DENSIDAD, que separaba más o menos las ocho
         longitudes entre sí, con el argumento de que juntas sus ecos coinciden
         y la cola aletea. Se quitó porque NO ERA VERDAD: medida la
         autocorrelación de la cola en el retardo medio —que es exactamente
         «cuánto se parece a sí misma desplazada», o sea el aleteo— daba 0,237
         con las ocho juntas y 0,190 con las ocho separadas. Un 20 %, que no se
         oye. Un mando que no hace nada no se enseña, así que en su sitio va la
         modulación, que sí hace algo y encima le hace falta.
         El reparto se queda en el máximo, que es el que suena. */
      const sp = 1;
      const base = this.fPrim[0];
      const dl = this.fPrim.map(v => Math.max(4, Math.round((base + (v - base) * sp) * esc)));
      let med = 0; for (const v2 of dl) med += v2; med /= 8;
      const tLazo = med / sr * RV_LAZO[alg];
      const fb = Math.min(0.9995, ganLazo(tLazo, 1));
      const cDamp = dampPara(1 / tLazo);
      const gOut = RV_NIVEL[alg];
      const gi = Math.min(RV_AP_MAX, 0.75 * dif / 0.7);
      const H = 0.35355339;                 // 1/raíz(8): la matriz es ortogonal
      /* MODULACIÓN de las ocho líneas. Una FDN con los retardos quietos se
         asienta en sus propias resonancias y suena metálica; moviéndolos un
         poco, esas resonancias no se quedan en ningún sitio. Es lo mismo que
         hacen los dos paso-todos modulados del tanque de Dattorro, y se mide
         igual: comparando el espectro fino de dos trozos separados de la misma
         cola. Ocho velocidades distintas y ninguna múltiplo de otra, o las ocho
         líneas ondularían a la vez y sería un vibrato. */
      const excF = 12 * (sr / 44100) * Math.max(0, Math.min(1, p.mod));
      const VF = [0.093, 0.117, 0.131, 0.149, 0.167, 0.181, 0.199, 0.211];
      const v = this.fz;
      for (let i = 0; i < n; i++) {
        const x = (iL[i] + iR[i]) * 0.5;
        this.pre.escribe(x);
        let c = this.pre.lee(Math.max(1, Math.round(preD)));
        /* Una FDN a pelo tiene pocos ecos al principio: la densidad de la cola
           crece sola, pero el ATAQUE son ocho golpes. El difusor de entrada
           —los mismos cuatro paso-todos— los reparte. */
        c = rvAp(this.fDif[0], Math.round(142 * D), gi, c);
        c = rvAp(this.fDif[1], Math.round(107 * D), gi, c);
        c = rvAp(this.fDif[2], Math.round(379 * D), gi, c);
        c = rvAp(this.fDif[3], Math.round(277 * D), gi, c);
        this.fFase += 1;
        for (let k = 0; k < 8; k++) {
          const s = excF > 0.01
            ? this.f[k].leeF(dl[k] + Math.sin(this.fFase * 2 * Math.PI * VF[k] / sr) * excF)
            : this.f[k].lee(dl[k]);
          this.fLp[k] += (s - this.fLp[k]) * cDamp;
          v[k] = this.fLp[k] * fb;
        }
        /* MATRIZ DE HADAMARD por mariposas: tres etapas de sumas y restas en
           vez de sesenta y cuatro multiplicaciones. Mezcla cada línea con
           todas las demás en cada vuelta, que es lo que convierte ocho ecos en
           una cola, y al ser ortogonal no añade ni quita energía — la caída la
           manda la realimentación y nada más. */
        for (let paso = 1; paso < 8; paso <<= 1)
          for (let k = 0; k < 8; k++)
            if (!(k & paso)) { const a = v[k], b = v[k | paso]; v[k] = a + b; v[k | paso] = a - b; }
        for (let k = 0; k < 8; k++) this.f[k].escribe(c + v[k] * H);
        const yl = (this.fLp[0] - this.fLp[1] + this.fLp[2] - this.fLp[3]) * 0.5 * gOut;
        const yr = (this.fLp[4] - this.fLp[5] + this.fLp[6] - this.fLp[7]) * 0.5 * gOut;
        L[i] = iL[i] * seco + this.dc(0, yl) * moj;
        R[i] = iR[i] * seco + this.dc(1, yr) * moj;
      }
    }
    this.vigilar(L, R);
    return true;
  }

  /* Bloqueador de continua, un polo a 5 Hz. Todo lo que realimenta puede
     acumularla, y una continua no se oye pero se come el margen del limitador
     del máster — la misma lección que dejaron los osciladores de Modulor. */
  dc(c, x) {
    const y = x - this.dcX[c] + 0.9993 * this.dcY[c];
    this.dcX[c] = x; this.dcY[c] = y;
    return y;
  }
  /* Red de seguridad. El estado de una reverb es TODO memoria realimentada, así
     que un solo NaN no ensucia una muestra: se queda a vivir y la pista no
     vuelve a sonar. Se mira una vez por bloque —no por muestra— y se vacía
     todo, que convierte un fallo permanente en un chasquido. */
  vigilar(L, R) {
    if (Number.isFinite(L[L.length - 1]) && Number.isFinite(R[R.length - 1])
      && Number.isFinite(this.dcY[0]) && Number.isFinite(this.dcY[1])) return;
    this.limpiar(); L.fill(0); R.fill(0);
  }

}
registerProcessor('riiiverb-proc', RiiiverbProcessor);

