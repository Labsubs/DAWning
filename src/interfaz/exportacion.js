/* ============================================================================
   Exportación
   Renderiza fuera de línea a la frecuencia elegida, que puede ser distinta de
   la del motor: los buffers se convierten en el planificador. La cuantización
   a 16 o 24 bits la hace el codificador, no el máster, para no cuantizar dos
   veces.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rangoExport, marcoDeRender, bufferDePagina, remDisenar, remBuffer, renderRangoA, exportarSinMudas, expQueda, renderRangoEn, codificarExport, aplicarGanancia, expHojaCentrada, exportarDestino, exportModal });
Object.defineProperties(globalThis, { renderRango: { get: () => renderRango, set: v => { renderRango = v; }, enumerable: true, configurable: true }, picoDe: { get: () => picoDe, set: v => { picoDe = v; }, enumerable: true, configurable: true }, EXP_KBPS: { get: () => EXP_KBPS, enumerable: true, configurable: true }, expFmt: { get: () => expFmt, enumerable: true, configurable: true }, expExt: { get: () => expExt, enumerable: true, configurable: true }, EXPORTANDO: { get: () => EXPORTANDO, set: v => { EXPORTANDO = v; }, enumerable: true, configurable: true }, EXP_CANCELAR: { get: () => EXP_CANCELAR, set: v => { EXP_CANCELAR = v; }, enumerable: true, configurable: true }, EXP_ID: { get: () => EXP_ID, enumerable: true, configurable: true }, exportar: { get: () => exportar, set: v => { exportar = v; }, enumerable: true, configurable: true } });
function rangoExport(modo) {
  if (modo === 'loop' && P.loop.b > P.loop.a) return { a: P.loop.a, b: P.loop.b };
  if (modo === 'sel') {
    const g = selectedClips();
    if (g.length) return { a: Math.min(...g.map(x => x.c.start)), b: Math.max(...g.map(x => x.c.start + x.c.len)) };
  }
  let fin = 4;
  P.tracks.forEach(t => t.clips.forEach(c => fin = Math.max(fin, c.start + c.len)));
  const gen = P.tracks.some(t => devsDe(t, 'midi').some(d => d.on !== false && MIDIFX[d.type] && MIDIFX[d.type].gen)) || P.tracks.some(t => tbsVirtual(t));
  if (gen && fin <= 4) fin = P.sigN * 8;      // solo generadores: 8 compases
  return { a: 0, b: fin };
}

/* ==== MARCO DE RENDER ====
   Chromium NO LIBERA NUNCA un OfflineAudioContext que haya cargado un
   worklet: ni al acabar de renderizar, ni soltando todas las referencias, ni
   cerrando los puertos, ni con los procesadores devolviendo `false` —probado
   una por una—. Medido el 26-sep-2026 con el proyecto de fábrica: +25 MB por
   exportación en el renderizador, 1,2 GB tras cuarenta, y no bajaba nunca.
   Cada exportación, stem, consolidación o congelado se quedaba en memoria
   hasta recargar la página. Lo encontró la prueba de ROISE, que renderiza
   doscientas veces: llegó a 5 GB y el sistema mató el navegador.
   Lo único que lo suelta es QUITAR EL DOCUMENTO que lo creó. Así que el
   contexto nace en un `<iframe>` vacío y escondido, del mismo origen, y el
   marco se quita al terminar: con él se van el contexto, su hilo de audio y
   todo lo que colgaba de ellos. El resultado se copia antes a un AudioBuffer
   de la página, que es lo único que sobrevive.
   Lo demás no cambia: los nodos se crean con los métodos del contexto, que
   los da de su reino, y `AudioWorkletNode` o `AudioBuffer` de la página
   aceptan un contexto de otro reino. Lo único que no vale es `instanceof`
   contra las clases de la página: por eso existe `esFueraDeLinea`. */
function marcoDeRender() {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;pointer-events:none';
  document.body.appendChild(f);
  const w = f.contentWindow;
  return {
    OAC: (w && w.OfflineAudioContext) || OfflineAudioContext,
    quitar() { try { f.remove(); } catch (e) { globalThis.calla?.(e) } }
  };
}
/* Una copia en la página del buffer que devuelve el marco —desde `desde`, que
   es donde acaba la latencia—, porque el del marco se va con él. */
function bufferDePagina(r, desde) {
  const largo = Math.max(1, r.length - desde);
  const fuera = new AudioBuffer({ length: largo, sampleRate: r.sampleRate, numberOfChannels: r.numberOfChannels });
  for (let c = 0; c < r.numberOfChannels; c++) fuera.copyToChannel(r.getChannelData(c).subarray(desde, desde + largo), c);
  return fuera;
}

/* Renderiza un tramo. `soloPista` = null para la mezcla, o una pista para su
   stem; con `crudo`, esa pista sola y antes de su fader (ver renderRangoEn). */
/* ==== EXPORTAR · CONVERTIR LA FRECUENCIA ====
   (10-dic-2026, Lord Labsubs) Exportar a otra frecuencia que la del proyecto
   renderiza a la DEL PROYECTO —todo suena como se oye: los plugins y los
   procesadores trabajan a la frecuencia de siempre y sus latencias se
   saben— y convierte al final. Renderizar directo a 48 kHz con un Weiss
   DS1-MK3 medido a 96 dejaba el archivo mudo (ver pdcRecalcular).
   El conversor: sinc enventanado con Kaiser (110 dB), polifásico, en razón
   L/M exacta (96 → 44,1 es 147/320); banda de paso plana hasta el 45 % de la
   frecuencia menor (20 kHz con 44,1) y nada por encima de su Nyquist. Cada
   fase suma 1 (sin cambio de nivel en continua). Medido en node con tonos:
   error en banda y rechazo de lo que se pliega por debajo de −110 dB en las
   siete parejas de frecuencias habituales; unos 22 ms por segundo y canal de
   96 a 44,1. Va por trozos, cediendo a la página (la barra avanza).
   «Conversión ▸ Directa» en el diálogo: como antes, render a la de destino. */
function remDisenar(srIn, srOut) {
  const g = (a, b) => b ? g(b, a % b) : a, d = g(srIn, srOut), L = srOut / d, M = srIn / d;
  if (!(L >= 1) || L > 4096 || L !== Math.round(L) || M !== Math.round(M)) return null;
  const A = 110, beta = 0.1102 * (A - 8.7);
  const mn = Math.min(srIn, srOut), df = 0.0465 * mn;
  const fc = (mn / 2 - df / 2) / srIn;
  let K = Math.ceil((A - 8) / (2.285 * 2 * Math.PI * df / srIn)); K += K & 1;
  const I0 = x => { let s = 1, t = 1; for (let k = 1; k < 60; k++) { t *= (x / (2 * k)) ** 2; s += t; if (t < 1e-20 * s) break; } return s; };
  const i0b = I0(beta), H = K / 2, h = new Float64Array(L * K);
  for (let p = 0; p < L; p++) {
    const fr = p / L; let s = 0;
    for (let k = 0; k < K; k++) {
      const t = (k - (H - 1)) - fr, r = t / H;
      const w = Math.abs(r) >= 1 ? 0 : I0(beta * Math.sqrt(1 - r * r)) / i0b;
      const x = 2 * fc * t, sc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const v = 2 * fc * sc * w; h[p * K + k] = v; s += v;
    }
    for (let k = 0; k < K; k++) h[p * K + k] /= s;
  }
  return { L, M, K, H, h };
}
function remCanal(x, D, y, n0, n1) {
  const { L, M, K, H, h } = D, N = x.length;
  for (let n = n0; n < n1; n++) {
    const q = n * M, i0 = Math.floor(q / L), p = q - i0 * L, b = p * K, a = i0 - (H - 1);
    let s = 0;
    if (a >= 0 && a + K <= N) for (let k = 0; k < K; k++) s += h[b + k] * x[a + k];
    else for (let k = 0; k < K; k++) { const j = a + k; if (j >= 0 && j < N) s += h[b + k] * x[j]; }
    y[n] = s;
  }
}
/* La conversión, repartida en Workers: cada uno recibe el filtro una vez y
   tramos de salida con el trozo de entrada que necesitan; las cuentas son
   las de `remCanal`, en el mismo orden, así que el resultado es el mismo
   bit a bit. Cancelar los termina en el acto. null si no hay Workers. */
