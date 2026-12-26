/* ============================ DUSKING · IDA Y VUELTA CON DAWNING ============================
   Los temas que son proyectos de DAWning (Lord Labsubs, 24-dic-2026: «desde
   DUSKing tengo que poder volver a abrir los proyectos en DAWning, editarlos,
   guardarlos y que se actualicen en DUSKing»). Esta parte es la de DUSKing; la
   de DAWning es ENVIAR A DUSKING.

   EL ENLACE. Un tema suena siempre con un audio; si ese audio es la mezcla de
   un proyecto, `t.dusk.k` dice cuál, y lo que se sabe de él está en
   `P.dusking.proys[k]`: qué proyecto es y dónde está, el sello con el que se
   guardó cuando se mezcló, cómo se mezcló —con su máster o sin él, entero o su
   bucle— y la mezcla de antes, para poder volver. Un tema partido en dos son
   dos temas con el mismo `k`: se refrescan juntos.

   DÓNDE ESTÁ. Una página no ve rutas. Del proyecto se guardan dos cosas: su
   sitio DENTRO de la carpeta de DAWning (`ruta`), que vale en otro ordenador y
   no pide permisos aparte, y su asa, en este navegador (`sesion/duskProy:<k>`).
   Si no vale ninguna, el tema sigue sonando con su mezcla y se pregunta dónde
   está el proyecto.

   EL ESTADO no se guarda: sale de comparar el sello de la mezcla con el que
   lleva ahora el proyecto (`DK.selloDe`, sus primeros bytes). Se mira al abrir
   el disco, al volver a la ventana y cuando DAWning dice que ha guardado.

   LAS MEZCLAS las hace EL TALLER, de una en una (`TRABAJOS`). Lo que llega
   entra como un paso de deshacer y no toca nada más: el orden, las pausas, los
   fundidos, la ganancia, los efectos y lo recortado por cada lado se quedan. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const ASA = 'duskProy:', SOLOS = 'dawning.dusk.solos', PROYECTOS = 'Proyectos';
const DE_LA_MEZCLA = ['bufId', 'dur', 'arch', 'guardado', 'master', 'rango', 'n', 'hecha', 'avisos', 'faltan', 'limitador'];
const TRABAJOS = [];                     // lo que se está mezclando o espera: ver `encargar`
const SELLOS = new Map();                // k → { e: 'ok' | 'permiso' | 'falta', s: su sello de ahora }
const ASAS = new Map();                  // k → { tipo, h }, la que ha valido
const NUMS = new Map();                  // k → la última mezcla numerada, para no repetir nombre tras deshacer
const PROBADOS = new Set();              // k|sello que ya se ha refrescado solo
const CELDAS = new Set();                // las pastillas de estado que hay pintadas
let PEDIDOS = 0;                         // cuántas mezclas van en esta tanda

const proys = () => P.dusking.proys || (P.dusking.proys = {});
const registro = t => (t && t.dusk && t.dusk.k && proys()[t.dusk.k]) || null;
const temasDe = k => P.tracks.filter(t => t.dusk.k === k);
const usados = () => [...new Set(P.tracks.map(t => t.dusk.k).filter(k => k && proys()[k]))];
const trabajoDe = t => TRABAJOS.find(j => (j.tema && j.tema === t.id) || (j.k && j.k === t.dusk.k)) || null;
const corto = n => DK.nombreDe(n);
const pct = j => j.x == null ? T('En cola') : j.fase === 'abre' ? T('Abriendo') : Math.floor(j.x * 100) + ' %';
let solos = false; try { solos = localStorage.getItem(SOLOS) === '1'; } catch (e) { globalThis.calla?.(e); }

/* ---- dónde está el proyecto ---- */
async function porRuta(r) {
  if (!r.ruta || !r.ruta.length || DWC.estado !== 'abierta') return null;
  try {
    let d = DWC.dir; for (const x of r.ruta.slice(0, -1)) d = await d.getDirectoryHandle(x);
    const n = r.ruta[r.ruta.length - 1], h = r.tipo === 'carpeta' ? await d.getDirectoryHandle(n) : await d.getFileHandle(n);
    return { tipo: r.tipo, h };
  } catch (e) { return null; }
}
const rutaDe = async h => { try { return DWC.estado === 'abierta' ? await DWC.dir.resolve(h) : null; } catch (e) { return null; } };
/* El asa de un proyecto, o { permiso: 1 } si hace falta darlo; `pedir`, con un
   clic de por medio. Null si no se sabe dónde está. */
