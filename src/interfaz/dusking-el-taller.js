/* ============================ DUSKING · EL TALLER ============================
   Hacer la mezcla de un proyecto de DAWning SIN abrirlo en DAWning (Lord
   Labsubs, 24-dic-2026, la ida y vuelta entre los dos).

   Exportar usa lo que hay puesto en la página —el proyecto, sus audios, su mapa
   de tempo—, así que un proyecto que no es el de la página necesita una suya.
   Ésa es el taller: el mismo dawning.html abierto con `?taller=<ficha>`, que
   nadie ve. No abre ningún aparato, ni MIDI, ni guarda sesión: recibe un
   proyecto, lo mezcla con el mismo `renderRango` de Exportar y contesta con un
   WAV de 32 bits en coma flotante, a la frecuencia del motor de quien pide.
   Con el motor nativo, lo mismo: su propio motor aparte, con los plugins.

   · DÓNDE VIVE. En la aplicación, una ventana escondida (`dawningNativo.taller`),
     que es otro proceso: DUSKing sigue sonando y pintando. En el navegador, un
     marco escondido en la propia página.
   · UNO POR MEZCLA. Se abre, trabaja y se cierra: lo que ocupaba el proyecto se
     va con él. Van de uno en uno (`cola`), que cada mezcla ya usa todos los
     núcleos.
   · CÓMO SE HABLAN. Por un canal con su ficha, `dawning-taller-<ficha>`:
       taller → listo · va {f, fase} · hecha {…} · fallo {e} · vivo (cada 2 s)
       página → mezcla {caja, op}
     Cancelar es cerrarlo.
   · LA CAJA de un proyecto es lo que hace falta para abrirlo, ya leído: sus
     archivos (`File`), no sus asas. Los permisos los tiene la página, que es
     donde se da el clic. `DK.cajaDe` la hace.

   `DK.mezclar(op)` es la mezcla en sí, y la usan los dos caminos: el taller y
   Enviar a DUSKing, que mezcla el proyecto abierto en DAWning desde donde está. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const COLA = 8;                          // segundos que se dan a lo que queda sonando al final
const CALLA = Math.pow(10, -96 / 20);    // por debajo de esto, silencio
const SIN_NOTICIAS = 120000;             // lo que se espera a un taller que no dice nada

/* ---- la mezcla del proyecto que hay puesto (`P`) ---- */
/* Un limitador encendido en el máster: su nombre, para avisar. */
function limitadorDe(m) {
  let r = '';
  devsRecorrer({ chain: (m && m.chain) || [] }, d => {
    if (d.on === false) return false;
    const n = (d.params && d.params.pn) || '';
    if (d.type === 'limiter' || d.type === 'maxim') r = (DEVICES[d.type] && DEVICES[d.type].n) || d.type;
    else if (d.type === 'plugin' && /limit|maxim/i.test(n)) r = n;
    return !!r;
  });
  return r;
}
/* Lo que hay que saber de una mezcla además de cómo suena. */
function avisosDe(p) {
  const l = [];
  const n = devsProyecto(p).filter(({ d }) => d.on !== false && (d.type === 'plugin' || d.type === 'plugininst')).length;
  if (n && !exportarConMotor()) l.push(T('{n} plugin(s) no suenan: hace falta la aplicación con su motor nativo').replace('{n}', n));
  if (typeof extSinVuelta === 'function') { const x = extSinVuelta().length; if (x) l.push(T('{n} ExtInsert sin su vuelta grabada: suena la señal seca').replace('{n}', x)); }
  return l;
}
/* Dónde acaba lo que queda sonando detrás de `cuerpo`: donde se calla o, si algo
   no se calla nunca, donde deja de bajar, y ahí se apaga. */
function finDeCola(ch, cuerpo, sr) {
  const L = ch[0].length; let n = L;
  while (n > cuerpo && Math.abs(ch[0][n - 1]) < CALLA && Math.abs(ch[1][n - 1]) < CALLA) n--;
  if (n > L - sr / 10 && n > cuerpo) {
    /* Hay algo que no se calla —el ruido de un plugin, un zumbido, un generador—: la
       cola acaba donde deja de bajar, apagándose. */
    const q = Math.round(sr / 20), niv = [];
    for (let i = cuerpo; i + q <= L; i += q) niv.push(gainToDb(Math.max(picoDe(ch.map(c => c.subarray(i, i + q))), 1e-9)));
    const fin = niv.slice(-20).sort((x, y) => x - y)[Math.min(niv.length, 20) >> 1]; let j = niv.length;
    while (j > 0 && niv[j - 1] < fin + 3) j--;
    n = Math.min(L, cuerpo + (j + 10) * q); const f = Math.min(Math.round((j ? 1 : 0.5) * sr), n - cuerpo);
    for (const c of ch) for (let i = 0; i < f; i++) c[n - f + i] *= Math.cos((i + 1) / f * Math.PI / 2);
  } else if (n > cuerpo) n = Math.min(L, n + Math.round(sr / 20));
  return n;
}
/* La canción entera —o su bucle—, con el máster o sin sus efectos, y lo que
   quede sonando al final hasta que se calle. */
