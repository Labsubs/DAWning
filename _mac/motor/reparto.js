/* ============================================================================
   DAWning para Mac · el reparto del grafo entre hilos (fase 4, 1-dic-2026)

   Vive en el hilo 0 (el que despierta Core Audio, hilo.js) y recibe TODAS las
   órdenes de la página. Decide en qué hilo nace cada nodo y le manda a cada
   hilo lo suyo:

   - La UNIDAD es una pista: los nodos que la página crea mientras monta una
     pista (Engine.wireTrack) llegan con `p` (su id) y van juntos, al mismo
     hilo. Los que nacen fuera (las voces, los clips, el retardo de la PDC, el
     bus de un retorno) van con lo primero a lo que se conectan en su mismo
     lote; si no se conectan a nada, a la unidad 0 (el máster, hilo 0).
   - Las pistas se reparten por COSTE al reconstruir (`{o:'reparto'}`, de
     Engine.rebuild): la más cara primero al hilo menos cargado, con el coste
     medido de cada pista (`costes`, lo que tarda su unidad sin esperas) o,
     la primera vez, una estimación por sus nodos. El hilo 0 empieza con lo
     del máster encima.
   - Una conexión entre hilos pasa por una RANURA (grafo.js): el hilo del
     nodo de origen la llena al procesarlo y el otro la lee con un nodo
     `remoto`, uno por ranura y hilo. Las demás órdenes van al hilo del nodo;
     los búferes, los WebAssembly y los puertos, a todos.
   - Cada hilo procesa sus unidades por NIVELES: una unidad va después de
     todas aquellas de las que recibe. Así ningún hilo espera a otro que le
     espera a él. Un ciclo entre unidades de hilos distintos se corta leyendo
     el bloque anterior (y se avisa: no suena igual que en un hilo).
   - Lo que la página manda una vez por contexto al ÁMBITO del worklet (el
     lector del disco, las muestras de Romplakt, la ROM de SPSDrums, las
     tablas de Modulor, la librería de Pd: `alAmbito` en la página, `amb`
     aquí) va al nodo y, en cada uno de los demás hilos, a un RECEPTOR del
     mismo procesador: un nodo que no se conecta ni se procesa, y que sólo
     está para que su `port.onmessage` lo deje en el ámbito de ese hilo.

   Las sumas no cambian: cada nodo mezcla sus entradas en el orden en que se
   conectaron, en el hilo que sea. Medido en el banco (banco/multinucleo.js):
   igual bit a bit que el motor en un hilo.
   ========================================================================== */
'use strict';
const PESO_WORKLET = 0.05, PESO_NODO = 0.002;   // ms por bloque, para estimar una pista que no se ha medido
const PESO_PLUGIN_US = 1;                        // (20-dic-2026) un plugin, µs por muestra (0,13 ms a 128): lo que trabaja en su ayudante cuenta (grafo.js, recogerPlugins)
/* Lo que cuesta empezar a usar un hilo más, en ms: 0,1 ms, salvo con
   bloques cortos, que es el 7,5 % del periodo (fase 6e). Con 0,1 ms y un
   buffer de 32, las pistas cuestan menos que el castigo y se amontonaban en
   tres hilos (tangerine: el hilo 0 al 26 % del periodo y el bloque al 31 %);
   con 0,03 ms, al 21 %. Con 64, 0,1 ms es lo mejor medido (con 0,03, más
   hilos y más esperas: 22 % en vez de 20 %). DAWNING_CASTIGO lo fija, para
   medir. */
const ENV_CASTIGO = +(typeof process !== 'undefined' && process.env && process.env.DAWNING_CASTIGO) || 0;
function castigo(B, sr) { return ENV_CASTIGO || Math.min(0.1, 0.075 * B / (sr || 48000) * 1000); }
/* (fase 6, 5-dic-2026) ESPARCIR: con el adelanto, un hilo que va por delante
   no hace esperar a nadie, y un hilo al paso arrastra al paso TODO lo que
   lleva: en la plantilla de club, la pista seleccionada iba con otras siete
   en un hilo, todas calculadas en la cadena del hilo 0 (cola 340). Sin
   castigo, cada pista va a un hilo vacío mientras los haya. De fábrica (con
   girar, grafo.js: colas 341–343); DAWNING_ESPARCIR=0, como antes. */
const ESPARCIR = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_ESPARCIR === '0');
/* (fase 6, 6-dic-2026) EL RELOJ DE CADA UNIDAD. Hasta aquí, un hilo con una
   sola unidad en directo (la pista seleccionada, una armada, o lo que cuelga
   de ellas) iba entero al paso, y lo que recibía de él también, hilo a hilo:
   a 96 kHz con 64 de buffer, Lord Labsubs tenía los siete hilos al paso con
   una sola pista seleccionada (registro del 6-dic, 10:02) y el proyecto ya no
   aguantaba. Ahora va por unidades: al paso sólo las unidades en directo y
   lo que cuelga de ellas, y las demás del mismo hilo siguen por delante
   (obrero.js lleva un reloj por unidad, `U.j` en grafo.js). Para eso, con el
   adelanto, una conexión entre dos unidades del MISMO hilo también pasa por
   una ranura: cada una lee el bloque que le toca de la otra, aunque vayan
   por bloques distintos. DAWNING_RELOJ_UNIDAD=0, como antes (para medir). */
const RELOJ_UNIDAD = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_RELOJ_UNIDAD === '0');
/* (18-dic-2026) LO QUE TOCAS, UN POCO POR DELANTE. Con búferes muy pequeños
   (96 kHz/32: 0,33 ms), una pista que se toca y lo que cuelga de ella (una
   batería y sus Drum Aux) no llegaban al paso: es una cadena, unidad tras
   unidad en hilos distintos, dentro de un solo periodo (peakproject: el hilo
   0 esperaba del 40 al 57 % de cada bloque y 1.700 de cada 6.000 llegaban
   tarde). Ahora esas unidades van `LV` bloques por delante del que suena:
   los que caben en VIVO_MS (0,7 ms de fábrica): 2 a 96 kHz/32, 1 a 96 kHz/64
   y a 48 kHz/32, ninguno con bloques de 64 a 48 kHz o más grandes (como
   antes). Lo que tocas suena LV bloques más tarde (el MIDI del motor se
   corre lo mismo, hilo.js, para que el golpe no baile). Lo que lee la
   entrada del aparato y lo que cuelga del hilo 0 sigue al paso: no puede
   ir por delante de lo que aún no ha llegado. Decidido por Lord Labsubs
   (tarjeta, «Sí, 2 bloques por delante»). DAWNING_VIVO_MS=0, como antes. */