async function asaDe(k, pedir) {
  const r = proys()[k]; if (!r) return null;
  if (ASAS.has(k)) return ASAS.get(k);
  if (pedir && r.ruta && DWC.estado === 'pedir') await dwcReabrir();
  let a = await porRuta(r), sinPermiso = !a && !!r.ruta && DWC.estado === 'pedir';
  if (!a) {
    let g = null; try { g = await idbLeer('sesion', ASA + k); } catch (e) { g = null; }
    if (g && g.h) try {
      let p = g.h.queryPermission ? await g.h.queryPermission({ mode: 'read' }) : 'granted';
      if (p !== 'granted' && pedir) p = await g.h.requestPermission({ mode: 'read' });
      if (p === 'granted') a = { tipo: g.tipo, h: g.h }; else if (p === 'prompt') sinPermiso = true;
    } catch (e) { globalThis.calla?.(e); }
  }
  if (!a) return sinPermiso ? { permiso: 1 } : null;
  ASAS.set(k, a);
  return a;
}
/* Este proyecto está aquí: su asa, y su sitio en la carpeta de DAWning. */
async function apuntar(k, r, tipo, h) {
  r.tipo = tipo; r.nombre = h.name; r.ruta = await rutaDe(h);
  ASAS.set(k, { tipo, h });
  if (h.kind) idbGuardar('sesion', ASA + k, { tipo, h }).catch(e => { globalThis.calla?.(e); });
}
/* ¿Está ya en el disco? Su `k`. */
async function kDe(h) {
  if (!h.isSameEntry) return null;
  for (const k of usados()) { const a = await asaDe(k); try { if (a && a.h && a.h.kind === h.kind && await a.h.isSameEntry(h)) return k; } catch (e) { globalThis.calla?.(e); } }
  return null;
}

/* ---- ¿ha cambiado? ---- */
let MIRANDO = null, OTRA_VEZ = false;
async function deUno(k) {
  for (let i = 0; i < 2; i++) {
    const a = await asaDe(k); if (!a) return { e: 'falta' }; if (a.permiso) return { e: 'permiso' };
    /* Un asa que ya no vale —movido, borrado— se suelta y se busca otra vez. */
    try { return { e: 'ok', s: await DK.selloDe(a.tipo, a.h) }; } catch (e) { ASAS.delete(k); }
  }
  return { e: 'falta' };
}
async function mirarTodos() {
  do {
    OTRA_VEZ = false; let cambia = false;
    for (const k of usados()) {
      const v = await deUno(k), a = SELLOS.get(k);
      if (!a || a.e !== v.e || a.s !== v.s) { SELLOS.set(k, v); cambia = true; }
    }
    if (cambia) invalidar('lanes');
  } while (OTRA_VEZ);
}
function mirar() {
  OTRA_VEZ = true;
  if (!MIRANDO) MIRANDO = Promise.resolve().then(mirarTodos).catch(e => { console.warn('DUSKing · proyectos:', e); }).then(() => { MIRANDO = null; refrescarSolos(); });
  return MIRANDO;
}
/* 'audio' (no es un proyecto) · 'dia' · 'cambio' · 'permiso' · 'falta' · 'mira' (aún no se sabe) */
function estadoDe(t) {
  const r = registro(t); if (!r) return 'audio';
  const s = SELLOS.get(t.dusk.k); if (!s) return 'mira';
  return s.e !== 'ok' ? s.e : s.s === r.guardado ? 'dia' : 'cambio';
}
const cambiados = () => usados().filter(k => { const s = SELLOS.get(k); return s && s.e === 'ok' && s.s !== proys()[k].guardado && !TRABAJOS.some(j => j.k === k); });
function refrescarSolos() {
  if (!solos) return;
  const l = cambiados().filter(k => !PROBADOS.has(k + '|' + SELLOS.get(k).s));
  l.forEach(k => PROBADOS.add(k + '|' + SELLOS.get(k).s));
  if (l.length) refrescar(l);
}

/* ---- las mezclas ----
   Un trabajo: { k } refresca un proyecto; { nuevo, nombre, tras } es un tema que
   aún no está —su fila se ve, detrás del tema `tras`—; { tema } le cambia el
   audio a uno; { viene } lo está mezclando DAWning y aquí sólo se enseña.
   `x`, por dónde va: null, en cola. */