const REM_OBRERO = `let D = null;
onmessage = e => {
  const m = e.data;
  if (m.h) { D = m; return; }
  const { L, M, K, H, h } = D, { x, off, N, n0, n1 } = m, y = new Float32Array(n1 - n0);
  for (let n = n0; n < n1; n++) {
    const q = n * M, i0 = Math.floor(q / L), p = q - i0 * L, b = p * K, a = i0 - (H - 1);
    let s = 0;
    if (a >= 0 && a + K <= N) { const o = a - off; for (let k = 0; k < K; k++) s += h[b + k] * x[o + k]; }
    else for (let k = 0; k < K; k++) { const j = a + k; if (j >= 0 && j < N) s += h[b + k] * x[j - off]; }
    y[n - n0] = s;
  }
  postMessage({ y, n0, c: m.c }, [y.buffer]);
};`;
function remEnObreros(r, D, n, onProg, cancelado) {
  let url = null, obreros = [];
  try {
    if (typeof Worker === 'undefined') return null;
    try { if (localStorage.getItem('DAWNING_REM_UN_HILO')) return null; } catch (e) { globalThis.calla?.(e) }
    url = URL.createObjectURL(new Blob([REM_OBRERO], { type: 'text/javascript' }));
    const W = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < W; i++) obreros.push(new Worker(url));
  } catch (e) { obreros.forEach(w => w.terminate()); if (url) URL.revokeObjectURL(url); return null; }
  const { L, M, K, H, h } = D, nc = r.numberOfChannels, N = r.length;
  const ys = [], xs = [];
  for (let c = 0; c < nc; c++) { ys.push(new Float32Array(n)); xs.push(r.getChannelData(c)); }
  const paso = Math.max(65536, Math.ceil(n / (obreros.length * 6)));
  const tareas = [];
  for (let c = 0; c < nc; c++) for (let n0 = 0; n0 < n; n0 += paso) tareas.push({ c, n0, n1: Math.min(n, n0 + paso) });
  const total = tareas.length;
  return new Promise((ok, ko) => {
    let hechas = 0, hechasM = 0, fin = false;
    const acabar = e => {
      if (fin) return; fin = true; clearInterval(iv);
      obreros.forEach(w => w.terminate()); URL.revokeObjectURL(url);
      if (e) ko(e); else ok(ys);
    };
    const iv = setInterval(() => { if (cancelado && cancelado()) acabar(new Error('cancelado')); }, 40);
    const dar = w => {
      const t = tareas.shift();
      if (!t) return;
      const lo = Math.max(0, Math.floor(t.n0 * M / L) - (H - 1)), hi = Math.min(N, Math.floor((t.n1 - 1) * M / L) - (H - 1) + K);
      const x = xs[t.c].slice(lo, Math.max(lo, hi));
      w.postMessage({ x, off: lo, N, n0: t.n0, n1: t.n1, c: t.c }, [x.buffer]);
    };
    obreros.forEach(w => {
      w.onmessage = e => {
        if (fin) return;
        const { y, n0, c } = e.data;
        ys[c].set(y, n0); hechas++; hechasM += y.length;
        if (onProg) onProg(hechasM / (n * nc));
        if (hechas === total) acabar(); else dar(w);
      };
      w.onerror = e => acabar(new Error('conversión: ' + (e && e.message || e)));
      w.postMessage({ L, M, K, H, h });
    });
    if (cancelado && cancelado()) { acabar(new Error('cancelado')); return; }
    obreros.forEach(w => dar(w));
  });
}
/* Un AudioBuffer a otra frecuencia (null si la razón no es exacta). */
async function remBuffer(r, srOut, onProg, cancelado) {
  const D = remDisenar(r.sampleRate, srOut);
  if (!D) return null;
  {
    const n = Math.max(1, Math.ceil(r.length * D.L / D.M));
    const p = remEnObreros(r, D, n, onProg, cancelado);
    let ys = null;
    if (p) try { ys = await p; } catch (e) { if (cancelado && cancelado()) throw e; console.warn('conversión en Workers:', e); }
    if (ys) {
      const out = new AudioBuffer({ length: n, sampleRate: srOut, numberOfChannels: r.numberOfChannels });
      ys.forEach((y, c) => out.copyToChannel(y, c));
      return out;
    }
  }
  const nc = r.numberOfChannels, n = Math.max(1, Math.ceil(r.length * D.L / D.M));
  const out = new AudioBuffer({ length: n, sampleRate: srOut, numberOfChannels: nc });
  const paso = Math.max(4096, Math.round(srOut / 4));
  for (let c = 0; c < nc; c++) {
    const x = r.getChannelData(c), y = new Float32Array(n);
    for (let i = 0; i < n; i += paso) {
      if (cancelado && cancelado()) throw new Error('cancelado');
      remCanal(x, D, y, i, Math.min(n, i + paso));
      if (onProg) onProg((c + Math.min(n, i + paso) / n) / nc);
      await new Promise(ok => setTimeout(ok, 0));
    }
    out.copyToChannel(y, c);
  }
  return out;
}
/* renderRango para exportar a `srDest`: a la frecuencia del proyecto y
   convertido, salvo `directa` o si ya es la misma. */
/* (13-dic-2026) Con `onConv`, la conversión da su progreso aparte (su propia
   fase, con su barra); sin él, como antes, en el último 15 % de `onProg`. */
async function renderRangoA(srDest, directa, a, b, cola, soloPista, onProg, cancelado, onConv) {
  const srP = (typeof ctx !== 'undefined' && ctx && ctx.sampleRate) || srDest;
  if (directa || srP === srDest || !remDisenar(srP, srDest)) return renderRango(srDest, a, b, cola, soloPista, onProg, cancelado);
  const r = await renderRango(srP, a, b, cola, soloPista, f => { if (onProg) onProg(onConv ? f : f * 0.85); }, cancelado);
  if (cancelado && cancelado()) throw new Error('cancelado');
  if (onConv) onConv(0);
  return remBuffer(r, srDest, f => { if (onConv) onConv(f); else if (onProg) onProg(0.85 + f * 0.15); }, cancelado);
}
/* ==== FIN DE EXPORTAR · CONVERTIR LA FRECUENCIA ==== */