const VIVO_MS = (() => { const v = typeof process !== 'undefined' && process.env ? process.env.DAWNING_VIVO_MS : undefined; return v != null && v !== '' ? Math.max(0, +v || 0) : 0.7; })();
/* (6-dic-2026) LO QUE CUESTA UNA PISTA, CON MEMORIA. `costes` es una media
   de unos 50 bloques (grafo.js): al reconstruir con el transporte parado
   (insertar un plugin, casi siempre), las pistas dormidas costaban casi nada
   y el reparto salía como si no sonara nada. En el registro del 6-dic, a 96
   kHz, un hilo con cuatro veces lo de otro. Ahora el reparto usa lo más que
   ha costado cada pista hace poco (`picos`: sube enseguida y baja a la mitad
   cada VIDA_PICO s), muestreado cada 64 bloques (muestrear(), desde hilo.js,
   fuera de la llamada). DAWNING_PICO=0, la media de siempre (para medir). */
const EXPORTAR_ESPARCIR = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_EXPORTAR_ESPARCIR === '0');
const PICO = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_PICO === '0'), VIDA_PICO = 30;

/* (26-dic-2026) LOS RETORNOS Y GRUPOS, EN MÁS DE UN HILO, Y EL HILO 1, TAMBIÉN
   PARA PISTAS. Todos los retornos y grupos iban al hilo 1 aunque no cupieran,
   y las pistas, sólo del 2 en adelante aunque el 1 estuviera casi parado:
   con ocho cadenas de plugins y ocho hilos quedaban seis para las cadenas, y
   dos hilos llevaban dos (su registro a 96 kHz/64: los 390 bloques de plugin
   perdidos, todos de uno de esos dos). Ahora los buses abren otro hilo cuando
   el suyo pasa de BUS_LLENO del periodo (hasta un tercio de los hilos), y las
   pistas sin plugins pueden ir con ellos si están holgados. Las que llevan
   plugins, no: un bus se queda al paso en cuanto se toca una pista que manda
   en él, y un hilo con algo al paso no les da más plazo (PluginNodo,
   `conPaso`). DAWNING_BUSES=0, como antes. */
const REPARTIR_BUSES = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_BUSES === '0'), BUS_LLENO = typeof process !== 'undefined' && process.env && +process.env.DAWNING_BUS_LLENO || 0.35;
/* (26-dic-2026) EL MÁSTER, POR DELANTE. La cadena de efectos del máster se
   calculaba en el hilo 0, dentro de la llamada del aparato y con el tiempo de
   un solo búfer. Ahora la página le pone pista propia (`#maestro`:
   `masterIn`, sus dispositivos y el metrónomo) y va en el hilo de los buses,
   por delante como ellos; en el hilo 0 quedan el paneo, el fader y los
   medidores del máster, que así responden igual que antes. Al tocar una pista
   en directo pasa al paso, como todo lo que cuelga de ella.
   DAWNING_MAESTRO=0, como antes. */
const MAESTRO = '#maestro', SALIDA = '#salida';     // `#salida`: lo de detrás, siempre en la unidad 0
const MAESTRO_ANTES = !(typeof process !== 'undefined' && process.env && process.env.DAWNING_MAESTRO === '0');