function encargar(j) {
  Object.assign(j, { id: Math.random().toString(36).slice(2), x: null, fase: '', fuera: false });
  if (!TRABAJOS.length) PEDIDOS = 0;
  PEDIDOS++; TRABAJOS.push(j); invalidar('lanes');
  let antes = '';
  return DK.mezclarFuera(j.caja, { sr: ctx ? ctx.sampleRate : AUD.sr, master: j.master, rango: j.rango }, (f, fase) => {
    j.x = f; j.fase = fase; const v = pct(j); if (v !== antes) { antes = v; pintarEstados(); }
  }, () => j.fuera).then(async r => {
    if (j.fuera) return;
    const m = await entrar(j.nombre, j.num(), r); if (!m || j.fuera) return;
    Object.assign(m, { master: j.master, rango: j.rango });
    await j.fin(m);
    const dice = [r.faltan ? T('faltan {n} audio(s) en el proyecto').replace('{n}', r.faltan) : '', ...r.avisos].filter(Boolean);
    if (dice.length) toast('«' + corto(j.nombre) + '»: ' + dice.join(' · '), 9000);
  }).catch(e => {
    if (j.fuera) return;
    console.warn('DUSKing · mezclar:', e); toast(T('No se ha podido mezclar «{x}»: ').replace('{x}', corto(j.nombre)) + (e.message || e), 9000);
  }).finally(() => { quitarTrabajo(j); mirar(); });
}
function quitarTrabajo(j) { j.fuera = true; const i = TRABAJOS.indexOf(j); if (i >= 0) { TRABAJOS.splice(i, 1); invalidar('lanes'); } }
/* La mezcla recién hecha, a los audios del disco. Con el nombre que llevará su
   archivo en Mezclas/. Larga se lee del disco, como cualquier otra. */
async function entrar(proyecto, n, r) {
  const arch = safeName(corto(proyecto) + ' mezcla ' + n) + '.wav', f = new File([r.wav], arch, { type: 'audio/wav' });
  const d = await clipDiscoDeArchivo(arch, { f, h: null });
  let id = d && d.id;
  if (!id) { const b = new Uint8Array(await f.arrayBuffer()); id = addBuffer(await decodificarAudio(b.slice(0).buffer, arch), arch, b); }
  return { bufId: id, dur: BUFFERS.get(id).duration, arch, n, guardado: r.guardado, hecha: Date.now(), avisos: r.avisos || [], faltan: r.faltan || 0, limitador: r.limitador || '' };
}
function numero(k) {
  const r = k && proys()[k], n = Math.max(NUMS.get(k) || 0, r ? r.n || 0 : 0, r && r.antes ? r.antes.n || 0 : 0) + 1;
  if (k) NUMS.set(k, n); return n;
}
const laMezcla = r => Object.fromEntries(DE_LA_MEZCLA.map(c => [c, r[c]]));
/* Otra mezcla para los temas de un proyecto. Lo recortado por cada lado se
   queda recortado; donde un tema se partió en dos, el corte no se mueve. */
function cambiar(k, m, txt) {
  H.push(txt);
  const r = proys()[k], antes = laMezcla(r);
  Object.assign(r, laMezcla(m), { antes });
  ponerEn(temasDe(k), m); DK.asentar(); renderBrowser();
}
function ponerEn(ts, m) {
  const era = new Map(ts.map(t => { const c = clip(t); return [t, { a: c.offset, b: c.offset + c.len, dur: t.dusk.dur }]; }));
  ts.forEach(t => {
    const c = clip(t), q = era.get(t), corte = ts.some(u => u !== t && Math.abs(era.get(u).a - q.b) < 1e-3);
    c.bufId = m.bufId; t.dusk.arch = m.arch; t.dusk.dur = m.dur;
    c.offset = Math.min(q.a, Math.max(0, m.dur - DISCO.MINIMO));
    c.len = Math.max(DISCO.MINIMO, Math.min(m.dur, corte ? q.b : m.dur - (q.dur - q.b)) - c.offset);
  });
}
/* Lo que el disco sabrá de un proyecto recién mezclado. Quien lo use lo pone en
   `proys()[k]` dentro de su paso de deshacer. */
async function enlazar(tipo, h, m) {
  const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 7), r = Object.assign({}, laMezcla(m));
  NUMS.set(k, m.n); SELLOS.set(k, { e: 'ok', s: m.guardado });
  await apuntar(k, r, tipo, h);
  return { k, r };
}
const nuevoDe = (m, nombre, q) => ({ id: m.bufId, dur: m.dur, arch: m.arch, nombre, k: q ? q.k : undefined });
const conSuProyecto = q => ({ hacer: q ? () => { proys()[q.k] = q.r; } : null, elige: !DK.sel });
function refrescar(ks, op) {
  ks.filter(k => proys()[k] && !TRABAJOS.some(j => j.k === k)).forEach(k => {
    const r = proys()[k];
    encargar(Object.assign({ k, nombre: r.nombre, master: r.master !== false, rango: r.rango || 'todo', num: () => numero(k),
      caja: async () => { const a = await asaDe(k); if (!a || a.permiso) throw new Error(T('no se encuentra el proyecto')); return DK.cajaDe(a.tipo, a.h); },
      fin: m => {
        /* Mientras se mezclaba, el tema puede haberse ido del disco. */
        if (!proys()[k] || !temasDe(k).length) return;
        cambiar(k, m, T('Refrescar «{x}»').replace('{x}', corto(r.nombre)));
        toast(T('«{x}» suena con su mezcla de ahora').replace('{x}', corto(r.nombre)));
      } }, op));
  });
}
/* Los proyectos `l` = [{ tipo, h }], a partir del puesto `i`. */
async function anadirProyectos(l, i) {
  let tras = i > 0 && P.tracks[i - 1] ? P.tracks[i - 1].id : null;
  for (const { tipo, h } of l) {
    /* El que ya está en el disco entra con la mezcla que tiene. */
    const ya = await kDe(h);
    if (ya) {
      const r = proys()[ya], j = tras ? DK.indice(tras) + 1 : 0;
      tras = DK.insertar([nuevoDe(r, corto(r.nombre), { k: ya })], j)[0].id;
      continue;
    }
    const j = { nuevo: true, nombre: h.name, tras, master: true, rango: 'todo', num: () => 1, caja: () => DK.cajaDe(tipo, h),
      fin: async m => {
        const q = await enlazar(tipo, h, m), n = j.tras ? DK.indice(j.tras) + 1 : 0;
        const [t] = DK.insertar([nuevoDe(m, corto(h.name), q)], j.tras && !n ? P.tracks.length : n, conSuProyecto(q));
        /* Los que esperaban detrás del mismo tema van ahora detrás de éste. */
        TRABAJOS.slice(TRABAJOS.indexOf(j) + 1).forEach(x => { if (x.nuevo && x.tras === j.tras) x.tras = t.id; });
      } };
    encargar(j);
  }
}
/* La mezcla de un proyecto en lugar del audio de un tema, con sus pausas, sus
   fundidos y sus efectos. */
