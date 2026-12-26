/* ============================ DUSKING · ENVIAR A DUSKING ============================
   La parte de DAWning de la ida y vuelta (Lord Labsubs, 24-dic-2026), y lo que
   cada programa hace con lo que le manda el otro.

   ENVIAR. Archivo ▸ Exportar ▸ Enviar a DUSKing… mezcla el proyecto que hay
   abierto, aquí mismo, con `DK.mezclar`, y deja la mezcla en `sesion`, en la
   base que comparten los dos (`duskEnvio:<cuándo>`), con el asa del proyecto y
   el sello con el que está guardado. Así llega aunque DUSKing no esté abierto:
   al abrirse, recoge lo que haya. Un proyecto que ya está en el disco no entra
   dos veces: se le cambia la mezcla.

   ANTES SE GUARDA. Un tema enlazado compara su mezcla con lo que hay guardado;
   sin guardar, lo que suena en DUSKing no está en ningún sitio. Se propone, y
   se puede enviar sin hacerlo: si el proyecto no vive en ningún sitio, el tema
   es un audio y nada más.

   ABRIR EN DAWNING. DUSKing deja el asa en `sesion/dawningAbre` y avisa; DAWning
   la recoge al oírlo o al arrancar, pregunta por los cambios sin guardar y lo
   abre con los cargadores de siempre.

   LOS RECADOS del canal (`DK.recados`): `guardado`, DAWning ha guardado algo;
   `abre`, hay un proyecto que abrir; `viene`, por dónde va una mezcla que se
   está haciendo en DAWning, y `envio`, que ya se puede recoger. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const ENVIO = 'duskEnvio:', ABRE = 'dawningAbre';
const espera = ms => new Promise(r => setTimeout(r, ms));
/* Con un diálogo delante no se hace nada: se espera a que se cierre. */
async function sinDialogos() {
  while ($('#veil').classList.contains('on')) await espera(250);
  if (DK.recupera) await DK.recupera.catch(e => { globalThis.calla?.(e); });
}
/* Lo que llega se atiende de uno en uno. */
function enFila(fn) {
  let va = null, otra = false;
  return () => {
    if (va) { otra = true; return va; }
    return va = Promise.resolve().then(async () => { try { do { otra = false; await fn(); } while (otra); } catch (e) { console.warn('DUSKing · recados:', e); toast(T('No se pudo abrir: ') + (e.message || e), 7000); } finally { va = null; } });
  };
}

/* ---- DAWning: el proyecto que pide DUSKing ---- */
const sitio = () => PROJDIR ? { tipo: 'carpeta', h: PROJDIR } : PROJPACK ? { tipo: 'paquete', h: PROJPACK } : PROJH ? { tipo: 'dawning', h: PROJH } : null;
async function abrirElPedido() {
  const q = await idbLeer('sesion', ABRE); if (!q || !q.h) return;
  await idbBorrar('sesion', [ABRE]);
  if (Date.now() - q.ts > 600000) return;                 // de una vez que DAWning no llegó a abrirse
  await sinDialogos();
  const n = DK.nombreDe(q.h.name), a = sitio();
  try { if (a && a.h.kind === q.h.kind && await a.h.isSameEntry(q.h)) { toast(T('«{x}» ya está abierto').replace('{x}', n)); return; } } catch (e) { globalThis.calla?.(e); }
  if (V.rec || EXPORTANDO) { toast(T(V.rec ? 'DAWning está grabando: para antes de abrir «{x}»' : 'DAWning está exportando: espera a que acabe para abrir «{x}»').replace('{x}', n), 7000); return; }
  if (MOD) {
    const r = await elegirEntre('Abrir proyecto', `<p>${escHtml(T('DUSKing pide abrir «{x}». ¿Guardar antes los cambios de «{y}»?').replace('{x}', n).replace('{y}', P.name || T('Sin título')))}</p><div class="note-box">${T('Si no los guardas, se pierden.')}</div>`,
      ['Cancelar', 'No guardar', 'Guardar'], 2);
    if (r <= 0) return;
    if (r === 2) { await guardarDondeEsta(); if (MOD) return; }
  }
  /* El permiso es del navegador y lo tiene DUSKing: si aquí no vale, hace falta un clic. */
  let p = 'granted'; try { if (q.h.queryPermission) p = await q.h.queryPermission({ mode: 'read' }); } catch (e) { p = 'prompt'; }
  if (p !== 'granted') {
    if (await elegirEntre('Abrir proyecto', `<p>${escHtml(T('El navegador pide permiso para leer «{x}».').replace('{x}', q.h.name))}</p>`, ['Cancelar', 'Dar permiso'], 1) !== 1) return;
    if (await q.h.requestPermission({ mode: 'read' }) !== 'granted') return;
  }
  stop();
  if (q.tipo === 'carpeta') await abrirCarpetaProyecto(q.h);
  else { const f = await q.h.getFile(); if (q.tipo === 'paquete') await abrirPaquete(f, q.h); else await abrirDawning(await f.text(), q.h); }
}