class Reparto {
  /* o: { N (hilos), B, sr, aHilo(h, m), costes (Float64Array compartido), nuevaRanura(B, R), log, adelanto (bloques, 6f) } */
  constructor(o) {
    /* (13-dic-2026) AL EXPORTAR, SIN CASTIGO. Fuera de tiempo real no hay
       periodo que cumplir sino lo más deprisa posible, y despertar un hilo no
       cuesta nada que importe: con el castigo, las siete pistas de tangerine
       (con lo medido guardado en el proyecto, todas ligeras) iban a tres de
       los ocho hilos. Sin él, una por hilo: 53 s de canción en 7,3 s en vez
       de 12,2 (banco/multinucleo.js, igual bit a bit). DAWNING_EXPORTAR_ESPARCIR=0,
       como antes. */
    this.N = o.N; this.B = o.B; this.sr = o.sr || 48000; this.CASTIGO = o.fuera && !ENV_CASTIGO && EXPORTAR_ESPARCIR ? 0 : castigo(o.B, o.sr); this.aHilo = o.aHilo;
    /* (6f) Con el adelanto (L bloques), las pistas van por delante en los
       hilos de trabajo y el hilo 0 lleva el máster (lo que no es de ninguna
       pista): ninguna pista se coloca en él. Desde el paso 2, los retornos y
       los grupos (colectores()) van solos al hilo 1. Las ranuras, con un anillo de
       L + 3 huecos. */
    this.L = this.N > 1 ? (o.adelanto | 0) : 0; this.R = this.L ? this.L + 3 : 2;
    /* (18-dic-2026) ver VIVO_MS: cuántos bloques por delante va lo que tocas */
    this.LV = this.L && !o.fuera ? Math.min(this.L, Math.floor(VIVO_MS * (o.sr || 48000) / 1000 / o.B + 1e-9)) : 0;
    this.uVivas = new Set(); this.avisoDA = false; this.costes = o.costes; this.nuevaRanura = o.nuevaRanura; this.log = o.log || (() => { });
    this.nodos = new Map([[0, { h: 0, u: 0 }]]);       // id → { h, u }
    this.unidades = new Map([[0, { h: 0, p: null, n: 1 }]]);
    this.pistaU = new Map();                           // pista → unidad de ahora
    this.costePista = new Map();                       // pista → ms medidos
    this.picos = new Map(); this.edadP = new Map();    // (6-dic) pista → lo más que ha costado hace poco (ms); y cuántas muestras lleva su unidad
    /* (6y) LO MEDIDO OTRA VEZ, GUARDADO CON EL PROYECTO: lo más que costó cada
       pista (µs por muestra; los `picos` de la vez anterior, ver paraPagina())
       llega con el reparto (`{o:'reparto', costes}`, Engine.rebuild en la
       página) y, al abrir un proyecto, reparte con eso en vez de con la
       estimación por nodos. Lo medido en esta sesión manda sobre lo guardado. */
    this.guardados = new Map(); this.usGuardados = 0; this.dichoP = '';
    /* (20-dic-2026) cómo se mide lo que cuesta una pista: 2, con lo que
       tardan sus plugins (grafo.js, recogerPlugins); 0, sin. Lo guardado con
       el proyecto lleva el suyo (`medida`; no `_v`: lo que empieza por _ no se guarda): si no casa, no vale (una pista con
       un Model 77 medida sin él parecía ligera). */
    this.vCostes = o.vCostes | 0;
    this.sigU = 1; this.sigRanura = 1; this.sigRemoto = -1;
    this.aristas = [];                                 // conexiones entre unidades
    this.ranuras = new Map();                          // 'de:sal' → { idx, sab, h, rem: Map(hilo → { id, usos }) }
    this.raices = new Map();                           // id → cuántas conexiones salen de su unidad
    this.sucio = true; this.avisoCiclo = false;
    this.receptores = new Map();                       // 'hilo:procesador' → id del receptor
    /* (6e) Los hilos con alguna unidad (el 0 siempre): con DAWNING_OCIOSOS=1,
       hilo.js sólo despierta y espera a éstos. Se rehace en fin(). */
    this.activos = new Uint8Array(this.N); this.activos[0] = 1;
    /* (6f, paso 2) LAS PISTAS EN DIRECTO: las que manda la página
       (`{o:'directas', l:[pistas]}`: las armadas, las que escuchan la entrada
       o la seleccionada) no pueden ir por delante: lo que se toca tiene que
       sonar ya. Un hilo con alguna unidad en directo va AL PASO (calcula el
       bloque que suena, como sin adelanto); los demás, por delante. Iba por
       hilos, no por unidades: un hilo tenía un solo reloj (desde el 6-dic,
       por unidades: ver RELOJ_UNIDAD y modos()). Y hacia abajo:
       lo que recibe de un hilo al paso (un grupo, un retorno, una lateral)
       también va al paso, porque no puede leer lo que aún no está; el hilo 0
       (el máster) va siempre al paso, así que lo que recibe de él, también
       (la entrada del aparato, que es del bloque que suena). `directo[h]`,
       lo que hilo.js escribe en `ctl` cuando cambia (`cambioModo`). */
    this.directas = new Set(); this.sucioModo = false; this.cambioModo = false; this.cambiosModo = 0;
    this.adelantadas = []; this.claveAdel = ''; this.cambioAdel = false;
    this.directo = new Uint8Array(this.N); this.directo[0] = 1;
    /* (6-dic-2026) Las unidades al paso de cada hilo (`{o:'alpaso', l}`, lo
       que obrero.js mira en cada vuelta), y cuántas son fuera del hilo 0;
       `directo[h]`, ahora, sólo si TODAS las de ese hilo van al paso. */
    this.claveD = new Array(this.N).fill(''); this.uAlPaso = 0; this.mixtos = [];
    /* (6-dic-2026) LA GRACIA: hasta el bloque `graciaHasta` (hilo.js lo pone
       al abrir y al reconstruir), las pistas en directo van por delante como
       las demás. Es cuando sus nodos nacen y hacen sus primeras llamadas, lo
       más caro; al paso, sin margen, eran los cortes del primer segundo y los
       de insertar un plugin en la pista seleccionada. Mientras tanto, lo que
       se toque en ellas suena hasta L bloques tarde. Las unidades que leen la
       entrada del aparato (`uEntrada`; se queda aunque el nodo se suelte)
       van siempre al paso: no se puede leer por delante lo que aún no ha
       entrado. `kB`, el bloque que suena (hilo.js). */
    this.graciaHasta = 0; this.kB = 0; this.uEntrada = new Map();
  }
  /* ------------------------------------------------------------ órdenes -- */
  orden(m) { this.lote(m && m.o === 'lote' ? m.l : [m]); }
  lote(l) {
    this.colocar(l);
    for (const m of l) this.una(m);
  }
  /* Antes de mandar nada: la unidad (y el hilo) de cada nodo nuevo del lote. */
  colocar(l) {
    const nuevos = [], porPista = new Map();
    let reparto = false;
    const maestro = this.L && this.N >= 3 && MAESTRO_ANTES && RELOJ_UNIDAD;
    for (const m of l) {
      if (!m) continue;
      if (m.o === 'nodo' && m.p === MAESTRO && !maestro) m.p = SALIDA;      // sin adelanto, con lo del destino, como siempre
      if (m.o === 'nodo' && m.p === SALIDA) { m.p = null; m.u = 0; }
      if (m.o === 'reparto') { reparto = true; if (m.costes && typeof m.costes === 'object') this.ponerGuardados(m.costes); }
      else if (m.o === 'nodo') { nuevos.push(m); if (m.p != null) { let a = porPista.get(m.p); if (!a) porPista.set(m.p, a = []); a.push(m); } }
    }
    if (reparto) {
      const usadas = new Set(); for (const e of this.aristas) { usadas.add(e.uDe); usadas.add(e.uA); }
      for (const [u, U] of this.unidades) if (u !== 0 && U.n <= 0 && !usadas.has(u)) { this.unidades.delete(u); this.uEntrada.delete(u); this.sucio = true; }
    }
    if (!nuevos.length) return;
    /* Las pistas: en un reparto, todas las del lote otra vez; si no, sólo las
       que no tienen unidad todavía (una pista nueva, o un nodo suelto que
       llega después a una que ya suena se queda en su hilo). */
    const aColocar = [];
    for (const [p, ms] of porPista) {
      const u = this.pistaU.get(p);
      if ((!reparto || p === MAESTRO) && u != null && this.unidades.has(u)) continue;     // el máster no cambia de hilo: su primer nodo no se rehace
      aColocar.push([p, this.estimar(p, ms)]);
    }
    if (aColocar.length) {
      const carga = new Array(this.N).fill(0);
      carga[0] += (this.costes && this.costes[0]) || 0.05;          // el máster (y las órdenes) en el hilo 0
      const fuera = new Set(aColocar.map(x => x[0]));
      for (const [p, u] of this.pistaU) { if (fuera.has(p)) continue; const U = this.unidades.get(u); if (U) carga[U.h] += (PICO && this.picos.get(p)) || this.costePista.get(p) || 0; }
      aColocar.sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
      /* Despertar un hilo cuesta (lo que tarda en ponerse a trabajar y la
         espera del hilo 0 a su ranura): uno vacío cuenta `CASTIGO` ms de más,
         y las pistas ligeras se quedan juntas en vez de ir cada una a un
         hilo. */
      const usado = carga.map((x, i) => i === 0);
      for (const [p, u] of this.pistaU) { if (fuera.has(p)) continue; const U = this.unidades.get(u); if (U) usado[U.h] = true; }
      /* (6f, paso 2) Con el adelanto, lo que recibe de DOS PISTAS O MÁS (un
         retorno, un grupo) va a un hilo SUYO, el 1 (`HC`). Casi todo manda a
         los retornos, así que con cualquier pista en directo un retorno va al
         paso, y en un hilo con pistas arrastraba al paso a todo lo que
         compartía hilo con él: en tangerine, con una pista seleccionada, seis
         de siete pistas al paso (medido, 3-dic-2026). Primero fueron al hilo
         0, que va siempre al paso, y Lord Labsubs oyó chasquidos al insertar
         plugins: el hilo 0 crea sus nodos DENTRO de la llamada de Core Audio,
         y en cada reconstrucción rehacía ahí los retornos (unos 8 ms, con un
         periodo de 1,3 ms a 64). Un hilo de trabajo los crea entre bloques.
         Con menos de tres hilos no hay hilo que reservar: al 0. Se mira en las
         conexiones del lote (al reconstruir están todas); lo que no se ve ahí,
         como siempre. */
      /* (26-dic-2026) Y MÁS DE UNO, SI PESAN: ver REPARTIR_BUSES. */
      const colector = this.L ? this.colectores(l, nuevos) : null, HC = this.N >= 3 ? 1 : 0;
      const nuevo = this.L && this.N >= 3 && REPARTIR_BUSES && RELOJ_UNIDAD, donde = new Map();
      const poner = (p, c, h) => { carga[h] += c; usado[h] = true; donde.set(p, h); };
      const deBus = new Set(this.L ? [HC] : []);
      if (nuevo) {
        for (const [p, u] of this.pistaU) { const U = this.unidades.get(u); if (!fuera.has(p) && U && U.bus) deBus.add(U.h); }
        const PER = this.B / this.sr * 1000, MAXBUS = Math.max(1, Math.floor((this.N - 1) / 3));
        const conPl = new Set(); for (const [p, ms] of porPista) if (ms.some(m => m.tipo === 'plugin')) conPl.add(p);
        const esBus = p => colector.has(p) || p === MAESTRO, buses = aColocar.filter(([p]) => esBus(p)), pistas = aColocar.filter(([p]) => !esBus(p));
        const F = colector.fuentes, van = new Map();       // van: de cada pista, a quién manda
        for (const [b, s] of F) for (const a of s) { let q = van.get(a); if (!q) van.set(a, q = new Set()); q.add(b); }
        /* (26-dic-2026) EN CADENA, SIN VUELTAS. Los buses se ponían en el hilo que
           menos llevaba, y un grupo del 2 mandaba a un retorno del 1 que
           mandaba al 2: cada ida y vuelta entre hilos pide hasta un bloque
           grande más de adelanto, y si se retrasaban los dos se esperaban el uno al
           otro (ver esperarRanura). Ahora, por orden de señal y en tramos
           seguidos: los primeros (los grupos), en el hilo de arriba; los últimos
           (los retornos y el máster), en el 1. El sonido entre ellos sólo va
           hacia el 1. Los tramos, los que dejan más ligero al más cargado. */
        const enHilo = p => { const u = this.pistaU.get(p), U = u != null && !fuera.has(p) ? this.unidades.get(u) : null; return U ? U.h : donde.get(p); };
        const orden = [], visto = new Set(), porP = new Map(buses);
        const visitar = p => { if (visto.has(p)) return; visto.add(p); for (const a of F.get(p) || []) if (porP.has(a) && a !== MAESTRO) visitar(a); orden.push(p); };
        for (const [p] of buses) if (p !== MAESTRO) visitar(p);
        if (porP.has(MAESTRO)) orden.push(MAESTRO);
        if (deBus.size === 1 && orden.length > 1 && MAXBUS > 1 && ![...this.pistaU].some(([p, u]) => !fuera.has(p) && this.unidades.has(u) && this.unidades.get(u).bus)) {
          const total = orden.reduce((a, p) => a + porP.get(p), 0), n = Math.min(MAXBUS, orden.length, Math.max(1, Math.ceil(total / (BUS_LLENO * PER))));
          const tramos = tope => { const t = [[]]; let s = 0; for (const p of orden) { const c = porP.get(p); if (t[t.length - 1].length && s + c > tope) { t.push([]); s = 0; } t[t.length - 1].push(p); s += c; } return t; };
          let a = 0, b = total + 1e-9; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (tramos(m).length <= n) b = m; else a = m; }
          const t = tramos(b); t.forEach((l, i) => { const h = HC + t.length - 1 - i; deBus.add(h); for (const p of l) poner(p, porP.get(p), h); });
        } else for (const p of orden) {
          /* Uno que llega cuando los demás ya están: con el de más arriba de los que recibe de él, o al 1. */
          let h = HC; for (const b of van.get(p) || []) if (esBus(b) || deBus.has(enHilo(b))) { const x = enHilo(b); if (x != null && deBus.has(x) && x > h) h = x; }
          poner(p, porP.get(p), h);
        }
        /* En un hilo de buses, sólo en el de más arriba, y sólo pistas que no manden
           nada a otra pista (una cadena lateral): así tampoco hay vueltas. */
        const arriba = Math.max(...deBus), suelta = p => { for (const b of van.get(p) || []) if (!esBus(b)) { const x = enHilo(b); if (x == null || !deBus.has(x)) return false; } return true; };
        /* Las pistas: cada una al hilo que menos lleva. En uno de buses, sólo
           las que no tienen plugins, y contando de más. */
        const cuenta = (i, p) => deBus.has(i) ? (conPl.has(p) || i !== arriba || !suelta(p) ? Infinity : carga[i] * 1.25 + 0.1 * PER) : carga[i] + (usado[i] || ESPARCIR ? 0 : this.CASTIGO);
        for (const [p, c] of pistas) {
          let h = 1, mejor = Infinity;
          for (let i = 1; i < this.N; i++) { const x = cuenta(i, p); if (x < mejor) { mejor = x; h = i; } }
          poner(p, c, h);
        }
        this.afinar(pistas, donde, carga, deBus);
      } else for (const [p, c] of aColocar) {
        let h = 0, mejor = Infinity;
        if (colector && colector.has(p)) { poner(p, c, HC); continue; }
        const cas = this.L && ESPARCIR ? 0 : this.CASTIGO;
        for (let i = this.L ? (this.N >= 3 ? 2 : 1) : 0; i < this.N; i++) { const x = carga[i] + (usado[i] ? 0 : cas); if (x < mejor) { mejor = x; h = i; } }
        poner(p, c, h);
      }
      for (const [p, c] of aColocar) {
        const u = this.nuevaUnidad(donde.get(p), p);
        if (p === MAESTRO || (colector && colector.has(p))) this.unidades.get(u).bus = true;
        this.pistaU.set(p, u); this.costePista.set(p, c);
      }
      this.sucio = true;
    }
    for (const m of nuevos) if (m.p != null) m.u = this.pistaU.get(m.p);
    /* Los sueltos: los que se conectan entre sí en el lote forman un grupo
       (unión-búsqueda), y el grupo va con lo primero que no es suelto a lo
       que se conecta, en el orden del lote: la cadena del máster, con el
       destino; el bus de un retorno, con su cadena; una voz, con su
       instrumento. Si no toca nada, a la unidad 0. */
    const sin = new Set(nuevos.filter(m => m.p == null && m.u == null).map(m => m.id));
    if (sin.size) {
      const padre = new Map([...sin].map(id => [id, id]));
      const raiz = x => { while (padre.get(x) !== x) { const p = padre.get(padre.get(x)); padre.set(x, p); x = p; } return x; };
      const aristas = l.filter(m => m && (m.o === 'con' || m.o === 'conP'));
      for (const m of aristas) if (sin.has(m.de) && sin.has(m.a)) { const a = raiz(m.de), b = raiz(m.a); if (a !== b) padre.set(a, b); }
      const uFijo = id => { const n = this.nodos.get(id); if (n) return n.u; const m = nuevos.find(x => x.id === id && (x.p != null || x.u != null)); return m ? m.u : null; };
      const grupo = new Map();
      for (const m of aristas) {
        const da = sin.has(m.de), db = sin.has(m.a);
        if (da === db) continue;
        const r = raiz(da ? m.de : m.a);
        if (grupo.has(r)) continue;
        const u = uFijo(da ? m.a : m.de);
        if (u != null) grupo.set(r, u);
      }
      for (const m of nuevos) if (m.p == null && m.u == null) { const r = raiz(m.id); m.u = grupo.has(r) ? grupo.get(r) : 0; }
    }
  }
  /* (26-dic-2026) AFINAR EL REPARTO: cada pista al hilo que menos lleva, de
     más a menos, deja a veces dos cadenas pesadas juntas pudiendo no estarlo.
     Mientras el hilo más cargado baje moviendo una pista suya a otro, o
     cambiándola por una más ligera, se hace. Los hilos de buses no entran. */
  afinar(pistas, donde, carga, deBus) {
    const hs = []; for (let i = 1; i < this.N; i++) if (!deBus.has(i)) hs.push(i);
    if (hs.length < 2) return;
    for (let vez = 0; vez < 200; vez++) {
      let hm = hs[0]; for (const i of hs) if (carga[i] > carga[hm]) hm = i;
      const suyas = pistas.filter(([p]) => donde.get(p) === hm);
      let mejor = carga[hm] - 1e-6, q = null;
      for (const [p, c] of suyas) for (const h of hs) {
        if (h === hm) continue;
        const x = Math.max(carga[hm] - c, carga[h] + c);
        if (x < mejor) { mejor = x; q = [p, c, h, null, 0]; }
        for (const [p2, c2] of pistas) {
          if (c2 >= c || donde.get(p2) !== h) continue;
          const y = Math.max(carga[hm] - c + c2, carga[h] + c - c2);
          if (y < mejor) { mejor = y; q = [p, c, h, p2, c2]; }
        }
      }
      if (!q) return;
      const [p, c, h, p2, c2] = q;
      donde.set(p, h); carga[hm] += c2 - c; carga[h] += c - c2;
      if (p2 != null) donde.set(p2, hm);
    }
  }
  /* (6f) Las pistas del lote que reciben de dos pistas o más, por las
     conexiones del lote. Casi nunca van de nodo de pista a nodo de pista: un
     envío o la salida a un grupo pasan por nodos sueltos (el bus del
     retorno, el del grupo), así que los sueltos se cuentan de la pista con
     la que van a ir, con la misma regla que colocar() (lo primero que no es
     suelto a lo que se conectan, en el orden del lote). */
  colectores(l, nuevos) {
    const pDe = new Map();
    for (const m of nuevos) if (m.p != null) pDe.set(m.id, m.p);
    const cons = l.filter(m => m && (m.o === 'con' || m.o === 'conP'));
    const sin = new Set(nuevos.filter(m => m.p == null && m.u == null).map(m => m.id));
    const padre = new Map([...sin].map(id => [id, id]));
    const raiz = x => { while (padre.get(x) !== x) { const p = padre.get(padre.get(x)); padre.set(x, p); x = p; } return x; };
    for (const m of cons) if (sin.has(m.de) && sin.has(m.a)) { const a = raiz(m.de), b = raiz(m.a); if (a !== b) padre.set(a, b); }
    const fija = id => { if (pDe.has(id)) return pDe.get(id); const n = this.nodos.get(id), U = n && this.unidades.get(n.u); return U ? U.p : undefined; };
    const grupo = new Map();
    for (const m of cons) {
      const da = sin.has(m.de), db = sin.has(m.a);
      if (da === db) continue;
      const r = raiz(da ? m.de : m.a);
      if (grupo.has(r)) continue;
      const p = fija(da ? m.a : m.de);
      if (p !== undefined) grupo.set(r, p);
    }
    const pista = id => { if (sin.has(id)) { const p = grupo.get(raiz(id)); return p === undefined ? null : p; } const p = fija(id); return p === undefined ? null : p; };
    const fuentes = new Map();
    for (const m of cons) {
      const a = pista(m.de), b = pista(m.a);
      if (a == null || b == null || a === b) continue;
      let s = fuentes.get(b); if (!s) fuentes.set(b, s = new Set()); s.add(a);
    }
    const r = new Set();
    for (const [p, s] of fuentes) if (s.size >= 2) r.add(p);
    r.fuentes = fuentes;
    return r;
  }
  /* (6-dic) Cada 64 bloques (hilo.js): lo de cada pista, a `picos`. Las
     ocho primeras muestras de una unidad nueva no cuentan: su media empieza
     en lo que costó su primer bloque (las primeras llamadas de sus nodos,
     hasta decenas de ms) y tarda unos cientos de bloques en olvidarlo. */
  muestrear(dt) {
    if (!PICO || !this.costes) return;
    const M = this.costes.length, f = Math.pow(0.5, dt / VIDA_PICO);
    for (const [p, u] of this.pistaU) {
      let e = this.edadP.get(p); if (!e || e.u !== u) this.edadP.set(p, e = { u, n: 0 });
      if (++e.n <= 8) continue;
      const c = this.costes[u % M]; if (!(c > 0)) continue;
      const pk = this.picos.get(p) || 0;
      this.picos.set(p, c >= pk ? c : c + (pk - c) * f);
    }
  }
  estimar(p, ms) {
    if (PICO) { const pk = this.picos.get(p); if (pk > 0) return pk; }
    const u = this.pistaU.get(p);
    if (u != null && this.costes) { const c = this.costes[u % this.costes.length]; if (c > 0) return c; }
    /* (6y) lo guardado con el proyecto, antes que lo estimado de antes en esta sesión */
    const gu = this.guardados.get(String(p)); if (gu > 0) { this.usGuardados++; return gu * this.B / 1000; }
    if (this.costePista.has(p) && this.costePista.get(p) > 0) return this.costePista.get(p);
    let c = 0; for (const m of ms) c += m.tipo === 'worklet' ? PESO_WORKLET : m.tipo === 'plugin' ? PESO_PLUGIN_US * this.B / 1000 : PESO_NODO;
    return c;
  }
  /* (6y) Lo guardado: { pista: µs por muestra }. */
  ponerGuardados(o) {
    this.guardados.clear();
    if ((o.medida | 0) !== this.vCostes) return;
    for (const k in o) { if (k === 'medida') continue; const v = +o[k]; if (v > 0 && v < 1e4) this.guardados.set(String(k), v); }
  }
  /* (6y) Para la página (hilo.js, cada pocos segundos): lo más que ha costado
     cada pista hace poco, en µs por muestra (no depende del buffer), sólo si
     ha cambiado más de un 10 % desde lo último que se le dijo. null si no. */
  paraPagina() {
    if (!PICO || !this.picos.size) return null;
    const l = []; let cambia = false;
    const ant = this.ultimoP || (this.ultimoP = new Map());
    for (const [p] of this.pistaU) {
      const pk = this.picos.get(p); if (!(pk > 0)) continue;
      const us = +(pk * 1000 / this.B).toFixed(4); l.push([p, us]);
      const a = ant.get(p); if (!(a > 0) || Math.abs(us - a) > 0.1 * a) cambia = true;
    }
    if (!cambia || !l.length) return null;
    ant.clear(); for (const [p, us] of l) ant.set(p, us);
    return l;
  }
  nuevaUnidad(h, p) {
    let u = this.sigU;
    const M = this.costes ? this.costes.length : 1 << 30;
    while (this.unidades.has(u) || u % M === 0 || u % M >= M - 48) u++;   // las 48 últimas: lo ocupado de cada hilo, lo que espera y los bloques de plugin perdidos (obrero.js)
    this.sigU = u + 1;
    if (this.costes) this.costes[u % M] = 0;
    this.unidades.set(u, { h, p, n: 0 });
    return u;
  }
  /* Un mensaje al ámbito: al nodo, en su hilo, y al receptor de su
     procesador en cada uno de los demás. */
  ambito(m) {
    const A = this.nodos.get(m.id);
    if (!A) return;
    /* El hilo 0, el último: recibe el mensaje sin copiar y cambia en él las
       fichas (puertos, WebAssembly) por lo que nombran, que ya no se podrían
       mandar a otro hilo. */
    const receptor = !!(A.opts && A.opts.nombre);
    for (let h = this.N - 1; h >= 0; h--) {
      if (h === A.h) this.a(h, m);
      else if (receptor) this.a(h, Object.assign({}, m, { id: this.receptor(h, A) }));
    }
  }
  /* El receptor de un procesador en el hilo h: se crea la primera vez, con
     las opciones del nodo por el que llega el mensaje (un constructor de
     worklet no procesa: ningún receptor abre un parche, ni suena, ni gasta
     más que su memoria), y no se suelta nunca. Fuera de las unidades: nada
     tira de él. */
  receptor(h, A) {
    const k = h + ':' + A.opts.nombre;
    let id = this.receptores.get(k);
    if (id != null) return id;
    id = this.sigRemoto--;
    this.receptores.set(k, id);
    const opts = Object.assign({}, A.opts);
    if (opts.numberOfOutputs === 0) opts.numberOfOutputs = 1;     // sin salidas, el grafo lo procesaría siempre
    const m = { o: 'nodo', id, tipo: 'worklet', opts, u: -1 };
    if (A.wz) m.wz = 1;
    this.a(h, m);
    return id;
  }
  hiloDe(id) { const n = this.nodos.get(id); return n ? n.h : 0; }
  a(h, m) { this.aHilo(h, m); }
  todos(m) { for (let h = 0; h < this.N; h++) this.aHilo(h, m); }
  una(m) {
    if (!m) return;
    switch (m.o) {
      case 'reparto': return;
      case 'directas': this.directas = new Set(m.l || []); this.sucioModo = true; return;   // (6f) no va a ningún hilo
      case 'nodo': {
        const u = m.u != null ? m.u : 0, U = this.unidades.get(u) || this.unidades.get(0);
        this.nodos.set(m.id, { h: U.h, u, tipo: m.tipo + (m.opts && m.opts.nombre ? ':' + m.opts.nombre : ''), opts: m.tipo === 'worklet' ? m.opts : null, wz: m.wz }); U.n++;
        if (m.tipo === 'entrada' || m.tipo === 'entradaAparato') { this.uEntrada.set(u, (this.uEntrada.get(u) || 0) + 1); this.sucioModo = true; }   // (6-dic) ver la gracia
        this.a(U.h, m); return;
      }
      case 'con': case 'conP': return this.conectar(m);
      case 'des': return this.desconectar(m);
      case 'libre': return this.liberar(m);
      case 'msg': return m.amb ? this.ambito(m) : this.a(this.hiloDe(m.id), m);
      case 'p': case 'prop': case 'start': case 'stop': case 'ver':
        return this.a(this.hiloDe(m.id), m);
      case 'buf': case 'bufTrozo': case 'bufFuera': case 'wasm': case 'pmsg': case 'pcerrar': case 'src': case 'hola':
        return this.todos(m);
      default: return this.a(0, m);
    }
  }
  conectar(m) {
    const A = this.nodos.get(m.de), B = this.nodos.get(m.a);
    if (!A || !B) return;
    if (A.u === B.u) { this.a(A.h, m); return; }
    const e = { de: m.de, sal: m.sal || 0, a: m.a, p: m.o === 'conP' ? m.p : null, ent: m.o === 'con' ? (m.ent || 0) : null, uDe: A.u, uA: B.u, hDe: A.h, hA: B.h, rem: null };
    /* La misma conexión dos veces no cuenta dos (grafo.js no la repite). */
    if (this.aristas.some(x => x.de === e.de && x.sal === e.sal && x.a === e.a && x.p === e.p && x.ent === e.ent)) return;
    this.aristas.push(e); this.sucio = true;
    this.raiz(m.de, +1);
    if (A.h === B.h && !(this.L && RELOJ_UNIDAD)) { this.a(A.h, m); return; }   // (6-dic-2026) con el adelanto, también por ranura (ver RELOJ_UNIDAD)
    e.rem = this.remoto(m.de, e.sal, B.h, B.u);
    this.a(B.h, Object.assign({}, m, { de: e.rem, sal: 0 }));
  }
  desconectar(m) {
    this.a(this.hiloDe(m.de), m);
    const quedan = [];
    for (const e of this.aristas) {
      const toca = e.de === m.de && (m.sal == null || e.sal === m.sal) && (m.a == null || e.a === m.a)
        && (m.p != null ? e.p === m.p : (m.a == null || (e.p == null && (m.ent == null || e.ent === m.ent))));
      if (!toca) { quedan.push(e); continue; }
      this.soltar(e, true);
    }
    if (quedan.length !== this.aristas.length) { this.aristas = quedan; this.sucio = true; }
  }
  /* La página ya no tiene el nodo (lo ha recogido su recolector). Eso no lo
     desconecta: sigue sonando mientras algo tire de él (una voz que suena,
     un clip), y grafo.js lo quita cuando ya no puede sonar. Aquí sólo se
     olvida su número; sus conexiones y remotos siguen (si cruzan de hilo, el
     remoto sigue leyendo la ranura). */
  liberar(m) {
    const N = this.nodos.get(m.id); if (!N) return;
    this.a(N.h, m);
    this.nodos.delete(m.id);
    const U = this.unidades.get(N.u); if (U) U.n--;
  }
  /* Quita una conexión entre unidades: en el hilo que recibe, si cruza (`des`
     con el remoto, salvo que el que recibe ya no exista), y la cuenta de
     raíces del origen. */
  soltar(e, avisar) {
    if (e.rem != null) {
      if (avisar) { const d = { o: 'des', de: e.rem, a: e.a }; if (e.p != null) d.p = e.p; else d.ent = e.ent; this.a(e.hA, d); }
      this.dejarRemoto(e.de, e.sal, e.hA, e.uA);
    }
    if (this.nodos.has(e.de)) this.raiz(e.de, -1);
  }
  raiz(id, d) {
    const c = (this.raices.get(id) || 0) + d;
    if (c > 0 && c - d <= 0) this.a(this.hiloDe(id), { o: 'raiz', id });
    if (c <= 0) { this.raices.delete(id); if (c - d > 0) this.a(this.hiloDe(id), { o: 'noraiz', id }); }
    else this.raices.set(id, c);
  }
  /* El nodo remoto de (de, sal) en el hilo h: lo crea (con su ranura) la
     primera vez y cuenta cuántas conexiones lo usan.
     (26-dic-2026) CON EL ADELANTO, UNO POR UNIDAD, no por hilo: cada unidad
     lleva su reloj y sólo espera a sus remotos (lista() en grafo.js). Si dos
     pistas de un hilo escuchaban lo mismo (dos cadenas laterales del mismo
     bombo), el remoto era de la primera, y la segunda se calculaba sin mirar
     si el bombo ya estaba: esperaba parada por delante o, si el bombo era de
     su mismo hilo, ese trozo de cadena lateral le llegaba en silencio. */
  claveRem(h, u) { return this.L && RELOJ_UNIDAD ? h + ':' + u : h; }
  remoto(de, sal, h, u) {
    const k = de + ':' + sal;
    let R = this.ranuras.get(k);
    if (!R) {
      R = { idx: this.sigRanura++, sab: this.nuevaRanura(this.B, this.R), h: this.hiloDe(de), rem: new Map() };
      this.ranuras.set(k, R);
      this.a(R.h, { o: 'exportar', id: de, sal, ranura: R.idx, sab: R.sab });
    }
    const q = this.claveRem(h, u);
    let X = R.rem.get(q);
    if (!X) {
      X = { id: this.sigRemoto--, usos: 0, retrasado: false };
      R.rem.set(q, X);
      this.a(h, { o: 'ranura', ranura: R.idx, sab: R.sab });
      this.a(h, { o: 'nodo', id: X.id, tipo: 'remoto', opts: { ranura: R.idx }, u });
    }
    X.usos++;
    return X.id;
  }
  dejarRemoto(de, sal, h, u) {
    const k = de + ':' + sal, R = this.ranuras.get(k); if (!R) return;
    const q = this.claveRem(h, u), X = R.rem.get(q); if (!X) return;
    if (--X.usos > 0) return;
    R.rem.delete(q);
    this.a(h, { o: 'libre', id: X.id });
    if (!R.rem.size) {
      this.ranuras.delete(k);
      this.a(R.h, { o: 'noexportar', id: de, ranura: R.idx });     // (26-dic) también si el nodo ya no está: suelta la memoria de la ranura
    }
  }
  /* ------------------------------------------------ al acabar las órdenes -- */
  /* Los niveles de las unidades (componentes fuertes de Tarjan y el camino
     más largo en lo que queda) y el orden de cada hilo. */
  fin() {
    let rehecho = false;
    if (this.sucio) { this.sucio = false; this.niveles(); rehecho = true; }
    if (this.L && (rehecho || this.sucioModo)) { this.sucioModo = false; this.modos(); }
  }
  /* (6f, paso 2) Qué hilos van al paso: los del hilo 0 y de las pistas en
     directo, y todo lo que cuelga de ellos (todas las unidades de un hilo al
     paso lo están). */
  /* (6-dic-2026) Por unidades (RELOJ_UNIDAD): al paso, las del hilo 0, las de
     las pistas en directo y lo que cuelga de ellas, nada más; cada hilo de
     trabajo recibe la lista de las suyas (`{o:'alpaso', l}`) cuando cambia.
     Sin RELOJ_UNIDAD, como antes: una unidad al paso arrastra a su hilo
     entero (y la lista es la de todas las unidades de ese hilo). */
  /* (18-dic-2026) ¿El nodo `id` va por delante con lo que tocas (VIVO_MS)? */
  vivo(id) { if (!this.uVivas.size) return false; const x = this.nodos.get(id); return !!x && this.uVivas.has(x.u); }
  modos() {
    const N = this.N, dU = new Set(), sale = new Map();
    for (const e of this.aristas) { let l = sale.get(e.uDe); if (!l) sale.set(e.uDe, l = []); l.push(e.uA); }
    const porHilo = Array.from({ length: N }, () => []);
    for (const [u, U] of this.unidades) porHilo[U.h].push(u);
    const cola = [], hiloAlPaso = new Uint8Array(N); hiloAlPaso[0] = 1;
    const marcar = u => {
      if (dU.has(u)) return;
      const U = this.unidades.get(u); if (!U) return;
      dU.add(u); cola.push(u);
      if (!RELOJ_UNIDAD && !hiloAlPaso[U.h]) { hiloAlPaso[U.h] = 1; for (const v of porHilo[U.h]) marcar(v); }
    };
    for (const u of porHilo[0]) marcar(u);
    for (const u of this.uEntrada.keys()) marcar(u);       // (6-dic) lo que lee la entrada del aparato, siempre
    while (cola.length) { const l = sale.get(cola.pop()); if (l) for (const v of l) marcar(v); }
    /* (18-dic-2026) Lo de arriba va al paso de verdad; lo que sólo cuelga de
       las pistas en directo, LV bloques por delante (VIVO_MS). */
    const z = this.LV ? new Set(dU) : null;
    if (this.kB >= this.graciaHasta) for (const p of this.directas) { const u = this.pistaU.get(p); if (u != null) marcar(u); }
    while (cola.length) { const l = sale.get(cola.pop()); if (l) for (const v of l) marcar(v); }
    const vivas = new Set(); if (z) for (const u of dU) if (!z.has(u)) vivas.add(u);
    this.uVivas = vivas;
    const d = new Uint8Array(N); d[0] = 1;
    const mixtos = []; let n = 0, cambio = false;
    for (let h = 1; h < N; h++) {
      const l = porHilo[h].filter(u => dU.has(u)).sort((a, b) => a - b);
      n += l.length;
      d[h] = l.length && l.length === porHilo[h].length ? 1 : 0;
      if (l.length && !d[h]) mixtos.push(h);
      const v = l.filter(u => vivas.has(u)), k = l.join(',') + '|' + v.join(',');
      if (k !== this.claveD[h]) { this.claveD[h] = k; this.aHilo(h, { o: 'alpaso', l, v, lv: this.LV }); cambio = true; }
    }
    this.uAlPaso = n; this.mixtos = mixtos;
    for (let h = 1; h < N; h++) if (d[h] !== this.directo[h]) { this.directo = d; this.cambioModo = true; break; }
    if (cambio) this.cambiosModo++;
    /* La página tiene que saber qué pistas van por delante (las demás, al
       paso, aunque no estén en su lista: las que cuelgan de una en directo):
       a ésas les manda la automatización por delante (`adelantadas`;
       hilo.js la manda cuando cambia). */
    const l = [];
    for (const [p, u] of this.pistaU) { const U = this.unidades.get(u); if (U && !dU.has(u)) l.push(p); }
    const k = l.join('\u0001');
    if (k !== this.claveAdel) { this.claveAdel = k; this.adelantadas = l; this.cambioAdel = true; }
  }
  niveles() {
    const us = [...this.unidades.keys()], idx = new Map(us.map((u, i) => [u, i])), ady = us.map(() => []);
    for (const e of this.aristas) { const a = idx.get(e.uDe), b = idx.get(e.uA); if (a != null && b != null && a !== b) ady[a].push(b); }
    // Tarjan, sin recursión
    const n = us.length, ind = new Int32Array(n).fill(-1), bajo = new Int32Array(n), enPila = new Uint8Array(n), comp = new Int32Array(n).fill(-1);
    const pila = []; let cont = 0, nc = 0;
    for (let s = 0; s < n; s++) {
      if (ind[s] >= 0) continue;
      const it = [[s, 0]]; ind[s] = bajo[s] = cont++; pila.push(s); enPila[s] = 1;
      while (it.length) {
        const top = it[it.length - 1], v = top[0];
        if (top[1] < ady[v].length) {
          const w = ady[v][top[1]++];
          if (ind[w] < 0) { ind[w] = bajo[w] = cont++; pila.push(w); enPila[w] = 1; it.push([w, 0]); }
          else if (enPila[w]) bajo[v] = Math.min(bajo[v], ind[w]);
        } else {
          it.pop();
          if (it.length) { const p = it[it.length - 1][0]; bajo[p] = Math.min(bajo[p], bajo[v]); }
          if (bajo[v] === ind[v]) { let w; do { w = pila.pop(); enPila[w] = 0; comp[w] = nc; } while (w !== v); nc++; }
        }
      }
    }
    // niveles de las componentes: Tarjan las da en orden topológico inverso
    const nivelC = new Int32Array(nc);
    for (let c = nc - 1; c >= 0; c--) { }
    const porComp = Array.from({ length: nc }, () => []);
    for (let i = 0; i < n; i++) porComp[comp[i]].push(i);
    for (let c = nc - 1; c >= 0; c--) for (const v of porComp[c]) for (const w of ady[v]) if (comp[w] !== c) nivelC[comp[w]] = Math.max(nivelC[comp[w]], nivelC[c] + 1);
    // un ciclo entre hilos: se lee el bloque anterior
    let ciclo = false;
    for (const e of this.aristas) {
      if (e.rem == null) continue;
      const a = idx.get(e.uDe), b = idx.get(e.uA);
      const cic = a != null && b != null && comp[a] === comp[b];
      const R = this.ranuras.get(e.de + ':' + e.sal), X = R && R.rem.get(this.claveRem(e.hA, e.uA));
      if (X && cic && !X.retrasado) { X.retrasado = true; ciclo = true; this.a(e.hA, { o: 'prop', id: X.id, k: 'retrasado', v: true }); }
    }
    if (ciclo && !this.avisoCiclo) { this.avisoCiclo = true; this.log('reparto: un ciclo entre pistas de hilos distintos; se corta con un bloque de retardo'); }
    /* (6f) Con el adelanto, lo del hilo 0 (el máster) no puede alimentar a
       una pista adelantada: tendría que leer el futuro. Ese hilo va al paso
       (modos()); se avisa una vez. */
    if (this.L && !this.avisoDA) for (const e of this.aristas) if (e.hDe === 0 && e.hA !== 0) { this.avisoDA = true; this.log('reparto: con el adelanto, el nodo ' + e.a + ' (hilo ' + e.hA + ') recibe del hilo 0 (' + e.de + '): ese hilo va al paso'); break; }
    const listas = Array.from({ length: this.N }, () => []);
    for (let i = 0; i < n; i++) { const U = this.unidades.get(us[i]); listas[U.h].push([nivelC[comp[i]], us[i]]); }
    for (let h = 0; h < this.N; h++) this.aHilo(h, { o: 'unidades', l: listas[h].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]) });
    for (let h = 1; h < this.N; h++) this.activos[h] = listas[h].length ? 1 : 0;   // (6e)
  }
  /* Para el registro: cuántas unidades y ranuras, y la carga estimada por hilo. */
  resumen() {
    const carga = new Array(this.N).fill(0), cuantas = new Array(this.N).fill(0);
    for (const [u, U] of this.unidades) { cuantas[U.h]++; if (this.costes) carga[U.h] += this.costes[u % this.costes.length] || 0; }
    const pistas = [...this.pistaU].map(([p, u]) => { const U = this.unidades.get(u); return U ? p + '@h' + U.h + ' ' + ((this.costes && this.costes[u % this.costes.length]) || 0).toFixed(3) : null; }).filter(Boolean);
    const r = { unidades: this.unidades.size, ranuras: this.ranuras.size, activos: this.activos.reduce((a, x) => a + x, 0), porHilo: cuantas, cargaMs: carga.map(x => +x.toFixed(3)), u0: this.costes ? +this.costes[0].toFixed(3) : 0, pistas };
    if (this.guardados.size) { r.guardados = this.guardados.size; r.usadosGuardados = this.usGuardados; }    // (6y)
    if (PICO && this.picos.size) { const cp = new Array(this.N).fill(0); for (const [p, u] of this.pistaU) { const U = this.unidades.get(u); if (U) cp[U.h] += this.picos.get(p) || 0; } r.cargaPico = cp.map(x => +x.toFixed(3)); }   // (6-dic)
    if (this.L) { r.alPaso = [...this.directo].map((x, h) => x && h ? h : 0).filter(Boolean); r.mixtos = this.mixtos; r.uAlPaso = this.uAlPaso; r.directas = this.directas.size; r.cambiosDeModo = this.cambiosModo; r.vivas = this.uVivas.size; r.vivoBloques = this.LV; }   // (6f, paso 2; 6-dic: alPaso, los hilos con todas sus unidades al paso; mixtos, con alguna)
    return r;
  }
}
module.exports = { Reparto };