async function mezclar(op, onProg, cancelado) {
  const { a, b } = rangoExport(op.rango === 'loop' ? 'loop' : 'todo');
  const pr = Object.assign({}, P, op.master === false ? { master: Object.assign({}, P.master, { chain: [] }) } : null);
  /* Del bucle, sólo el bucle: un clip que sigue más allá se corta ahí, y lo que
     suena después es lo que resuena. */
  if (op.rango === 'loop') pr.tracks = P.tracks.map(t => Object.assign({}, t, { clips: t.clips.filter(c => c.start < b).map(c => c.start + c.len > b + 1e-9 ? Object.assign({}, c, { len: b - c.start, fout: 0 }) : c) }));
  const r = await renderRango(op.sr, a, b, COLA, null, onProg, cancelado, { proyecto: pr });
  const ch = [r.getChannelData(0), r.getChannelData(1)], cuerpo = Math.min(r.length, Math.round(E.durEntre(a, b) * op.sr));
  const n = finDeCola(ch, cuerpo, op.sr);
  const chans = ch.map(c => c.subarray(0, n)), trozos = [];
  if (!await codificarExport(chans, { fmt: 'wav', bits: 32, sr: op.sr }, x => { trozos.push(x); }, cancelado)) throw new Error('cancelado');
  return { wav: new Blob(trozos, { type: 'audio/wav' }), dur: n / op.sr, sr: op.sr, pico: gainToDb(picoDe(chans)),
    limitador: op.master === false ? '' : limitadorDe(P.master), avisos: avisosDe(P) };
}

/* ---- la caja ---- */
const RE_CARPETA = /\s+Project$/i, RE_PAQUETE = /\.(dawnpack|zip)$/i, RE_SUELTO = /\.dawning$/i;
/* ¿Qué clase de proyecto es un asa (o un archivo)? '' si no lo es. */
async function tipoDe(h) {
  if (h.kind === 'directory') { try { await h.getFileHandle('proyecto.dawning'); return 'carpeta'; } catch (e) { return ''; } }
  return /\.dawnpack$/i.test(h.name) ? 'paquete' : RE_SUELTO.test(h.name) ? 'dawning' : '';
}
const nombreDe = n => String(n).replace(RE_CARPETA, '').replace(RE_PAQUETE, '').replace(RE_SUELTO, '').trim() || 'Proyecto';
const archivoDe = h => h.getFile ? h.getFile() : Promise.resolve(h);
/* El sello de guardado de un proyecto: va en los primeros bytes de su sobre, así
   que se lee sin abrirlo. Uno de antes de tenerlo, por la fecha del archivo. */
