/* ============================================================================
   SEPARAR BATERÍAS
   Una pista de batería en cuatro —bombo, caja, platos y toms— con DrumSep, de
   inagoy (MIT): un Hybrid Demucs —el Demucs v3 de Meta— entrenado con
   baterías. Pedido por Lord Labsubs el 17-oct-2026, «de la misma manera que
   tenemos la opción Separar stems…». Es su hermano y usa sus piezas: el
   espectro y el iSTFT (`dmxEspectro`, `dmxIspecCanal`, con el largo como
   argumento), el bucle de segmentos (`dmxSeparar`, con `DBS_M`), la descarga
   y la caché (`dmxBajar`, la misma Cache Storage `dawning-modelos`), el
   remuestreo, ONNX Runtime, el tramo del clip (`dmxTramo`), el arreglo
   (`stemsAlArreglo` con su lista) y el diálogo (`separarDialogo`). Lo que es
   suyo está aquí.

   QUÉ SE DESCARGA. El modelo es la exportación a ONNX de splitzo
   (huggingface.co/splitzo/drumsep, MIT, 335 MB, sha256 313dcb93…), con la STFT
   fuera del grafo como el de timcsy: entra la onda [1,2,N] y el espectro
   complejo [1,4,2048,FR] —L real, L imaginaria, R real, R imaginaria, con la
   misma STFT de HTDemucs: Hann de 4096 normalizada, salto 1024, relleno por
   reflejo y los fotogramas 2…FR+1—; sale la rama de tiempo [1,4,2,N] y la de
   frecuencia [1,4,4,2048,FR]. Las salidas, en el orden de entrenamiento:
   bombo, redoblante, platillos y toms. Se miró el 17-oct-2026 leyendo el
   protobuf y corriéndolo: con una batería sintética la suma de las cuatro
   vuelve a la mezcla a −30 dB, y el bombo y los toms caen cada uno en el suyo.

   N ES FIJO: 1.764.000 MUESTRAS. El grafo declara el largo como dinámico, pero
   un HDemucs sólo cuadra sus dos ramas con el largo con que se entrenó
   (`valid_length` devuelve `segment·samplerate`, 40 s): con otro largo, la
   suma de la rama de tiempo con la de frecuencia del quinto codificador
   revienta («Can't perform binary op»). Se trocea como Separar stems, con el
   25 % de solape y la GUARDA de cada borde; un clip corto entra entero en un
   segmento relleno de silencio, que cuesta lo mismo que 40 s.

   EL PARCHE. Tal como sale de PyTorch, el grafo lleva cuatro EyeLike —el
   `torch.eye` de la atención local de las capas DConv— sobre un
   ConstantOfShape de booleanos, y ONNX Runtime no tiene EyeLike para
   booleanos: la sesión no se abre («Could not find an implementation for
   EyeLike(9)»). `dbsParchear` cambia en sitio, sin mover un byte, el tensor de
   esos ConstantOfShape a un entero de 32 bits —dos bytes: el tipo y la marca
   del campo, de `raw_data` a `int32_data`, que con un cero miden lo mismo—; el
   EyeLike da entonces enteros y el Cast que va detrás los vuelve booleanos
   como antes. Se parchea al bajarlo, al cargarlo del disco y al abrirlo —es
   idempotente—.

   CPU Y NO WEBGPU. Medido el 17-oct-2026 en un M4 con ONNX Runtime 1.22.0 y
   la misma entrada: WebGPU tarda unos 4 s por segmento y la CPU unos 19 con un
   hilo, pero los dos no dan lo mismo —la diferencia entre ellos queda a sólo
   6–15 dB por debajo de cada parte— y la CPU se parece más a la batería que
   entró en las cuatro. Por eso Automático elige la CPU (o el motor nativo, si
   lo hay); WebGPU se puede elegir a mano.

   EL HUECO PARA ELECTRON, como en Separar stems:
     separarBaterias({ canales: [L, R], sr, stems: ['kick', …], progreso(f), cancelado() })
       → Promise<{ kick: [L, R], snare: [L, R], … }>   (a `sr`, mismo largo)
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dbsParchear, dbsModelo, dbsSoltar, dbsSesion, dbsMotor, separarBaterias, separarBateriasDialogo, pintarRango, arrastrarRango, rangoBorrar, rangoInsertarSilencio, rangoRecortar, rangoPegarEn, rangoPegar, rangoDuplicar, tiempoTramo, rangoMenu, trackMenu, curChannel, pistaElegidaOyente, pistaReId, pistaCopia, pistasIdsUnicos, eliminarPistas, borrarPistasElegidas, pistasSeleccionadas });
Object.defineProperties(globalThis, { BATERIAS: { get: () => BATERIAS, enumerable: true, configurable: true }, DBS: { get: () => DBS, enumerable: true, configurable: true }, DBS_M: { get: () => DBS_M, enumerable: true, configurable: true }, DBS_SES: { get: () => DBS_SES, set: v => { DBS_SES = v; }, enumerable: true, configurable: true }, DBS_DISCO: { get: () => DBS_DISCO, set: v => { DBS_DISCO = v; }, enumerable: true, configurable: true }, dbsModeloGuardado: { get: () => dbsModeloGuardado, enumerable: true, configurable: true }, RANGO_PORTA: { get: () => RANGO_PORTA, set: v => { RANGO_PORTA = v; }, enumerable: true, configurable: true }, rangoCopiar: { get: () => rangoCopiar, set: v => { rangoCopiar = v; }, enumerable: true, configurable: true }, tiempoEliminar: { get: () => tiempoEliminar, enumerable: true, configurable: true }, tiempoDuplicar: { get: () => tiempoDuplicar, enumerable: true, configurable: true }, pistaSeleccionada: { get: () => pistaSeleccionada, enumerable: true, configurable: true }, ES_MAC: { get: () => ES_MAC, set: v => { ES_MAC = v; }, enumerable: true, configurable: true }, gestoMenu: { get: () => gestoMenu, enumerable: true, configurable: true }, enSeleccionVarias: { get: () => enSeleccionVarias, enumerable: true, configurable: true } });
const BATERIAS = [
  { k: 'kick', n: 'Bombo', col: 5 }, { k: 'snare', n: 'Caja', col: 1 },
  { k: 'cymbals', n: 'Platos', col: 2 }, { k: 'toms', n: 'Toms', col: 4 }];
const DBS = {
  N: 1764000,
  MODELO: 'https://huggingface.co/splitzo/drumsep/resolve/main/drumsep.onnx',
  BAJAR: 'https://huggingface.co/splitzo/drumsep/resolve/' + HUELLAS.dbs.rev + '/drumsep.onnx',
  MB: 335
};
const DBS_M = { N: DBS.N, lista: BATERIAS, err: 'El modelo no devuelve lo que devuelve DrumSep' };
let DBS_SES = null, DBS_DISCO = null;
const dbsNativo = () => !!(window.dawningNativo && typeof window.dawningNativo.separarBaterias === 'function');

/* El parche de los EyeLike (ver arriba). Devuelve cuántos ha cambiado; un
   modelo ya parcheado, o uno que no los tiene, se queda como está. Lee el
   protobuf sin descodificarlo: los 355 tensores de pesos se saltan por su
   largo. */
