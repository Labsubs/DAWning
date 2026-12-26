let GUIA_ACTUAL = null;
function guiaArt(id) {
  for (const s of GUIA) for (const a of s.arts)
    if (a.id === id) return { s: gTrad(s, 'sec:' + s.id), a: gTrad(a) };
  return null;
}
function guiaCuerpo(a) {
  let h = typeof a.h === 'function' ? a.h() : (a.h || '');
  if (a.reg && a.clave) h += guiaTabla(a.reg === 'fx' ? DEVICES : a.reg === 'inst' ? INSTS : MIDIFX, a.clave, a.notas);
  return h;
}
function guiaAbrir(id) {
  let g = $('#guia');
  if (!g) {
    g = el('div'); g.id = 'guia';
    g.innerHTML = `<div class="gwin">
        <div class="ghead">
          <div class="gtit">${T('Guía de referencia')}<i>DAWning</i></div>
          <input id="gbusca" class="num" placeholder="${T('Buscar en la guía…')}" autocomplete="off">
          <button class="pill" id="gcerrar">${T('Cerrar')}</button>
        </div>
        <div class="gcuerpo"><nav id="gnav"></nav><article id="gart"></article></div>
      </div>`;
    document.body.appendChild(g);
    g.querySelector('#gcerrar').onclick = () => g.classList.remove('on');
    g.onmousedown = e => { if (e.target === g) g.classList.remove('on'); };
    $('#gbusca').oninput = () => guiaNav($('#gbusca').value);
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && g.classList.contains('on') && document.activeElement !== $('#gbusca')) {
        g.classList.remove('on'); e.stopPropagation();
      }
    }, true);
  }
  guiaIdioma();
  g.classList.add('on');
  guiaIr(id || GUIA_ACTUAL || 'primeros-pasos');
}

/* Vuelve a escribir la guía ENTERA en el idioma activo: los rótulos de la
   ventana, el índice y el artículo que se esté leyendo.

   La ventana se construye una sola vez y se reutiliza —cerrarla sólo le quita
   la clase `on`—, así que nada de lo que hay dentro se vuelve a dibujar solo.
   Y no puede arreglarlo `pintarMarcado()`: ése repinta el marcado capturado de
   `#app`, y la guía cuelga de `<body>`; además su índice y su prosa se escriben
   con `elx`, que a propósito NO traduce, porque son texto de contenido y no
   rótulos de interfaz.

   Resultado hasta hoy: cambiar de idioma con la guía ABIERTA dejaba la guía
   entera en el idioma anterior —índice, secciones, artículo y cabecera—
   mientras el resto de DAWning ya estaba traducido. Lo vio Lord Labsubs.
   Por eso esto se llama desde `aplicarIdioma()` además de al abrir. */
function guiaIdioma() {
  const g = $('#guia'); if (!g) return;
  g.querySelector('.gtit').innerHTML = T('Guía de referencia') + '<i>DAWning</i>';
  $('#gbusca').placeholder = T('Buscar en la guía…');
  g.querySelector('#gcerrar').textContent = T('Cerrar');
  guiaNav($('#gbusca').value || '');
  /* El índice se reordena solo al repintarse, porque el orden alfabético lo
     decide el título traducido. El artículo hay que volver a pedirlo. */
  if (GUIA_ACTUAL && $('#gart')) guiaIr(GUIA_ACTUAL);
}
function guiaIr(id) {
  const r = guiaArt(id); if (!r) return;
  GUIA_ACTUAL = id;
  const art = $('#gart');
  art.innerHTML = '<div class="gmiga">' + r.s.t + '</div><h2>' + r.a.t + '</h2>' + guiaCuerpo(r.a);
  /* Un enlace de fuera se abre en otra pestaña, y sin darle a la página de
     destino acceso a ésta. Se pone aquí, una vez, en vez de en cada <a>. */
  art.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  /* Ya vienen traducidos de `guiaArt()`; el marcado del cuerpo no pasa por el
     diccionario de la interfaz a propósito: es prosa, no rótulos. */
  art.scrollTop = 0;
  $$('#gnav a').forEach(x => x.classList.toggle('on', x.dataset.id === id));
  const act = $('#gnav a.on');
  if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
}
/* Los dispositivos de una seccion de la guia salen en ORDEN ALFABETICO. Lo
   pidio Lord Labsubs el 15-sep-2026, y a partir de ahi es el criterio: una
   ficha nueva no se coloca a mano en ningun sitio del array, se coloca sola.

   Se ordena al PINTAR y no en el array porque el titulo que manda es el que se
   esta VIENDO: asi la lista sale alfabetica en espanol y en ingles sin
   mantener dos ordenes, y sin que traducir un titulo obligue a reordenar nada.
   `localeCompare` con el idioma activo es lo unico que pone la N antes que la
   N con tilde en espanol y trata los acentos como lo que son.

   Lo que NO es un dispositivo no se mueve: hoy solo «La cadena y sus paneles»,
   que es la entrada a la seccion de efectos y su sitio es el primero. Por eso
   se ordenan las RANURAS que ocupan los dispositivos en vez de partir la lista
   en dos, y asi un articulo de prosa colocado en medio o al final de una
   seccion tampoco se movera. Un articulo es un dispositivo si trae `reg` y
   `clave`, que es exactamente lo que lo hace tener tabla de parametros. */
function ordenarDispositivos(arts) {
  const ranuras = [], fichas = [];
  arts.forEach((a, i) => { if (a.reg && a.clave) { ranuras.push(i); fichas.push(a); } });
  fichas.sort((x, y) => x.t.localeCompare(y.t, IDIOMA, { sensitivity: 'base', numeric: true }));
  ranuras.forEach((i, k) => { arts[i] = fichas[k]; });
  return arts;
}

function guiaNav(filtro) {
  const nav = $('#gnav'); if (!nav) return;
  const f = (filtro || '').trim().toLowerCase();
  nav.innerHTML = '';
  let n = 0;
  GUIA.forEach(s0 => {
    /* El buscador mira el texto de los DOS idiomas a la vez: quien escribe
       «reverb» en la versión española lo encuentra igual, y al revés. */
    const s = gTrad(s0, 'sec:' + s0.id);
    const arts = s0.arts.filter(a0 => {
      if (!f) return true;
      const a = gTrad(a0);
      return (s0.t + ' ' + s.t + ' ' + a0.t + ' ' + a.t + ' ' +
        (a0.busca || '') + ' ' + (a.busca || '')).toLowerCase().includes(f);
      /* `.map(gTrad)` NO: `map` pasa el índice como segundo argumento y ése es
         el parámetro `clave`, así que sólo se traducía el artículo de índice 0
         —0 es falsy y cae al id— y los demás salían en español. */
    }).map(a0 => gTrad(a0));
    if (!arts.length) return;
    ordenarDispositivos(arts);
    nav.appendChild(elx('div', 'gnsec', s.t));
    arts.forEach(a => {
      const x = elx('a', '', a.t); x.dataset.id = a.id;
      x.onclick = () => guiaIr(a.id);
      nav.appendChild(x); n++;
    });
  });
  if (!n) nav.appendChild(el('div', 'gnvacio', 'Nada coincide con «' + filtro + '»'));
}