/* ==== EXPORTAR · DEPRISA Y CANCELABLE ====
   (13-dic-2026, Lord Labsubs) Tres cosas que hacían lenta o sorda la
   exportación:
   · CANCELAR esperaba al final del render: la parada de progreso veía el
     cancelado y REANUDABA. Ahora no reanuda y `exportarCarrera` suelta la
     espera en menos de 50 ms; el marco (Chrome) o el motor de exportar
     (Mac) se cierran en el `finally` de renderRango y se llevan el render.
   · Una pista MUDA se calculaba entera aunque no sonara: con los stems,
     todas las demás pistas iban mudas, y cada stem costaba lo que la mezcla
     entera (medido en tangerine: cada pista sola, 5,1 s por 16 s; la
     mezcla, otros 5,1). `exportarSinMudas` la deja vacía —una pista de audio
     sin clips ni dispositivos— salvo que otra cosa del proyecto la nombre
     (una cadena lateral, un destino, una entrada, un VCA…): se mira en el
     JSON de lo que sí suena, que es conservador. Con un solo, nada.
   · La CONVERSIÓN de frecuencia iba en un hilo: 13 s para 262 s de
     48 a 44,1 (unos 26 s desde 96 kHz). Ahora va repartida en varios
     Workers (`remBuffer`), con el mismo filtro y las mismas cuentas: sale
     igual bit a bit. DAWNING_REM_UN_HILO en localStorage, como antes. */
function exportarCarrera(p, cancelado) {
  if (!cancelado) return p;
  return new Promise((ok, ko) => {
    let hecho = false;
    const iv = setInterval(() => { if (!hecho && cancelado()) { hecho = true; clearInterval(iv); ko(new Error('cancelado')); } }, 40);
    p.then(v => { if (hecho) return; hecho = true; clearInterval(iv); ok(v); },
      e => { if (hecho) return; hecho = true; clearInterval(iv); ko(e); });
  });
}
function exportarSinMudas(Pr) {
  try {
    if (!Pr || !Array.isArray(Pr.tracks) || Pr.tracks.some(t => t.solo)) return Pr;
    const mudas = Pr.tracks.filter(t => t.mute && !t.soloDisparo && (t.clips && t.clips.length || t.inst || (t.chain && t.chain.length) || (t.midiChain && t.midiChain.length)));
    if (!mudas.length) return Pr;
    const vivas = Pr.tracks.filter(t => !mudas.includes(t));
    const ref = JSON.stringify([vivas, Pr.master, Pr.returns || null, Pr.vcas || null]);
    let cambio = false;
    const tracks = Pr.tracks.map(t => {
      if (!mudas.includes(t) || ref.includes(JSON.stringify(t.id))) return t;
      cambio = true;
      return Object.assign({}, t, { type: t.type === 'group' ? t.type : 'audio', inst: null, midiChain: [], chain: [], clips: [], sends: (t.sends || []).map(() => 0) });
    });
    return cambio ? Object.assign({}, Pr, { tracks }) : Pr;
  } catch (e) { console.warn('exportarSinMudas:', e); return Pr; }
}
/* El tiempo restante de una fase: `q(f)` da « · quedan 12 s» (o nada, al
   principio, cuando todavía no se sabe). */
function expQueda() {
  const t0 = performance.now();
  return f => {
    const el = (performance.now() - t0) / 1000;
    if (!(f > 0.02) || el < 0.6 || f >= 1) return '';
    const q = Math.max(0, el * (1 - f) / f);
    const tx = q < 60 ? Math.max(1, Math.ceil(q)) + ' s' : Math.floor(q / 60) + ':' + String(Math.floor(q % 60)).padStart(2, '0');
    return ' · ' + T('quedan {t}').replace('{t}', tx);
  };
}