function ponerProyecto(t, tipo, h) {
  encargar({ tema: t.id, nombre: h.name, master: true, rango: 'todo', num: () => 1, caja: () => DK.cajaDe(tipo, h),
    fin: async m => {
      const q = await enlazar(tipo, h, m), u = P.tracks[DK.indice(t.id)]; if (!u) return;
      DK.editar('Sustituir el audio', () => { proys()[q.k] = q.r; u.dusk.k = q.k; ponerEn([u], m); }); renderBrowser();
      toast(T('«{x}» suena ahora con {y}').replace('{x}', u.name).replace('{y}', h.name));
    } });
}

/* ---- buscar un proyecto que no está donde estaba ---- */
async function elegirProyecto(tipo) {
  try {
    if (tipo === 'carpeta') return { tipo, h: await window.showDirectoryPicker({ id: 'dusking-proyectos', mode: 'read' }) };
    const [h] = await window.showOpenFilePicker({ id: 'dusking-proyectos', types: [{ description: 'DAWning', accept: { 'application/octet-stream': ['.dawnpack', '.dawning'] } }] });
    return { tipo: await DK.tipoDe(h), h };
  } catch (e) { return null; }
}
async function buscar(k) {
  const r = proys()[k]; if (!r) return;
  const que = await elegirEntre('¿Dónde está el proyecto?', `<p>${escHtml(T('DUSKing no encuentra «{x}». El tema sigue sonando con su última mezcla.').replace('{x}', r.nombre))}</p>`,
    ['Cancelar', 'Dejarlo como audio', r.tipo === 'carpeta' ? 'Elegir su carpeta…' : 'Elegir su archivo…'], 2);
  if (que === 1) { DK.editar('Dejarlo como audio', () => { temasDe(k).forEach(t => { delete t.dusk.k; }); }); return; }
  if (que !== 2) return;
  const q = await elegirProyecto(r.tipo); if (!q) return;
  if (!q.tipo || (q.tipo === 'carpeta' && await DK.tipoDe(q.h) !== 'carpeta')) { toast(T('En «{x}» no hay ningún proyecto de DAWning').replace('{x}', q.h.name), 7000); return; }
  await apuntar(k, r, q.tipo, q.h); marcarModificado(); mirar();
}
async function permitir(k) { await asaDe(k, true); await mirar(); }

/* ---- los proyectos que se pueden añadir ----
   Los de Proyectos, en la carpeta de DAWning, también dentro de una carpeta
   que los agrupe; y los recientes de DAWning que estén en otro sitio. */