/* ---------- diagnóstico de las entradas ----------
   No hay forma de saber desde fuera cuántos canales dará una interfaz: hay que
   negociarlo con el navegador, y cada navegador y cada sistema contestan una
   cosa distinta. Esto enseña la negociación entera, pregunta por pregunta, para
   que se vea si el límite es de DAWning, del navegador o del sistema. */
async function inputDiag() {
  const m = modal('Diagnóstico de entradas',
    '<div class="iomsg" id="idOut">Sondeando las interfaces…</div>', [
      ['Copiar', () => {
        const t = $('#idTxt') ? $('#idTxt').value : '';
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => { });
        else { const a = $('#idTxt'); a.select(); document.execCommand('copy'); toast('Copiado'); }
      }],
      ['Cerrar', closeModal, true]
    ]);
  const out = $('#idOut');
  const L = [];
  const esc = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const pinta = () => {
    out.innerHTML = '<div style="font:11.5px/1.55 var(--mono);white-space:pre-wrap">' + esc(L.join('\n')) + '</div>'
      + '<textarea id="idTxt" style="position:absolute;left:-9999px">' + esc(L.join('\n')) + '</textarea>';
  };

  L.push('DAWning · diagnóstico de entradas');
  L.push('navegador : ' + navigator.userAgent);
  L.push('plataforma: ' + (navigator.userAgentData && navigator.userAgentData.platform || navigator.platform || '?'));
  L.push('protocolo : ' + location.protocol + '   contexto seguro: ' + (ENV.secure ? 'sí' : 'NO'));
  L.push('contexto  : ' + ctx.sampleRate + ' Hz · salidas del dispositivo: ' + (ctx.destination.maxChannelCount || '?'));
  L.push('');
  pinta();

  if (!ENV.canDevices) { L.push('Este navegador no expone mediaDevices.'); pinta(); return; }

  // el permiso es lo que revela nombres e identificadores
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true });
    st.getTracks().forEach(t => t.stop());
    L.push('permiso de micrófono: concedido');
  } catch (e) {
    L.push('permiso de micrófono: ' + (e.name || 'denegado') + ' — sin él la lista sale vacía o sin nombres');
    pinta(); return;
  }

  const dv = await navigator.mediaDevices.enumerateDevices();
  const ins = dv.filter(d => d.kind === 'audioinput');
  const outs = dv.filter(d => d.kind === 'audiooutput');
  const anon = ins.length > 0 && !ins.some(d => d.deviceId);
  L.push('');
  if (anon) {
    L.push('*** ENUMERACIÓN ANONIMIZADA — AQUÍ ESTÁ EL PROBLEMA ***');
    L.push('Los dispositivos salen con deviceId, nombre y grupo VACÍOS. Chrome hace');
    L.push('esto cuando el origen no tiene permiso PERSISTENTE de micrófono, y en');
    L.push(location.protocol === 'file:'
      ? 'file:// no puede tenerlo nunca: su origen es opaco.'
      : 'este origen no lo tiene.');
    L.push('getUserMedia sí concede el permiso de una vez —por eso arriba pone');
    L.push('«concedido»— pero la enumeración sigue anónima y el único dispositivo');
    L.push('alcanzable es el predeterminado, que Chrome abre en ESTÉREO. De ahí los');
    L.push('dos canales. Las salidas salen completas porque maxChannelCount no');
    L.push('necesita ni permiso ni identificador: por eso una cosa funciona y la otra no.');
    L.push('');
    L.push('SOLUCIÓN: ' + COMO_SERVIR.replace(/\n/g, '\n          '));
    L.push('');
  }
  L.push('DISPOSITIVOS ENUMERADOS: ' + ins.length + ' de entrada, ' + outs.length + ' de salida');
  ins.forEach((d, i) => L.push('  [in ' + i + '] ' + (d.label || '(sin nombre)')
    + '  id=' + String(d.deviceId).slice(0, 12) + '  grupo=' + String(d.groupId || '').slice(0, 8)));
  outs.forEach((d, i) => L.push('  [out ' + i + '] ' + (d.label || '(sin nombre)')
    + '  id=' + String(d.deviceId).slice(0, 12) + '  grupo=' + String(d.groupId || '').slice(0, 8)));
  pinta();

  /* Se sondea cada dispositivo por separado. El pseudodispositivo «default»
     de Chrome se abre casi siempre en estéreo aunque el hardware tenga más:
     por eso conviene comparar los dos. */
  const res = [];
  for (const d of ins) {
    L.push('');
    L.push('── ' + (d.label || d.deviceId.slice(0, 12)) + ' ──');
    pinta();
    const diario = [];
    let neg = null;
    try { neg = await negociarCanales(d.deviceId, diario); }
    catch (e) { L.push('  no se pudo abrir: ' + motivoGUM(e)); }
    diario.forEach(x => L.push('  ' + x));
    if (neg) {
      L.push('  RESULTADO: ' + neg.got + ' canal' + (neg.got > 1 ? 'es' : '') + ' utilizables');
      res.push({ d, got: neg.got, sin3: !!neg.sin3, porNombre: d.deviceId !== 'default' });
      neg.stream.getTracks().forEach(t => t.stop());
    }
    pinta();
  }

  L.push('');
  L.push('VEREDICTO');
  if (anon) {
    L.push('Con la enumeración anonimizada estas cifras no dicen nada de tu interfaz.');
    L.push('Sírvelo desde localhost y vuelve a ejecutar el diagnóstico.');
  } else if (res.length && res.every(r => r.got <= 2 && r.sin3)) {
    /* Todos los dispositivos —el predeterminado, los que se han elegido por su
       nombre y hasta los virtuales— rechazan un tercer canal. Eso no es una
       propiedad de ningún hardware: es un tope del navegador. */
    L.push('TODOS los dispositivos rechazan un tercer canal, incluidos los que se han');
    L.push('probado por su nombre' + (res.some(r => /virtual/i.test(r.d.label)) ? ' y los virtuales' : '') + '. Eso no es una propiedad del hardware:');
    L.push('es un tope del navegador.');
    if (ENV.chromium) {
      L.push('');
      L.push('Chrome y los navegadores basados en Chromium limitan la captura de audio a');
      L.push('DOS canales. El tope está en WebRTC, que es la capa por la que Chrome pasa');
      L.push('todo getUserMedia, y no hay restricción ni ajuste que lo levante: se pida');
      L.push('lo que se pida, la interfaz se abre en estéreo. Está pendiente desde 2015');
      L.push('(Chromium 453876 / 40403559, «Support multichannel input via getUserMedia»).');
      L.push('');
      L.push('Qué SÍ funciona:');
      L.push('  · Firefox implementó la captura multicanal y sus desarrolladores la dan');
      L.push('    por funcionando en macOS. Abre DAWning en Firefox y vuelve a ejecutar');
      L.push('    este diagnóstico: si tu interfaz aparece con todos sus canales, ahí');
      L.push('    tienes las entradas.');
      L.push('  · Si tienes que quedarte en Chrome: DAWning puede abrir VARIAS interfaces');
      L.push('    a la vez, una por pista. Con un enrutador virtual que presente cada par');
      L.push('    de la Clarett como un dispositivo estéreo independiente, se pueden usar');
      L.push('    todos simultáneamente. Es trabajoso, pero es la única vía dentro de Chrome.');
    } else {
      L.push('Consulta si tu navegador admite captura multicanal.');
    }
  } else if (res.some(r => r.got > 2)) {
    L.push('Hay interfaces con más de dos canales: la negociación funciona.');
    const flojos = res.filter(r => r.got <= 2 && !r.porNombre);
    if (flojos.length) L.push('El pseudodispositivo «Predeterminado» se abre en estéreo: elige la interfaz por su nombre.');
  } else {
    L.push('Alguna interfaz da más de dos canales y otra no: elige la que quieras por su');
    L.push('nombre, no por «Predeterminado».');
  }
  pinta();
}


