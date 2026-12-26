/* ============================ DUSKING · LA VENTANA ============================
   La suite de mastering, vista (Lord Labsubs, 23-dic-2026; el disco por dentro,
   en `src/modelo/dusking.js`; diseño y lo que queda, en `claude/dusking.md`).

   La página es la de DAWning: aquí se monta encima lo que es de DUSKing —la
   barra de arriba, la lista de temas, la ficha del elegido y la línea de
   tiempo— y se cambian los menús y los atajos. El resto de la página pregunta
   por `DUSK` en los pocos sitios donde se aparta: qué se repinta, qué hace un
   doble clic en el navegador, dónde va el cabezal.

   `DK` es el único nombre que sale de aquí. Esta parte pone lo común y las
   otras tres le cuelgan lo suyo: LA LISTA DE TEMAS, LA LÍNEA DE TIEMPO y LOS
   DISCOS EN EL DISCO.

   UN CAMBIO, DOS PASOS. `DK.colocar()` recalcula dónde va cada tema y repinta;
   vale para cada movimiento de un arrastre. `DK.asentar()`, al soltar, se lo
   dice al motor. Si lo cambiado corre el tema que está sonando, el cabezal se
   corre con él: se sigue oyendo por donde iba y no salta. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { DK: { get: () => DK, enumerable: true, configurable: true } });

const clip = DISCO.clip;
const CURVAS = ['Igual potencia', 'Lineal', 'En S', 'Exponencial'];
const ICO = {
  anterior: 'M6 5h3v14H6zM20 5v14L9 12z', siguiente: 'M15 5h3v14h-3zM4 5v14l11-7z',
  parar: 'M6 6h12v12H6z', sonar: 'M7 5l12 7-12 7z',
  repetir: 'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z'
};
let ASENTADO = [];                       // cada tema como lo conoce el motor

const DK = {
  sel: null,                             // el id del tema elegido
  repite: false,                         // Repetir el tema
  uniones: null,                         // Escuchar las uniones: { i, z, sola }
  GRUPOS: ['pr', 's', 'f', 'v', 't', 'a', 'e', 'r', 'pl', 'p'],     // lo que se ve del navegador, y en qué orden: los audios y lo que cabe en una cadena
  CURVAS, CURVAS_TIT: 'Cómo sube y baja el sonido. Igual potencia va bien casi siempre; Lineal y En S, cuando los dos temas se parecen mucho',
  temas: () => P.tracks,
  indice: id => P.tracks.findIndex(t => t.id === id),
  elegido() { return P.tracks.find(t => t.id === DK.sel) || null; },
  /* Las cifras se escriben con la coma o el punto del idioma y se leen con
     cualquiera de los dos. */
  num(x, d) { return (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toFixed(d).replace('.', IDIOMA === 'en' ? '.' : ',').replace('-', '−'); },
  reloj(s, d) {
    const n = s < 0; s = Math.abs(s);
    const e = Math.pow(10, d || 0); s = Math.round(s * e) / e;
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s - Math.floor(s / 60) * 60;
    return (n ? '−' : '') + (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + r.toFixed(d || 0).padStart(d ? 3 + d : 2, '0').replace('.', IDIOMA === 'en' ? '.' : ',');
  },
  /* «2», «2,5 s», «−3», «1:07,5»: segundos. */
  leer(txt) {
    const t = String(txt).toLowerCase().replace(',', '.').replace('−', '-').replace(/[^\d.:\-]/g, '');
    if (!/\d/.test(t)) return NaN;
    const neg = t[0] === '-';
    return (neg ? -1 : 1) * t.replace(/-/g, '').split(':').reduce((a, x) => a * 60 + (parseFloat(x) || 0), 0);
  },

  /* ---- los dos pasos de un cambio ---- */
  colocar() { DISCO.colocar(P); invalidar('lanes'); },
  asentar() {
    DISCO.colocar(P);
    /* Lo que se está grabando en una curva es del disco de antes de moverlo. */
    const mueve = DISCO.movido(P); if (mueve && AREC.pasada) arecCerrar(false);
    DISCO.asienta(P);
    const b = E.position(), viejo = ASENTADO;
    let d = 0;
    const era = viejo.find(x => b >= x.ini - 1e-6 && b < x.fin), t = era && P.tracks.find(x => x.id === era.id);
    /* Por el sitio del ARCHIVO por el que se iba, no por el del disco: así
       vale igual si se ha recortado por delante. */
    if (t) { const c = clip(t); d = Math.max(0, b - era.ini + era.off - c.offset) + c.start - b; }
    const antes = new Map(viejo.map(x => [x.id, x.firma]));
    ASENTADO = P.tracks.map(ficha);
    const cambian = P.tracks.filter((x, i) => antes.get(x.id) !== ASENTADO[i].firma);
    const bucle = P.loop.on + '|' + P.loop.a + '|' + P.loop.b;
    if (DK.repite) DK.ponerBucle(b + d);
    if (E.playing) {
      if (Math.abs(d) > 1e-6 || bucle !== P.loop.on + '|' + P.loop.a + '|' + P.loop.b) E.reanclar(b + d - E.position());
      else if (cambian.length) E.repicarClips(null, cambian);
      if (mueve && DISCO.hayAuto(P)) aplicaAuto(P.master);
    } else if (d) { E.startBeat = Math.max(0, b + d); }
    invalidar('lanes', 'playhead');
  },
  /* Un disco que llega de fuera —abierto, recuperado, deshecho—: el motor ya lo tiene. */
  asentado() {
    DISCO.recuerda(P); DK.refsAlDia(); DK.sonoridadAlDia(true); DK.proyectosAlDia(); DK.traerPortada();
    ASENTADO = P.tracks.map(ficha); if (DK.sel && !DK.elegido()) DK.sel = null;
    /* El bucle es de la ventana —Repetir el tema— y no del disco: el que venga
       en el archivo, o en la foto de deshacer, no manda. */
    const b = E.position(), era = P.loop.on + '|' + P.loop.a + '|' + P.loop.b;
    if (DK.repite && P.tracks.length) DK.ponerBucle(b); else P.loop.on = false;
    if (E.playing && era !== P.loop.on + '|' + P.loop.a + '|' + P.loop.b) E.reanclar(b - E.position());
  },
  /* Un cambio de una vez: su paso de deshacer, lo que hace y los dos pasos. */
  editar(txt, fn) { H.push(T(txt)); fn(); DK.asentar(); },

  elegir(id, verlo) {
    /* Elegir un tema es también elegir su cadena (LOS EFECTOS). */
    if (DK.sel !== id || V.selKind !== 'trk') { DK.sel = id; V.selKind = 'trk'; V.selTrack = DK.indice(id); invalidar('lanes', 'detail'); }
    if (verlo) { DK.pintar(); const f = document.querySelector('.dkfila.on'); if (f) f.scrollIntoView({ block: 'nearest' }); }
  },

  /* ---- transporte ---- */
  /* El tema que hay en el segundo `b`; en un cruce, el que entra. */
  enTema(b) {
    for (let i = P.tracks.length - 1; i >= 0; i--) { const c = clip(P.tracks[i]); if (b >= c.start - 1e-6) return b < c.start + c.len ? i : -1 - i; }
    return -1;
  },
  ir(b) {
    DK.uniones = null;
    E.startBeat = clamp(b, 0, Math.max(0, DISCO.fin(P)));
    if (DK.repite) DK.ponerBucle(E.startBeat);
    if (E.playing) play(); else setPlayhead();
    invalidar('playhead');
  },
  /* Al principio de este tema, o del anterior si ya se está en su principio. */
  salto(n) {
    if (!P.tracks.length) return;
    const b = E.position();
    let i = DK.enTema(b); if (i < 0) i = Math.max(0, -1 - i);
    if (n > 0) i = Math.min(P.tracks.length - 1, i + 1);
    else if (b - DISCO.inicio(P.tracks[i]) < 2) i = Math.max(0, i - 1);
    DK.elegir(P.tracks[i].id); DK.ir(DISCO.inicio(P.tracks[i]));
  },
  ponerBucle(b) {
    let i = DK.enTema(b); if (i < 0) i = Math.max(0, -1 - i);
    const c = clip(P.tracks[i]);
    P.loop = c ? { on: true, a: c.start, b: c.start + c.len } : { on: false, a: 0, b: 16 };
  },
  repetir() {
    const b = E.position();
    DK.repite = !DK.repite; DK.uniones = null;
    if (DK.repite) DK.ponerBucle(b); else P.loop.on = false;
    /* Quitado después de tres vueltas, el reloj sin bucle va tres temas por
       delante: se le devuelve a donde estaba. */
    if (E.playing) E.reanclar(b - E.position());
    DK.pintar();
  },
  /* ESCUCHAR LAS UNIONES: unos segundos antes y después de cada una, seguidas.
     `sola`, sólo la del tema `i` con el de antes. */
  union(i, sola) {
    const c = clip(P.tracks[i]), a = clip(P.tracks[i - 1]); if (!c || !a) return;
    const M = 6, ini = Math.max(a.start, Math.min(c.start, a.start + a.len) - M);
    if (DK.repite) DK.repetir();
    DK.uniones = { i, sola, z: Math.min(c.start + c.len, Math.max(c.start, a.start + a.len) + M) };
    DK.elegir(P.tracks[i].id);
    E.startBeat = ini; DK.salta = true; play(); DK.salta = false;
    DK.pintar();
  },
  escucharUniones() {
    if (DK.uniones) { DK.uniones = null; stop(); DK.pintar(); return; }
    if (P.tracks.length < 2) { toast(T('Hacen falta dos temas para tener una unión')); return; }
    const b = E.position();
    let i = P.tracks.findIndex((t, k) => k > 0 && clip(t).start > b);
    DK.union(i < 1 ? 1 : i, false);
  },
  /* Lo llama play(): un play que no es de las uniones las deja, y pasado el
     final del disco se empieza por el principio. */
  alTocar() {
    if (!DK.salta) DK.uniones = null;
    if (!P.tracks.length) return;
    const ej = ctx.sampleRate;
    E.startBeat = Math.round((E.startBeat || 0) * ej) / ej;
    if (E.startBeat >= DISCO.fin(P) - 0.01) E.startBeat = 0;
  },
  /* Lo llama stop(). */
  parado() { OIR.pulso(E); if (DK.uniones) { DK.uniones = null; DK.pintar(); } },
  /* Lo llama el reloj del planificador, así que también con la ventana tapada. */
  pulso() {
    const b = E.position(), u = DK.uniones, k = DK.enTema(b);
    OIR.pulso(E, k >= 0 ? P.tracks[k].id : null);
    if (u) {
      if (b < u.z) return;
      if (!u.sola && P.tracks[u.i + 1]) DK.union(u.i + 1, false);
      else { DK.uniones = null; stop(); DK.pintar(); }
    } else if (!P.loop.on && b > DISCO.fin(P) + 1) { stop(); DK.pintar(); }
  },

  /* ---- pintar ---- */
  pintar() {
    if (!DK.dom) return;
    if (DK.sel && !DK.elegido()) DK.sel = null;
    V.selTrack = DK.indice(DK.sel);
    const D = DK.dom, n = P.tracks.length, f = DISCO.fin(P);
    D.enDawning.disabled = !DK.registro(DK.elegido()); DK.pintarPublicar();
    D.dura.textContent = DK.reloj(f) + ' · ' + (n === 1 ? T('1 tema') : T('{n} temas').replace('{n}', n));
    const fr = [...new Set(P.tracks.map(t => (BUFFERS.get(clip(t).bufId) || {}).sampleRate).filter(Boolean))];
    D.formato.textContent = fr.length === 1 ? DK.khz(fr[0]) : fr.length ? T('Varios') : '—';
    D.formato.parentNode.title = T('La frecuencia de los archivos del disco.') + ' ' + T('El motor va a {x}').replace('{x}', DK.khz(ctx ? ctx.sampleRate : 48000));
    D.repetir.classList.toggle('on', DK.repite);
    D.repetir.setAttribute('aria-pressed', DK.repite ? 'true' : 'false');
    ['mono', 'atenuar', 'sinEfectos', 'igualar'].forEach(k => { D[k].classList.toggle('on', OIR[k]); D[k].setAttribute('aria-pressed', OIR[k] ? 'true' : 'false'); });
    DK.pintarLista(); DK.pintarFicha(); DK.pintarEfectos(); DK.pintarMedidores(); DK.pintarLinea();
    pintarModificado();
    DK.cabezal();
  },
  /* Uno de los cuatro botones de la escucha. */
  oir(k) { OIR.cambiar(k); DK.pintar(); },
  khz: x => DK.num(x / 1000, x % 1000 ? 1 : 0) + ' kHz',
  cabezal() {
    if (!DK.dom) return;
    const b = E ? E.position() : 0, i = DK.enTema(b), D = DK.dom;
    const pon = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    pon(D.disco, DK.reloj(b, 2));
    pon(D.tema, i >= 0 ? DK.reloj(b - clip(P.tracks[i]).start, 2) : '—');
    if (DK.suenaFila !== (E && E.playing ? i : -1)) {
      DK.suenaFila = E && E.playing ? i : -1;
      document.querySelectorAll('.dkfila').forEach((f, k) => f.classList.toggle('suena', k === DK.suenaFila));
    }
    DK.cabezalLinea(b);
    if (E && !E.playing) clipDiscoArranqueMovido();
  },

  /* ¿Es este pointerdown el segundo de un doble clic? `arrastre` captura el
     puntero en la raíz, y con él capturado el `dblclick` del navegador ya no
     llega al elemento: hay que contarlo aquí. */
  doble(e) {
    const u = DK._clic, d = u && u.o === e.currentTarget && e.timeStamp - u.t < 420 && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 6;
    DK._clic = d ? null : { o: e.currentTarget, t: e.timeStamp, x: e.clientX, y: e.clientY };
    return !!d;
  },

  /* ---- un campo de cifras ----
     Se arrastra en vertical (con ⇧, diez veces más fino), se escribe con un
     clic, ↑ y ↓ lo mueven y el doble clic lo deja de fábrica. `poner(v)` cambia
     el valor; cada gesto es un paso de deshacer con el nombre `txt`. */
  campo(o) {
    const e = el('input', 'dkcampo'); e.type = 'text'; e.spellcheck = false; e.autocomplete = 'off';
    if (o.tit) { e.title = T(o.tit); e.setAttribute('aria-label', T(o.tit)); }
    e.pintar = () => { if (document.activeElement !== e || e.readOnly) e.value = o.texto(o.valor()); if (o.pinta) o.pinta(e); };
    const cambia = v => { if (!isFinite(v) || Math.abs(v - o.valor()) < 1e-9) return false; H.push(T(o.txt)); o.poner(v); DK.asentar(); return true; };
    const suelto = () => { e.readOnly = true; e.pintar(); };
    e.readOnly = true;
    e.onpointerdown = ev => {
      if (ev.button || e.disabled) return;
      ev.stopPropagation();
      if (!e.readOnly) return;
      ev.preventDefault();
      const v0 = o.valor(), y0 = ev.clientY; let hecho = false;
      arrastre(ev, { umbral: 3,
        onMove: m => { DK._clic = null; if (!hecho) { H.push(T(o.txt)); hecho = true; } o.poner(Math.round((v0 + (y0 - m.clientY) * o.paso * (m.shiftKey ? 0.1 : 1)) * 1000) / 1000); DK.colocar(); e.value = o.texto(o.valor()); },
        onEnd: () => { if (hecho) DK.asentar(); else { e.readOnly = false; e.focus(); e.value = o.escribe ? o.escribe(o.valor()) : o.texto(o.valor()); e.select(); } } });
    };
    e.ondblclick = ev => { ev.stopPropagation(); e.blur(); if (o.fabrica !== undefined) { H.push(T(o.txt)); (o.alFabrica || o.poner)(o.fabrica); DK.asentar(); } };
    e.onkeydown = ev => {
      if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); if (e.readOnly) { e.readOnly = false; e.select(); } else e.blur(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); e.nulo = true; e.blur(); }
      else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); ev.stopPropagation(); if (e.readOnly && cambia(o.valor() + (ev.key === 'ArrowUp' ? 1 : -1) * o.paso * (ev.shiftKey ? 1 : 5))) e.pintar(); }
    };
    e.onblur = () => {
      if (e.readOnly) return;
      const v = (o.leer || DK.leer)(e.value), nulo = e.nulo; e.nulo = false;
      suelto(); if (!nulo) cambia(v); e.pintar();
    };
    return e;
  },
  curva(v, fn) {
    const s = el('select', 'num'); s.title = T(DK.CURVAS_TIT);
    CURVAS.forEach((n, i) => s.add(new Option(T(n), i)));
    s.value = v; s.onchange = () => { fn(+s.value); s.blur(); };
    return s;
  },

  /* ---- montar ---- */
  montar() {
    const boton = (k, tit) => { const b = el('button', 'tbtn', `<svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg>`); b.title = T(tit); b.setAttribute('aria-label', T(tit)); return b; };
    const sec = (rot, h) => { const s = el('div', 'sec dk' + (rot ? ' col' : '')); if (rot) s.append(el('span', 'silk', rot)); if (h) s.append(h); return s; };
    const D = DK.dom = { tema: el('div', 'dkcifra', '—'), disco: el('div', 'dkcifra', '0:00'), dura: el('div', 'dkdato'), formato: el('div', 'dkdato'),
      repetir: boton('repetir', 'Repetir el tema (L)') };
    const tr = sec(), ant = boton('anterior', 'Al principio del tema, o al anterior (⌘←)'), sig = boton('siguiente', 'Al tema siguiente (⌘→)');
    /* Reproducir y parar son los de DAWning, que ya sabe encenderlos. */
    ant.onclick = () => DK.salto(-1); sig.onclick = () => DK.salto(1); D.repetir.onclick = DK.repetir;
    tr.append(ant, $('#bStop'), $('#bPlay'), $('#bAutoRec'), sig, D.repetir);
    const top = $('#top'), deshacer = $('#bUndo').closest('.sec'), carga = $('#cargasec');
    deshacer.classList.add('dk'); carga.classList.add('dk');
    /* LA ESCUCHA: los cuatro botones que sólo cambian lo que llega a los altavoces. */
    const oir = el('div', 'dkoir');
    [['mono', 'Mono', 'Los dos lados sumados, para oír lo que se pierde (M)'], ['atenuar', 'Atenuar', 'Baja los altavoces 20 dB. Los medidores no cambian (A)'],
      ['sinEfectos', 'Sin efectos', 'Los temas como llegaron, con sus niveles y sus fundidos y sin ningún efecto, para comparar. Lo que se publica no cambia (S)'],
      ['igualar', 'Igualar nivel', 'Con efectos, sin ellos y la referencia, a la misma sonoridad: se baja lo que suene más fuerte (N)']].forEach(([k, n, tit]) => {
      const b = D[k] = el('button', 'pill', n); b.type = 'button'; b.title = T(tit); b.onclick = () => DK.oir(k); oir.append(b);
    });
    const fin = sec(); fin.classList.add('fin');
    const ir = D.enDawning = el('button', 'pill dkir', 'Abrir en DAWning'); ir.title = T('Abrir en DAWning el proyecto del tema elegido (W)'); ir.onclick = () => DK.abrirProyecto(); fin.append(ir);
    const g = el('button', 'pill dkguarda', 'Guardar'); g.title = T('Guardar el disco (⌘S)'); g.onclick = () => DK.guardar(); fin.append(g, DK.botonPublicar());
    top.prepend(tr, sec('En el tema', D.tema), sec('En el disco', D.disco), sec('Duración', D.dura), sec('Formato', D.formato), sec('Escucha', oir), deshacer, carga, fin);
    $('#menubar .mname').innerHTML = 'DUSK<i>ing</i>';
    const medio = el('div'); medio.id = 'dkMedio';
    medio.append(DK.montarLista(), DK.montarLado()); medio.dataset.ve = DK.queLado;
    $('#body').append(medio); DK.montarMedidores(); DK.casaMedidores();
    $('#body').after(...DK.montarLinea());
    V.bOpen = { pr: true }; V.pane = 'linea'; DK.autoMontar();
    $('#bFilter').placeholder = T('Buscar audio o efectos…');
    /* Lo que se suelte fuera de la lista o de la línea no puede llevarse la
       página por delante: el navegador abriría el archivo en su lugar. */
    addEventListener('dragover', e => e.preventDefault());
    addEventListener('drop', e => { e.preventDefault(); DK.soltar(e, P.tracks.length); });
  },
  async arrancar() {
    DK.asentado(); DK.pintar();
    nfeLeer().then(() => renderBrowser()).catch(e => { globalThis.calla?.(e); });
    const antes = comprobarRecuperacion();
    presetArrancar();
    dwcArrancar().then(() => antes).then(() => { DK.leerProyectos(); DK.mirarProyectos(); DK.recibir(); });
    try {
      const N = window.dawningNativo;
      if (N && N.alAbrirArchivo) { let cola = Promise.resolve(); N.alAbrirArchivo(x => { cola = cola.then(() => DK.abrirDeFuera(x)).catch(e => toast(T('No se pudo abrir: ') + (e.message || e), 8000)); }); }
    } catch (e) { globalThis.calla?.(e); }
    toast(T('DUSKing listo · arrastra aquí tus temas'), 4200);
  },

  /* ---- DAWNING Y DUSKING, UNO AL LADO DEL OTRO ----
     Son dos ventanas de la misma página, y se hablan por un canal del
     navegador. Dos cosas: suena una, la última en la que se le dio a
     reproducir —la otra se para, salvo que esté grabando—; y cada una sabe si
     la otra está abierta, para traerla delante en vez de abrirla dos veces. */
  yo: DUSK ? 'dusking' : 'dawning',
  NOMBRE: { dawning: 'DAWning', dusking: 'DUSKing' },
  suena() { decir({ t: 'suena' }); },
  /* Lo que se dicen la ida y la vuelta: `DK.recados[t]`, quien lo atiende. */
  decir: m => decir(m), recados: {},
  /* ¿Está de verdad la otra? Puede haberse cerrado sin despedirse. */
  hayOtra: () => new Promise(res => {
    const r = setTimeout(() => { OTRA.alEstar = null; OTRA.abierta = false; res(false); }, 400);
    OTRA.alEstar = () => { clearTimeout(r); OTRA.alEstar = null; res(true); };
    decir({ t: 'hola' });
  }),
  abrir(cual) {
    if (cual === DK.yo) return;
    const N = window.dawningNativo;
    if (N && N.programa) { N.programa(cual); return; }
    const u = new URL(location.href);
    if (cual === 'dusking') u.searchParams.set('dusking', ''); else u.searchParams.delete('dusking');
    /* `noopener`: en su propio proceso, que dos ventanas del mismo se reparten
       el hilo y dibujar una cortaría el sonido de la otra. */
    const nueva = () => { window.open(u.href, '_blank', 'noopener,popup,width=' + Math.min(1600, screen.availWidth) + ',height=' + Math.min(1000, screen.availHeight)); };
    if (!OTRA.abierta) { nueva(); return; }
    /* Puede haberse cerrado sin despedirse: si no contesta, se abre. */
    const r = setTimeout(() => { OTRA.alEstar = null; OTRA.abierta = false; nueva(); }, 400);
    OTRA.alEstar = () => { clearTimeout(r); OTRA.alEstar = null; toast(T('{x} ya está abierto en otra ventana').replace('{x}', DK.NOMBRE[cual]), 4500); };
    decir({ t: 'ven' });
  },
  /* El principio del menú Ventana, el mismo en los dos. */
  menuProgramas: () => ['dawning', 'dusking'].map(k => [(k === DK.yo ? '● ' : '   ') + DK.NOMBRE[k], () => DK.abrir(k)])
};
const OTRA = { canal: null, abierta: false, alEstar: null };
const decir = m => { if (OTRA.canal) try { OTRA.canal.postMessage(Object.assign({ de: DK.yo }, m)); } catch (e) { globalThis.calla?.(e); } };
const ficha = t => {
  const c = clip(t);
  return { id: t.id, ini: c.start, fin: c.start + c.len, off: c.offset,
    firma: [c.bufId, c.start, c.offset, c.len, c.fin, c.fout, c.curvaE, c.curvaS, c.anticlicIni, c.anticlicFin, !!c.mute, c.gain || 0].join('|') };
};
try {
  OTRA.canal = typeof BroadcastChannel === 'function' && !TALLER ? new BroadcastChannel('dawning') : null;
  if (OTRA.canal) {
    OTRA.canal.onmessage = e => {
      const m = e.data || {};
      if (m.de === DK.yo || !DK.NOMBRE[m.de]) return;
      OTRA.abierta = m.t !== 'adios';
      if (m.t === 'hola') decir({ t: 'estoy' });
      else if (m.t === 'ven') { decir({ t: 'estoy' }); try { window.focus(); } catch (x) { globalThis.calla?.(x); } }
      else if (m.t === 'estoy' && OTRA.alEstar) OTRA.alEstar();
      else if (m.t === 'suena' && E && E.playing && !V.rec && !(typeof LZREC !== 'undefined' && LZREC.size)) {
        stop(); toast(T('Ahora suena {x}').replace('{x}', DK.NOMBRE[m.de]), 3000);
      }
      if (DK.recados[m.t]) DK.recados[m.t](m);
      if (DK.td) DK.td.oye(m);
    };
    addEventListener('pagehide', () => decir({ t: 'adios' }));
    addEventListener('pageshow', () => decir({ t: 'hola' }));
    decir({ t: 'hola' });
  }
} catch (e) { globalThis.calla?.(e); }