let LISTA = [];
async function losDeLaCarpeta() {
  const raiz = await dwcSub(PROYECTOS), l = [];
  const andar = async (d, hondo, dentro) => {
    for await (const h of d.values()) {
      if (h.name[0] === '.' || l.length > 600) continue;
      const tipo = await DK.tipoDe(h);
      if (tipo) l.push({ tipo, h, n: dentro + h.name }); else if (h.kind === 'directory' && hondo) await andar(h, hondo - 1, dentro + h.name + '/');
    }
  };
  if (raiz) try { await andar(raiz, 1, ''); } catch (e) { globalThis.calla?.(e); }
  return l.sort((a, b) => corto(a.h.name).localeCompare(corto(b.h.name), undefined, { numeric: true }));
}
let LEIDA = '';
async function leerLista() {
  const l = await losDeLaCarpeta(), firma = DWC.estado + '|' + l.map(x => x.n).join('|');
  LISTA = l; if (firma !== LEIDA) { LEIDA = firma; renderBrowser(); }
}
/* El diálogo. `uno`: se elige uno, para sustituir. */
function dialogo(titulo, uno, va) {
  if (!window.showDirectoryPicker) { toast(T('Este navegador no deja abrir carpetas. Con Chrome, con Edge o con la aplicación, sí.'), 7000); return; }
  const elegidos = new Set();
  const dar = l => { closeModal(); if (l.length) va(l); };
  const otro = async tipo => { const q = await elegirProyecto(tipo); if (!q) return; if (!q.tipo || !await DK.tipoDe(q.h)) { toast(T('En «{x}» no hay ningún proyecto de DAWning').replace('{x}', q.h.name), 7000); return; } dar([q]); };
  const m = modal(T(titulo), `<div class="dkdiscos">${T('Buscando tus proyectos…')}</div>
    <div class="note-box">${T('DUSKing hace la mezcla de cada uno, con su máster de DAWning. Si luego lo cambias y lo guardas, el tema te lo dice.')}</div>`, [
    ['Otra carpeta…', () => otro('carpeta')], ['Un paquete o archivo…', () => otro('paquete')],
    ...(uno ? [] : [['Añadir', () => dar([...elegidos]), true, 'dkAnade']])]);
  const caja = m.querySelector('.dkdiscos'), ok = m.querySelector('#dkAnade');
  const cuenta = () => { if (!ok) return; ok.disabled = !elegidos.size; ok.textContent = elegidos.size > 1 ? T('Añadir {n}').replace('{n}', elegidos.size) : T('Añadir'); };
  const pon = async () => {
    const l = await losDeLaCarpeta(), otros = [];
    for (const r of await recientesLeer()) if (!await rutaDe(r.h)) otros.push({ tipo: r.tipo, h: r.h, fuera: true });
    if (!caja.isConnected) return;
    caja.innerHTML = '';
    const fila = (n, dice, fn) => { const b = elx('button'), s = elx('span'), i = elx('small'); b.type = 'button'; s.textContent = n; i.textContent = dice; b.append(s, i); b.onclick = () => fn(b); caja.append(b); return b; };
    if (DWC.estado === 'pedir') fila(T('Dar permiso a «{x}»').replace('{x}', DWC.dir.name), T('para ver tus proyectos'), async () => { if (await dwcReabrir()) pon(); });
    [...l, ...otros].forEach(q => {
      const entra = async () => { if (!q.fuera) return true; try { return await q.h.requestPermission({ mode: 'read' }) === 'granted' && !!await DK.tipoDe(q.h); } catch (e) { return false; } };
      const b = fila(corto(q.h.name), q.fuera ? T('en otra carpeta') : q.tipo === 'paquete' ? 'dawnpack' : q.tipo === 'dawning' ? 'dawning' : '', async () => {
        if (!elegidos.has(q) && !await entra()) { toast(T('Sin permiso para abrir «{x}»').replace('{x}', q.h.name), 5000); return; }
        if (uno) { dar([q]); return; }
        if (elegidos.has(q)) elegidos.delete(q); else elegidos.add(q);
        b.setAttribute('aria-pressed', elegidos.has(q) ? 'true' : 'false'); cuenta();
      });
      if (!uno) b.setAttribute('aria-pressed', 'false');
    });
    if (!caja.children.length) { const n = elx('div', 'note-box'); n.textContent = T('Aún no hay proyectos en la carpeta Proyectos de DAWning. Si tienes alguno en otro sitio, elígelo con «Otra carpeta…».'); caja.append(n); }
    cuenta(); const b = caja.querySelector('button'); if (b) b.focus();
  };
  cuenta(); pon();
}