/* ---- DUSKing: las mezclas que manda DAWning ---- */
async function recogerEnvios() {
  for (;;) {
    const k = ((await idbClaves('sesion')) || []).filter(x => String(x).startsWith(ENVIO)).sort()[0]; if (!k) return;
    const q = await idbLeer('sesion', k);
    await sinDialogos();
    try {
      if (q && q.wav) {
        /* Con DUSKing recién abierto y vacío, ¿a qué disco va? */
        if (!P.tracks.length && !DK.dir && !MOD) await DK.elegirDiscoPara(q.nombre);
        await DK.llega(q);
      }
    } finally { await idbBorrar('sesion', [k]); }
  }
}
const recibir = enFila(DUSK ? recogerEnvios : abrirElPedido);
Object.assign(DK, { recibir });
if (DUSK) Object.assign(DK.recados, {
  guardado: () => { DK.mirarProyectos(); DK.leerProyectos(); }, envio: () => recibir(), viene: m => DK.viene(m), adios: () => DK.yaNoViene(), hola: () => DK.yaNoViene()
});
else DK.recados.abre = () => recibir();

/* ---- DAWning: enviar ---- */
const s = r => E.durEntre(r.a, r.b).toFixed(1).replace('.', IDIOMA === 'en' ? '.' : ',') + ' s';
/* Qué se envía. Devuelve { master, rango, guardar } o null. */
function preguntar() {
  return new Promise(res => {
    let hecho = false; const fin = v => { if (hecho) return; hecho = true; closeModal(); res(v); };
    const pide = MOD || !sitio(), lim = DK.limitadorDe(P.master), bucle = P.loop.b > P.loop.a, limpio = escHtml;
    const da = guardar => fin({ master: m.querySelector('#dvM').value === '1', rango: m.querySelector('#dvR').value, guardar });
    const m = modal(T('Enviar a DUSKing'), `
      <p style="margin:0 0 12px">${escHtml(T('La mezcla de «{x}» entra como un tema en el disco que tengas abierto en DUSKing. Si ya está en él, se pone al día.').replace('{x}', P.name || T('Sin título')))}</p>
      <div class="frow"><label>${T('La mezcla')}</label><select class="num" id="dvM" style="width:230px"><option value="1">${T('Con su máster')}</option><option value="">${T('Sin su máster')}</option></select></div>
      <div class="frow"><label>${T('Rango')}</label><select class="num" id="dvR" style="width:230px"><option value="todo">${T('Proyecto entero')} · ${s(rangoExport('todo'))}</option>${bucle ? `<option value="loop">${T('Bucle de transporte')} · ${s(rangoExport('loop'))}</option>` : ''}</select></div>
      <div class="note-box" id="dvN"></div>`,
      pide ? [['Cancelar', () => fin(null)], ['Enviar sin guardar', () => da(false)], ['Guardar y enviar', () => da(true), true]] : [['Cancelar', () => fin(null)], ['Enviar', () => da(false), true]]);
    const nota = () => {
      const l = [
        m.querySelector('#dvM').value === '1' ? (lim ? T('El máster lleva un limitador ({x}): la mezcla llegará ya limitada y a los efectos de DUSKing les quedará poco margen. Si vas a hacer el máster allí, elige «Sin su máster».').replace('{x}', lim) : '')
          : T('Los efectos del máster no se envían; su nivel, sí.'),
        pide ? T(sitio() ? 'Hay cambios sin guardar. DUSKing vuelve a mezclar el proyecto como está guardado: guárdalo para que lleve lo mismo que oyes.' : 'El proyecto no está guardado. Sin guardarlo, en DUSKing será un audio: no podrás volver a abrirlo desde allí ni refrescarlo.') : '',
        extAvisoExport(limpio)].filter(Boolean);
      const n = m.querySelector('#dvN'); n.innerHTML = l.map(x => '<div>' + x + '</div>').join('<div style="height:7px"></div>'); n.style.display = l.length ? '' : 'none';
    };
    m.querySelector('#dvM').onchange = nota; nota();
    m.querySelector('[data-x]').onclick = () => fin(null);
    const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(null); else setTimeout(vigilar, 250); }; setTimeout(vigilar, 250);
  });
}
/* Mezclar, con su barra. Cerrar el diálogo lo cancela. */
async function mezclar(op, nombre) {
  let fuera = false, acabado = false; const id = Math.random().toString(36).slice(2);
  const m = modal(T('Enviar a DUSKing'), `<div class="note-box" id="dvE">${T('Mezclando…')}</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:3px;overflow:hidden"><div id="dvB" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div></div>`,
    [['Cancelar', () => { fuera = true; closeModal(); }]]);
  const vigilar = () => { if (acabado) return; if (!$('#veil').classList.contains('on')) fuera = true; else setTimeout(vigilar, 250); }; setTimeout(vigilar, 250);
  const quiza = expQueda(); let antes = 0;
  EXPORTANDO = true;
  try {
    return await DK.mezclar(op, f => {
      const e = m.querySelector('#dvE'), b = m.querySelector('#dvB');
      if (e) e.textContent = T('Mezclando') + '… ' + Math.round(f * 100) + ' %' + quiza(f); if (b) b.style.width = f * 100 + '%';
      const t = performance.now(); if (t - antes > 200) { antes = t; DK.decir({ t: 'viene', id, nombre, x: f }); }
    }, () => fuera);
  } catch (e) { if (!fuera) throw e; return null; }
  finally { acabado = true; EXPORTANDO = false; DK.decir({ t: 'viene', id }); if (!fuera) closeModal(); }
}
async function enviar() {
  if (EXPORTANDO) { toast('Ya hay una exportación en marcha'); return; }
  const q = await preguntar(); if (!q) return;
  if (q.guardar) { await guardarDondeEsta(); if (MOD) return; }
  const { a, b } = rangoExport(q.rango === 'loop' ? 'loop' : 'todo'); if (b <= a) { toast('El rango de exportación está vacío'); return; }
  try {
    const d = sitio(), nombre = P.name && P.name !== 'Sin título' ? P.name : d ? DK.nombreDe(d.h.name) : T('Sin título');
    const guardado = d ? await DK.selloDe(d.tipo, d.h).catch(() => null) : null;
    const r = await mezclar({ sr: ctx.sampleRate, master: q.master, rango: q.rango }, nombre); if (!r) return;
    await idbGuardar('sesion', ENVIO + String(Date.now()).padStart(15, '0'), Object.assign(r, { nombre, master: q.master, rango: q.rango, faltan: usedBuffers(true).filter(id => !BUFFERS.has(id)).length },
      d && guardado ? { tipo: d.tipo, h: d.h, guardado } : {}));
    DK.decir({ t: 'envio' });
    const N = window.dawningNativo;
    if (N && N.programa) { N.programa('dusking'); toast(T('«{x}» enviado a DUSKing').replace('{x}', nombre)); return; }
    if (await DK.hayOtra()) { toast(T('«{x}» enviado a DUSKing').replace('{x}', nombre), 5000); return; }
    /* En el navegador, una ventana nueva pide un clic. */
    if (await elegirEntre('Enviar a DUSKing', `<p>${escHtml(T('La mezcla de «{x}» está lista. Al abrir DUSKing la tendrás en el disco.').replace('{x}', nombre))}</p>`, ['Más tarde', 'Abrir DUSKing'], 1) === 1) DK.abrir('dusking');
  } catch (e) { console.warn('Enviar a DUSKing:', e); toast(T('No se ha podido enviar a DUSKing: ') + (e.message || e), 8000); }
}
DK.enviar = enviar;
})(); // ── fin de los nombres propios