/* ---------- diagnóstico de las salidas ----------
   La entrada tenía diagnóstico y la salida no, y sin embargo comparten el
   mismo tipo de trampa: una cadena de cosas que pueden fallar en silencio
   —qué dispositivo tiene el contexto, cuántos canales declara, si el navegador
   deja abrirlos— y un único síntoma para todas, «solo hay una salida
   estéreo». Esto las separa. */
async function salidaDiag() {
  const m = modal('Diagnóstico de salidas',
    '<div class="iomsg" id="sdOut">Comprobando…</div>', [
      ['Copiar', () => {
        const t = $('#sdTxt') ? $('#sdTxt').value : '';
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => { });
        else { const a = $('#sdTxt'); a.select(); document.execCommand('copy'); toast('Copiado'); }
      }],
      ['Ajustes de audio…', () => { closeModal(); audioSettings(); }],
      ['Cerrar', closeModal, true]
    ]);
  const out = $('#sdOut'), L = [];
  const esc = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const pinta = () => {
    out.innerHTML = '<div style="font:11.5px/1.55 var(--mono);white-space:pre-wrap">' + esc(L.join('\n')) + '</div>'
      + '<textarea id="sdTxt" style="position:absolute;left:-9999px">' + esc(L.join('\n')) + '</textarea>';
  };

  L.push('DAWning · diagnóstico de salidas');
  L.push('navegador : ' + navigator.userAgent);
  L.push('protocolo : ' + location.protocol + '   contexto seguro: ' + (ENV.secure ? 'sí' : 'NO'));
  L.push('');
  L.push('CONTEXTO DE AUDIO');
  L.push('  frecuencia          : ' + ctx.sampleRate + ' Hz');
  L.push('  estado              : ' + ctx.state);
  L.push('  elección de salida  : ' + (ENV.canSink ? 'soportada (setSinkId)' : 'NO soportada por este navegador'));
  L.push('  salida seleccionada : ' + (('sinkId' in ctx) ? (ctx.sinkId || '(predeterminada del sistema)') : 'no se puede consultar'));
  L.push('  guardada en ajustes : ' + (AUD.outputId || '(ninguna: se usa la del sistema)'));
  if (SINK_FALLO) L.push('  *** la salida guardada NO se pudo usar: ' + SINK_FALLO);
  L.push('');
  L.push('CÓMO SE CREÓ EL CONTEXTO');
  (SINK_TRAZA.length ? SINK_TRAZA : ['(sin traza)']).forEach(x => L.push('  ' + x));
  L.push('  nota: maxChannelCount se fija al NACER el contexto. Por eso DAWning lo');
  L.push('        crea ya apuntando a la interfaz elegida, en vez de cambiarla después.');
  L.push('');
  L.push('CANALES');
  L.push('  destination.maxChannelCount : ' + ctx.destination.maxChannelCount);
  L.push('  destination.channelCount    : ' + ctx.destination.channelCount);
  L.push('  canales abiertos por DAWning: ' + E.nOut + '  (' + E.nPares + ' par' + (E.nPares > 1 ? 'es' : '') + ')');
  if (E.motivoSalidas) L.push('  *** no se pudo pasar de estéreo: ' + E.motivoSalidas);
  pinta();

  if (ENV.canDevices) {
    let dv = [];
    try { dv = await navigator.mediaDevices.enumerateDevices(); } catch (e) { globalThis.calla?.(e) }
    const outs = dv.filter(d => d.kind === 'audiooutput');
    const anon = outs.length > 0 && !outs.some(d => d.deviceId);
    L.push('');
    L.push('DISPOSITIVOS DE SALIDA: ' + outs.length);
    if (anon) L.push('  (enumeración anonimizada: sin permiso persistente no hay nombres ni identificadores)');
    outs.forEach((d, i) => L.push('  [' + i + '] ' + (d.label || '(sin nombre)')
      + '  id=' + (String(d.deviceId).slice(0, 12) || '(vacío)')
      + (d.deviceId && ctx.sinkId && d.deviceId === ctx.sinkId ? '   ← EN USO' : '')
      // sin el guardián del id vacío, un dispositivo anónimo salía marcado como
      // «GUARDADA» sólo porque '' === '': dos cosas ausentes no son la misma
      + (d.deviceId && d.deviceId === AUD.outputId ? '   ← GUARDADA' : '')));
  }

  L.push('');
  L.push('VEREDICTO');
  if (ORIGEN_LIMITADO && E.nOut > 2) {
    /* No confundir las dos cosas: que no se pueda ELEGIR interfaz no impide
       tener salidas independientes. maxChannelCount no necesita permiso ni
       identificador —sale del dispositivo sobre el que nace el contexto—, así
       que si tu interfaz es la predeterminada del sistema sus salidas salen
       desde file:// sin más. Comprobado: 16 canales en 8 pares sin permiso y
       sin identificadores visibles. */
    L.push('Las salidas independientes FUNCIONAN: ' + E.nOut + ' canales en ' + E.nPares + ' pares.');
    L.push('DAWning está en la salida predeterminada del sistema y resulta ser la buena.');
    L.push('Lo único que este origen bloquea es CAMBIAR de interfaz desde aquí, y la');
    L.push('grabación por una entrada. Para eso sí haría falta servirlo desde localhost.');
  } else if (ORIGEN_LIMITADO) {
    L.push('DAWning está en la salida PREDETERMINADA DEL SISTEMA por obligación: este');
    L.push('origen no da identificadores de dispositivo, así que no hay nada que elegir.');
    L.push('Y esa salida predeterminada sólo ofrece ' + ctx.destination.maxChannelCount + ' canal(es).');
    L.push('');
    L.push('Dos caminos, y el primero es mucho más corto:');
    L.push('');
    L.push('1) PON TU INTERFAZ COMO SALIDA PREDETERMINADA DEL SISTEMA y recarga.');
    L.push('   En macOS: ⌥ clic en el icono de volumen de la barra de menús, y elígela.');
    L.push('   El contexto nacerá sobre ella y sus salidas aparecerán solas: no hace');
    L.push('   falta permiso, ni identificadores, ni servidor. Es como funcionaba antes.');
    L.push('');
    if (ENV.file) {
      L.push('2) Si además quieres ELEGIRLA desde DAWning sin tocar el sistema, o grabar');
      L.push('   por una entrada, sirve el archivo desde localhost:');
      L.push('       python3 -m http.server 8080');
      L.push('   y abre  http://localhost:8080/dawning.html');
    } else {
      L.push('2) O concede el permiso de micrófono, que es lo que revela los nombres e');
      L.push('   identificadores de todas las interfaces, también las de salida.');
    }
  // el fallo de la salida elegida se avisa aunque los canales hayan salido
  // bien: significa que estás sonando por un dispositivo que no es el que
  // pediste, y eso hay que decirlo antes que nada
  } else if (SINK_FALLO && E.nOut > 2) {
    L.push('OJO: hay ' + E.nOut + ' salidas, pero NO son las de la interfaz que elegiste:');
    L.push('ésa no está disponible (' + SINK_FALLO + ') y se está usando la');
    L.push('predeterminada del sistema. Vuelve a enchufarla o elige otra en');
    L.push('Audio ▸ Ajustes de audio…, en el campo Salida.');
  } else if (E.nOut > 2) {
    L.push('Todo correcto: ' + E.nOut + ' salidas discretas en ' + E.nPares + ' pares.');
  } else if (SINK_FALLO) {
    L.push('La interfaz elegida en Ajustes de audio no está disponible ahora mismo,');
    L.push('así que el contexto ha caído en la salida predeterminada del sistema.');
    L.push('Vuelve a enchufarla, o elige otra en Audio ▸ Ajustes de audio…,');
    L.push('en el campo Salida.');
  } else if (E.motivoSalidas && /Error/.test(E.motivoSalidas)) {
    L.push('El dispositivo declara ' + E.maxCanales + ' canales pero el navegador rechazó abrirlos:');
    L.push('  ' + E.motivoSalidas);
  } else if (!AUD.outputId) {
    L.push('DAWning está usando la salida PREDETERMINADA DEL SISTEMA, que ahora mismo');
    L.push('sólo ofrece ' + ctx.destination.maxChannelCount + ' canal(es). Es lo más común cuando «de pronto»');
    L.push('desaparecen las salidas independientes: basta con que una videollamada o');
    L.push('un monitor HDMI se hayan quedado como salida por defecto del sistema.');
    L.push('Elige tu interfaz POR SU NOMBRE en Audio ▸ Ajustes de audio…, en el');
    L.push('campo Salida (el botón de abajo lleva ahí). El contexto se vuelve a');
    L.push('crear apuntando a ella, que es lo único que hace que maxChannelCount');
    L.push('pase a ser el suyo. La elección se recuerda.');
  } else {
    L.push('La salida elegida está en uso pero sólo declara '
      + ctx.destination.maxChannelCount + ' canal(es).');
  }
  pinta();
}