async function renderRango(sr, a, b, cola, soloPista, onProg, cancelado, crudo) {
  /* Motor nativo (fase 4d): con todos los núcleos y sin marco (el motor de
     exportar es otro proceso y se cierra al acabar, también si se cancela).
     Si algo falla, lo de siempre, con Chrome. */
  if (exportarConMotor()) {
    const abiertos = [];
    const OAC = function (...x) { const c = OACMotor(...x); abiertos.push(c); return c; };
    try { return await renderRangoEn(OAC, sr, a, b, cola, soloPista, onProg, cancelado, crudo); }
    catch (e) {
      if (cancelado && cancelado()) throw e;
      console.warn('motor nativo · exportar:', e);
      toast(T('El motor nativo no ha podido exportar; se exporta con Chrome.') + ' ' + (e && e.message || e), 7000);
    }
    finally { abiertos.forEach(c => { try { c.close(); } catch (e) { globalThis.calla?.(e) } }); }
  }
  const marco = marcoDeRender();
  try { return await renderRangoEn(marco.OAC, sr, a, b, cola, soloPista, onProg, cancelado, crudo); }
  finally { marco.quitar(); }
}
async function renderRangoEn(OAC, sr, a, b, cola, soloPista, onProg, cancelado, crudo, repite) {
  await araPreparar();     // (ARA 2) las rutas de los audios de las pistas con ARA, antes de que nazcan sus ayudantes
  const dur = E.durEntre(a, b) + cola;
  let Pr = P;
  if (soloPista && crudo) {
    /* CRUDO: la pista sola, tal como sale de su cadena y ANTES del fader. Es
       el audio de un instrumento que exporta DAWproject: su fader, su paneo,
       sus envíos y su destino viajan como mandos, y en el render sonarían dos
       veces. Ni grupos, ni retornos, ni la cadena del máster, que existen
       también en el otro programa; y el volumen y el paneo del máster, a 0. */
    const sinMezcla = au => { const o = {}; for (const k in (au || {})) if (k !== 'vol' && k !== 'pan' && !/^send\d+$/.test(k)) o[k] = au[k]; return o; };
    const cadR = (typeof crudo === 'object' && crudo.chain) || soloPista.chain || [];
    const instR = typeof crudo === 'object' && 'inst' in crudo ? crudo.inst : soloPista.inst;
    /* LO QUE TIENE QUE SONAR PARA DISPARAR (13-dic-2026). Lord Labsubs, de
       los tres casos que no daban lo que se oye: «arréglalo». `congFuentes`
       sube por la red de disparos: la fuente directa, lo que la alimenta si es
       un grupo (sus pistas) o un retorno (lo que le envía), y las fuentes de
       las cadenas laterales de todo eso. Una fuente silenciada en la mezcla no
       entra: en vivo no dispara. */
    const fu = congFuentes(P, soloPista, devsDe({ chain: cadR, inst: instR }));
    const sonar = fu.sonar, retSon = fu.retSon;
    Pr = Object.assign({}, P, {
      tracks: P.tracks.map(t => t === soloPista
        ? Object.assign({}, t, { mute: false, solo: false, vol: 0, pan: 0, dest: null, out: null,
          sends: (t.sends || []).map(() => 0), auto: sinMezcla(t.auto) },
          /* Un objeto en `crudo` sustituye campos de esa pista en la COPIA que
             se renderiza: Ripper pone sólo una copia de su clip y la cadena
             vacía, sin tocar `P`, que puede estar sonando. */
          typeof crudo === 'object' ? crudo : null)
        /* La FUENTE de una cadena lateral de la pista suena —si no, el
           compresor no se agacha nunca— pero no sale (`soloDisparo`, en
           `applyMix`): congelar tiene que dar lo que se oye. */
        /* Lo que dispara suena con su mezcla —un envío POST depende del fader—
           pero sólo envía a los retornos que disparan, y no sale: el que
           desemboca en otro que suena (la pista de un grupo fuente) llega a
           él; el de arriba del todo, a ninguna parte (`soloDisparo`). */
        : sonar.has(t.id)
          ? Object.assign({}, t, { mute: false, solo: false, soloDisparo: !(t.dest != null && sonar.has(t.dest)),
            sends: (t.sends || []).map((v, i) => retSon.has(i) ? v : 0),
            auto: congSinEnvios(t.auto, retSon) })
          : Object.assign({}, t, { mute: true, solo: false, sends: (t.sends || []).map(() => 0) })),
      returns: (P.returns || []).map(r => sonar.has(r.id)
        ? Object.assign({}, r, { mute: false, solo: false, soloDisparo: true })
        : Object.assign({}, r, { mute: true, solo: false })),
      master: Object.assign({}, P.master, { chain: [], vol: 0, pan: 0, auto: sinMezcla(P.master.auto) }),
      /* Antes del fader no hay VCA. */
      vcas: []
    });
  } else if (soloPista) {
    /* Un stem es la pista tal como suena DENTRO de la mezcla, no la mezcla
       reducida a una pista. Dos cosas fallaban: la pista objetivo se pasaba tal
       cual, con su propio mute, así que exportar stems de una sesión con pistas
       silenciadas daba archivos vacíos sin aviso; y `Pr.master` era el mismo
       objeto que `P.master`, con lo que cada stem pasaba por el limitador por su
       cuenta y los stems dejaban de sumar la mezcla. El volumen y el paneo del
       máster sí se conservan: son lineales y sí suman. */
    /* Con grupos hay una tercera: silenciar «todas menos ésta» silencia
       también el grupo por el que la pista pasa, y el stem salía mudo. Los
       grupos que están por encima en la cadena se dejan sonando —con su
       cadena y su fader, porque eso ES como suena la pista en la mezcla— pero
       sin sus propios envíos, para no duplicar la reverb del retorno. */
    const cadenaArriba = new Set();
    { let d = soloPista.dest, n = 0;
      while (d != null && n++ < 64) { cadenaArriba.add(d); const g = P.tracks.find(x => x.id === d); d = g ? g.dest : null; } }
    /* Y si lo que se exporta ES un grupo, hay que dejar sonando lo que lo
       alimenta: si no, el stem del bus de batería sale en silencio porque sus
       seis micros están silenciados. */
    if (soloPista.type === 'group') {
      let creció = true, n = 0;
      const dentro = new Set([soloPista.id]);
      while (creció && n++ < 64) {
        creció = false;
        P.tracks.forEach(t => { if (t.dest != null && dentro.has(t.dest) && !dentro.has(t.id)) { dentro.add(t.id); creció = true; } });
      }
      dentro.forEach(id => { if (id !== soloPista.id) cadenaArriba.add(id); });
    }
    Pr = Object.assign({}, P, {
      tracks: P.tracks.map(t => t === soloPista
        ? Object.assign({}, t, { mute: false, solo: false })
        : cadenaArriba.has(t.id)
          ? Object.assign({}, t, { mute: false, solo: false, sends: (t.sends || []).map(() => 0) })
          : Object.assign({}, t, { mute: true, solo: false, sends: (t.sends || []).map(() => 0) })),
      master: Object.assign({}, P.master, { chain: [] }),
      /* Un stem lleva el nivel de sus VCA —es como suena en la mezcla— pero no
         su mute ni su solo, igual que no lleva los de la propia pista. */
      vcas: (P.vcas || []).map(v => Object.assign({}, v, { mute: false, solo: false }))
    });
  }
  /* COMPENSACIÓN DE LATENCIA. Todo sale del máster S muestras tarde (ver
     PDC): se renderiza de más y se recortan al final. La cuenta se hace sobre
     `Pr` —el proyecto QUE SE RENDERIZA— y antes de crear el contexto, que
     necesita saber su largo. Antes se leía la cadena del máster del motor EN
     VIVO: un stem la saltaba y no importaba, pero CONSOLIDAR vacía la cadena
     del máster en el proyecto sin reconstruir `E`, y recortaba igual los 5 ms
     del Limitor: el clip consolidado salía 5 ms adelantado. Con S sale donde
     estaba. Un stem no pasa por la cadena del máster y su S es la entrada del
     máster, así que los stems siguen sumando la mezcla muestra a muestra. */
  /* DUSKING: un tema suelto con el máster, para medirlo; y lo que se publica no
     lleva la Escucha. */
  if (crudo && crudo.proyecto) Pr = crudo.proyecto;
  if (DUSK) Pr = Object.assign({}, Pr, { returns: [] });
  Pr = exportarSinMudas(Pr);
  /* El render no toca el proyecto vivo (15-dic-2026, de una auditoría de
     fuera). Antes apagaba `P.loop.on` durante todo el render y lo devolvía en
     el `finally`: el motor en vivo lee ese mismo objeto, así que, sonando
     mientras se exportaba, el bucle se paraba; y el botón Loop pulsado a mitad
     se perdía al restaurar. El motor offline lee SU proyecto (`this.P`): basta
     con darle, antes de crearlo, un bucle propio y apagado. */
  if (Pr === P) Pr = Object.assign({}, P);
  Pr.loop = Object.assign({}, P.loop, { on: false });
  await medirLatWS(sr);
  const nLat = calcularPDC(Pr, sr).S;
  const oc = new OAC(2, Math.max(128, Math.ceil(dur * sr) + nLat), sr);
  const oe = new Engine(oc, Pr, { offline: true });
  await oe.init();
  if (cancelado && cancelado()) throw new Error('cancelado');
  oe.setBitDepth(32);                                  // sin cuantizar aquí
  BUFFERS.forEach((buf, id) => oe.registerBuffer(id, buf));
  let r;
  try {
    oe.playing = true; oe.startBeat = a; oe.t0 = 0; oe.sAncla = tempoB2S(a); oe.schedLB = 0;
    oe.scheduled.clear(); oe.pass++;
    await pcPreparar(Pr);                 // los golpes del Percusivo, también del disco (FLUX · PERCUSIVO)
    oe.scheduleSegment(a, b, 0);
    /* El hilo de audio drena la cola del puerto UNA sola vez, justo antes del
       primer quantum. En un OfflineAudioContext startRendering() puede empezar
       antes de que los postMessage del planificador hayan cruzado, y entonces no
       llegan nunca durante ese render: el instrumento sale mudo o pierde parte de
       las notas. Medido: Raids salía mudo 5 de 12 veces y Surgeon 12 de 12.
       Un ping/pong por nodo lo cierra, porque MessagePort es FIFO: cuando vuelve
       el pong, todo lo enviado antes por ese puerto ya está entregado. */
    /* El ancla del transporte, antes del primer bloque. Va DELANTE de
       `sincronizarWorklets` a propósito: así el ping/pong garantiza también
       que ha cruzado, que es justo el fallo que documenta el comentario de
       abajo para las notas. */
    oe.pushTransporte();
    /* Los dispositivos se montaron con el tempo de antes de colocar el
       cabezal en `a`: el de donde empieza el tramo es otro con un mapa. */
    oe._bpmRetune = null; oe.retempo();
    /* Automatización de parámetros de dispositivo: los que no tienen AudioParam
       se escriben parando el render en cada instante. Sin esto, el archivo
       exportado no llevaría ni un movimiento de esos mandos. El primer valor va
       antes de arrancar, para que el render no empiece con el valor estático,
       y DELANTE del ping/pong, para que también él haya cruzado. */
    const planAuto = oe.planAutoOffline(a, b).concat(oe.planModOffline(a, b))
      .sort((x, y) => x.t - y.t);
    /* TODO lo que cae en el instante 0, no sólo lo primero: `enParada` no para
       en el 0, y con un carril Y un modulador escribiendo al empezar —una
       macro con su carril, un KnobiOne con el suyo— el segundo se perdía y el
       archivo arrancaba con el valor del panel (lo destapó la fase 2 de Racks). */
    planAuto.forEach((p, i) => { if (i === 0 || p.t <= 0) p.escribir(); });
    await sincronizarWorklets(oc);
    /* ROMPLAKT DESDE EL DISCO. El render va más deprisa que el disco y los
       mensajes al hilo de audio sólo cruzan con el render parado: antes del
       primer bloque, y luego cada `RMP_PREP_PASO`, cada Romplakt prepara lo que
       va a sonar hasta `RMP_PREP_H` más allá, y el render no sigue hasta que lo
       tiene (ver ROMPLAKT · leer del disco). Sin Romplakt del disco no añade
       ni una parada. */
    const rmpDisco = typeof rmpHayDisco === 'function' && rmpHayDisco(oe);
    if (rmpDisco) { RMP_TARDE_EXP = 0; await rmpPrepararRender(oe, RMP_PREP_H); }
    /* Un solo calendario de suspensiones.
       `OfflineAudioContext.suspend(t)` para el render en un instante concreto y
       `resume()` lo continúa: es la vía que da la especificación para enterarse
       de por dónde va —y no altera ni una muestra del resultado—. Cancelar es
       sencillamente no reanudar. Aquí se usa para dos cosas a la vez: el
       progreso y la automatización de parámetros de dispositivo.
       Van juntas porque dos `suspend()` en el MISMO instante se rechazan entre
       sí: si cada una pidiera el suyo por su cuenta, la que perdiera la carrera
       se quedaría sin escribir su valor. Una parada por instante, con la lista
       de lo que hay que hacer en ella. */
    const dur2 = oc.length / sr;
    const enFrontera = t2 => Math.round(t2 * sr / 128) * 128 / sr;
    const paradas = new Map();
    const enParada = (t2, fn) => {
      const tt = enFrontera(t2);
      if (tt <= 0 || tt >= dur2) return;
      if (!paradas.has(tt)) paradas.set(tt, []);
      paradas.get(tt).push(fn);
    };
    if (planAuto.length) {
      /* Cada paso trae ya su desplazamiento de compensación: el de SU
         dispositivo. Antes se sumaba a todos la latencia del máster, que sólo
         era la buena para el propio máster. */
      for (let i = 1; i < planAuto.length; i++) {
        const paso = planAuto[i];
        enParada(paso.t, () => paso.escribir());
      }
    }
    if (onProg || cancelado) {
      /* Cien paradas: el porcentaje avanza de uno en uno y el tiempo
         restante se estima con más puntos. */
      const paso = Math.max(0.25, dur2 / 100);
      for (let t2 = paso; t2 < dur2 - 1e-6; t2 += paso) enParada(t2, null);
    }
    /* UN ANCLA LLEVA UN SOLO `spb`, así que con mapa de tempo deja de valer en
       cuanto cambia la pendiente. Se vuelve a repartir en cada punto de tempo
       que caiga dentro del tramo: sin esto, un render de tres minutos con una
       rampa de tempo sacaría las capturas cada vez más lejos de la rejilla, y
       lo exportado dejaría de ser lo que se oye. Sin cambios de tempo esto no
       añade ni una parada. */
    (typeof tempoPuntos === 'function' ? tempoPuntos() : []).forEach(pt => {
      if (pt.b <= a || pt.b >= b) return;
      /* En su instante: el ancla ya lleva dentro el desplazamiento de cada
         dispositivo (`pushTransporte`). */
      enParada(oe.ctxTimeOf(pt.b - a), () => { oe.pushTransporte(); oe.retempo(); });
    });
    /* Y dentro de una rampa el tempo cambia todo el rato: cada 50 ms se les
       vuelve a dar a los que se sincronizan, como hace el tic al sonar. */
    tempoTabla().forEach(g => {
      if (g.bpm0 === g.bpm1) return;
      const x0 = Math.max(a, g.b0), x1 = Math.min(b, g.b1);
      if (x1 <= x0) return;
      const t1 = oe.ctxTimeOf(x1 - a);
      for (let t2 = oe.ctxTimeOf(x0 - a) + 0.05; t2 < t1 - 1e-6; t2 += 0.05) enParada(t2, () => oe.retempo());
    });
    /* Y en cada cambio de compás, por lo mismo: el ancla lleva la rejilla del
       tramo en que se tomó, y el looper de Chompler cuenta compases con ella. */
    (P.compases || []).forEach(c => {
      if (c.b <= a || c.b >= b) return;
      enParada(oe.ctxTimeOf(c.b - a), () => oe.pushTransporte());
    });
    if (rmpDisco) for (let t2 = RMP_PREP_PASO; t2 < dur2 - 1e-6; t2 += RMP_PREP_PASO) {
      const h2 = t2;
      enParada(h2, () => rmpPrepararRender(oe, h2 + RMP_PREP_H));
    }
    if (paradas.size) {
      [...paradas.keys()].sort((x, y) => x - y).forEach(tt => {
        /* Lo que se escribe en una parada es, casi siempre, un mensaje a un
           worklet, y un mensaje no tiene por qué haber cruzado cuando
           `resume()` vuelve a arrancar el render: con la máquina cargada
           llegaba a veces en la parada SIGUIENTE —medido el 27-sep-2026, 5 de
           24 renders con seis Chromium a la vez, un cambio de modelo de
           Compress medio segundo tarde—. El ping/pong cierra la carrera igual
           que antes del primer bloque: el puerto es FIFO, y cuando vuelve el
           pong lo escrito ya está dentro. Las paradas que sólo dan el
           progreso no escriben nada y no esperan. */
        oc.suspend(tt).then(async () => {
          /* Cancelado: no se reanuda. El render se queda parado aquí y
             `exportarCarrera` lo da por acabado; el marco (o el motor) se
             cierra con él. Antes se reanudaba y había que esperar al final. */
          if (cancelado && cancelado()) return;
          let escrito = false;
          /* Lo que devuelve una promesa —preparar Romplakt— se espera antes
             de seguir. */
          const esperas = [];
          paradas.get(tt).forEach(fn => { if (fn) { escrito = true; try { const r = fn(); if (r && typeof r.then === 'function') esperas.push(r); } catch (e) { globalThis.calla?.(e) } } });
          if (esperas.length) await Promise.all(esperas).catch(e => { globalThis.calla?.(e) });
          if (onProg) onProg(tt / dur2);
          if (escrito) await sincronizarWorklets(oc);
          oc.resume();
        }).catch(e => { globalThis.calla?.(e) });
      });
    }
    if (cancelado && cancelado()) throw new Error('cancelado');
    r = await exportarCarrera(oc.startRendering(), cancelado);
    if (cancelado && cancelado()) throw new Error('cancelado');
    /* (10-dic-2026) Una latencia de plugin cambió durante el render (la de
       esta frecuencia no se sabía): se repite UNA vez, ahora que se sabe
       (PL_LAT_SR), con el largo y la compensación buenos. */
    if (oe._pdcCambioFuera && !repite) return await renderRangoEn(OAC, sr, a, b, cola, soloPista, onProg, cancelado, crudo, true);
    if (rmpDisco && RMP_TARDE_EXP) toast(T('Romplakt · {n} lecturas del disco llegaron tarde al exportar').replace('{n}', RMP_TARDE_EXP), 8000);
  } finally { /* nada que devolver: el proyecto vivo no se ha tocado */ }
  // se descartan las primeras nLat muestras —la latencia del sistema— y se
  // copia a la página: el buffer del marco se va con él
  return bufferDePagina(r, nLat);
}