function dbsParchear(ab) {
  const u = new Uint8Array(ab);
  const rv = st => { let r = 0, m = 1, b; do { b = u[st.p++]; r += (b & 127) * m; m *= 128; } while (b & 128 && st.p < u.length); return r; };
  const campos = (a, b) => {
    const o = [], st = { p: a };
    while (st.p < b) {
      const k0 = st.p, k = rv(st), f = Math.floor(k / 8), w = k & 7, vp = st.p;
      let v, s, e;
      if (w === 0) v = rv(st);
      else if (w === 2) { const l = rv(st); s = st.p; e = s + l; st.p = e; }
      else if (w === 1) st.p += 8;
      else if (w === 5) st.p += 4;
      else return null;
      if (st.p > b) return null;
      o.push({ f, w, v, s, e, k0, vp });
    }
    return o;
  };
  const dec = new TextDecoder(), txt = x => dec.decode(u.subarray(x.s, x.e));
  const top = campos(0, u.length); if (!top) return 0;
  const g = top.find(x => x.f === 7 && x.w === 2); if (!g) return 0;
  const gf = campos(g.s, g.e); if (!gf) return 0;
  const nodos = [];
  for (const x of gf) {
    if (x.f !== 1 || x.w !== 2) continue;
    const c = campos(x.s, x.e); if (!c) continue;
    const op = c.find(y => y.f === 4 && y.w === 2);
    nodos.push({ c, op: op ? txt(op) : '', ent: c.filter(y => y.f === 1 && y.w === 2).map(txt), sal: c.filter(y => y.f === 2 && y.w === 2).map(txt) });
  }
  const ojos = new Set(nodos.filter(z => z.op === 'EyeLike').map(z => z.ent[0]));
  let n = 0;
  for (const z of nodos) {
    if (z.op !== 'ConstantOfShape' || !ojos.has(z.sal[0])) continue;
    const at = z.c.find(y => y.f === 5 && y.w === 2); if (!at) continue;
    const t = (campos(at.s, at.e) || []).find(y => y.f === 5 && y.w === 2); if (!t) continue;
    const tf = campos(t.s, t.e) || [];
    const dt = tf.find(y => y.f === 2 && y.w === 0), raw = tf.find(y => y.f === 9 && y.w === 2);
    if (!dt || dt.v !== 9 || !raw || raw.e - raw.s !== 1 || u[raw.s] > 127) continue;
    u[dt.vp] = 6; u[raw.k0] = (5 << 3) | 2; n++;
  }
  return n;
}

