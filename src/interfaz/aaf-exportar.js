/* ============================================================================
   AAF · EXPORTAR UNA SESIÓN (19-dic-2026)
   Archivo ▸ Exportar ▸ Exportar AAF… escribe el proyecto como sesión AAF,
   con el audio dentro, para abrirlo en Pro Tools, Media Composer, Premiere,
   Resolve o Logic. Se escribe lo que escribe Pro Tools al exportar con el
   audio dentro, que es lo que mejor lee él mismo (lo cuenta `aafComponer`).
   Lo que no tiene sitio en AAF —instrumentos, efectos, envíos— se renderiza
   o se cuenta en el informe, como en el DAWproject. Sin Pro Tools a mano, se
   ha validado con pyaaf2 y con aaftool de LibAAF, y leyéndolo de vuelta.
   ========================================================================== */
(() => { // ── nombres propios (19-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí (y lo que usan las pruebas, en `AAF`) ──
Object.assign(globalThis, { exportarAAFDialogo });
const AAF_T = AAF.T, aafMobNuevo = AAF.mobNuevo, aafAuidNuevo = AAF.auidNuevo, aafModelo = AAF.modelo, aafEscribir = AAF.escribir, aafMetaDe = AAF.metaDe;
/* ---- ESCRIBIR UNA SESIÓN AAF ----
   Lo que escribe Pro Tools cuando exporta con el audio dentro, que es lo que
   mejor lee Pro Tools: una composición con una ranura por pista y la
   frecuencia de muestreo como unidad de tiempo; cada canal de cada audio, un
   MasterMob que apunta a un SourceMob de archivo mono, con su PCM dentro
   (PCMDescriptor y EssenceData); una pista estéreo, clips que juntan sus dos
   canales con un «Audio Channel Combiner»; la ganancia de clip, un
   «Audio Gain» con una curva de dos puntos iguales. Los fundidos y los
   fundidos cruzados van como Transition, que es como los escriben Media
   Composer y el protocolo de edición de AAF. El volumen y el paneo de la
   pista, como Audio Gain y Audio Pan por encima de la secuencia.

   `ses`: { nombre, sr, pistas: [{ nombre, canales (1 o 2), piezas: [{ a, b,
   src, off, gain (dB), fin, fout }], vol (dB), pan (−1…1), volPts: [{ s, v }]
   (v lineal), panPts: [{ s, v }] (v de 0 a 1) }], fuentes: [{ id, nombre, sr,
   frames, pcm: [Uint8Array por canal, 24 bits] }], marcas: [{ s, n }] }. Todo
   en muestras. */
const AAF_DEF = {
  sonido: '78e1ebe1-6cef-11d2-807d-006008143e6f', timecode: '7f275e81-77e5-11d2-807f-006008143e6f',
  descriptivo: '01030201-1000-0000-060e-2b3404010101',
  ganancia: '9d2ea894-0968-11d3-8a38-0050040ef7d2', paneo: '9d2ea893-0968-11d3-8a38-0050040ef7d2',
  fundido: '0c3bea41-fc05-11d2-8a29-0050040ef7d2', combinar: '6b46dd7a-132d-4856-ab21-8b751d8462ec',
  amplitud: 'e4962321-2267-11d3-8a4c-0050040ef7d2', pan: 'e4962322-2267-11d3-8a4c-0050040ef7d2',
  lineal: '5b6c85a4-0ede-11d3-80a9-006008143e6f', klv: '4b464141-000d-4d4f-060e-2b34010101ff',
  editProtocol: '0d011201-0100-0000-060e-2b3404010105', producto: '5d1e4a9c-7b2f-4e1a-9c3d-6e0f2a4b8c71'
};

/* Un racional con la precisión que da un int32. */
function aafRacional(x) {
  const den = Math.abs(x) < 3.9 ? 536870912 : Math.abs(x) < 120 ? 16777216 : 65536;
  return { num: Math.round(x * den), den };
}
const aafIndRac = x => ({ tipo: AAF_T.rational, v: aafRacional(x) });

function aafAhora() {
  const d = new Date();
  return { date: { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, time: { hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(), fraction: 0 } };
}

/* Resuelve los clips que se pisan. Si el de detrás funde al entrar o el de
   delante al salir, y el tramo cabe en los dos, es un fundido cruzado
   (`xf`). Si no, manda el de detrás: el de delante se corta, y si seguía
   sonando después, lo que queda vuelve detrás como otro clip. */
function aafSinPisar(piezas) {
  const cola = piezas.filter(p => p.b > p.a).map(p => Object.assign({}, p)).sort((x, z) => x.a - z.a);
  const out = [];
  while (cola.length) {
    const cur = cola.shift();
    const prev = out[out.length - 1];
    if (prev && prev.b > cur.a) {
      const ov = prev.b - cur.a;
      if ((cur.fin > 0 || prev.fout > 0) && ov < cur.b - cur.a && ov < prev.b - prev.a - (prev.xf || 0)) {
        cur.xf = ov;
      } else {
        if (prev.b > cur.b) {
          const resto = Object.assign({}, prev, { a: cur.b, off: prev.off + (cur.b - prev.a), fin: 0, xf: 0 });
          let k = 0; while (k < cola.length && cola[k].a <= resto.a) k++;
          cola.splice(k, 0, resto);
        }
        prev.b = cur.a; prev.fout = 0;
        if (prev.b - prev.a < 1) out.pop();
      }
    }
    // los fundidos, dentro del clip y sin pisarse con el cruzado
    const L = cur.b - cur.a;
    cur.fin = cur.xf ? 0 : Math.max(0, Math.min(cur.fin || 0, L));
    cur.fout = Math.max(0, Math.min(cur.fout || 0, L - (cur.xf || 0) - cur.fin));
    out.push(cur);
  }
  return out;
}

function aafComponer(ses) {
  const sr = ses.sr, ahora = aafAhora(), cero = '0'.repeat(64);
  const R = x => ({ ref: x });
  const mobs = [], esencias = [];
  const usadas = { op: new Set(), par: new Set(), dd: new Set([AAF_DEF.sonido, AAF_DEF.timecode]) };
  const mob = (c, p) => { const o = { c, p: Object.assign({ MobID: aafMobNuevo(), CreationTime: ahora, LastModified: ahora }, p) }; mobs.push(o); return o; };
  const clipFuente = (id, largo, ini) => ({ c: 'SourceClip', p: { DataDefinition: R(AAF_DEF.sonido), Length: largo, SourceID: id, SourceMobSlotID: 1, StartTime: ini || 0 } });

  /* ---- los audios: un MasterMob y un SourceMob de archivo por canal ---- */
  const maestros = new Map();             // fuente → [MobID por canal]
  for (const f of ses.fuentes) {
    const ids = [];
    f.pcm.forEach((pcm, k) => {
      const suf = f.pcm.length === 2 ? (k ? '.R' : '.L') : f.pcm.length > 2 ? '.' + (k + 1) : '';
      const frames = pcm.length / 3;
      const arch = mob('SourceMob', {
        Name: f.nombre + suf,
        EssenceDescription: { c: 'PCMDescriptor', p: {
          Length: frames, SampleRate: { num: f.sr, den: 1 }, AudioSamplingRate: { num: f.sr, den: 1 }, Channels: 1, QuantizationBits: 24,
          BlockAlign: 3, AverageBPS: f.sr * 3, Locked: false, ContainerFormat: R(AAF_DEF.klv) } },
        Slots: [{ c: 'TimelineMobSlot', p: { SlotID: 1, SlotName: '', EditRate: { num: f.sr, den: 1 }, Origin: 0,
          Segment: { c: 'SourceClip', p: { DataDefinition: R(AAF_DEF.sonido), Length: frames, SourceID: cero, SourceMobSlotID: 0, StartTime: 0 } } } }]
      });
      esencias.push({ c: 'EssenceData', p: { MobID: arch.p.MobID, Data: pcm } });
      const m = mob('MasterMob', {
        Name: f.nombre + suf,
        Slots: [{ c: 'TimelineMobSlot', p: { SlotID: 1, SlotName: f.nombre + suf, EditRate: { num: f.sr, den: 1 }, Origin: 0, PhysicalTrackNumber: 1,
          Segment: clipFuente(arch.p.MobID, frames, 0) } }]
      });
      ids.push(m.p.MobID);
    });
    maestros.set(f, ids);
  }

  /* ---- la composición ---- */
  const grupoOp = (op, largo, entrada, params) => {
    usadas.op.add(op);
    (params || []).forEach(x => usadas.par.add(x.p.Definition));
    return { c: 'OperationGroup', p: { DataDefinition: R(AAF_DEF.sonido), Length: largo, Operation: R(op), InputSegments: entrada ? [entrada] : null, Parameters: params && params.length ? params : null } };
  };
  const curva = (def, pts) => ({ c: 'VaryingValue', p: { Definition: def, Interpolation: R(AAF_DEF.lineal),
    PointList: pts.map(x => ({ c: 'ControlPoint', p: { Time: aafRacional(Math.max(0, Math.min(1, x.t))), Value: aafIndRac(x.v), EditHint: 'Proportional' } })) } });
  const relleno = n => ({ c: 'Filler', p: { DataDefinition: R(AAF_DEF.sonido), Length: n } });
  const transicion = n => { usadas.op.add(AAF_DEF.fundido); return { c: 'Transition', p: { DataDefinition: R(AAF_DEF.sonido), Length: n, CutPoint: 0,
    OperationGroup: { c: 'OperationGroup', p: { DataDefinition: R(AAF_DEF.sonido), Length: n, Operation: R(AAF_DEF.fundido) } } } }; };
  const ranuras = [];
  /* Primero, la secuencia de cada pista; luego, todas hasta el mismo final
     —el del clip o el punto de automatización que acabe más tarde—, que es
     lo que escribe Pro Tools: así la automatización no se sale de su
     operación, que cuenta sus puntos en fracción de su largo. */
  const secuencias = ses.pistas.map(t => {
    const comps = [];
    let pos = 0, debe = 0;                  // debe: el fundido de salida del clip anterior, que va detrás de él
    for (const pz of aafSinPisar(t.piezas)) {
      const L = pz.b - pz.a, ids = maestros.get(pz.src);
      if (!ids || !ids.length) continue;
      if (pz.xf) {
        comps.push(transicion(pz.xf));
        debe = 0;
      } else {
        const hueco = pz.a - pos;
        if (debe) comps.push(transicion(debe));
        const n = hueco + debe + pz.fin;
        if (n > 0) comps.push(relleno(n));
        if (pz.fin) comps.push(transicion(pz.fin));
      }
      let seg;
      if (t.canales > 1) {
        // los dos canales del clip; un audio mono suena por los dos
        const ch = [ids[0], ids[1] || ids[0]];
        seg = grupoOp(AAF_DEF.combinar, L, null);
        seg.p.InputSegments = ch.map(id => clipFuente(id, L, pz.off));
      } else seg = clipFuente(ids[0], L, pz.off);
      if (Math.abs(pz.gain || 0) > 1e-4) {
        const g = Math.pow(10, pz.gain / 20);
        seg = grupoOp(AAF_DEF.ganancia, L, seg, [curva(AAF_DEF.amplitud, [{ t: 0, v: g }, { t: 1, v: g }])]);
      }
      comps.push(seg);
      pos = pz.b; debe = pz.fout;
    }
    if (debe) { comps.push(transicion(debe)); comps.push(relleno(debe)); }
    return comps;
  });
  const largoDe = comps => comps.reduce((s, c) => s + (c.c === 'Transition' ? -c.p.Length : c.p.Length), 0);
  let finTotal = 0;
  ses.pistas.forEach((t, i) => {
    finTotal = Math.max(finTotal, largoDe(secuencias[i]));
    (t.volPts || []).concat(t.panPts || []).forEach(x => { finTotal = Math.max(finTotal, Math.ceil(x.s)); });
  });
  finTotal = Math.max(1, finTotal);
  ses.pistas.forEach((t, i) => {
    const comps = secuencias[i], falta = finTotal - largoDe(comps);
    if (falta > 0) comps.push(relleno(falta));
    const largo = finTotal;
    let seg = { c: 'Sequence', p: { DataDefinition: R(AAF_DEF.sonido), Length: largo, Components: comps } };
    // el volumen y el paneo de la pista, por encima de la secuencia
    if (t.volPts && t.volPts.length) seg = grupoOp(AAF_DEF.ganancia, largo, seg, [curva(AAF_DEF.amplitud, t.volPts.map(x => ({ t: x.s / largo, v: x.v })))]);
    else if (Math.abs(t.vol || 0) > 1e-4) seg = grupoOp(AAF_DEF.ganancia, largo, seg, [{ c: 'ConstantValue', p: { Definition: AAF_DEF.amplitud, Value: aafIndRac(Math.pow(10, t.vol / 20)) } }]);
    if (t.panPts && t.panPts.length) seg = grupoOp(AAF_DEF.paneo, largo, seg, [curva(AAF_DEF.pan, t.panPts.map(x => ({ t: x.s / largo, v: x.v })))]);
    else if (Math.abs(t.pan || 0) > 1e-4) seg = grupoOp(AAF_DEF.paneo, largo, seg, [{ c: 'ConstantValue', p: { Definition: AAF_DEF.pan, Value: aafIndRac((t.pan + 1) / 2) } }]);
    ranuras.push({ c: 'TimelineMobSlot', p: { SlotID: i + 1, SlotName: t.nombre, EditRate: { num: sr, den: 1 }, Origin: 0, PhysicalTrackNumber: i + 1, Segment: seg } });
  });
  // el código de tiempo, desde 00:00:00:00 a 30 cuadros
  ranuras.push({ c: 'TimelineMobSlot', p: { SlotID: 1000 + ses.pistas.length + 1, SlotName: 'Timecode', EditRate: { num: 30, den: 1 }, Origin: 0,
    Segment: { c: 'Timecode', p: { DataDefinition: R(AAF_DEF.timecode), Length: Math.max(1, Math.ceil(finTotal / sr * 30)), Start: 0, FPS: 30, Drop: false } } } });
  if (ses.marcas && ses.marcas.length) {
    usadas.dd.add(AAF_DEF.descriptivo);
    ranuras.push({ c: 'EventMobSlot', p: { SlotID: 1000 + ses.pistas.length + 2, SlotName: 'Markers', EditRate: { num: sr, den: 1 },
      Segment: { c: 'Sequence', p: { DataDefinition: R(AAF_DEF.descriptivo), Components: ses.marcas.map(m => ({ c: 'DescriptiveMarker', p: {
        DataDefinition: R(AAF_DEF.descriptivo), Position: Math.max(0, Math.round(m.s)), Length: 0, Comment: m.n || '', CommentMarkerUser: m.n || '', DescribedSlots: ses.pistas.map((t, i) => i + 1) } })) } } } });
  }
  mob('CompositionMob', { Name: ses.nombre || 'DAWning', UsageCode: 'Usage_TopLevel', Slots: ranuras });

  /* ---- el diccionario: sólo lo que se usa ---- */
  const nombreDD = { [AAF_DEF.sonido]: ['Sound', 'Sound data (legacy)'], [AAF_DEF.timecode]: ['Timecode', 'Timecode data (legacy)'], [AAF_DEF.descriptivo]: ['Descriptive Metadata', 'Descriptive metadata'] };
  const ops = {
    [AAF_DEF.ganancia]: ['Audio Gain', 1, [AAF_DEF.amplitud]], [AAF_DEF.paneo]: ['Audio Pan', 1, [AAF_DEF.pan]],
    [AAF_DEF.fundido]: ['Audio Dissolve', 2, []], [AAF_DEF.combinar]: ['Audio Channel Combiner', 1, []]
  };
  const pars = { [AAF_DEF.amplitud]: 'Amplitude', [AAF_DEF.pan]: 'Pan' };
  const dic = { c: 'Dictionary', p: {
    DataDefinitions: [...usadas.dd].map(a => ({ c: 'DataDefinition', p: { Identification: a, Name: nombreDD[a][0], Description: nombreDD[a][1] } })),
    OperationDefinitions: [...usadas.op].map(a => ({ c: 'OperationDefinition', p: { Identification: a, Name: ops[a][0], Description: '', DataDefinition: R(AAF_DEF.sonido),
      NumberInputs: ops[a][1], IsTimeWarp: false, OperationCategory: 'OperationCategory_Effect', ParametersDefined: ops[a][2].length ? ops[a][2].map(R) : null } })),
    ParameterDefinitions: Object.keys(pars).filter(a => usadas.par.has(a) || [...usadas.op].some(o => ops[o][2].includes(a)))
      .map(a => ({ c: 'ParameterDefinition', p: { Identification: a, Name: pars[a], Description: '', Type: R(AAF_T.rational) } })),
    InterpolationDefinitions: [{ c: 'InterpolationDefinition', p: { Identification: AAF_DEF.lineal, Name: 'LinearInterp', Description: 'Linear keyframe interpolation' } }],
    ContainerDefinitions: [{ c: 'ContainerDefinition', p: { Identification: AAF_DEF.klv, Name: 'AAF KLV', Description: '', EssenceIsIdentified: true } }]
  } };
  if (!dic.p.OperationDefinitions.length) dic.p.OperationDefinitions = null;
  if (!dic.p.ParameterDefinitions.length) dic.p.ParameterDefinitions = null;
  const v = (typeof DAWNING_VERSION !== 'undefined' ? String(DAWNING_VERSION) : '0.9').split('.').map(Number);
  const cabecera = { c: 'Header', p: {
    ByteOrder: 0x4949, LastModified: ahora, Version: { major: 1, minor: 1 }, ObjectModelVersion: 1, OperationalPattern: AAF_DEF.editProtocol,
    IdentificationList: [{ c: 'Identification', p: { CompanyName: 'Labsubs', ProductName: 'DAWning', ProductVersionString: v.join('.'),
      ProductVersion: { major: v[0] || 0, minor: v[1] || 0, tertiary: v[2] || 0, patchLevel: 0, type: 'VersionReleased' },
      ProductID: AAF_DEF.producto, Date: ahora, Platform: 'DAWning', GenerationAUID: aafAuidNuevo() } }],
    Dictionary: dic,
    Content: { c: 'ContentStorage', p: { Mobs: mobs, EssenceData: esencias } }
  } };
  return cabecera;
}

/* La sesión entera, en bytes: los trozos del archivo, listos para un Blob. */
function aafSesionAArchivo(ses) {
  const M = aafModelo();
  // el nombre de una marca va, además de en Comment, donde lo buscan los programas de vídeo
  M.nombres.get('CommentMarker').props.push({ nombre: 'CommentMarkerUser', pid: 0xffff, tipo: AAF_T.cadena, opc: true, unico: false, auid: 'c4c45d9a-0967-11d4-a08a-006094eb75cb' });
  const cab = aafComponer(ses);
  return aafEscribir(aafMetaDe(cab, M), cab, M);
}

/* ---- DE DAWNING A UNA SESIÓN ----
   El proyecto, en muestras y en segundos de verdad (con su mapa de tempo):
   cada clip de audio a su velocidad, desde su offset; un clip en bucle, una
   pieza por vuelta. Lo que el otro programa no puede sonar igual se
   renderiza: las pistas de instrumento enteras (con sus efectos, antes del
   fader), y los clips con warp que cambia la velocidad, con transposición o
   con el motor de sampler de 12 bits, cada uno solo, sin la cadena —el
   fundido y la ganancia siguen siendo del clip—. Con `op.efectos`, también
   las pistas de audio que llevan efectos, enteras. */
const aafSeRenderiza = t => !!t && ((t.type === 'midi' && !!t.inst) || dwpSinClips(t));
const aafConEfectos = t => !!t && t.type === 'audio' && (t.chain || []).some(d => d && d.on !== false);

async function aafConstruir(op) {
  op = op || {};
  const estado = op.estado || (() => { }), barra = op.barra || (() => { }), cancelado = op.cancelado || (() => false);
  const sr = Math.round(E.ctx.sampleRate);
  const inf = new Map();
  const apunta = (k, v) => inf.set(k, (inf.get(k) || 0) + (v == null ? 1 : v));
  const S = b => tempoB2S(b), M = s => Math.round(s * sr);
  const espera = () => new Promise(r => setTimeout(r, 0));

  /* ---- las fuentes: cada audio una vez, en 24 bits por canal ---- */
  const fuentes = [], porBuf = new Map(), nombres = new Set();
  const nombreLibre = base => {
    let n = base, k = 2;
    while (nombres.has(n.toLowerCase())) n = base + ' ' + (k++);
    nombres.add(n.toLowerCase());
    return n;
  };
  const pcm24 = f => {
    const o = new Uint8Array(f.length * 3);
    for (let i = 0, j = 0; i < f.length; i++) {
      const v = f[i], x = Math.round((v > 1 ? 1 : v < -1 ? -1 : v) * 8388607);
      o[j++] = x & 255; o[j++] = (x >> 8) & 255; o[j++] = (x >> 16) & 255;
    }
    return o;
  };
  const fuenteDe = (B, nombre, canales) => {
    const ch = Math.min(canales || B.numberOfChannels, 2), pcm = [];
    for (let c = 0; c < ch; c++) pcm.push(pcm24(B.getChannelData(c)));
    const f = { id: 'f' + fuentes.length, nombre: nombreLibre(nombre), sr: Math.round(B.sampleRate), frames: B.length, pcm };
    fuentes.push(f);
    return f;
  };
  async function fuenteDeBuf(id) {
    if (porBuf.has(id)) return porBuf.get(id);
    const buf = BUFFERS.get(id);
    let f = null;
    if (buf) {
      const B = buf.disco ? await audioEntero(buf) : buf;     // del disco: entero, un rato
      if (B.numberOfChannels > 2) apunta('Audios de más de dos canales: van los dos primeros');
      const o = ORIG.get(id);
      f = fuenteDe(B, String(BUFNAMES.get(id) || (o && o.name) || 'audio').replace(/\.[^.]+$/, ''));
      await espera();
    }
    porBuf.set(id, f);
    return f;
  }

  /* ---- los tramos de un clip de audio: [{ a, b, off }] en segundos, o null
     si no suena a velocidad 1 ---- */
  function tramos(cl) {
    const t0 = cl.start, ts = S(t0), out = [];
    const pases = bucPases(cl);
    if (!cl.warp) {
      const off = +cl.offset || 0, sDe = b => off + S(t0 + b) - ts;
      for (const p of pases) out.push({ a: S(t0 + p.b0), b: S(t0 + p.b1), off: sDe(p.c0) });
      return out;
    }
    if ((cl.algo || 'gr') === 's950') return null;
    /* CON WARP: el segundo de la fuente de cada pulso del contenido sale de
       las anclas, como en el DAWproject; suena a velocidad 1 si la fuente
       avanza lo mismo que la línea de tiempo (2 ms de tolerancia por
       vuelta), mirado en cada ancla y en cada pulso, por el mapa de tempo. */
    const anc = dwpAnclas(cl, bucCont(cl));
    const fuente = c => {
      let i = 0;
      while (i < anc.length - 2 && anc[i + 1].b <= c) i++;
      const x = anc[i], z = anc[i + 1] || x, d = z.b - x.b;
      return d > 1e-12 ? x.s + (z.s - x.s) * (c - x.b) / d : x.s;
    };
    for (const p of pases) {
      const a = S(t0 + p.b0), L = p.b1 - p.b0, s0 = fuente(p.c0);
      const mira = anc.map(x => x.b - p.c0).filter(d => d > 0 && d < L);
      for (let k = 1; k < L && k < 4096; k++) mira.push(k);
      mira.push(L);
      for (const d of mira) if (Math.abs((fuente(p.c0 + d) - s0) - (S(t0 + p.b0 + d) - a)) > 0.002) return null;
      out.push({ a, b: S(t0 + p.b1), off: s0 });
    }
    return out;
  }
  const fundidos = cl => {
    const t0 = cl.start, L = cl.len, fi = Math.min(+cl.fin || 0, L), fo = Math.min(+cl.fout || 0, L);
    return { fin: fi > 0 ? S(t0 + fi) - S(t0) : 0, fout: fo > 0 ? S(t0 + L) - S(t0 + L - fo) : 0 };
  };

  /* ---- los renders ---- */
  const { a: ra, b: rb } = rangoExport('todo');
  const lista = P.tracks.filter(t => aafSeRenderiza(t) || (op.efectos && aafConEfectos(t)));
  const enteras = new Map();               // pista → fuente renderizada
  for (let k = 0; k < lista.length; k++) {
    if (cancelado()) throw new Error('cancelado');
    const t = lista[k], etq = `${k + 1}/${lista.length} · ${t.name}`;
    estado(`${T('Renderizando')} ${etq}…`);
    await new Promise(r => setTimeout(r, 20));
    const r = await renderRango(sr, ra, rb, 2, t,
      ((q) => fr => { estado(`${T('Renderizando')} ${etq}… ${Math.round(fr * 100)} %${q(fr)}`); barra((k + fr * 0.9) / Math.max(1, lista.length) * 0.8); })(expQueda()),
      cancelado, true);
    const chans = [r.getChannelData(0), r.getChannelData(Math.min(1, r.numberOfChannels - 1))];
    if (picoDe(chans) < 1e-5) { apunta(aafSeRenderiza(t) ? 'Pistas de instrumento sin sonido en el render: no van' : 'Pistas sin sonido en el render: no van'); enteras.set(t, null); continue; }
    enteras.set(t, fuenteDe(r, t.name + ' (render)'));
  }
  const nInst = [...enteras.keys()].filter(t => enteras.get(t) && aafSeRenderiza(t)).length;
  const nEfx = [...enteras.keys()].filter(t => enteras.get(t) && !aafSeRenderiza(t)).length;
  if (nInst) apunta('Pistas de instrumento: van renderizadas, con sus efectos', nInst);
  if (nEfx) apunta('Pistas de audio con sus efectos renderizados', nEfx);

  /* ---- las pistas ---- */
  estado(T('Preparando los audios…'));
  barra(0.82);
  const pistas = [];
  let nClips = 0, nSueltos = 0;
  const sueltos = [];                      // clips que hay que renderizar uno a uno
  for (const t of P.tracks) {
    if (t.type === 'group') continue;
    if (t.type === 'midi' && !aafSeRenderiza(t)) { if ((t.clips || []).length) apunta('Pistas MIDI sin instrumento: no viajan'); continue; }
    if (t.type !== 'audio' && !enteras.has(t)) continue;
    const pista = { nombre: t.name || 'Audio', canales: 1, piezas: [], vol: +t.vol || 0, pan: clamp(+t.pan || 0, -1, 1), volPts: null, panPts: null };
    if (t.mute) apunta('Pistas silenciadas: van sin silenciar');
    if (enteras.has(t)) {
      const f = enteras.get(t);
      if (!f) continue;
      pista.canales = 2;
      pista.piezas.push({ a: M(S(ra)), b: M(S(ra)) + f.frames, src: f, off: 0, gain: 0, fin: 0, fout: 0 });
      nClips++;
    } else {
      if (aafConEfectos(t)) apunta('Pistas de audio con efectos: el audio va sin ellos');
      for (const cl of t.clips || []) {
        if (cl.bufId == null) continue;
        if (cl.mute) { apunta('Clips silenciados: no van'); continue; }
        const f = await fuenteDeBuf(cl.bufId);
        if (!f) { apunta('Clips de audio sin su audio cargado'); continue; }
        const tr = Math.abs(+cl.transpose || 0) > 1e-6 ? null : tramos(cl);
        const fd = fundidos(cl);
        if (+cl.finA || +cl.foutA || (cl.fin > 0 && cl.curvaE > 1) || (cl.fout > 0 && cl.curvaS > 1)) apunta('Fundidos con curva: van rectos');
        if (!tr) { sueltos.push({ t, cl, pista, fd }); continue; }
        tr.forEach((x, i) => {
          if (x.b - x.a < 1 / sr) return;
          pista.piezas.push({ a: M(x.a), b: M(x.b), src: f, off: M(x.off), gain: +cl.gain || 0,
            fin: i === 0 ? M(fd.fin) : 0, fout: i === tr.length - 1 ? M(fd.fout) : 0 });
        });
        pista.canales = Math.max(pista.canales, f.pcm.length);
        nClips++;
      }
    }
    // el volumen y el paneo, con su automatización (en dB, como la mueve DAWning: se densifica)
    const au = t.auto || {};
    if (au.vol && au.vol.length) pista.volPts = dwpDensa(au.vol, dbToGain, 1).map(x => ({ s: M(S(x.b)), v: x.v }));
    if (au.pan && au.pan.length) pista.panPts = au.pan.map(x => ({ s: M(S(x.b)), v: clamp((+x.v + 1) / 2, 0, 1) }));
    if (Object.keys(au).some(k => k !== 'vol' && k !== 'pan' && (au[k] || []).length)) apunta('Automatización de otros mandos: no viaja');
    pistas.push(pista);
  }

  /* ---- los clips que no suenan a velocidad 1: cada uno, renderizado solo ---- */
  for (let k = 0; k < sueltos.length; k++) {
    if (cancelado()) throw new Error('cancelado');
    const { t, cl, pista, fd } = sueltos[k];
    estado(`${T('Renderizando los clips con warp o transposición')} ${k + 1}/${sueltos.length}…`);
    await new Promise(r => setTimeout(r, 10));
    const copia = Object.assign({}, cl, { id: uid('c'), fin: 0, fout: 0, finA: 0, foutA: 0, gain: 0, mute: false });
    const r = await renderRango(sr, cl.start, cl.start + cl.len, 0, t, null, cancelado, { clips: [copia], chain: [], slots: [] });
    const f = fuenteDe(r, (cl.name || t.name || 'clip') + ' (render)');
    const a = M(S(cl.start));
    pista.piezas.push({ a, b: a + f.frames, src: f, off: 0, gain: +cl.gain || 0, fin: M(fd.fin), fout: M(fd.fout) });
    pista.canales = 2;
    nClips++; nSueltos++;
    barra(0.82 + 0.1 * (k + 1) / sueltos.length);
  }
  if (nSueltos) apunta('Clips con warp, transposición o motor de sampler: van renderizados', nSueltos);
  if (P.tracks.some(t => t.type === 'group')) apunta('Grupos: sus pistas van sueltas');
  if ((P.returns || []).length) apunta('Retornos y envíos: no viajan');
  if ((P.master.chain || []).some(d => d && d.on !== false)) apunta('La cadena del máster: no viaja');
  const marcas = (P.marcas || []).slice().sort((a, z) => a.b - z.b).map(m => ({ s: M(S(m.b)), n: m.n || '' }));
  if (marcas.length) apunta('Marcadores', marcas.length);
  return { ses: { nombre: P.name || 'DAWning', sr, pistas, fuentes, marcas }, pistas: pistas.length, clips: nClips, audios: fuentes.length, informe: [...inf] };
}

/* ---- EL DIÁLOGO ---- */
function exportarAAFDialogo() {
  let efx = false;
  try { efx = localStorage.getItem('dawning.aafEfectos') === '1'; } catch (e) { globalThis.calla?.(e) }
  const nInst = P.tracks.filter(aafSeRenderiza).length;
  const m = modal('Exportar AAF', `
    <div class="frow"><label>Efectos de las pistas de audio<div class="hint">Los efectos de DAWning no existen en el otro programa</div></label>
      <select class="num" id="xaEfectos" style="width:260px">
        <option value="0">${T('Sin ellos: el audio original, para mezclar allí')}</option>
        <option value="1">${T('Renderizados en el audio de la pista')}</option>
      </select></div>
    <div class="note-box" id="expEstado">${T('Viajan las pistas de audio con sus clips, fundidos y ganancia, su volumen y su paneo con la automatización, y los marcadores. El audio va dentro del archivo, en 24 bits.')}
      ${nInst ? nInst + ' ' + T(nInst === 1 ? 'pista de instrumento va renderizada.' : 'pistas de instrumento van renderizadas.') : ''}</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden;margin-top:-6px">
      <div id="expBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div>
    </div>
  `, [['Cancelar exportación', () => { EXP_CANCELAR = true; const e = $('#expEstado'); if (e) e.textContent = T('Cancelando…'); }, false, 'expCancelar'],
    ['Exportar', () => {
      const op = { efectos: $('#xaEfectos').value === '1' };
      try { localStorage.setItem('dawning.aafEfectos', op.efectos ? '1' : '0'); } catch (e) { globalThis.calla?.(e) }
      exportarAAF(op);
    }, true, 'expLanzar']]);
  { const bx = $('#expCancelar'); if (bx) bx.style.display = 'none'; }
  m.querySelector('#xaEfectos').value = efx ? '1' : '0';
}
async function exportarAAF(op) {
  if (EXPORTANDO) { toast('Ya hay una exportación en marcha'); return; }
  const nombre = safeName(P.name || 'dawning') + '.aaf';
  const destino = await exportarDestino(false, nombre, '.aaf', 'AAF');
  if (destino === 'cancelado') return;
  const estado = m => { const e = $('#expEstado'); if (e) e.textContent = T(m); };
  const barra = f => { const e = $('#expBarra'); if (e) e.style.width = clamp(f, 0, 1) * 100 + '%'; };
  const cancelado = () => EXP_CANCELAR;
  EXPORTANDO = true; EXP_CANCELAR = false;
  { const bx = $('#expCancelar'); if (bx) bx.style.display = ''; const be = $('#expLanzar'); if (be) be.disabled = true; }
  const terminar = () => {
    EXPORTANDO = false;
    const bx = $('#expCancelar'); if (bx) bx.style.display = 'none';
    const be = $('#expLanzar'); if (be) be.disabled = false;
  };
  let r, blob;
  try {
    r = await aafConstruir(Object.assign({ estado, barra, cancelado }, op));
    if (!r.pistas) throw new Error(T('No hay pistas de audio que exportar'));
    estado('Escribiendo el archivo…'); barra(0.95);
    await new Promise(z => setTimeout(z, 20));
    blob = new Blob(aafSesionAArchivo(r.ses), { type: 'application/octet-stream' });
  } catch (e) { estado(cancelado() ? 'Cancelado' : 'Error: ' + e.message); barra(0); terminar(); return; }
  let donde = null;
  if (destino && destino.h) {
    try { const w = await destino.h.createWritable(); await w.write(blob); await w.close(); donde = destino.h.name; }
    catch (e) { if (e && e.name === 'AbortError') { estado('Cancelado'); terminar(); return; } }
  }
  if (!donde) { dl(blob, nombre); donde = nombre; }
  barra(1); terminar();
  /* EL INFORME se queda en el diálogo, como en el DAWproject. Las notas no
     caben en AAF: si hay pistas MIDI con clips, un botón las guarda en .mid. */
  const e = $('#expEstado');
  const limpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (e) e.innerHTML = `<b>${T('Exportado')} «<span translate="no">${limpio(donde)}</span>»</b> · ${r.pistas} ${T('pistas')}, ${r.clips} clips, ${r.audios} ${T('audios')}`
    + (r.informe.length ? '<ul style="margin:6px 0 0 16px;padding:0">' + r.informe.map(([k, v]) => `<li>${T(k)}: <span translate="no">${limpio(v)}</span></li>`).join('') + '</ul>' : '');
  const pie = document.querySelector('#modal .foot');
  if (pie && !pie.querySelector('#xaMidi') && P.tracks.some(t => t.type === 'midi' && (t.clips || []).some(c => (c.notes || []).length))) {
    const b = el('button', 'pill', T('Guardar también las notas en MIDI…'));
    b.id = 'xaMidi'; b.onclick = () => exportarMIDIDialogo();
    pie.insertBefore(b, pie.firstChild);
  }
  toast(`${T('Exportado')} «${donde}»`, 5000);
}

Object.assign(AAF, { componer: aafComponer, sesionAArchivo: aafSesionAArchivo, sinPisar: aafSinPisar, construir: aafConstruir });
})(); // ── fin de los nombres propios