function picoDe(chans) {
  let p = 0;
  chans.forEach(c => { for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > p) p = v; } });
  return p;
}
/* LOS FORMATOS DE LA EXPORTACIÓN. WAV y AIFF se escriben a trozos según
   salen (`escribirPCM`). FLAC y MP3 se comprimen enteros en memoria y se
   escriben después: STREAMINFO va delante del FLAC y dice cosas que sólo se
   saben al final, y el MP3 sale del Worker de una vez. Comprimidos ocupan la
   mitad o menos de un WAV (FLAC) o una décima (MP3), así que el pico de
   memoria no sube. FLAC sólo guarda enteros: 32 bits salen a 24. */
const EXP_FMT = {
  wav: { ext: () => '.wav', mime: 'audio/wav', nom: 'WAV' },
  aiff: { ext: b => b === 32 ? '.aifc' : '.aiff', mime: 'audio/aiff', nom: 'AIFF' },
  flac: { ext: () => '.flac', mime: 'audio/flac', nom: 'FLAC' },
  mp3: { ext: () => '.mp3', mime: 'audio/mpeg', nom: 'MP3' }
};
const EXP_KBPS = [320, 256, 192, 160, 128];
const expFmt = f => EXP_FMT[f] || EXP_FMT.wav;
const expExt = op => expFmt(op.fmt).ext(op.bits);
/* Codifica `chans` como dice `op` ({fmt, bits, sr, kbps}) y va dando los
   trozos a `enviar`, en orden. false si se canceló. */