/* ---- pintar ---- */
/* La pastilla de la columna Estado, que es también el botón de lo que toca. */
const DICE = {
  audio: ['Audio', 'Es un archivo de audio. Pulsa para cambiarlo por un proyecto de DAWning o por otro archivo'],
  dia: ['Al día', 'Suena la última versión guardada de su proyecto'],
  cambio: ['Ha cambiado', 'Has guardado su proyecto en DAWning después de esta mezcla. Pulsa para volver a mezclarlo'],
  permiso: ['Sin permiso', 'El navegador pide permiso para leer su proyecto. Pulsa para dárselo'],
  falta: ['No está', 'Su proyecto no está donde estaba. El tema sigue sonando con su mezcla. Pulsa para decir dónde está'],
  mira: ['…', '']
};
function celdaEstado(t) {
  const b = elx('button', 'dkest'); b.type = 'button';
  b.onpointerdown = e => e.stopPropagation();
  b.onclick = e => {
    e.stopPropagation(); DK.elegir(t.id);
    const j = trabajoDe(t), k = t.dusk.k, s = estadoDe(t);
    if (j) quitarTrabajo(j); else if (s === 'cambio') refrescar([k]); else if (s === 'permiso') permitir(k); else if (s === 'falta') buscar(k); else menu(e, menuDe(t));
  };
  b.pintar = () => pintarPastilla(b, trabajoDe(t), estadoDe(t));
  CELDAS.add(b); return b;
}
function pintarPastilla(b, j, s) {
  const x = j ? pct(j) : T(DICE[s][0]), tit = j ? T(j.viene ? 'DAWning lo está mezclando' : 'Haciendo la mezcla. Pulsa para dejarlo') : DICE[s][1] ? T(DICE[s][1]) : '';
  if (b.textContent !== x) b.textContent = x;
  if (b.title !== tit) b.title = tit;
  b.dataset.e = j ? 'mezcla' : s; b.style.setProperty('--x', j && j.x != null ? Math.round(j.x * 100) + '%' : '0%');
}
/* Lo que cambia mientras se mezcla: sólo eso, sin repintar el disco entero. */
function pintarEstados() {
  CELDAS.forEach(b => { if (!b.isConnected && b.puesta) CELDAS.delete(b); else { b.puesta = b.isConnected; b.pintar(); } });
  if (BOTON) BOTON.pintar();
}
/* La fila de un tema que aún se está mezclando. */
const FILAS = new Map();
function filaNueva(j) {
  let f = FILAS.get(j); if (f) return f;
  f = elx('div', 'dkfila nuevo'); f.setAttribute('role', 'listitem');
  const n = elx('div', 'dkn'), b = elx('b'), s = elx('small'), e = elx('button', 'dkest'); e.type = 'button';
  b.textContent = corto(j.nombre); s.textContent = T(j.viene ? 'Llega de DAWning' : 'Haciendo su mezcla'); n.append(b, s);
  e.disabled = !!j.viene; e.onclick = () => quitarTrabajo(j); e.pintar = () => pintarPastilla(e, j, 'mira'); e.pintar(); CELDAS.add(e);
  f.append(elx('span', 'dknum'), n, e); FILAS.set(j, f); return f;
}
/* Las que van detrás de cada tema (`null`, delante de todos). Una cuyo tema ya
   no está, al final. */