/* ---------- diagnóstico de la cadena de salida ----------
   Inyecta un tono en tres puntos distintos y mide qué llega al máster.
   Sirve para saber si el problema es el sistema, la cadena o la pista. */
async function audioDiag() {
  const m = modal('Diagnóstico de audio', '<div class="iomsg" id="dgOut">Ejecutando…</div>',
    [['Cerrar', closeModal, true]]);
  const out = $('#dgOut');
  const rows = [];
  const add = (k, v, warn) => rows.push(`<div class="frow"><label>${k}</label><b style="color:${warn ? 'var(--red)' : 'var(--ink)'}">${v}</b></div>`);
  const show = () => out.innerHTML = rows.join('');

  add('Estado del contexto', ctx.state, ctx.state !== 'running');
  add('Frecuencia de muestreo', ctx.sampleRate + ' Hz');
  add('Latencia de salida', ((ctx.outputLatency || ctx.baseLatency || 0) * 1000).toFixed(1) + ' ms');
  add('Salida seleccionada', ('sinkId' in ctx) ? (ctx.sinkId || 'predeterminada del sistema') : 'no soportado');
  add('Volumen del máster', P.master.vol.toFixed(1) + ' dB', P.master.vol < -40);
  add('Profundidad de bits', AUD.bits + ' bits');
  const solos = P.tracks.filter(t => t.solo).map(t => t.name);
  if (solos.length) add('SOLO activo en', solos.join(', '), true);
  const mutes = P.tracks.filter(t => t.mute).map(t => t.name);
  if (mutes.length) add('Silenciadas', mutes.join(', '), true);
  show();

  if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { globalThis.calla?.(e) } }

  /* mide el pico en el analizador del máster mientras suena un tono */
  const probe = (dest, ms) => new Promise(res => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 440; g.gain.value = 0.15;
    o.connect(g).connect(dest); o.start();
    const buf = new Float32Array(E.masterAn ? E.masterAn.fftSize : 512);
    let pk = 0;
    const t0 = performance.now();
    const tick2 = () => {
      if (E.masterAn) {
        E.masterAn.getFloatTimeDomainData(buf);
        for (let i = 0; i < buf.length; i++) pk = Math.max(pk, Math.abs(buf[i]));
      }
      if (performance.now() - t0 < ms) requestAnimationFrame(tick2);
      else { try { o.stop(); o.disconnect(); g.disconnect(); } catch (e) { globalThis.calla?.(e) } res(pk); }
    };
    requestAnimationFrame(tick2);
  });
  const dbTxt = v => v < 1e-5 ? 'SILENCIO' : gainToDb(v).toFixed(1) + ' dBFS';

  add('—', '—');
  out.innerHTML = rows.join('') + '<div class="iomsg">Sonando tono de prueba…</div>';

  const direct = await probe(ctx.destination, 700);
  add('1· Tono directo a la salida', '¿lo has oído? (no medible)');
  const viaMaster = await probe(E.masterIn, 700);
  add('2· Tono por la cadena del máster', dbTxt(viaMaster), viaMaster < 1e-5);
  const tr = P.tracks[0] && E.nodes.get(P.tracks[0].id);
  let viaTrack = -1;
  if (tr) { viaTrack = await probe(tr.in, 700); add('3· Tono por «' + P.tracks[0].name + '»', dbTxt(viaTrack), viaTrack < 1e-5); }
  show();

  let veredicto;
  if (viaMaster < 1e-5) veredicto = 'La señal <b>no atraviesa la cadena del máster</b>. Revisa si hay algún efecto puenteando el sonido o quita los dispositivos del máster.';
  else if (viaTrack >= 0 && viaTrack < 1e-5) veredicto = 'La cadena del máster funciona, pero la pista no llega a él. Revisa silencios, solos y el volumen de la pista.';
  else veredicto = 'La cadena interna funciona: el tono llega al máster con nivel. Si aun así no oyes nada, el problema está <b>fuera de DAWning</b> — salida equivocada en Ajustes de audio, volumen del sistema, o la interfaz enviando a unos altavoces que no son los tuyos. Prueba a poner la salida en «predeterminada del sistema».';
  out.innerHTML = rows.join('') + '<div class="note-box">' + veredicto + '</div>';
}