async function codificarExport(chans, op, enviar, cancelado, onProg) {
  if (op.fmt === 'flac' || op.fmt === 'mp3') {
    const tr = op.fmt === 'flac'
      ? await codificarFLAC(chans, op.sr, op.bits === 16 ? 16 : 24, true, onProg, cancelado)
      : await codificarMP3(chans, op.sr, op.kbps || 320, onProg, cancelado);
    if (!tr) return false;
    for (const x of tr) await enviar(x);
    return true;
  }
  const be = op.fmt === 'aiff';
  const cab = be ? ((n, nc, by) => cabeceraAIFF(n, nc, by, op.sr, op.bits)) : ((n, nc, by) => cabeceraWAV(n, nc, by, op.sr, op.bits));
  return escribirPCM(chans, op.sr, op.bits, op.bits < 32, be, cab, enviar, onProg, cancelado);
}
function aplicarGanancia(chans, g) {
  if (Math.abs(g - 1) < 1e-6) return;
  chans.forEach(c => { for (let i = 0; i < c.length; i++) c[i] *= g; });
}

let EXPORTANDO = false, EXP_CANCELAR = false;
/* EL DESTINO SE PIDE ANTES DE RENDERIZAR. El diálogo de guardar del
   navegador (`showSaveFilePicker`, `showDirectoryPicker`) sólo se abre con un
   gesto del usuario RECIENTE —unos segundos—, y aquí se pedía DESPUÉS del
   render: con una mezcla que tardaba más que eso el navegador lo negaba, el
   error no era de cancelar y el archivo caía a la descarga de siempre, en
   Descargas, sin preguntar dónde. Ahora se pregunta al pulsar Exportar, se
   renderiza después y se escribe donde se dijo.
   `id` hace que el diálogo se abra en la última carpeta que se usó para
   exportar —la mezcla, los stems y el MIDI comparten la misma—, también de
   una sesión para otra. Sin el API —Safari, Firefox— se descarga, como antes. */
const EXP_ID = 'dawning-exportar';
/* (13-dic-2026) En DAWning (Mac) el panel de Guardar sale como hoja pegada
   arriba de la ventana: mientras está abierto, la carcasa la cuelga a media
   altura (`hojasCentradas`, de la carcasa de hoy en adelante; con una de
   antes, como siempre). */