/* ---- los menús ---- */
DK.MENUS = {
  archivo: () => [
    ['Disco nuevo…', () => DK.nuevo(), '⌘N'],
    ['Carpeta de DAWning…', () => dwcDialogo(false)],
    ['Abrir disco…', () => DK.abrirDialogo(), '⌘O'],
    [DK.dir ? T('Guardar en «') + DK.dir.name + '»' : 'Guardar…', () => DK.guardar(), '⌘S'],
    ['Guardar en otra carpeta…', () => DK.guardar(true)],
    ['Quitar los audios sin usar…', DK.dir ? () => DK.limpiar() : null],
    ['Datos del disco…', () => DK.datosDialogo()],
    ['Publicar…', P.tracks.length ? () => DK.publicarDialogo() : null, '⇧⌘E'],
    ['Ver el último informe', DK.ultimaPublicacion() ? () => DK.verInforme() : null],
    ['Añadir proyectos de DAWning…', () => DK.anadirProyectosDialogo(), '⇧⌘I'],
    ['Añadir archivos de audio…', () => DK.anadirDialogo(), '⌘I'],
    ['Abrir carpeta de audio…', openFolder],
    ['Acerca de DAWning…', () => ACERCA.abrir()]
  ],
  editar: () => [
    ['Deshacer', () => H.undo(), '⌘Z'], ['Rehacer', () => H.redo(), '⇧⌘Z'], ['Historial de deshacer…', () => HIST.conmutar()],
    ['Grabar automatización', arecConmutar, '⇧F9']
  ],
  tema: () => {
    const t = DK.elegido(), i = t ? DK.indice(t.id) : -1, si = f => t ? f : null;
    return [
      ['Escuchar el tema', si(() => { DK.ir(DISCO.inicio(t)); if (!E.playing) play(); })],
      ['Escuchar su unión con el anterior', i > 0 ? () => DK.union(i, true) : null],
      ['Renombrar…', si(() => DK.renombrar(t.id)), 'F2'],
      ['Color', null, null, () => t ? DK.colores(t) : []],
      ['Datos del tema…', si(() => DK.datosDialogo(t.id))],
      ['Sustituir el audio…', si(() => DK.sustituir(t))],
      ['Sustituir por un proyecto de DAWning…', si(() => DK.sustituirPorProyecto(t))],
      ['Medir la sonoridad', t && MEDIDA.conEfectos(P, t) ? () => DK.medirTemas([t.id]) : null],
      ['Partir en el cabezal', DK.partible() ? DK.partir : null, '⌘E'],
      ['Subir un puesto', i > 0 ? () => DK.mover(i, i - 1) : null, '⌥↑'],
      ['Bajar un puesto', t && i < P.tracks.length - 1 ? () => DK.mover(i, i + 1) : null, '⌥↓'],
      ['Quitar los recortes', si(() => DK.sinRecortes(t))],
      ['Quitar del disco', si(() => DK.quitar(t.id)), '⌫'],
      /* Lo de su proyecto, si lo es (IDA Y VUELTA CON DAWNING). */
      ...(DK.registro(t) ? DK.menuProyecto(t).slice(0, 3) : [['Abrir en DAWning', null, 'W'], ['Refrescar su mezcla', null], ['Volver a la mezcla anterior', null]]),
      [(DK.haySolos() ? '● ' : '   ') + T('Refrescar solos al guardar en DAWning'), () => DK.solos(), null, null, 1]
    ];
  },
  ver: () => [
    ['Todo el disco', () => DK.verTodo(), 'F'], ['Sólo el tema elegido', DK.elegido() ? () => DK.verTema() : null, '⇧F'],
    ['Acercar', () => DK.zoom(1.5), '+'], ['Alejar', () => DK.zoom(1 / 1.5), '−'],
    [DK.autoVe ? 'Ocultar la automatización' : 'Enseñar la automatización', () => DK.verAuto(), '⇧A'],
    [($('#browser').classList.contains('plegado') ? '   ' : '● ') + T('Navegador'), () => plegarNavegador(), 'F3']
  ],
  audio: () => {
    const quiero = ['Ajustes de audio…', 'Salidas y escucha…', 'Detectar interfaces…', 'Diagnóstico de la cadena…', 'Diagnóstico de salidas…'];
    return MENUS.audio().filter(x => Array.isArray(x) && quiero.some(k => String(x[0]).endsWith(T(k)) || x[0] === k));
  },
  ventana: () => [...DK.menuProgramas(), '-', ...DK.menuMedidores(), ['TouchDAWn…', () => DK.td.dialogo()]],
  /* Sin lo que es del mezclador, que aquí no hay. */
  apariencia: () => MENUS.apariencia().filter(x => !Array.isArray(x) || !['Tiras del mezclador', 'Estilo de faders'].some(k => String(x[0]).startsWith(T(k)))),
  guia: () => MENUS.guia ? MENUS.guia() : []
};
DK.PLANO = {
  archivo: () => [
    { n: 'Disco', k: ['Disco nuevo…', 'Carpeta de DAWning…'] },
    { n: 'Abrir', quita: 1, k: ['Abrir disco…', 'Abrir carpeta de audio…'] },
    { n: 'Guardar', quita: 1, k: ['Guardar en «*', 'Guardar…', 'Guardar en otra carpeta…', 'Quitar los audios sin usar…'] },
    { n: 'Temas', k: ['Añadir proyectos de DAWning…', 'Añadir archivos de audio…'] },
    { n: 'Publicar', k: ['Datos del disco…', 'Publicar…', 'Ver el último informe'] },
    { n: 'Versión', k: ['Acerca de DAWning…'] }
  ],
  editar: () => [{ n: 'Deshacer', k: ['Deshacer', 'Rehacer', 'Historial de deshacer…'] }, { n: 'Grabación', k: ['Grabar automatización'], est: () => !!AREC.armado }],
  tema: () => {
    const t = DK.elegido();
    return [{ n: 'Tema', val: () => t ? escHtml((DK.indice(t.id) + 1) + ' · ' + t.name) : T('Ninguno elegido'), k: ['Escuchar el tema', 'Escuchar su unión con el anterior', 'Renombrar…', 'Color', 'Datos del tema…', 'Sustituir el audio…', 'Sustituir por un proyecto de DAWning…', 'Medir la sonoridad', 'Partir en el cabezal'] },
      { n: 'Proyecto de DAWning', k: ['Abrir en DAWning', 'Refrescar su mezcla', 'Volver a la mezcla anterior', 'Volver a la mezcla más nueva', 'Refrescar solos al guardar en DAWning'] },
      { n: 'Orden', k: ['Subir un puesto', 'Bajar un puesto', 'Quitar los recortes', 'Quitar del disco'] }];
  },
  ver: () => [{ n: 'Línea de tiempo', k: ['Todo el disco', 'Sólo el tema elegido', 'Acercar', 'Alejar', 'Enseñar la automatización', 'Ocultar la automatización'] }, { n: 'Panel', k: ['Navegador'] }],
  audio: () => [{ n: 'Ajustes', k: ['Ajustes de audio…', 'Salidas y escucha…', 'Detectar interfaces…'] }, { n: 'Diagnóstico', k: ['Diagnóstico de la cadena…', 'Diagnóstico de salidas…'] }],
  ventana: () => [{ n: 'Ventana', k: ['DAWning', 'DUSKing', 'Medidores en ventana propia…', 'Medidores en ventana flotante…', 'TouchDAWn…'] }],
  /* Aquí «Tema» es una canción: el de la interfaz se dice entero. */
  apariencia: () => MENU_PLANO.apariencia().map(q => q.n === 'Tema' ? Object.assign({}, q, { n: 'Tema de la interfaz' }) : q)
};