async function selloDe(tipo, h) {
  let f = await archivoDe(tipo === 'carpeta' ? await h.getFileHandle('proyecto.dawning') : h), txt;
  const t = f.lastModified;
  if (tipo === 'paquete') { const e = (await zipIndice(f) || new Map()).get('proyecto.dawning'); if (e) f = f.slice(e.o, e.o + e.n); }
  txt = await f.slice(0, 600).text();
  const m = /"guardado"\s*:\s*"([^"]+)"/.exec(txt);
  return m ? m[1] : String(t);
}
async function cajaDe(tipo, h) {
  const c = { tipo, nombre: nombreDe(h.name), proyecto: null, audios: [], guardado: await selloDe(tipo, h) };
  if (tipo !== 'carpeta') { c.proyecto = await archivoDe(h); return c; }
  c.proyecto = await (await h.getFileHandle('proyecto.dawning')).getFile();
  let j; try { j = JSON.parse(await c.proyecto.text()); } catch (e) { throw new Error(T('no se puede leer') + ' ' + h.name); }
  let s = null; try { s = await h.getDirectoryHandle('Samples'); } catch (e) { s = null; }
  if (s) for (const a of j.assets || []) {
    try { c.audios.push([a.file, await (await s.getFileHandle(String(a.file).replace(/^Samples\//, ''))).getFile()]); } catch (e) { globalThis.calla?.(e); }
  }
  return c;
}

/* ---- quien pide ---- */
let cola = Promise.resolve();
const canalDe = f => new BroadcastChannel('dawning-taller-' + f);
/* Abre un taller y devuelve cómo se cierra. */
function abrirTaller(ficha) {
  const N = window.dawningNativo;
  if (N && N.taller) { N.taller.abrir(ficha); return () => N.taller.cerrar(ficha); }
  const u = new URL(location.href); u.search = '?taller=' + ficha; u.hash = '';
  const m = document.createElement('iframe');
  m.setAttribute('aria-hidden', 'true'); m.tabIndex = -1; m.className = 'dktaller'; m.src = u.href;
  document.body.appendChild(m);
  return () => m.remove();
}
function encargar(caja, op, onVa, cancelado) {
  return new Promise((ok, ko) => {
    const ficha = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), canal = canalDe(ficha);
    let cierra = () => {}, ultimo = Date.now(), reloj = 0, fin = false;
    const acabar = (fn, x) => { if (fin) return; fin = true; clearInterval(reloj); canal.close(); try { cierra(); } catch (e) { globalThis.calla?.(e); } fn(x); };
    canal.onmessage = async ({ data: m }) => {
      ultimo = Date.now();
      if (m.t === 'listo') canal.postMessage({ t: 'mezcla', caja, op });
      else if (m.t === 'va') onVa(m.f, m.fase);
      else if (m.t === 'fallo') acabar(ko, new Error(m.e));
      else if (m.t === 'hecha') {
        /* Leída entera antes de cerrar: lo que no haya cruzado se iría con él. */
        try { const b = await m.r.wav.arrayBuffer(); acabar(ok, Object.assign(m.r, { wav: new Blob([b], { type: 'audio/wav' }) })); } catch (e) { acabar(ko, e); }
      }
    };
    reloj = setInterval(() => {
      if (cancelado()) acabar(ko, new Error('cancelado'));
      else if (Date.now() - ultimo > SIN_NOTICIAS) acabar(ko, new Error(T('la mezcla no contesta')));
    }, 100);
    cierra = abrirTaller(ficha);
  });
}

/* ---- el taller por dentro ---- */
async function abrir(caja) {
  let j, bytes = async () => null, blob = null;
  if (caja.tipo === 'paquete') ({ j, bytes, blob } = await leerPaquete(caja.proyecto));
  else {
    j = JSON.parse(await caja.proyecto.text());
    if (caja.tipo === 'carpeta') {
      const hay = new Map(caja.audios);
      bytes = async p => hay.has(p) ? new Uint8Array(await hay.get(p).arrayBuffer()) : null;
      blob = async p => hay.has(p) ? { f: hay.get(p), h: null } : null;
    }
  }
  P = migrarProyecto(j).proj; tempoInvalidar();
  /* Un motor sin montar: sabe cuánto dura cada cosa y no hace nada más. */
  E = new Engine(ctx, P, { offline: true });
  const faltan = await cargarAudios(j, bytes, blob);
  [...P.tracks, ...(P.returns || []), P.master].forEach(c => { if (c) autoPodar(c); });
  if (typeof rmpReabrirDisco === 'function') await rmpReabrirDisco(false);
  return faltan;
}
async function arrancar() {
  const canal = canalDe(TALLER), di = m => canal.postMessage(m);
  setInterval(() => di({ t: 'vivo' }), 2000);
  /* Aquí no hay a quién avisar: lo que diga la mezcla va con ella. */
  const dicho = []; let atiende = false;
  toast = (m, ms) => { if (atiende && ms >= 5000) dicho.push(String(m)); };
  DWC_PREGUNTAR = false;
  await dwcArrancar().catch(e => { globalThis.calla?.(e); });           // las copias de trabajo y, para ARA, la ruta
  ctx = new OfflineAudioContext(2, 128, AUD.sr);
  canal.onmessage = async ({ data: m }) => {
    if (m.t !== 'mezcla') return;
    canal.onmessage = null;
    try {
      ctx = new OfflineAudioContext(2, 128, m.op.sr);
      di({ t: 'va', f: 0, fase: 'abre' });
      const faltan = await abrir(m.caja);
      atiende = true; let antes = 0;
      const r = await mezclar(m.op, f => { const t = performance.now(); if (t - antes > 90) { antes = t; di({ t: 'va', f, fase: 'mezcla' }); } }, () => false);
      r.avisos = r.avisos.concat(dicho); r.faltan = faltan.length;
      di({ t: 'hecha', r });
    } catch (e) { console.error(e); di({ t: 'fallo', e: String((e && e.message) || e) }); }
  };
  di({ t: 'listo' });
}

Object.assign(DK, {
  mezclar, finDeCola, avisosDe, limitadorDe, cajaDe, selloDe, tipoDe, nombreDe, taller: arrancar,
  /* La mezcla de un proyecto que no está abierto. `asa()`, que se llama cuando le
     toca, da su caja: así un proyecto guardado mientras esperaba entra como está. */
  mezclarFuera(asa, op, onVa, cancelado) {
    const yo = cola.then(async () => { if (cancelado()) throw new Error('cancelado'); const c = await asa(); return Object.assign(await encargar(c, op, onVa, cancelado), { guardado: c.guardado, nombre: c.nombre }); });
    cola = yo.catch(e => { globalThis.calla?.(e); });       // el fallo es de quien la pidió; la siguiente sigue
    return yo;
  }
});
})(); // ── fin de los nombres propios