async function expHojaCentrada(fn) {
  const N = window.dawningNativo, puede = !!(N && typeof N.hojasCentradas === 'function');
  if (puede) try { await N.hojasCentradas(true); } catch (e) { globalThis.calla?.(e) }
  try { return await fn(); }
  finally { if (puede) try { N.hojasCentradas(false); } catch (e) { globalThis.calla?.(e) } }
}
async function exportarDestino(stems, nombre, ext, tipo) {
  try {
    if (stems && window.showDirectoryPicker)
      return { dir: await expHojaCentrada(() => window.showDirectoryPicker({ id: EXP_ID, mode: 'readwrite' })) };
    if (!stems && window.showSaveFilePicker)
      return { h: await expHojaCentrada(() => window.showSaveFilePicker({ id: EXP_ID, suggestedName: nombre,
        types: [{ description: tipo, accept: { [ext === '.mid' ? 'audio/midi' : ext === '.dawproject' ? 'application/zip' : ext === '.aaf' ? 'application/octet-stream' : 'audio/*']: [ext] } }] })) };
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelado';
  }
  return null;       // el navegador no deja elegir: se descargará
}
async function exportar(op) {
  if (EXPORTANDO) { toast('Ya hay una exportación en marcha'); return; }
  const { a, b } = rangoExport(op.rango);
  if (b <= a) { toast('El rango de exportación está vacío'); return; }
  const ext = expExt(op);
  const base = safeName(P.name || 'mezcla');
  const destino = await exportarDestino(op.stems, base + ext, ext, expFmt(op.fmt).nom);
  if (destino === 'cancelado') return;      // cerró el diálogo: no se renderiza nada
  /* Lo que se escribe en el aviso del diálogo, por `T()`: `modal()` sólo
     traduce lo que pinta al abrirse. Lo compuesto llega ya traducido por
     piezas y aquí no casa con ninguna clave. */
  const estado = m => { const e = $('#expEstado'); if (e) e.textContent = T(m); else toast(m); };
  const barra = f => { const e = $('#expBarra'); if (e) e.style.width = clamp(f, 0, 1) * 100 + '%'; };
  const cancelado = () => EXP_CANCELAR;

  EXPORTANDO = true; EXP_CANCELAR = false;
  const btnX = $('#expCancelar'); if (btnX) btnX.style.display = '';
  const btnE = $('#expLanzar'); if (btnE) btnE.disabled = true;
  const terminar = () => {
    EXPORTANDO = false;
    const bx = $('#expCancelar'); if (bx) bx.style.display = 'none';
    const be = $('#expLanzar'); if (be) be.disabled = false;
  };

  /* Codificación: por trozos, y directamente al stream del archivo cuando el
     navegador lo permite (WAV y AIFF). Así no hace falta tener el archivo
     entero en un ArrayBuffer antes de empezar a escribirlo. FLAC y MP3 se
     comprimen antes y se escriben después (`codificarExport`). */
  const mime = expFmt(op.fmt).mime;
  const aStream = (f, w, prog) => codificarExport(f.chans, op, t2 => w.write(t2), cancelado, prog);
  const aBlob = async (f, prog) => {
    const trozos = [];
    if (!await codificarExport(f.chans, op, t2 => trozos.push(t2), cancelado, prog)) return null;
    return new Blob(trozos, { type: mime });
  };
  /* La fase de escribir (y, en FLAC y MP3, de comprimir), con su porcentaje
     y lo que queda; `qué` es lo que va delante. */
  const comprime = op.fmt === 'flac' || op.fmt === 'mp3';
  const faseE = (que) => { const q = expQueda(); return f => { estado(`${que}… ${Math.round(f * 100)} %${q(f)}`); barra(f); }; };
  const verbo = () => T(comprime ? 'Codificando' : 'Escribiendo') + (comprime ? ' ' + expFmt(op.fmt).nom : '');
  const cancelar = async w => { if (w) try { await w.abort(); } catch (e) { globalThis.calla?.(e) } estado('Cancelado'); barra(0); terminar(); };

  /* STEMS UNO A UNO (15-dic-2026, de una auditoría de fuera). Se renderizaban
     TODOS y se guardaban sus canales en `hechos` antes de escribir el primero:
     una hora estéreo a 48 kHz son 1,3 GB por stem, así que diez pistas largas
     no cabían. Con carpeta elegida, cada stem se escribe en cuanto sale del
     render y se suelta; `hechos` sólo guarda lo que va a descargarse (sin
     carpeta, o si escribir en ella falla: entonces lo que queda se descarga). */
  const objetivos = op.stems ? P.tracks.slice() : [null];
  const hechos = [];
  let aCarpeta = !!(op.stems && destino && destino.dir), escritos = 0;
  try {
    for (let k = 0; k < objetivos.length; k++) {
      if (cancelado()) { estado('Cancelado'); barra(0); terminar(); return; }
      const t = objetivos[k];
      const etq = op.stems ? `${k + 1}/${objetivos.length} · ${t.name}` : T('mezcla');
      estado(`${T('Renderizando')} ${etq}…`); barra(0);
      await new Promise(r => setTimeout(r, 20));      // deja repintar
      /* (13-dic-2026) Cada fase con su barra, su porcentaje y lo que queda:
         renderizar y, si hace falta, convertir la frecuencia. */
      const qR = expQueda(); let qC = null;
      let r = await renderRangoA(op.sr, !!op.directa, a, b, op.cola, t,
        f => { estado(`${T('Renderizando')} ${etq}… ${Math.round(f * 100)} %${qR(f)}`); barra(f); },
        cancelado,
        f => { if (!qC) qC = expQueda(); estado(`${T('Convirtiendo a {sr} Hz').replace('{sr}', op.sr)} · ${etq}… ${Math.round(f * 100)} %${qC(f)}`); barra(f); });
      const chans = [r.getChannelData(0), r.getChannelData(1)];
      r = null;
      const pico = picoDe(chans);
      if (op.norm && pico > 1e-6) aplicarGanancia(chans, Math.pow(10, -0.3 / 20) / pico);
      const nombre = base + (t ? ' - ' + safeName(t.name) : '') + ext;
      const f = { nombre, chans, pico };
      if (aCarpeta) {
        let w = null;
        try {
          const fh = await destino.dir.getFileHandle(nombre, { create: true });
          w = await fh.createWritable();
          if (!await aStream(f, w, faseE(`${verbo()} ${k + 1}/${objetivos.length}: ${nombre}`)) || cancelado()) { await cancelar(w); return; }
          await w.close();
          escritos++;
          continue;                     // sus canales ya no hacen falta: se sueltan aquí
        } catch (e) {
          if (e.name === 'AbortError') { estado('Cancelado'); terminar(); return; }
          if (w) try { await w.abort(); } catch (e2) { globalThis.calla?.(e2) }
          aCarpeta = false;             // la carpeta falla: éste y los que quedan, a descargar
        }
      }
      hechos.push(f);
    }
  } catch (e) {
    estado(cancelado() ? 'Cancelado' : 'Error: ' + e.message);
    barra(0); terminar(); return;
  }
  if (cancelado()) { estado('Cancelado'); barra(0); terminar(); return; }

  estado('Guardando…'); barra(0);
  if (op.stems && escritos && !hechos.length) {
    closeModal(); terminar();
    toast(`${escritos} ${T('pistas exportadas a')} «${destino.dir.name}»`, 6000);
    return;
  }
  if (!op.stems && destino && destino.h) {
    try {
      const h = destino.h;
      const w = await h.createWritable();
      if (!await aStream(hechos[0], w, faseE(verbo())) || cancelado()) { await cancelar(w); return; }
      await w.close();
      closeModal(); terminar();
      toast(`${T('Exportado')} «${h.name}» · ${T('pico')} ${gainToDb(hechos[0].pico).toFixed(1)} dBFS`, 6000);
      return;
    } catch (e) { if (e.name === 'AbortError') { estado('Cancelado'); terminar(); return; } }
  }
  for (let i = 0; i < hechos.length; i++) {
    const bl = await aBlob(hechos[i], faseE(`${T('Preparando la descarga')} ${i + 1}/${hechos.length}`));
    if (!bl || cancelado()) { await cancelar(null); return; }
    dl(bl, hechos[i].nombre);
  }
  closeModal(); terminar();
  toast(`${hechos.length} ${T('archivo(s) descargado(s)')}`, 5000);
}