const dbsModeloGuardado = () => dmxGuardadoEn(DBS.MODELO, DBS_DISCO);
async function dbsModelo(op) {
  if (DBS_DISCO) return DBS_DISCO;
  return dmxBajar(DBS.MODELO, DBS.MB, op, ab => { dbsParchear(ab); return ab; }, DBS.BAJAR, HUELLAS.dbs.sha);
}
async function dbsModeloDesdeDisco(f) {
  const ab = await f.arrayBuffer();
  if (!dmxEsOnnx(ab)) throw new Error(T('No es un modelo ONNX'));
  dbsParchear(ab);
  dbsSoltar();
  const c = await dmxCache();
  if (c) { try { await c.put(DBS.MODELO, new Response(ab.slice(0))); DBS_DISCO = null; return 'cache'; } catch (e) { globalThis.calla?.(e) } }
  DBS_DISCO = ab; return 'disco';
}
function dbsSoltar() { if (DBS_SES) { try { DBS_SES.s.release(); } catch (e) { globalThis.calla?.(e) } DBS_SES = null; } }
/* Una sesión viva entre las dos separaciones: 335 MB de pesos aquí, 172 allí. */
async function dbsSesion(motor, op) {
  if (DBS_SES && DBS_SES.motor === motor) return DBS_SES.s;
  dbsSoltar();
  if (DMX_SES) { try { DMX_SES.s.release(); } catch (e) { globalThis.calla?.(e) } DMX_SES = null; }
  op.estado(T('Cargando ONNX Runtime…'));
  const ort = await dmxCargarOrt();
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const ab = await dbsModelo(op);
  dbsParchear(ab);
  op.estado(T('Preparando el modelo…')); op.barra(0);
  let s;
  try {
    s = await ort.InferenceSession.create(ab, { executionProviders: motor === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm'], graphOptimizationLevel: 'basic' });
  } catch (e) {
    if (!DBS_DISCO) { const c = await dmxCache(); if (c) try { await c.delete(DBS.MODELO); } catch (x) { globalThis.calla?.(x) } }
    throw new Error(T('El modelo no se pudo abrir: ') + (e.message || e));
  }
  DBS_SES = { motor, s };
  return s;
}
async function dbsMotor(m) {
  if (m === 'nativo' && !dbsNativo()) throw new Error(T('No hay motor nativo: DAWning no corre dentro de una aplicación que lo ofrezca'));
  if (m !== 'auto') return m;
  return dbsNativo() ? 'nativo' : 'wasm';
}

/* Separa la batería del clip `c`: como `separarStems`, con DrumSep. */
async function separarBaterias(c, op) {
  const buf = BUFFERS.get(c.bufId);
  if (!buf) throw new Error(T('El clip no tiene audio cargado'));
  const sr = buf.sampleRate, [s0, s1] = dmxTramo(c, buf);
  const i0 = Math.floor(s0 * sr), i1 = Math.min(buf.length, Math.ceil(s1 * sr)), n = i1 - i0;
  let L, R;
  if (buf.disco) {
    const ch = await clipDiscoLeer(buf.disco, i0, i1);
    L = ch[0]; R = ch.length > 1 ? ch[1] : L.slice();
  } else {
    L = buf.getChannelData(0).slice(i0, i1);
    R = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice(i0, i1) : L.slice();
  }
  const motor = await dbsMotor(op.motor);
  let res;
  if (motor === 'nativo') {
    op.estado(T('Separando con el motor nativo…'));
    res = await window.dawningNativo.separarBaterias({ canales: [L, R], sr, stems: op.stems.slice(), progreso: f => op.barra(f), cancelado: () => op.cancelado() });
    if (op.cancelado()) throw new Error(DMX_CANCELADO);
  } else {
    const ses = await dbsSesion(motor, op);
    op.estado(T('Separando…')); op.barra(0);
    const ent = await dmxRemuestrear([L, R], sr, DMX.SR);
    const sal = await dmxSeparar(ent[0], ent[1], ses, op.stems, op, DBS_M);
    res = {};
    for (const k of op.stems) if (sal[k]) res[k] = await dmxRemuestrear(sal[k], DMX.SR, sr, n);
  }
  const out = {};
  for (const k of op.stems) {
    const x = res[k]; if (!x) continue;
    out[k] = [0, 1].map(ch => { const y = x[ch] || x[0], o = new Float32Array(n); o.set(y.subarray(0, n)); return o; });
  }
  return { stems: out, s0: i0 / sr, sr, motor };
}

const DBS_K = {
  titulo: 'Separar baterías', lista: BATERIAS, llave: 'dawning.baterias', llaveMotor: 'dawning.bateriasMotor',
  etiqueta: 'Partes', hint: 'Cada una sale en una pista nueva, debajo de ésta',
  hintMotor: 'Automático usa la CPU: WebGPU va más deprisa, pero separa peor',
  modelo: () => 'DrumSep, ' + DBS.MB + ' MB', nativo: dbsNativo,
  guardado: dbsModeloGuardado, desdeDisco: dbsModeloDesdeDisco, separar: separarBaterias,
  aviso: 'Para una pista de batería sola. Si la batería va dentro de una mezcla, sácala antes con Separar stems.',
  ninguno: 'Elige al menos una parte', seFue: 'El clip ya no está: las partes no se añaden',
  hecho: '{n} partes de «{x}» en {s} s · {m}'
};
function separarBateriasDialogo(t, c) { separarDialogo(t, c, DBS_K); }


/* ---------- rango de tiempo ---------- */
/* Un rango es `{ a, b, pistas, tp }`: `pistas` son los índices de las que
   cruza y `tp`, si cruza también la de transposición, que no está en
   `P.tracks`. Un rango sólo de transposición no tiene pistas. */
const rangoTP = R => !!(R && R.tp && P.transp);
function rangoTexto(R) {
  const n = R.pistas.length;
  return rangoTP(R) ? (n ? n + T(' pista(s) y la transposición') : T('la transposición')) : n + T(' pista(s)');
}
function pintarRango() {
  const g = $('#rango'); if (!g) return;
  const R = V.rango;
  if (!R || R.b - R.a < 1e-6 || (!R.pistas.length && !rangoTP(R))) { g.classList.remove('on'); return; }
  const y0 = rangoTP(R) ? 0 : trackY(Math.min(...R.pistas));
  const iUlt = R.pistas.length ? Math.max(...R.pistas) : -1;
  const y1 = iUlt >= 0 ? trackY(iUlt) + TH(P.tracks[iUlt] || P.tracks[0]) : TP_H();
  g.style.left = (R.a * V.ppb) + 'px';
  g.style.width = Math.max(1, (R.b - R.a) * V.ppb) + 'px';
  g.style.top = y0 + 'px'; g.style.height = Math.max(4, y1 - y0) + 'px';
  let et = g.firstElementChild;
  if (!et) { et = el('i'); g.appendChild(et); }
  et.textContent = fmtPos(R.a) + ' → ' + fmtPos(R.b);
  g.classList.add('on');
}

/* Corta lo que cruce el rango en una pista y devuelve los trozos que quedan
   DENTRO, ya separados. Es la pieza común de borrar, recortar y consolidar. */
/* Se parte en los dos bordes y se recoge lo que queda dentro, en vez de seguir
   al trozo que devuelve `splitClip`: un clip de audio en bucle se parte en TRES
   (ver `partirBucleAudio`) y seguir sólo al primero dejaba el resto dentro del
   rango sin borrar ni consolidar. */
function partirEnRango(t, a, b) {
  const cruza = x => c => c.start < x - 1e-9 && c.start + c.len > x + 1e-9;
  t.clips.filter(cruza(a)).forEach(c => splitClip(t, c, a));
  t.clips.filter(cruza(b)).forEach(c => splitClip(t, c, b));
  return t.clips.filter(c => c.start >= a - 1e-9 && c.start + c.len <= b + 1e-9);
}

/* Arrastrar un rango de tiempo. Sirve a la herramienta Selección sobre las
   pistas y, sobre la de transposición, también a ⇧ con el puntero. Lo que cae
   por encima de la primera pista —`TP_H()`— es la transposición. */
function arrastrarRango(e) {
  const r = $('#lanes').getBoundingClientRect();
  const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
  const b0 = Math.max(0, x0 / V.ppb);
  let dragging = false;
  const mvR = ev => {
    dragging = true;
    const x = ev.clientX - r.left, y = ev.clientY - r.top;
    const b1 = Math.max(0, x / V.ppb);
    const ta = Math.min(y0, y), tb = Math.max(y0, y);
    const tp = !!P.transp && ta < TP_H();
    const pistas = [];
    P.tracks.forEach((t, ti) => {
      const ty = trackY(ti), th = TH(t);
      if (ty + th > ta && ty < tb) pistas.push(ti);
    });
    if (!pistas.length && !tp && P.tracks.length) pistas.push(clamp(P.tracks.findIndex((t, ti) => trackY(ti) + TH(t) > ta), 0, P.tracks.length - 1));
    V.rango = { a: Math.min(snap(b0), snap(b1)), b: Math.max(snap(b0), snap(b1)), pistas, tp };
    pintarRango();
  };
  const upR = () => {
    if (!dragging || !V.rango || V.rango.b - V.rango.a < 1e-6) { V.rango = null; pintarRango(); return; }
    V.sel.clear(); V.selClipId = null; renderHeads(); renderLanes();
    toast(T('Rango ') + fmtPos(V.rango.a) + ' → ' + fmtPos(V.rango.b)
      + ' · ' + rangoTexto(V.rango) + T(' · botón derecho para operar'), 6000);
  };
  arrastre(e, { umbral: 3, onMove: mvR, onEnd: upR });
}
function rangoBorrar(dejarHueco) {
  const R = V.rango; if (!R) { toast('Marca un rango con la herramienta Selección'); return; }
  H.push();
  let n = 0;
  R.pistas.forEach(ti => {
    const t = P.tracks[ti]; if (!t) return;
    const dentro = partirEnRango(t, R.a, R.b);
    const fuera = new Set(dentro.map(c => c.id));
    n += dentro.length;
    t.clips = t.clips.filter(c => !fuera.has(c.id));
    if (!dejarHueco) t.clips.forEach(c => { if (c.start >= R.b - 1e-9) c.start -= (R.b - R.a); });
  });
  if (rangoTP(R)) { if (dejarHueco) transpEscribir(P.transp, R.a, R.b, null); else transpCerrar(P.transp, R.a, R.b); }
  V.sel.clear(); V.selClipId = null;
  E.rebuild(); renderAll();
  toast(dejarHueco ? n + ' trozo(s) borrados, el hueco se queda'
    : n + ' trozo(s) borrados y lo de después se ha cerrado ' + (R.b - R.a).toFixed(2) + ' pulsos');
}

function rangoInsertarSilencio() {
  const R = V.rango; if (!R) { toast('Marca un rango con la herramienta Selección'); return; }
  H.push();
  const largo = R.b - R.a;
  R.pistas.forEach(ti => {
    const t = P.tracks[ti]; if (!t) return;
    // lo que cruza el punto de inserción se parte, para no estirarlo
    t.clips.slice().forEach(c => { if (c.start < R.a - 1e-9 && c.start + c.len > R.a + 1e-9) splitClip(t, c, R.a); });
    t.clips.forEach(c => { if (c.start >= R.a - 1e-9) c.start += largo; });
  });
  if (rangoTP(R)) transpAbrir(P.transp, R.a, largo);
  E.rebuild(); renderAll();
  toast(T('Insertados ') + largo.toFixed(2) + ' pulsos de silencio en ' + rangoTexto(R));
}

function rangoRecortar() {
  const R = V.rango; if (!R) { toast('Marca un rango con la herramienta Selección'); return; }
  H.push();
  let n = 0;
  R.pistas.forEach(ti => {
    const t = P.tracks[ti]; if (!t) return;
    const dentro = partirEnRango(t, R.a, R.b);
    const quedan = new Set(dentro.map(c => c.id));
    n += t.clips.length - dentro.length;
    t.clips = t.clips.filter(c => quedan.has(c.id));
  });
  if (rangoTP(R)) transpRecortar(P.transp, R.a, R.b);
  V.sel.clear(); V.selClipId = null;
  E.rebuild(); renderAll();
  toast(T('Recortado a lo marcado · ') + n + ' trozo(s) fuera del rango eliminados');
}

/* ---- COPIAR, PEGAR Y DUPLICAR UN RANGO (25-sep-2026) ----
   En TODAS las pistas que cruza, como pidió Lord Labsubs: duplicar los
   compases 9 a 16 de todo el tema, transposición incluida. Se copian los
   TROZOS que caen dentro —los clips partidos por los bordes, sin tocar los de
   verdad: se parten copias— y el tramo de escalones. Se pega en el cabezal y
   en LAS MISMAS pistas, por su id: un rango no tiene una pista «base» como la
   tienen unos clips sueltos, y lo esperable es que el bajo vuelva al bajo.
   Pegar SUSTITUYE lo que hubiera en el tramo de destino, como un rango que se
   borra dejando el hueco y se rellena; si la pista ya no existe, se salta. */
let RANGO_PORTA = null;
function rangoTrozos(t, a, b) {
  const copia = Object.assign({}, t, { clips: JSON.parse(JSON.stringify(t.clips)) });
  return partirEnRango(copia, a, b).map(c => { c.start -= a; return c; });
}
function rangoCopiar(cortar, callado) {
  const R = V.rango; if (!R) { toast('Marca un rango con la herramienta Selección'); return null; }
  RANGO_PORTA = {
    largo: R.b - R.a,
    pistas: R.pistas.map(ti => P.tracks[ti]).filter(Boolean)
      .map(t => ({ id: t.id, clips: rangoTrozos(t, R.a, R.b) })),
    tp: rangoTP(R) ? transpTramo(P.transp, R.a, R.b) : null
  };
  CLIPBOARD = null; LZ_PORTA = null;    // lo último copiado es lo que se pega
  if (cortar) rangoBorrar(true);
  else if (!callado) toast(T('Rango copiado · ') + rangoTexto(R) + T(' · ⌘V lo pega en el cabezal'));
  return RANGO_PORTA;
}
function rangoPegarEn(at, callado) {
  const C = RANGO_PORTA; if (!C) return 0;
  const b = at + C.largo;
  let n = 0;
  const tocadas = [];
  C.pistas.forEach(p => {
    const t = P.tracks.find(x => x.id === p.id);
    if (!t) return;
    const fuera = new Set(partirEnRango(t, at, b).map(c => c.id));
    t.clips = t.clips.filter(c => !fuera.has(c.id));
    p.clips.forEach(c => {
      const q = JSON.parse(JSON.stringify(c));
      q.id = uid('c'); q.start = at + c.start;
      t.clips.push(q); n++;
    });
    tocadas.push(t);
  });
  if (C.tp && P.transp) transpEscribir(P.transp, at, b, C.tp);
  if (V.autoFade) tocadas.forEach(autoFades);
  V.sel.clear(); V.selClipId = null;
  E.rebuild(); renderAll();
  if (!callado) toast(n + T(' trozo(s) pegados en ') + fmtPos(at) + (C.tp && P.transp ? T(' · con la transposición') : ''));
  return n;
}
function rangoPegar() {
  if (!RANGO_PORTA) { toast('El portapapeles está vacío'); return; }
  H.push();
  rangoPegarEn(snap(E.playing ? E.position() : (E.startBeat || 0)));
}
/* Duplicar: la copia va justo DETRÁS del rango, y el rango se va con ella,
   así que ⌘D otra vez sigue la serie: 9–16, 17–24, 25–32… */
function rangoDuplicar() {
  const R = V.rango; if (!R) { toast('Marca un rango con la herramienta Selección'); return; }
  H.push();
  const porta = RANGO_PORTA, clips = CLIPBOARD;
  rangoCopiar(false, true);
  const n = rangoPegarEn(R.b, true);
  RANGO_PORTA = porta; CLIPBOARD = clips;          // duplicar no toca el portapapeles
  const L = R.b - R.a;
  V.rango = { a: R.b, b: R.b + L, pistas: R.pistas.slice(), tp: R.tp };
  pintarRango();
  toast(T('Rango duplicado · ') + n + T(' trozo(s)') + (rangoTP(V.rango) ? T(' · con la transposición') : '') + ' · ⌘D ' + T('sigue la serie'));
}
/* ---- QUITAR TRAMO Y REPETIR TRAMO (12-dic-2026) ----
   Lord Labsubs: sobre la selección del arreglo, «Eliminar tiempo borra esa
   sección y pega el resto del arreglo donde empezaba la selección y Duplicar
   tiempo duplica esa selección, moviendo el resto del arreglo a la derecha»,
   y «también se duplicarían o eliminarían las automatizaciones». La idea es
   de Live (Delete Time / Duplicate Time); la guía no lo dice.
   A diferencia de las de rango de arriba —que tocan SÓLO las pistas que cruza
   el rango—, éstas mueven el TIEMPO del proyecto: TODAS las pistas, crucen el
   rango o no; la automatización de pistas, retornos, máster y VCA; la pista
   de transposición; los marcadores; el mapa de tempo y los cambios de compás;
   el bucle y los pinchazos. Los clips se parten por los bordes. El tramo es
   el rango y, sin rango, lo que ocupan los clips seleccionados.
   La regla de una posición suelta (marcador, extremo del bucle, punto de
   tempo): al ELIMINAR, lo que cae en [a, b) se va —el bucle no: se encoge— y
   lo de b en adelante se corre L a la izquierda; al DUPLICAR, lo de [a, b) se
   copia L más allá y lo de b en adelante se corre L a la derecha, así que un
   bucle que acaba justo en b se alarga y cubre también la copia.
   Un paso de deshacer. */
function tiempoTramo() {
  const R = V.rango;
  if (R && R.b - R.a > 1e-6) return { a: R.a, b: R.b, R };
  const cs = [];
  P.tracks.forEach(t => (t.clips || []).forEach(c => { if (V.sel.has(c.id)) cs.push(c); }));
  if (!cs.length) return null;
  const a = Math.min(...cs.map(c => c.start)), b = Math.max(...cs.map(c => c.start + c.len));
  return b - a > 1e-6 ? { a, b, R: null } : null;
}
const TIEMPO_EPS = 1e-4;
/* Los canales con automatización: pistas, retornos, máster y VCA. */
const tiempoCanales = () => devCanales(P).concat(P.vcas || []).filter(c => c && c.auto);
/* Ordena por pulso y, de dos en el mismo pulso, se queda el que va DETRÁS en
   la lista (el sort es estable): quien llama pone al final lo que manda. */
function tiempoSinDobles(o, eps) {
  const L = o.slice().sort((x, y) => x.b - y.b), fin = [];
  L.forEach(p => { const u = fin[fin.length - 1]; if (u && Math.abs(u.b - p.b) < (eps || 1e-6)) fin[fin.length - 1] = p; else fin.push(p); });
  return fin;
}
/* Un carril de automatización, con [a, b) quitado o duplicado. Lo escrito
   fuera del tramo no cambia de forma: los bordes se fijan con el valor que
   había. Un carril escalonado salta en el borde; uno continuo, en TIEMPO_EPS. */
function tiempoAutoCanal(canal, a, b, dup) {
  const L = b - a;
  let n = 0;
  Object.keys(canal.auto).forEach(k => {
    const pts = canal.auto[k];
    if (!pts || !pts.length || !pts.some(p => p.b > a - 1e-9)) return;   // todo antes: no cambia nada
    if (typeof arecEscribe === 'function' && arecEscribe(canal, k)) arecCerrar(false);
    const def = autoLane(canal, k), esc = !!(def && def.escalon);
    const val = x => esc ? autoValorEscalon(pts, x) : autoValorEn(pts, x);
    const va = val(a), vb = val(b);
    const o = pts.filter(p => p.b < a - 1e-9).map(p => Object.assign({}, p));
    const despues = d => pts.filter(p => p.b > b - 1e-9).map(p => Object.assign({}, p, { b: p.b + d }));
    if (!dup) {
      if (esc) o.push({ b: a, v: vb });
      else { o.push({ b: a, v: va }); if (Math.abs(va - vb) > 1e-9) o.push({ b: a + TIEMPO_EPS, v: vb }); }
      // lo que estaba justo en b ya está puesto en a: se corre lo de después
      despues(-L).filter(p => p.b > a + 1e-9).forEach(p => o.push(p));
    } else {
      const tramo = [{ b: a, v: va }].concat(pts.filter(p => p.b > a + 1e-9 && p.b < b - 1e-9).map(p => Object.assign({}, p)));
      if (!esc && L > 2 * TIEMPO_EPS) tramo.push({ b: b - TIEMPO_EPS, v: vb });
      tramo.forEach(p => o.push(p));
      tramo.forEach(p => o.push(Object.assign({}, p, { b: p.b + L })));
      o.push({ b: b + L, v: vb });
      despues(L).forEach(p => o.push(p));
    }
    canal.auto[k] = tiempoSinDobles(o);
    n++;
  });
  return n;
}
/* El mapa de tempo. Un punto nuevo en un borde lleva el tempo que había ahí
   y la rampa del punto que mandaba, así que una rampa cortada sigue su curso. */
function tiempoTempo(a, b, dup) {
  if (!P.tempo || P.tempo.length < 2) return false;
  const L = b - a, pts = tempoPuntos();
  const enB = x => { const { q } = tempoQueManda(x); return { b: x, bpm: +tempoEn(x).toFixed(6), curva: q && q.curva ? 1 : 0 }; };
  const ta = enB(a), tb = enB(b);
  const antes = pts.filter(p => p.b < a - 1e-9).map(p => Object.assign({}, p));
  const tras = d => pts.filter(p => p.b > b + 1e-9).map(p => Object.assign({}, p, { b: p.b + d }));
  let o;
  if (!dup) o = antes.concat([Object.assign(tb, { b: a })], tras(-L));
  else {
    const tramo = [ta].concat(pts.filter(p => p.b > a + 1e-9 && p.b < b - 1e-9).map(p => Object.assign({}, p)));
    /* Una rampa que llega a b iba hacia lo de después; en el original y en la
       copia acaba donde acababa, con un punto quieto justo antes del borde. */
    const cierre = d => { const u = tramo[tramo.length - 1]; return u.curva && L > 2 * TIEMPO_EPS ? [{ b: b - TIEMPO_EPS + d, bpm: +tempoEn(b - TIEMPO_EPS).toFixed(6), curva: 0 }] : []; };
    o = antes.concat(tramo, cierre(0), tramo.map(p => Object.assign({}, p, { b: p.b + L })), cierre(L), [Object.assign(tb, { b: b + L })], tras(L));
  }
  o = tiempoSinDobles(o);
  // sin escalones que repiten el tempo de antes
  o = o.filter((p, i) => i === 0 || !(!o[i - 1].curva && !p.curva && Math.abs(o[i - 1].bpm - p.bpm) < 1e-6));
  P.tempo = o; P.bpm = o[0].bpm;
  return true;
}
/* Los cambios de compás, igual: el compás que mandaba en el borde. */
function tiempoCompases(a, b, dup) {
  const cs = P.compases;
  if (!cs || cs.length < 2) return false;
  const L = b - a, sa = sigEn(a), sb = sigEn(b);
  const antes = cs.filter(c => c.b < a - 1e-9).map(c => ({ b: c.b, n: c.n, d: c.d }));
  const tras = d => cs.filter(c => c.b > b + 1e-9).map(c => ({ b: c.b + d, n: c.n, d: c.d }));
  let o;
  if (!dup) o = antes.concat([{ b: a, n: sb.n, d: sb.d }], tras(-L));
  else {
    const tramo = [{ b: a, n: sa.n, d: sa.d }].concat(cs.filter(c => c.b > a + 1e-9 && c.b < b - 1e-9).map(c => ({ b: c.b, n: c.n, d: c.d })));
    o = antes.concat(tramo, tramo.map(c => ({ b: c.b + L, n: c.n, d: c.d })), [{ b: b + L, n: sb.n, d: sb.d }], tras(L));
  }
  o = tiempoSinDobles(o).filter((c, i, l) => i === 0 || c.n !== l[i - 1].n || c.d !== l[i - 1].d);
  P.compases = o; P.sigN = o[0].n; P.sigD = o[0].d;
  return true;
}
/* Una posición suelta: dónde queda tras quitar o duplicar [a, b). */
const tiempoPos = (x, a, b, dup) => dup ? (x >= b - 1e-9 ? x + (b - a) : x)
  : (x >= b - 1e-9 ? x - (b - a) : x >= a ? a : x);
function tiempoHacer(dup) {
  const Z = tiempoTramo();
  if (!Z) { toast('Marca un rango con la herramienta Selección o selecciona clips'); return; }
  const { a, b, R } = Z, L = b - a;
  H.push();
  let n = 0;
  const grupos = new Map(), nuevoG = (pre, g) => { const k = pre + g; if (!grupos.has(k)) grupos.set(k, uid(pre)); return grupos.get(k); };
  // los clips, en TODAS las pistas
  P.tracks.forEach(t => {
    if (!t || !Array.isArray(t.clips) || !t.clips.length) return;
    if (!dup) {
      const fuera = new Set(partirEnRango(t, a, b).map(c => c.id));
      n += fuera.size;
      t.clips = t.clips.filter(c => !fuera.has(c.id));
      t.clips.forEach(c => { if (c.start >= b - 1e-9) c.start -= L; });
    } else {
      const copia = rangoTrozos(t, a, b);                 // copias partidas, relativas a a
      t.clips.filter(c => c.start < b - 1e-9 && c.start + c.len > b + 1e-9).forEach(c => splitClip(t, c, b));
      t.clips.forEach(c => { if (c.start >= b - 1e-9) c.start += L; });
      copia.forEach(c => {
        c.id = uid('c'); c.start += b;
        if (c.grupo) c.grupo = nuevoG('g', c.grupo);      // la copia de un grupo es otro grupo
        if (c.grupoTomas) c.grupoTomas = nuevoG('k', c.grupoTomas);
        t.clips.push(c); n++;
      });
    }
    if (V.autoFade) autoFades(t);
  });
  // la automatización de todos los canales
  let nAuto = 0;
  tiempoCanales().forEach(c => { nAuto += tiempoAutoCanal(c, a, b, dup); });
  // la transposición
  if (P.transp) {
    if (!dup) transpCerrar(P.transp, a, b);
    else { const tr = transpTramo(P.transp, a, b); transpAbrir(P.transp, b, L); transpEscribir(P.transp, b, b + L, tr); }
  }
  // los marcadores
  if (Array.isArray(P.marcas) && P.marcas.length) {
    const copias = dup ? P.marcas.filter(m => m.b >= a - 1e-9 && m.b < b - 1e-9).map(m => Object.assign({}, m, { b: m.b + L, tecla: undefined, id: undefined })) : [];   // la copia no hereda la tecla ni el mando MIDI: son de un solo marcador
    P.marcas = P.marcas.filter(m => dup || !(m.b >= a - 1e-9 && m.b < b - 1e-9))
      .map(m => { m.b = tiempoPos(m.b, a, b, dup); return m; }).concat(copias)
      .sort((x, y) => x.b - y.b);
  }
  // el bucle y los pinchazos: si al eliminar se quedan en nada, no se tocan
  [P.loop, P.punch].forEach(X => {
    if (!X || !isFinite(X.a) || !isFinite(X.b)) return;
    const na = tiempoPos(X.a, a, b, dup), nb = tiempoPos(X.b, a, b, dup);
    if (nb - na > 1e-6) { X.a = na; X.b = nb; }
  });
  // el tempo y el compás: reanclar ANTES de que nadie rehaga la tabla
  const tTempo = tiempoTempo(a, b, dup), tComp = tiempoCompases(a, b, dup);
  if (tTempo || tComp) { E.reanclar(); tempoInvalidar(); syncTop(); }
  V.sel.clear(); V.selClipId = null;
  V.rango = dup && R ? { a: b, b: b + L, pistas: R.pistas.slice(), tp: R.tp } : null;
  E.rebuild(); renderAll(); pintarRango();
  const txt = T(dup ? 'Tramo repetido: {a} → {b} en todas las pistas · lo de después se ha corrido a la derecha'
    : 'Tramo quitado: {a} → {b} en todas las pistas · lo de después se ha corrido a la izquierda')
    .replace('{a}', fmtPos(a)).replace('{b}', fmtPos(b));
  toast(txt + (nAuto ? ' · ' + T('{n} carril(es) de automatización').replace('{n}', nAuto) : ''), 5000);
  return { a, b, clips: n, auto: nAuto };
}
const tiempoEliminar = () => tiempoHacer(false);
const tiempoDuplicar = () => tiempoHacer(true);
function rangoMenu(e) {
  const R = V.rango;
  menu(e, [
    'Rango ' + fmtPos(R.a) + ' → ' + fmtPos(R.b) + ' · ' + rangoTexto(R),
    '-',
    ['Copiar', () => rangoCopiar(false), '⌘C'],
    ['Cortar', () => rangoCopiar(true), '⌘X'],
    ['Duplicar detrás', () => rangoDuplicar(), '⌘D'],
    ['Pegar en el cabezal', RANGO_PORTA ? () => rangoPegar() : null, '⌘V'],
    '-',
    ['Borrar y cerrar el hueco', () => rangoBorrar(false)],
    ['Borrar y dejar el hueco', () => rangoBorrar(true), '⌫'],
    ['Insertar silencio de este largo', () => rangoInsertarSilencio()],
    ['Recortar a la selección', () => rangoRecortar()],
    '-',
    ['Quitar tramo', () => tiempoEliminar(), '⇧⌘⌫'],
    ['Repetir tramo', () => tiempoDuplicar(), '⇧⌘D'],
    '-',
    ['Definir el bucle aquí', () => {
      H.push(); P.loop.a = R.a; P.loop.b = R.b; P.loop.on = true;
      $('#bLoop').classList.add('on'); renderAll();
    }],
    ['Seleccionar los clips que cruza', () => {
      const ids = [];
      R.pistas.forEach(ti => { const t = P.tracks[ti]; if (!t) return;
        t.clips.forEach(c => { if (c.start + c.len > R.a + 1e-9 && c.start < R.b - 1e-9) ids.push(c.id); }); });
      setSelection(ids, ids[0]); renderAll();
      toast(ids.length + ' clip(s) seleccionados');
    }],
    '-',
    ['Quitar el rango', () => { V.rango = null; pintarRango(); }]
  ]);
}

function trackMenu(e, i) {
  const t = P.tracks[i];
  /* Con varias pistas seleccionadas, lo que se hace se hace a todas. Si la
     pista sobre la que se abre el menú no está en la selección, manda ella. */
  const sel = V.pistasSel.has(t.id) ? pistasSeleccionadas() : [t];
  const n = sel.length;
  /* «Color (3 pistas)» no está en el diccionario y no puede estarlo: el
     número cambia. Se traducen las piezas y el rótulo va ya hecho (`it[4]`). */
  const rot = x => T(x) + ' (' + n + ' ' + T('pistas') + ')';
  if (n > 1) {
    menu(e, [
      [rot('Color'), null, null, () => itemsColor(sel), 1],
      [rot('Enviar a un grupo nuevo'), () => grupoNuevoCon(sel), null, null, 1],
      ['VCA', null, null, () => itemsVca(sel)],
      [T('Grupo de mezcla'), null, null, () => itemsEnlace(sel), 1],
      [rot('Duplicar'), () => {
        H.push();
        /* Como la de una sola: una Drum Aux duplicada nace sin pad. */
        const copias = sel.map(pistaCopia);   // con ids nuevos (DUPLICAR UNA PISTA)
        const tras = Math.max(...sel.map(x => P.tracks.indexOf(x)));
        P.tracks.splice(tras + 1, 0, ...copias);
        E.rehacerCadenas(); renderAll();
      }, null, null, 1],
      [rot('Salida a MÁSTER'), () => { H.push(); sel.forEach(x => { x.dest = null; }); E.rehacer(); renderAll(); }, null, null, 1],
      '-',
      ...congItems(sel),
      '-',
      [rot('Eliminar'), () => eliminarPistas(sel), null, null, 1]
    ]);
    return;
  }
  menu(e, [
    ['Renombrar…', async () => { const v = await pedirTexto(T('Nombre de la pista'), t.name); if (v) { H.push(); t.name = v; renderAll(); } }],
    ['Duplicar pista', () => { H.push(); const n = pistaCopia(t); P.tracks.splice(i + 1, 0, n); E.rehacerCadenas(); renderAll(); }],
    /* Un pad sólo tiene una Drum Aux, así que la copia nace sin él. */
    ...(t.daux ? [[T('Pad') + ': ' + dauxHtml(dauxNombreFuente(t)), null, null, () => itemsFuenteDrumAux(t, true), 1]] : []),
    /* La pista de transposición: una pista MIDI de instrumento puede quedarse
       fuera. Sólo sale si la hay y la pista la puede seguir. */
    ...(P.transp && t.type === 'midi' && !(t.inst && INSTS[t.inst.type] && INSTS[t.inst.type].fam === 'drum')
      ? [[(t.sinTransp ? '   ' : '● ') + T('Seguir la transposición'), () => { H.push(); if (t.sinTransp) delete t.sinTransp; else t.sinTransp = true; renderAll(); }, null, null, 1]] : []),
    ['Color', null, null, () => itemsColor([t])],
    ['Salida: ' + nombreDestino(t), null, null, () => itemsSalida(t)],
    [T('Retardo de pista') + ': ' + retTexto(retPistaMs(t)) + '…', () => retDialogo(t)],
    ['VCA', null, null, () => itemsVca([t])],
    [T('Grupo de mezcla'), null, null, () => itemsEnlace([t]), 1],
    ['Instantáneas de mezcla', null, null, imzItems],      // MEZCLADOR · INSTANTÁNEAS DE MEZCLA
    ['Receta', null, null, () => recItemsCanal(t)],        // RECETAS
    ...pcanItems(t),           // PROYECTO Y PISTAS POR DEFECTO · PRESETS DE CANAL
    '-',
    ...congItems([t]),
    '-',
    ['Eliminar pista', () => eliminarPistas([t])]
  ]);
}

/* ---------- canal seleccionado ----------
   Puede ser una pista, un retorno o el máster. Todo lo que dependa del canal
   activo (cadena, medidores, soltar efectos) pasa por curChannel(). */
let CANAL_DE = null;                     // el de la ventana de efecto que se está haciendo
function curChannel() {
  if (CANAL_DE) return CANAL_DE;
  if (V.selKind === 'vca') {
    const v = (P.vcas || [])[V.selVca];
    return v ? { t: v, chain: v.chain, kind: 'vca', name: v.name, devs: () => [] } : null;
  }
  if (V.selKind === 'mst') return { t: P.master, chain: P.master.chain, kind: 'mst', name: 'MÁSTER', devs: () => E.masterDevs };
  if (V.selKind === 'ret') {
    const t = P.returns[V.selRet];
    return t ? { t, chain: t.chain, kind: 'ret', name: t.name, devs: () => (E.nodes.get(t.id) || {}).devs } : null;
  }
  const t = P.tracks[V.selTrack];
  return t ? { t, chain: t.chain, kind: 'trk', name: t.name, devs: () => (E.nodes.get(t.id) || {}).devs } : null;
}
/* Hacer `f` como si el canal elegido fuera `c`: el panel de una ventana de efecto
   se construye con su canal, sea cual sea el elegido. Al usarlo, sus mandos ya
   saben de quién son; lo que pregunte por el canal al pulsarlo (Volcar a clip, el
   golpe de un pad) tiene que pedirlo con `curChannel.de(dev)`. */
curChannel.con = (c, f) => { const a = CANAL_DE; CANAL_DE = c; try { return f(); } finally { CANAL_DE = a; } };
curChannel.de = dev => (dev && DK.vent.canalDe(dev)) || curChannel();
/* ---------- selección de varias pistas ----------
   Con ⇧ se selecciona el tramo entre la pista con el foco y la pulsada; con
   ⌘/Ctrl se añade o se quita una suelta. La pista con el foco siempre está
   dentro del conjunto, así que todo lo que ya miraba `V.selTrack` sigue
   funcionando igual cuando sólo hay una. */
/* ---------- ⌫ sobre la pista elegida ----------
   Una pista está SIEMPRE seleccionada —es el canal de la cadena—, así que
   «tengo la cabecera elegida» no se puede leer de `V.selKind`: borrar un clip
   con ⌫ deja la selección de clips vacía y su pista seleccionada, y una
   segunda ⌫ se llevaría la pista. Lo que lo dice es que lo ÚLTIMO que se pulsó
   fue la cabecera, la tira o la cabecera del Lanzador. Un oyente en captura por
   documento —también el de la ventana del mezclador— lo apunta en cada
   `pointerdown`: cualquier otro clic lo apaga, y pulsar un control de dentro
   —el nombre, M/S/●, el fader, el paneo, una ficha, los menús— tampoco cuenta,
   porque eso es usar la pista, no elegirla. */
let PISTA_ELEGIDA = false;
const PISTA_ZONA = '.th, .lzh:not(.esc):not(.hueco), .strip';
const PISTA_NO = 'input, select, textarea, button, .knob, .dev, .rst, .thResize, .dax';
function pistaElegidaOyente(doc) {
  doc.addEventListener('pointerdown', e => {
    const x = e.target && e.target.closest ? e.target : null;
    PISTA_ELEGIDA = !!(x && x.closest(PISTA_ZONA) && !x.closest(PISTA_NO));
  }, true);
}
/* DUPLICAR UNA PISTA (6-dic-2026). Lord Labsubs: «Si duplico pistas que
   tienen insertado Console 1, las detecta y detecta el color, pero no el
   nombre». La copia se hacía con JSON y sus dispositivos se quedaban con los
   ids del original. Un plugin vive en un ayudante por el id de su dispositivo
   (`plConstruir`: es su clave), así que el Console 1 de la copia se
   enganchaba al ayudante del original: UNA instancia para los dos canales,
   que recibía el canal —nombre y número— de uno y de otro, con `PL_VIVO`
   compartido. Ahora la copia lleva ids nuevos en todo lo que tiene dentro
   —también en las Cadenas— y lo que apuntaba a ellos —sus carriles, las
   rutas de sus moduladores, las macros, Randomer— apunta a los nuevos. Un
   proyecto guardado con copias así se arregla al abrirlo (`pistasIdsUnicos`). */
function pistaReId(t, otros) {
  const mapa = new Map();
  devsRecorrer(t, d => { const n = uid('d'); mapa.set(d.id, n); d.id = n; devRamas(d).forEach(rm => { rm.id = uid('r'); }); });
  if (!mapa.size) return mapa;
  const nuevo = x => {
    if (typeof x !== 'string') return x;
    if (mapa.has(x)) return mapa.get(x);
    const p = autoPartes(x);
    return p && mapa.has(p.devId) ? AUTO_PRE + mapa.get(p.devId) + ':' + p.p : x;
  };
  const andar = o => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { if (typeof o[i] === 'string') o[i] = nuevo(o[i]); else andar(o[i]); } return; }
    for (const k of Object.keys(o)) {
      if (k !== 'id') { if (typeof o[k] === 'string') o[k] = nuevo(o[k]); else andar(o[k]); }
      const k2 = nuevo(k);
      if (k2 !== k) { o[k2] = o[k]; delete o[k]; }
    }
  };
  andar(t);
  (otros || []).forEach(andar);
  return mapa;
}
/* La copia de una pista, lista para entrar en el proyecto (los dos
   «Duplicar» del menú de pista y la orden duplicar_pista del MCP). Una Drum
   Aux duplicada nace sin pad: un pad sólo tiene una. */