function filasNuevas() {
  const m = new Map(), hay = new Set(P.tracks.map(t => t.id));
  FILAS.forEach((f, j) => { if (!TRABAJOS.includes(j)) { f.remove(); FILAS.delete(j); } });
  const fin = P.tracks.length ? P.tracks[P.tracks.length - 1].id : null;
  TRABAJOS.filter(j => j.nuevo).forEach(j => { const d = j.tras == null || hay.has(j.tras) ? j.tras || null : fin; if (!m.has(d)) m.set(d, []); m.get(d).push(filaNueva(j)); });
  return m;
}
let BOTON = null;
function botonRefrescar() {
  const b = BOTON = elx('button', 'pill'); b.type = 'button';
  const mios = () => TRABAJOS.filter(j => !j.viene);
  b.onclick = () => { if (mios().length) mios().forEach(quitarTrabajo); else refrescar(cambiados()); };
  b.pintar = () => {
    const l = mios(), n = cambiados().length; b.hidden = !l.length && !n; if (b.hidden) return;
    const va = l.find(j => j.x != null), x = l.length ? T(PEDIDOS > 1 ? 'Mezclando {a} de {b}' : 'Mezclando').replace('{a}', Math.max(1, PEDIDOS - l.length + 1)).replace('{b}', PEDIDOS) + (va && va.fase !== 'abre' ? ' · ' + pct(va) : '')
      : n === 1 ? T('Refrescar 1 tema') : T('Refrescar {n} temas').replace('{n}', n);
    if (b.textContent !== x) b.textContent = x; b.classList.toggle('on', !l.length);
    b.title = T(l.length ? 'Pulsa para dejar de mezclar' : 'Volver a mezclar los proyectos que has guardado en DAWning desde la última vez (⇧R)');
  };
  return b;
}
const cuando = t => t ? new Date(t).toLocaleString(IDIOMA_LOC(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
/* Lo del proyecto en el menú de un tema y en el de su pastilla. */
function menuDe(t) {
  const r = registro(t), k = t && t.dusk.k;
  if (!r) return [['Sustituir por un proyecto de DAWning…', t ? () => DK.sustituirPorProyecto(t) : null], ['Sustituir el audio…', t ? () => DK.sustituir(t) : null]];
  const s = estadoDe(t), j = trabajoDe(t);
  return [
    ['Abrir en DAWning', s === 'falta' ? null : () => DK.abrirProyecto(t), 'W'],
    ['Refrescar su mezcla', j || s === 'falta' ? null : () => refrescar([k])],
    [r.antes && r.antes.hecha > r.hecha ? 'Volver a la mezcla más nueva' : 'Volver a la mezcla anterior', r.antes && !j ? () => DK.otraMezcla(k) : null],
    s === 'falta' ? ['Buscar su proyecto…', () => buscar(k)] : ['Sustituir por un proyecto de DAWning…', () => DK.sustituirPorProyecto(t)]
  ];
}

/* ---- su tarjeta en la ficha ---- */
function tarjetaProyecto(t, { tarjeta, fila, boton, campos }) {
  const k = t.dusk.k, r = () => proys()[k] || {}, d = tarjeta(T('Proyecto de DAWning')), n = elx('div', 'nota ancho'), av = elx('div', 'nota ancho dkaviso'), li = elx('div', 'nota ancho');
  d.append(n);
  const s = el('select', 'num dkentera'); s.title = T('Con el máster del proyecto, el tema llega como suena en DAWning. Sin sus efectos, el máster se hace aquí');
  [['1', 'Con su máster'], ['', 'Sin su máster']].forEach(([v, x]) => s.add(new Option(T(x), v)));
  s.onchange = () => { const m = !!s.value; s.blur(); s.value = r().master !== false ? '1' : ''; if (m !== (r().master !== false)) refrescar([k], { master: m }); };
  s.pintar = () => { s.value = r().master !== false ? '1' : ''; s.disabled = !!trabajoDe(t) || ['falta', 'permiso'].includes(estadoDe(t)); };
  fila(d, 'La mezcla', s);
  d.append(li, av);
  const ir = boton('Abrir en DAWning', () => DK.abrirProyecto(t), 'Abrir su proyecto en DAWning (W)'), re = boton('Refrescar', () => refrescar([k]), 'Volver a hacer la mezcla con el proyecto como está guardado ahora'),
    an = boton('Mezcla anterior', () => DK.otraMezcla(k)), pie = el('div', 'pie ancho');
  pie.append(ir, re, an); d.append(pie);
  campos.push({ pintar: () => {
    const q = r(), e = estadoDe(t), j = trabajoDe(t);
    n.textContent = (q.ruta && q.ruta.length > 1 ? q.ruta.join(' ▸ ') : q.nombre) + ' · ' + T('mezcla {n}, del {x}').replace('{n}', q.n).replace('{x}', cuando(q.hecha)) + (q.rango === 'loop' ? ' · ' + T('sólo su bucle') : '');
    li.hidden = q.master === false || !q.limitador;
    li.textContent = li.hidden ? '' : T('Su máster lleva un limitador ({x}): la mezcla llega ya limitada y al máster de aquí le queda poco margen. Elige «Sin su máster» para hacerlo aquí.').replace('{x}', q.limitador);
    const l = [q.faltan ? T('Se mezcló sin {n} audio(s) que faltan en el proyecto.').replace('{n}', q.faltan) : '', ...(q.avisos || [])].filter(Boolean);
    av.hidden = !l.length; av.textContent = l.join(' ');
    ir.disabled = e === 'falta'; re.disabled = !!j || e === 'falta'; re.classList.toggle('on', e === 'cambio' && !j);
    an.hidden = !q.antes; an.disabled = !!j; if (q.antes) { an.textContent = T(q.antes.hecha > q.hecha ? 'Mezcla más nueva' : 'Mezcla anterior'); an.title = T('Volver a la mezcla {n}, del {x}').replace('{n}', q.antes.n).replace('{x}', cuando(q.antes.hecha)); }
  } });
}

Object.assign(DK, {
  registro, estadoDe, celdaEstado, filasNuevas, botonRefrescar, tarjetaProyecto, menuProyecto: menuDe, trabajos: () => TRABAJOS,
  /* Los audios de los proyectos que no están en ningún clip: las mezclas de antes. */
  mezclasGuardadas: p => { const v = new Set(p.tracks.map(t => t.dusk && t.dusk.k)); return Object.entries((p.dusking && p.dusking.proys) || {}).filter(([k, r]) => v.has(k) && r.antes && r.antes.bufId).map(([, r]) => r.antes.bufId); },
  /* Todas las que ha hecho DUSKing, y cómo se llama su archivo. */
  mezclas: () => Object.values(proys()).flatMap(r => [r.bufId, r.antes && r.antes.bufId]).filter(Boolean),
  /* Otro disco, o el mismo tras deshacer. */
  proyectosDisco() { TRABAJOS.filter(j => !j.viene).forEach(quitarTrabajo); ASAS.clear(); SELLOS.clear(); NUMS.clear(); PROBADOS.clear(); mirar(); },
  proyectosAlDia: () => { if (usados().some(k => !SELLOS.has(k))) mirar(); },
  mirarProyectos: mirar,
  refrescar: ks => refrescar(ks || cambiados()),
  solos() { solos = !solos; try { localStorage.setItem(SOLOS, solos ? '1' : '0'); } catch (e) { globalThis.calla?.(e); } if (solos) refrescarSolos(); toast(T(solos ? 'Los temas se refrescan solos al guardar su proyecto en DAWning' : 'Los temas ya no se refrescan solos')); },
  haySolos: () => solos,
  otraMezcla(k) {
    const r = proys()[k]; if (!r || !r.antes || TRABAJOS.some(j => j.k === k)) return;
    const s = SELLOS.get(k); if (s && s.s) PROBADOS.add(k + '|' + s.s);        // que no la deshaga Refrescar solos
    const vuelve = r.antes; cambiar(k, vuelve, T('Volver a otra mezcla'));
    toast(T('«{x}» suena con la mezcla {n}, del {y}').replace('{x}', corto(r.nombre)).replace('{n}', vuelve.n).replace('{y}', cuando(vuelve.hecha)));
  },
  sustituirPorProyecto(t) { dialogo('Sustituir por un proyecto de DAWning', true, ([q]) => ponerProyecto(t, q.tipo, q.h)); },
  anadirProyectos,
  anadirProyectosDialogo() { dialogo('Añadir proyectos de DAWning', false, l => anadirProyectos(l, P.tracks.length)); },
  /* El botón Añadir: qué se añade. */
  menuAnadir(e) { menu(e, [['Proyectos de DAWning…', () => DK.anadirProyectosDialogo(), '⇧⌘I'], ['Archivos de audio…', () => DK.anadirDialogo(), '⌘I']]); },

  /* ---- abrir en DAWning ---- */
  async abrirProyecto(t) {
    t = t || DK.elegido(); if (!registro(t)) { toast(T('Elige un tema que sea un proyecto de DAWning')); return; }
    const k = t.dusk.k, a = await asaDe(k, true);
    if (!a || a.permiso) { mirar(); if (!a) buscar(k); return; }
    if (!a.h.kind) { toast(T('Este navegador no deja volver a abrir ese archivo'), 6000); return; }
    await idbGuardar('sesion', 'dawningAbre', { tipo: a.tipo, h: a.h, ts: Date.now() });
    DK.decir({ t: 'abre' }); DK.abrir('dawning');
  },

  /* ---- los del navegador ---- */
  navProyectos(match, item) {
    const l = LISTA.filter(x => match(corto(x.h.name)));
    const its = l.map(x => item(escHtml(corto(x.h.name)), 'proy', x.tipo === 'paquete' ? 'dawnpack' : x.tipo === 'dawning' ? 'dawning' : '', { k: 'proy', n: x.n }));
    if (!LISTA.length) {
      const pide = DWC.estado !== 'abierta', f = elx('div', 'bitem'); f.innerHTML = '<span style="color:var(--ink-faint)">' + T(pide ? 'Abre la carpeta de DAWning para ver tus proyectos' : 'Aún no hay ninguno') + '</span>';
      if (pide) { f.style.cursor = 'pointer'; f.onclick = async () => { if (DWC.estado === 'pedir') { if (await dwcReabrir()) leerLista(); } else dwcDialogo(false); }; }
      its.push(f);
    }
    return { its, n: l.length };
  },
  delaLista: n => LISTA.find(x => x.n === n) || null,
  leerProyectos: leerLista,

  /* ---- lo que llega de DAWning (ENVIAR A DUSKING) ---- */
  viene(m) {
    let j = TRABAJOS.find(x => x.viene === m.id);
    if (m.x == null) { if (j) quitarTrabajo(j); return; }
    if (!j) { const f = P.tracks[P.tracks.length - 1]; j = { id: m.id, viene: m.id, nuevo: true, nombre: m.nombre, tras: f ? f.id : null }; TRABAJOS.push(j); invalidar('lanes'); }
    j.x = m.x; j.fase = 'mezcla'; j.visto = Date.now(); pintarEstados();
  },
  yaNoViene() { TRABAJOS.filter(j => j.viene).forEach(quitarTrabajo); },
  /* Una mezcla hecha en DAWning, con su proyecto si se guardó. */
  async llega(q) {
    const k = q.h ? await kDe(q.h) : null, op = { master: q.master, rango: q.rango };
    const m = Object.assign(await entrar(q.nombre, k ? numero(k) : 1, q), op);
    if (k) {
      cambiar(k, m, T('Refrescar «{x}»').replace('{x}', q.nombre)); toast(T('«{x}» suena con su mezcla de ahora').replace('{x}', q.nombre));
    } else {
      const e = q.h ? await enlazar(q.tipo, q.h, m) : null;
      DK.insertar([nuevoDe(m, q.nombre, e)], P.tracks.length, conSuProyecto(e));
    }
    mirar();
  }
});
/* Volver a la ventana lo pone al día todo. */
if (DUSK) addEventListener('focus', () => { if (P && P.dusking) { mirar(); leerLista().catch(e => { globalThis.calla?.(e); }); } });
})(); // ── fin de los nombres propios