Object.assign(EN, {
  'quedan {t}': '{t} left', 'Convirtiendo a {sr} Hz': 'Converting to {sr} Hz',
  'FLAC': 'FLAC', 'MP3': 'MP3', 'Calidad': 'Quality',
  'MP3 de caudal constante: más es mejor y ocupa más': 'Constant bitrate MP3: more sounds better and takes more space'
});
Object.assign(CATALA, {
  'quedan {t}': 'queden {t}', 'Convirtiendo a {sr} Hz': 'Convertint a {sr} Hz',
  'FLAC': 'FLAC', 'MP3': 'MP3', 'Calidad': 'Qualitat',
  'MP3 de caudal constante: más es mejor y ocupa más': 'MP3 de cabal constant: més sona millor i ocupa més'
});
function exportModal() {
  const dur = r => (E.durEntre(r.a, r.b)).toFixed(1);
  /* Aviso, no bloqueo. Quien tiene pistas en salidas directas las está oyendo
     por otro par de la interfaz, y al exportar van a aparecer en el archivo por
     el máster. No es un fallo —es lo que tiene que pasar— pero es lo bastante
     contraintuitivo como para decirlo antes y no después. */
  const directas = P.tracks.filter(t => t.out != null);
  const limpio = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  /* Los nombres de pista son del USUARIO y van en un `translate="no"`, que es
     lo que `modal()` se salta al traducir: una pista que se llame «Copiar» no
     puede salir «Copy». Lo de alrededor se compone por piezas. */
  const nombres = '<span translate="no">' + directas.slice(0, 3).map(t => limpio(t.name)).join(', ') + '</span>'
    + (directas.length > 3 ? ' ' + T('y') + ' ' + (directas.length - 3) + ' ' + T('más') : '');
  const rr = rangoExport('todo'), rl = rangoExport('loop'), rs = rangoExport('sel');
  const m = modal('Exportar mezcla', `
    <div class="frow"><label>Formato</label>
      <select class="num" id="xFmt" style="width:150px">
        <option value="wav">${T('WAV')}</option><option value="aiff">${T('AIFF')}</option>
        <option value="flac">${T('FLAC')}</option><option value="mp3">${T('MP3')}</option>
      </select></div>
    <div class="frow" id="xBitsF"><label>Resolución<div class="hint" id="xBitsH"></div></label>
      <select class="num" id="xBits" style="width:150px">
        <option value="16">${T('16 bits')}</option><option value="24" selected>${T('24 bits')}</option>
        <option value="32">${T('32 bits (coma flotante)')}</option>
      </select></div>
    <div class="frow" id="xKbpsF" style="display:none"><label>Calidad<div class="hint">MP3 de caudal constante: más es mejor y ocupa más</div></label>
      <select class="num" id="xKbps" style="width:150px">
        ${EXP_KBPS.map(v => `<option value="${v}"${v === 320 ? ' selected' : ''}>${v} kbps</option>`).join('')}
      </select></div>
    <div class="frow"><label>Frecuencia de muestreo<div class="hint">${T('El proyecto trabaja a')} ${ctx ? ctx.sampleRate : 48000} Hz; ${T('se renderiza a la del proyecto y se convierte al final')}</div></label>
      <select class="num" id="xSr" style="width:150px">
        ${[44100, 48000, 88200, 96000, 176400, 192000].map(v => `<option value="${v}"${v === (ctx ? ctx.sampleRate : 48000) ? ' selected' : ''}>${v} Hz</option>`).join('')}
      </select></div>
    <div class="frow"><label>Conversión<div class="hint">${T('Directa: se renderiza ya a la frecuencia elegida. Los plugins pueden sonar distinto.')}</div></label>
      <select class="num" id="xConv" style="width:220px"><option value="0">${T('Desde la del proyecto')}</option><option value="1">${T('Directa')}</option></select></div>
    <div class="frow"><label>Rango</label>
      <select class="num" id="xRango" style="width:220px">
        <option value="todo">${T('Proyecto entero')} · ${dur(rr)} s</option>
        <option value="loop">${T('Bucle de transporte')} · ${dur(rl)} s</option>
        <option value="sel">${T('Clips seleccionados')} · ${dur(rs)} s</option>
      </select></div>
    <div class="frow"><label>Cola<div class="hint">Segundos extra para que se apaguen reverbs y colas</div></label>
      <input class="num" id="xCola" style="width:80px" value="2"><span class="silk">s</span></div>
    <div class="frow"><label>Normalizar a −0.3 dBFS</label>
      <select class="num" id="xNorm" style="width:110px"><option value="0">${T('No')}</option><option value="1">${T('Sí')}</option></select></div>
    <div class="frow"><label>Contenido</label>
      <select class="num" id="xStems" style="width:220px">
        <option value="0">${T('Mezcla estéreo')}</option>
        <option value="1">${T('Una pista por archivo (stems)')}</option>
      </select></div>
    <div class="note-box" id="expEstado">${(directas.length
      ? '<b>' + directas.length + ' ' + T(directas.length > 1 ? 'pistas tienen salida directa' : 'pista tiene salida directa')
        + '</b> — ' + nombres + '. '
        + T(directas.length > 1 ? 'En el archivo suenan por el máster: una salida directa es monitorización, no mezcla.'
          : 'En el archivo suena por el máster: una salida directa es monitorización, no mezcla.') + ' '
      : '') + extAvisoExport(limpio) || T('Listo para exportar.')}</div>
    <div style="height:6px;background:var(--n1);border:1px solid var(--line);border-radius:2px;overflow:hidden;margin-top:-6px">
      <div id="expBarra" style="height:100%;width:0;background:var(--amber);transition:width .12s linear"></div>
    </div>
  `, [['Cancelar exportación', () => { EXP_CANCELAR = true; const e = $('#expEstado'); if (e) e.textContent = T('Cancelando…'); }, false, 'expCancelar'],
    ['Exportar', () => {
    const op = {
      fmt: $('#xFmt').value, bits: +$('#xBits').value, sr: +$('#xSr').value, kbps: +$('#xKbps').value,
      rango: $('#xRango').value, cola: clamp(parseFloat($('#xCola').value) || 0, 0, 30),
      norm: $('#xNorm').value === '1', stems: $('#xStems').value === '1', directa: $('#xConv').value === '1'
    };
    exportar(op);
  }, true, 'expLanzar']]);
  { const bx = $('#expCancelar'); if (bx) bx.style.display = 'none'; }
  const hint = () => {
    const f = $('#xFmt').value, mp3 = f === 'mp3';
    /* FLAC sólo guarda enteros: sin 32 bits. El MP3 no tiene resolución sino
       caudal (Calidad, en el mismo sitio), y no pasa de 48 kHz. */
    const o32 = m.querySelector('#xBits option[value="32"]');
    if (o32) o32.disabled = f === 'flac';
    if (f === 'flac' && $('#xBits').value === '32') $('#xBits').value = '24';
    $('#xBitsF').style.display = mp3 ? 'none' : '';
    $('#xKbpsF').style.display = mp3 ? '' : 'none';
    const xs = $('#xSr');
    [...xs.options].forEach(o => { o.disabled = mp3 && +o.value > 48000; });
    if (mp3 && +xs.value > 48000) { xs.value = +xs.value % 44100 === 0 ? '44100' : '48000'; xs.dispatchEvent(new Event('change')); }
    const b2 = $('#xBits').value;
    $('#xBitsH').textContent = T(b2 === '32'
      ? (f === 'aiff' ? 'En AIFF, 32 bits se escribe como AIFC (fl32)' : 'Sin pérdida, archivos el doble de grandes que 16 bits')
      : b2 === '24' ? 'Estándar para entregar a mastering' : 'Estándar de CD');
  };
  m.querySelector('#xFmt').onchange = hint;
  m.querySelector('#xBits').onchange = hint;
  hint();
  /* (6s) Con el motor nativo, el de exportar ya abierto mientras se elige. */
  const xSr = m.querySelector('#xSr');
  if (xSr) { natExpPreparar(+xSr.value); xSr.addEventListener('change', () => natExpPreparar(+xSr.value)); }
}



})(); // ── fin de los nombres propios