function pistaCopia(t) {
  const n = JSON.parse(JSON.stringify(t, (k, v) => k.startsWith('_') ? undefined : v));
  n.id = uid('t');
  (n.clips || []).forEach(c => { if (c) c.id = uid('c'); });
  (n.slots || []).forEach(c => { if (c) c.id = uid('c'); });
  if (n.daux) { n.daux.track = null; n.daux.nota = null; }
  pistaReId(n);
  return n;
}
/* Al abrir: un dispositivo cuyo id ya ha salido en otro canal (una copia de
   antes del arreglo) hace que su canal entero tome ids nuevos, y con él lo
   que el mapeo MIDI apuntaba a ese canal. */
function pistasIdsUnicos(proj, mapeo) {
  const vistos = new Set();
  (proj.tracks || []).concat(proj.returns || [], proj.master ? [proj.master] : []).forEach(c => {
    if (!c || typeof c !== 'object') return;
    let rep = false;
    devsRecorrer(c, d => { if (vistos.has(d.id)) rep = true; });
    if (rep) pistaReId(c, (mapeo || []).filter(m => m && m.destino && m.destino.canal != null && m.destino.canal === c.id));
    devsRecorrer(c, d => { vistos.add(d.id); });
  });
}
/* Quita las pistas de la lista en UN paso de deshacer. Es la de los dos
   «Eliminar» del menú de pista y la de ⌫. */