async function audioSettings() {
  let ins = [], outs = [], labelled = false;
  if (ENV.canDevices) {
    try {
      const dv = await navigator.mediaDevices.enumerateDevices();
      ins = dv.filter(d => d.kind === 'audioinput');
      outs = dv.filter(d => d.kind === 'audiooutput');
      labelled = dv.some(d => d.label);
    } catch (e) { globalThis.calla?.(e) }
  }
  const opt = (arr, cur) => arr.filter(d => d.deviceId)
    .map(d => `<option value="${d.deviceId}"${d.deviceId === cur ? ' selected' : ''}>${d.label || T('Sin nombre') + ' (' + d.deviceId.slice(0, 8) + ')'}</option>`).join('');

  const blocked = !labelled || !ENV.secure;
  /* En un contexto seguro lo que falta es el PERMISO, no servir la página
     desde localhost: ya lo está (5-oct-2026). */
  const devNote = blocked && ENV.secure
    ? `<div class="note-box" style="border-left-color:var(--red)">
         <b>Falta el permiso de micrófono.</b><br>
         Sin él el navegador oculta los nombres y los identificadores de las interfaces, y las listas salen vacías. Pídelo con <b>Pedir permiso de micrófono</b>, abajo; si ya lo denegaste, se vuelve a dar en el candado de la barra de direcciones.
       </div>`
    : blocked
    ? `<div class="note-box" style="border-left-color:var(--red)">
         <b>Los dispositivos no se pueden elegir en este contexto.</b><br>
         Protocolo: <b translate="no">${location.protocol}</b> · contexto seguro: <b>${T(ENV.secure ? 'sí' : 'no')}</b> · elección de salida: <b>${T(ENV.canSink ? 'disponible' : 'no soportada por el navegador')}</b><br><br>
         Chrome no concede permiso de micrófono a páginas abiertas con <b>file://</b>, y sin ese permiso el navegador oculta los nombres y los identificadores de todas las interfaces. Por eso las listas salen vacías y «permiso denegado» aparece al instante, sin llegar a preguntarte.<br><br>
         <b>Solución:</b> sirve el archivo desde localhost. En la carpeta donde lo tengas:<br>
         <span style="font-family:var(--mono);font-size:10.5px;color:var(--amber)">python3 -m http.server 8080</span><br>
         y abre <span style="font-family:var(--mono);font-size:10.5px;color:var(--amber)">http://localhost:8080/dawning.html</span>. localhost cuenta como contexto seguro y todo funciona: micrófono, grabación y selección de interfaz.<br><br>
         La reproducción, la exportación y todo lo demás funcionan igual desde file://.
       </div>`
    : `<div class="note-box">${T('Interfaces detectadas:')} ${ins.length} ${T('de entrada,')} ${outs.length} ${T('de salida.')}</div>`;

  const m = modal('Ajustes de audio', `
    ${window.dawningNativo && window.dawningNativo.abrirMotor ? `<div class="frow"><label>Motor de audio<div class="hint">El nativo es el de DAWning para Mac: abre el aparato directamente y el bloque de proceso es su buffer</div></label>
      <select class="num" id="sMotor" style="width:190px">
        <option value="chrome"${AUD.motor !== 'nativo' ? ' selected' : ''}>${T('Chrome (Web Audio)')}</option>
        <option value="nativo"${AUD.motor === 'nativo' ? ' selected' : ''}>${T('Nativo')}</option>
      </select></div>
    <div class="frow natFila"><label>Dispositivo de entrada<div class="hint">Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira. Si no es el de salida, el motor lo lee aparte y lo alinea con el reloj de la salida</div></label>
      <select class="num" id="sMotorIn" style="width:190px"><option value="${escHtml(AUD.motorEntrada || '')}">${T('Buscando…')}</option></select></div>
    <div class="frow natFila"><label>Dispositivo de salida<div class="hint">Su reloj manda: el buffer y la frecuencia son los suyos</div></label>
      <select class="num" id="sMotorDev" style="width:190px"><option value="${escHtml(AUD.motorAparato || '')}">${T('Buscando…')}</option></select></div>` : ''}
    ${!(window.dawningNativo && window.dawningNativo.abrirMotor) && globalThis.crossOriginIsolated ? `<div class="frow"><label>Motor de audio<div class="hint">En varios hilos, el audio se reparte entre los núcleos del ordenador; suena unos 20 ms más tarde</div></label>
      <select class="num" id="sMotorWeb" style="width:190px">
        <option value="chrome"${AUD.motor !== 'hilos' ? ' selected' : ''}>${T('Chrome (Web Audio)')}</option>
        <option value="hilos"${AUD.motor === 'hilos' ? ' selected' : ''}>${T('Chrome en varios hilos')}</option>
      </select></div>` : ''}
    <div class="frow chromeFila"><label>Dispositivo de entrada<div class="hint">Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira</div></label><select class="num" id="sIn" style="width:190px"${blocked ? ' disabled' : ''}><option value="">${T('Predeterminada del sistema')}</option>${opt(ins, AUD.inputId)}</select></div>
    <div class="frow chromeFila"><label>Dispositivo de salida</label><select class="num" id="sOut" style="width:190px"${blocked || !ENV.canSink ? ' disabled' : ''}><option value="">${T('Predeterminada del sistema')}</option>${opt(outs, AUD.outputId)}</select></div>
    ${window.dawningNativo && window.dawningNativo.abrirMotor ? `<div class="frow natFila"><label>Buffer del aparato<div class="hint">Es también el bloque de proceso · ida y vuelta ahora: <b id="natIda"></b></div></label>
      <select class="num" id="sMotorBuf" style="width:130px">
        ${[16, 32, 64, 128, 256, 512, 1024, 2048, 4096].map(v => `<option value="${v}"${(AUD.motorBuffer || 128) === v ? ' selected' : ''}>${v} ${T('muestras')}</option>`).join('')}
      </select></div>
    <div class="frow natFila"><label>Hilos de proceso<div class="hint">Las pistas se reparten entre los núcleos · ahora: <b id="natHilos"></b></div></label>
      <select class="num" id="sMotorHilos" style="width:130px">
        ${natOpcionesHilos().map(v => `<option value="${v}"${(AUD.motorHilos || 0) === v ? ' selected' : ''}>${v ? v : T('Automático')}</option>`).join('')}
      </select></div>
    <div class="frow natFila"><label>Adelanto de las pistas<div class="hint">Con varios hilos, lo que no tocas se calcula por delante y aguanta buffers más cortos. Las pistas armadas, las que escuchan su entrada y la seleccionada van al momento; en las demás, un mando se oye con este retraso. Con buffers de 256 o menos, el motor no baja de unas 2.000 muestras (43 ms a 48 kHz). De 100 ms en adelante es para mezclar proyectos muy cargados: aguanta mucho más, y los mandos, el Play y la parada responden con ese retraso</div></label>
      <select class="num" id="sMotorAdel" style="width:130px">
        ${[0, 10, 20, 40, 100, 200, 300].map(v => `<option value="${v}"${(AUD.motorAdelanto || 0) === v ? ' selected' : ''}>${v ? v + ' ms' : T('Apagado')}${v === 20 ? ' · ' + T('por omisión') : v >= 100 ? ' · ' + T('Mezclar') : ''}</option>`).join('')}
      </select></div>
    <div class="frow natFila"><label>Plugins nuevos<div class="hint">Cómo se ejecuta un plugin al ponerlo. Cada uno se cambia después en su menú contextual ▸ Ejecutar como</div></label>
      <select class="num" id="sPlEjec" style="width:190px">
        ${PL_EJEC_MODOS.map(([v, n]) => `<option value="${v}"${(AUD.plEjec || 'marca') === v ? ' selected' : ''}>${T(n)}</option>`).join('')}
      </select></div>` : ''}
    <div class="frow"><label>Frecuencia de muestreo<div class="hint">Reinicia el motor de audio</div></label>
      <select class="num" id="sSr" style="width:130px">
        ${[44100, 48000, 88200, 96000, 176400, 192000].map(v => `<option value="${v}"${AUD.sr === v ? ' selected' : ''}>${v} Hz</option>`).join('')}
      </select></div>
    <div class="frow chromeFila"><label>Tamaño de búfer<div class="hint">Se piden unos <b id="latPide"></b> · el sistema da ahora <b id="latReal"></b></div></label>
      <select class="num" id="sBuf" style="width:130px">
        ${[128, 256, 512, 1024, 2048].map(v => `<option value="${v}"${AUD.buffer === v ? ' selected' : ''}>${v} ${T('muestras')}</option>`).join('')}
      </select></div>
    <div class="frow chromeFila"><label>Bloque de proceso<div class="hint">Cuántas muestras calcula cada vez el motor · el navegador da ahora <b id="bloqReal"></b></div></label>
      <select class="num" id="sBloq" style="width:130px">
        ${[32, 64, 128, 256, 512, 1024].map(v => `<option value="${v}"${(AUD.bloque || 128) === v ? ' selected' : ''}>${v} ${T('muestras')}${v === 128 ? ' · ' + T('por omisión') : ''}</option>`).join('')}
      </select></div>
    <div class="chromeFila"><div class="note-box" id="bloqAviso" style="border-left-color:var(--amber)">Con bloques menores de 128 muestras, EQLin añade 128 muestras más de latencia. La compensación la cuenta y todo sigue a tiempo, pero lo que pase por EQLin y lo que suene con él llega 2,7 ms más tarde (a 48 kHz).</div></div>
    <div class="frow"><label>Profundidad de bits<div class="hint">Cuantización con dither TPDF a la salida del máster, antes de su fader. La exportación tiene su propia resolución, y las salidas independientes no pasan por aquí.</div></label>
      <select class="num" id="sBits" style="width:130px">
        ${[16, 24, 32].map(v => `<option value="${v}"${AUD.bits === v ? ' selected' : ''}>${T(v + ' bits' + (v === 32 ? ' (float)' : ''))}</option>`).join('')}
      </select></div>
    <div class="frow"><label>Ajuste fino de grabación<div class="hint">Se SUMA a la compensación automática, que ahora mismo vale <b>${(latenciaGrabacion() * 1000).toFixed(1)} ms</b> (${T('salida')} ${(E.latenciaSalida() * 1000).toFixed(1)} + ${T('dispositivos')} ${(E.latenciaSistema() * 1000).toFixed(1)} + ${T('entrada declarada')}). ${T('Déjalo en 0 salvo que midas un desfase real.')} ${T('Para medirlo, Medir latencia…')}</div></label>
      <input class="num" id="sComp" style="width:80px" value="${AUD.recComp || 0}"><span class="silk">ms</span></div>
    <div class="frow"><label>Cuenta de entrada<div class="hint">Compases de metrónomo antes de empezar a grabar. Durante la cuenta no se graba, así que lo que toques antes de tiempo no se cuela en la toma.</div></label>
      <select class="num" id="sCuenta" style="width:130px">
        ${[0, 1, 2, 4].map(v => `<option value="${v}"${(P.cuenta || 0) === v ? ' selected' : ''}>${T(v === 0 ? 'Sin cuenta' : v === 1 ? '1 compás' : v + ' compases')}</option>`).join('')}
      </select></div>
    ${devNote}
    <div class="note-box">Frecuencia, búfer, bits, entrada, salida y ajuste fino son de este ordenador: abrir un proyecto no los cambia.</div>
    <div class="note-box">El motor calcula el audio en bloques de 128 muestras, salvo que se elija otro en Bloque de proceso. El tamaño de búfer es su <b translate="no">latencyHint</b>: cuánto margen se pide al sistema de audio para entregar el sonido —más margen, más estable y más latencia—. Se pide en tiempo, no en muestras: el número de muestras vale a 48 kHz. Lo que DAWning planifica por adelantado, <b>${Math.round(RELOJ_VENTANA * 1000)} ms</b>, no depende de él.</div>
    <div class="note-box">Ninguno de los tres cambia la interfaz: el navegador le entrega el audio en coma flotante y a la frecuencia del sistema, y remuestrea lo que haga falta. Cambian cómo trabaja DAWning.</div>
  `, [
    ['Diagnóstico de la cadena…', () => { closeModal(); audioDiag(); }],
    ['Diagnóstico de entradas…', () => { closeModal(); inputDiag(); }],
    ['Medir latencia…', () => { closeModal(); latDialogo(); }],
    ['Diagnóstico de salidas…', () => { closeModal(); salidaDiag(); }],
    ['Pedir permiso de micrófono', async () => {
      if (!ENV.canDevices) { toast('Este navegador no expone mediaDevices'); return; }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        st.getTracks().forEach(t => t.stop());
        closeModal(); audioSettings(); toast('Permiso concedido');
      } catch (e) {
        const why = {
          NotAllowedError: ENV.file
            ? 'Chrome bloquea el micrófono en file://. Sirve el archivo desde localhost (ver nota del diálogo).'
            : 'Permiso denegado. Revisa el icono de candado en la barra de direcciones.',
          NotFoundError: 'No hay ninguna entrada de audio conectada.',
          NotReadableError: 'La interfaz está ocupada por otra aplicación.',
          SecurityError: 'Contexto no seguro: hace falta https o localhost.'
        }[e.name] || (e.name + ': ' + e.message);
        toast(why, 7000);
      }
    }],
    ['Aplicar', async () => {
      AUD.sr = +$('#sSr').value; AUD.buffer = +$('#sBuf').value; AUD.bits = +$('#sBits').value; AUD.bloque = +$('#sBloq').value || 128;
      if ($('#sMotor')) { AUD.motor = $('#sMotor').value; AUD.motorAparato = $('#sMotorDev').value || ''; AUD.motorEntrada = $('#sMotorIn').value || ''; AUD.motorBuffer = +$('#sMotorBuf').value || 128; AUD.motorHilos = +$('#sMotorHilos').value || 0; AUD.motorAdelanto = +$('#sMotorAdel').value || 0; }
      if ($('#sMotorWeb')) AUD.motor = $('#sMotorWeb').value;
      AUD.inputId = $('#sIn').value; AUD.outputId = $('#sOut').value;
      if ($('#sPlEjec')) AUD.plEjec = $('#sPlEjec').value === 'propio' ? 'propio' : 'marca';
      // puede ser negativo: a veces hay que atrasar, no adelantar
      AUD.recComp = clamp(parseFloat($('#sComp').value) || 0, -200, 500);
      P.cuenta = clamp(parseInt($('#sCuenta').value) || 0, 0, 8);
      guardarAudio();               // que sobreviva a recargar la página
      closeModal();
      try {
        await initAudio();
        const rq = (ctx && ctx.renderQuantumSize) || 128;
        toast(`${T('Motor reiniciado')}${ctx && ctx.__nativo ? ' · ' + (ctx.motorInfo.web ? '' : T('nativo') + ' · ') + ctx.motorInfo.aparato : ''} · ${AUD.sr} Hz · ${AUD.buffer} ${T('muestras')} · ${AUD.bits} bits` + (rq !== 128 ? ` · ${T('bloque')} ${rq}` : '')
          + (E.nOut > 2 ? ` · ${E.nOut} ${T('salidas')}` : ''));
      } catch (e) { bootError(e); }
    }, true]
  ]);
  /* Lo que se PIDE —el `latencyHint`, en segundos— sigue al desplegable; lo
     que el sistema DA es la latencia de salida del motor que suena ahora,
     y cambia al aplicar. Era búfer ÷ frecuencia, una cuenta que no es
     ninguna de las dos. */
  const lat = () => {
    $('#latPide').textContent = ((LAT[+$('#sBuf').value] || 0.011) * 1000).toFixed(1) + ' ms';
    $('#latReal').textContent = (E.latenciaSalida() * 1000).toFixed(1) + ' ms';
    $('#bloqReal').textContent = ((ctx && ctx.renderQuantumSize) || 128) + ' ' + T('muestras');
    $('#bloqAviso').style.display = +$('#sBloq').value < 128 ? '' : 'none';
  };
  m.querySelector('#sBuf').onchange = lat; m.querySelector('#sSr').onchange = lat; m.querySelector('#sBloq').onchange = lat; lat();
  /* El motor nativo (DAWning para Mac): sus filas sólo con él elegido, y la
     lista de aparatos de Core Audio, que llega del motor. */
  const sm = m.querySelector('#sMotor');
  if (sm) {
    /* Con el motor nativo, el buffer del aparato es el bloque: las filas de
       Chrome (búfer pedido y bloque de proceso) no hacen nada y se esconden. */
    const ver = () => {
      m.querySelectorAll('.natFila').forEach(f => f.style.display = sm.value === 'nativo' ? '' : 'none');
      m.querySelectorAll('.chromeFila').forEach(f => f.style.display = sm.value === 'nativo' ? 'none' : '');
    };
    sm.onchange = ver; ver();
    const spe = m.querySelector('#sPlEjec');
    if (spe) spe.onchange = () => { AUD.plEjec = spe.value === 'propio' ? 'propio' : 'marca'; guardarAudio(); };
    const nh = m.querySelector('#natHilos');
    const ponHilos = () => { if (nh) nh.textContent = (ctx && ctx.__nativo && ctx.motorInfo.hilos ? String(ctx.motorInfo.hilos) : '—') + (NAT_NUCLEOS ? ' · ' + NAT_NUCLEOS + ' ' + T('núcleos de rendimiento') : ''); };
    ponHilos();
    const shT = m.querySelector('#sMotorHilos');
    if (shT) shT.addEventListener('change', () => { shT.dataset.tocado = '1'; });
    const ida = m.querySelector('#natIda');
    if (ida) ida.textContent = ctx && ctx.__nativo ? ctx.motorInfo.idaVueltaMs.toFixed(2) + ' ms · ' + ctx.motorInfo.aparato + ' · ' + ctx.motorInfo.sr + ' Hz' : '—';
    natAparatos().then(l => {
      /* Ya se saben los núcleos de rendimiento: la lista de hilos, de 1 a
         ellos (lo elegido, o lo guardado si no se ha tocado, se queda si cabe; si no, Automático). */
      const sh = m.querySelector('#sMotorHilos');
      if (sh && NAT_NUCLEOS) { const v = sh.dataset.tocado ? (+sh.value || 0) : (AUD.motorHilos || 0); sh.innerHTML = natOpcionesHilos().map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${x ? x : T('Automático')}</option>`).join(''); }
      ponHilos();
      /* Dispositivo de entrada: cualquier aparato con entradas, sea o no el de
         salida (como en Live). Uno guardado que no está conectado se queda en
         la lista, para que Aplicar no lo borre sin que se vea. */
      const sIn = m.querySelector('#sMotorIn');
      if (sIn) {
        const ent = l.filter(a => a.entradas > 0), falta = AUD.motorEntrada && !ent.some(a => a.uid === AUD.motorEntrada);
        sIn.innerHTML = `<option value="">${T('Entrada del sistema')}</option>` + ent.map(a =>
          `<option value="${escHtml(a.uid)}"${a.uid === AUD.motorEntrada ? ' selected' : ''}>${escHtml(a.nombre)} · ${a.entradas}/${a.salidas}</option>`).join('')
          + (falta ? `<option value="${escHtml(AUD.motorEntrada)}" selected>${T('(no conectado)')}</option>` : '');
      }
      const sel = m.querySelector('#sMotorDev'); if (!sel) return;
      const sal = l.filter(a => a.salidas > 0);
      if (!sal.length) { sel.innerHTML = `<option value="">${T('Salida del sistema')}</option>`; return; }
      sel.innerHTML = `<option value="">${T('Salida del sistema')}</option>` + sal.map(a =>
        `<option value="${escHtml(a.uid)}"${a.uid === AUD.motorAparato ? ' selected' : ''}>${escHtml(a.nombre)} · ${a.entradas}/${a.salidas}${a.frecuencias && a.frecuencias.length ? ' · ' + a.frecuencias.map(f => f / 1000).join('/') + ' kHz' : ''}</option>`).join('');
      /* (20-dic-2026, Labsubs: «añádelo» el búfer de 4096) EL BÚFER, HASTA
         DONDE LLEGA EL APARATO: cada uno dice su máximo (Core Audio, ASIO,
         JACK; el de Zoom, 768); lo que pasa de ahí no se puede elegir. Con
         «Salida del sistema», el del aparato por omisión. Si lo elegido no
         cabe, el más grande que sí. */
      const sb = m.querySelector('#sMotorBuf');
      if (sb && !sel._tope) {
        sel._tope = () => {
          const a = sal.find(x => x.uid === sel.value) || sal.find(x => x.defecto) || null;
          const mx = a && a.bufferMax > 0 ? a.bufferMax : 4096;
          let mejor = null;
          for (const o of sb.options) {
            const v = +o.value, no = v > mx, t = v + ' ' + T('muestras') + (no ? ' · ' + T('este aparato no llega') : '');
            o.disabled = no; if (o.textContent !== t) o.textContent = t; if (!no) mejor = o;
          }
          if (+sb.value > mx && mejor) sb.value = mejor.value;
        };
        sel.addEventListener('change', sel._tope);
      }
      if (sel._tope) sel._tope();
    });
  }
}

function filesModal() {
  const nb = usedBuffers().length;
  const m = modal('Archivo', `
    <div class="frow"><label>Nombre del proyecto</label><input class="num" id="pn" style="width:220px" value="${String(P.name || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></div>
    <div class="frow"><label>Calidad de las muestras recopiladas<div class="hint" id="szh"></div></label>
      <select class="num" id="pq" style="width:180px">
        <option value="orig">${T('Archivos originales')}</option>
        <option value="32">${T('WAV 32 bits (float)')}</option>
        <option value="24">${T('WAV 24 bits')}</option>
        <option value="16">${T('WAV 16 bits')}</option>
      </select></div>
    <div class="note-box"><b>Carpeta de proyecto</b> — crea «Nombre Project» con <b translate="no">proyecto.dawning</b> y una subcarpeta <b translate="no">Samples</b>. Es lo que hace Live: los audios quedan como archivos sueltos que puedes abrir con cualquier programa.<br><br>
    <b>Paquete .dawnpack</b> — todo en un solo archivo, cómodo para mover o guardar copias. Es un ZIP normal: renómbralo a .zip y podrás sacar el audio de dentro.<br><br>
    <b>.dawning suelto</b> — solo el proyecto, sin audio. Ligero, pero depende de que no muevas los archivos originales.</div>
    <div class="note-box">Este proyecto usa <b>${nb}</b> audio(s). «Archivos originales» copia el archivo tal cual lo cargaste (conserva el MP3 o el AIFF); las otras opciones reconvierten a WAV desde el audio ya decodificado. Las grabaciones y los clips invertidos se guardan siempre como WAV, porque no tienen original.</div>
  `, [
    ['Abrir carpeta de proyecto…', () => { closeModal(); openProjectFolder(); }],
    ['Abrir paquete…', () => { closeModal(); openPack(); }],
    ['Abrir .dawning…', () => { closeModal(); openProject(); }],
    ['Guardar paquete…', () => { P.name = $('#pn').value || 'Sin título'; const q = $('#pq').value; closeModal(); savePack(q); }],
    ['Guardar carpeta de proyecto…', () => { P.name = $('#pn').value || 'Sin título'; const q = $('#pq').value; closeModal(); saveAsFolder(q); }, true]
  ]);
  // el desplegable arranca en la calidad que este proyecto tiene guardada, y
  // cambiarla la deja elegida aunque se cierre el diálogo sin guardar
  const pq = m.querySelector('#pq');
  pq.value = P.calidad || '24';
  const upd = () => { P.calidad = pq.value; $('#szh').textContent = T('Audio a guardar:') + ' ' + fmtSize(estimateSize(pq.value)); };
  pq.onchange = upd; upd();
}