/* ---- los atajos ---- */
const G = 'DUSKing';
DK.ATAJOS = [
  { g: G, n: 'Abrir la guía', t: 'F1', key: 'F1', hacer: () => guiaAbrir('dusking') },
  { g: G, n: 'Plegar o desplegar el navegador', t: 'F3', key: 'F3', hacer: () => plegarNavegador() },
  { g: G, n: 'Reproducir / parar', t: 'Espacio', code: 'Space', hacer: () => E.playing ? stop() : play() },
  { g: G, n: 'Al tema anterior o al siguiente', t: '⌘← ⌘→', keys: ['ArrowLeft', 'ArrowRight'], meta: true, hacer: e => DK.salto(e.key === 'ArrowRight' ? 1 : -1) },
  { g: G, n: 'Al principio o al final del disco', t: '↖ ↘', keys: ['Home', 'End'], hacer: e => DK.ir(e.key === 'Home' ? 0 : DISCO.fin(P)) },
  { g: G, n: 'Repetir el tema', t: 'L', key: 'l', meta: false, alt: false, hacer: () => DK.repetir() },
  { g: G, n: 'Escuchar las uniones', t: 'U', key: 'u', meta: false, alt: false, hacer: () => DK.escucharUniones() },
  { g: G, n: 'Mover el tema en el disco', t: '⌥↑ ⌥↓', keys: ['ArrowUp', 'ArrowDown'], alt: true, meta: false, cuando: () => !!DK.elegido(),
    hacer: e => { const i = DK.indice(DK.sel), j = i + (e.key === 'ArrowUp' ? -1 : 1); if (j >= 0 && j < P.tracks.length) DK.mover(i, j); } },
  /* Las de la automatización, delante: con una curva entre manos, estas teclas son suyas. */
  { g: G, n: 'Mover el punto o el trozo elegido (con ⇧, más fino)', t: '← → ↑ ↓', keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], alt: false, meta: false, cuando: () => DK.autoElegido(), hacer: e => DK.autoAfina(e) },
  { g: G, n: 'Elegir el tema de arriba o el de abajo', t: '↑ ↓', keys: ['ArrowUp', 'ArrowDown'], alt: false, meta: false, cuando: () => P.tracks.length > 0,
    hacer: e => { const i = DK.indice(DK.sel), j = i < 0 ? 0 : clamp(i + (e.key === 'ArrowUp' ? -1 : 1), 0, P.tracks.length - 1); DK.elegir(P.tracks[j].id, true); } },
  { g: G, n: 'Empujar el tema una décima (con ⇧, una centésima)', t: '← →', keys: ['ArrowLeft', 'ArrowRight'], alt: false, meta: false, cuando: () => !!DK.elegido(),
    hacer: e => DK.empujar((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.01 : 0.1)) },
  { g: G, n: 'Renombrar el tema', t: 'F2', key: 'F2', cuando: () => !!DK.elegido(), hacer: () => DK.renombrar(DK.sel) },
  { g: G, n: 'Quitar el punto o los puntos del trozo elegido', t: '⌫', keys: ['Backspace', 'Delete'], meta: false, cuando: () => DK.autoVe && DK.autoFoco && V.pane !== 'ch', hacer: () => DK.autoBorra() },
  { doc: false, key: 'Escape', cuando: () => DK.autoElegido(), hacer: () => DK.autoSuelta() },
  { g: G, n: 'Quitar el tema del disco', t: '⌫', keys: ['Backspace', 'Delete'], meta: false, cuando: () => !!DK.elegido(), hacer: () => { if (!devElegidoBorrar()) DK.quitar(DK.sel); } },
  { doc: false, keys: ['Backspace', 'Delete'], meta: false, cuando: () => !DK.elegido(), hacer: () => { devElegidoBorrar(); } },
  { g: G, n: 'Mono, Atenuar, Sin efectos e Igualar nivel', t: 'M A S N', keys: ['m', 'a', 's', 'n'], meta: false, alt: false, shift: false,
    hacer: e => DK.oir({ m: 'mono', a: 'atenuar', s: 'sinEfectos', n: 'igualar' }[e.key.toLowerCase()]) },
  { g: G, n: 'Enseñar u ocultar la automatización', t: '⇧A', key: 'a', meta: false, alt: false, shift: true, hacer: () => DK.verAuto() },
  { g: G, n: 'Grabar automatización', t: '⇧F9', key: 'F9', shift: true, hacer: () => arecConmutar() },
  { g: G, n: 'La línea de tiempo o los dispositivos', t: 'D', key: 'd', meta: false, alt: false, hacer: () => DK.abajo(V.pane === 'ch' ? 'linea' : 'disp') },
  { g: G, n: 'Volver a medir desde ahora', t: 'R', key: 'r', meta: false, alt: false, shift: false, hacer: () => DK.reiniciar() },
  { g: G, n: 'Refrescar los temas cuyo proyecto ha cambiado', t: '⇧R', key: 'r', meta: false, alt: false, shift: true, hacer: () => DK.refrescar() },
  { g: G, n: 'Abrir en DAWning el proyecto del tema', t: 'W', key: 'w', meta: false, alt: false, cuando: () => !!DK.elegido(), hacer: () => DK.abrirProyecto() },
  { g: G, n: 'Publicar el disco', t: '⇧⌘E', key: 'e', meta: true, shift: true, hacer: () => DK.publicarDialogo() },
  { g: G, n: 'Partir el tema en el cabezal', t: '⌘E', key: 'e', meta: true, shift: false, hacer: () => DK.partir() },
  { g: G, n: 'Ver todo el disco, o con ⇧ sólo el tema elegido', t: 'F', key: 'f', meta: false, alt: false, hacer: e => e.shiftKey ? DK.verTema() : DK.verTodo() },
  { g: G, n: 'Acercar y alejar', t: '+ −', keys: ['+', '-', '='], meta: false, hacer: e => DK.zoom(e.key === '-' ? 1 / 1.5 : 1.5) },
  { g: G, n: 'Deshacer', t: '⌘Z', key: 'z', meta: true, shift: false, hacer: () => H.undo() },
  { g: G, n: 'Rehacer', t: '⇧⌘Z', key: 'z', meta: true, shift: true, hacer: () => H.redo() },
  { doc: false, key: 'y', meta: true, hacer: () => H.redo() },
  { g: G, n: 'Guardar el disco', t: '⌘S', key: 's', meta: true, hacer: e => DK.guardar(e.shiftKey) },
  { g: G, n: 'Abrir un disco', t: '⌘O', key: 'o', meta: true, hacer: () => DK.abrirDialogo() },
  { g: G, n: 'Añadir archivos de audio', t: '⌘I', key: 'i', meta: true, alt: false, shift: false, hacer: () => DK.anadirDialogo() },
  { g: G, n: 'Añadir proyectos de DAWning', t: '⇧⌘I', key: 'i', meta: true, alt: false, shift: true, hacer: () => DK.anadirProyectosDialogo() },
  { g: G, n: 'Disco nuevo', t: '⌘N / ⌥⌘N', nav: 1, code: 'KeyN', meta: true, shift: false, hacer: () => DK.nuevo() }
];
/* Con un diálogo delante, sólo los que lo cierran, que no son de esta tabla. */
DK.ATAJOS.forEach(a => { const c = a.cuando; a.cuando = e => !$('#veil').classList.contains('on') && (!c || c(e)); });
})(); // ── fin de los nombres propios