function eliminarPistas(lista) {
  lista = lista.filter(x => P.tracks.includes(x));
  if (!lista.length) return 0;
  H.push();
  lista.forEach(x => { olvidarPista(x); P.tracks.splice(P.tracks.indexOf(x), 1); });
  V.pistasSel.clear();
  V.selTrack = clamp(V.selTrack, 0, P.tracks.length - 1);
  if (P.tracks[V.selTrack]) V.pistasSel.add(P.tracks[V.selTrack].id);
  E.rehacerCadenas(); renderAll();         // PISTAS EN CALIENTE: sin rehacer las demás
  return lista.length;
}
/* ⌫ con la pista elegida. Devuelve false si no toca —un retorno o el máster
   elegidos, o lo último pulsado no era una pista— y el atajo sigue con lo
   suyo. La pista que queda seleccionada sigue elegida: otra ⌫ la borra, como
   en Live, y ⌘Z las devuelve. */
function borrarPistasElegidas() {
  if (!PISTA_ELEGIDA || V.selKind !== 'trk') return false;
  let lista = pistasSeleccionadas();
  if (!lista.length && P.tracks[V.selTrack]) lista = [P.tracks[V.selTrack]];
  const n = eliminarPistas(lista);
  if (!n) return false;
  toast(n === 1 ? T('Pista eliminada') : T('{n} pistas eliminadas').replace('{n}', n));
  return true;
}
function pistasSeleccionadas() {
  const s = P.tracks.filter(t => V.pistasSel.has(t.id));
  if (s.length) return s;
  const t = P.tracks[V.selTrack];
  return t ? [t] : [];
}
const pistaSeleccionada = t => V.pistasSel.has(t.id) || P.tracks[V.selTrack] === t;
/* EL GESTO DEL MENÚ CONTEXTUAL no selecciona. Es el botón derecho y, en el
   Mac, también ctrl-clic: ahí ⌘ es lo que suma a la selección y ctrl-clic es
   el clic derecho de siempre. Antes el pulsar de ese gesto pasaba por la
   selección —en el Mac, «ctrl = suelta» sacaba la pista de la selección; en
   el mezclador, la tira se quedaba sola— y el menú de varias pistas no salía
   nunca. Con este gesto, una pista que ya está en la selección la deja como
   está; una que no está, pasa a ser la única, como en cualquier DAW. */
let ES_MAC = /Mac/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
const gestoMenu = e => e.button === 2 || (ES_MAC && e.button === 0 && e.ctrlKey && !e.metaKey);
const enSeleccionVarias = t => V.selKind === 'trk' && V.pistasSel.size > 1 && V.pistasSel.has(t.id);

})(); // ── fin de los nombres propios
