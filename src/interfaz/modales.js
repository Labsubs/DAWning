/* ============================ MODALES ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { traducirDialogo, pedirTexto, closeModal, atajoDe, guiaAtajosHTML });
Object.defineProperties(globalThis, { modal: { get: () => modal, set: v => { modal = v; }, enumerable: true, configurable: true }, ATAJOS: { get: () => ATAJOS, enumerable: true, configurable: true }, ATAJOS_MANUALES: { get: () => ATAJOS_MANUALES, enumerable: true, configurable: true } });
/* LO QUE PINTA `modal()` PASA POR EL DICCIONARIO. Los diálogos se escriben
   como marcado en castellano y nada lo traducía: Exportar mezcla, Ajustes de
   audio y Archivo salían enteros en castellano con la interfaz en inglés —
   títulos, rótulos, notas y botones—. Se recorre lo pintado como hace
   `pintarMarcado()` con la página: cada nodo de texto, por `T()`, sin los
   blancos de los bordes —que son de la plantilla, no del texto—, y los
   atributos que el usuario lee. Lo que tiene valores dentro se compone por piezas donde se escribe.
   Se salta lo que NO es de la casa: los `<option>` —nombres de interfaz que
   da el sistema; las opciones de la casa ya llegan por `T()`—, los campos y
   todo lo marcado `translate="no"`, que es donde van los nombres de pista.
   Un texto ya traducido que vuelve a pasar no casa con ninguna clave y se
   queda igual. */
const MODAL_SIN_TRADUCIR = 'option,textarea,input,select,[translate="no"]';
function traducirDialogo(raiz) {
  if (IDIOMA === 'es') return;
  const it = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    const v = n.nodeValue;
    if (!v || !v.trim()) continue;
    if (n.parentElement && n.parentElement.closest(MODAL_SIN_TRADUCIR)) continue;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(v);
    const es = m[2], en = T(es);
    if (en !== es) n.nodeValue = m[1] + en + m[3];
  }
  raiz.querySelectorAll(IDIOMA_ATR.map(a => '[' + a + ']').join(',')).forEach(e => {
    if (e.closest('[translate="no"]')) return;
    IDIOMA_ATR.forEach(a => { if (e.hasAttribute(a)) e.setAttribute(a, T(e.getAttribute(a))); });
  });
}
/* a dónde vuelve el foco al cerrar el diálogo */
let MODAL_VUELTA = null;
function modal(title, bodyHTML, buttons) {
  const m = $('#modal');
  m.innerHTML = `<h2><span id="modalTit">${title}</span><button class="pill" data-x>Cerrar</button></h2><div class="mb2">${bodyHTML}</div><div class="foot"></div>`;
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'modalTit');
  traducirDialogo(m);
  const f = m.querySelector('.foot');
  // el cuarto elemento, si viene, es el id del botón: hace falta para poder
  // deshabilitarlo o esconderlo mientras dura una operación larga
  (buttons || []).forEach(([label, fn, on, id]) => {
    const b = el('button', 'pill' + (on ? ' on' : ''), label);
    if (id) b.id = id;
    b.onclick = () => fn(m); f.appendChild(b);
  });
  m.querySelector('[data-x]').onclick = closeModal;
  /* El foco entra: al primer control del cuerpo, o al primer botón del pie,
     o a Cerrar. Y se apunta dónde estaba, para devolverlo al cerrar. */
  if (!$('#veil').classList.contains('on')) MODAL_VUELTA = document.activeElement;
  $('#veil').classList.add('on');
  const vis = x => x.offsetParent !== null;
  const primero = [...m.querySelectorAll('.mb2 ' + ENFOCABLE.split(',').join(',.mb2 '))].find(vis)
    || [...m.querySelectorAll('.foot button')].find(vis) || m.querySelector('[data-x]');
  if (primero) try { primero.focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) }
  return m;
}
/* PEDIR UN TEXTO (12-dic-2026). `prompt()` no existe en la app de Mac:
   Electron no lo implementa, no enseña nada y devuelve null, así que todo
   «Renombrar…» que lo usaba no hacía nada. Esto es lo mismo con el diálogo de
   DAWning: una promesa con el texto, o null si se cancela. ⏎ acepta, Esc
   cancela. */
function pedirTexto(titulo, valor) {
  return new Promise(res => {
    let hecho = false, inp = null;
    const fin = v => { if (hecho) return; hecho = true; closeModal(); res(v); };
    const m = modal(escHtml(titulo), '<input class="pedirTexto" type="text" spellcheck="false">',
      [['Cancelar', () => fin(null)], ['Aceptar', () => fin(inp.value), 1]]);
    inp = m.querySelector('input.pedirTexto');
    inp.value = valor == null ? '' : String(valor);
    try { inp.focus(); inp.select(); } catch (e) { globalThis.calla?.(e) }
    inp.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); fin(inp.value); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(null); }
    };
    m.querySelector('[data-x]').onclick = () => fin(null);
    /* Pulsar fuera cierra el diálogo (ver #veil): cuenta como cancelar. */
    const vigilar = () => { if (hecho) return; if (!$('#veil').classList.contains('on')) fin(null); else setTimeout(vigilar, 250); };
    setTimeout(vigilar, 250);
  });
}
function closeModal() {
  $('#veil').classList.remove('on');
  const v = MODAL_VUELTA; MODAL_VUELTA = null;
  if (v && v.isConnected && v !== document.body) { try { v.focus({ preventScroll: true }); } catch (e) { globalThis.calla?.(e) } }
  else if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#modal')) document.activeElement.blur();
}
$('#veil').onmousedown = e => { if (e.target.id === 'veil') closeModal(); };


/* ============================ TECLADO ============================
   El teclado era una cadena de cuarenta y un `else if`. Funcionaba, pero tenia
   dos problemas que no se ven leyendo el codigo:

   1. La guia listaba los atajos A MANO. Es la unica parte de la guia que no se
      genera —las tablas de parametros salen de DEVICES/INSTS/MIDIFX— y por eso
      la unica que se quedaba obsoleta en silencio: F1 y F4 no aparecian, y los
      atajos de pista estaban en el grupo equivocado.
   2. En una cadena de `else if`, el ORDEN decide quien gana, y eso no se ve.
      Una rama que capturaba las flechas sin mirar los modificadores dejaba
      muerta, doce lineas mas abajo, la que navega entre marcadores con ⌥←/⌥→.
      Estaba documentada en la guia y no se ejecutaba nunca.

   Ahora hay una tabla. El orden del array ES la precedencia —igual que antes,
   pero a la vista—, y la guia se genera de aqui: un atajo nuevo aparece
   documentado sin tocar la guia, y si se olvida el nombre, guiaHuecos() lo dice.

   Como se declara una tecla:
     code / codes   tecla FISICA. Obligatorio con ⌥: en macOS Alt cambia el
                    caracter —⌥A da «å»— y `key` no llegaria nunca.
     key / keys     el caracter, sin distinguir mayusculas.
     meta shift alt true exige, false prohibe, ausente da igual.
     cuando(e)      guarda extra.
     pd:false       no llama a preventDefault (lo que hacian las ramas de
                    herramienta, el zoom y Home).
     doc:false      atajo deliberadamente no listado en la guia.
     nav:1          el navegador se queda esta combinacion: la guia lo marca.
   ========================================================================== */
/* El bucle a la selección lo disparan DOS atajos —⌥L, que es el que enseña la
   guía, y ⌘L, que se queda atado para quien lo tenga en los dedos aunque Chrome
   se lo coma casi siempre—. Escrito dos veces se desincroniza a la primera. */
function bucleALaSeleccion() {
      const g = selectedClips();
      if (g.length) {
        H.push();
        P.loop.a = Math.min(...g.map(x => x.c.start));
        P.loop.b = Math.max(...g.map(x => x.c.start + x.c.len));
        P.loop.on = true; $('#bLoop').classList.add('on'); renderAll();
        toast('Bucle ajustado a la selección');
      } else toast('Selecciona clips para ajustar el bucle');
}

const ATAJOS = [
  { g:'Vista', n:'Plegar o desplegar el panel de detalle', t:'F4',
    key:'F4', hacer: () => plegarDetalle() },
  { g:'Vista', n:'Plegar o desplegar el navegador', t:'F3',
    key:'F3', hacer: () => plegarNavegador() },
  { g:'Vista', n:'Abrir la guía', t:'F1',
    key:'F1', hacer: () => guiaAbrir(GUIA_ACTUAL || 'primeros-pasos') },
  /* Las teclas F libres, sólo si un marcador tiene esa tecla: sin marcador,
     F5 sigue siendo de quien fuera (recargar, en el navegador). */
  { g:'Transporte y archivo', n:'Ir al marcador que tiene esa tecla', t:'F2 F5 F7 F8 F10 F11 F12',
    keys: MARCA_TECLAS_LIBRES, meta:false, alt:false, shift:false,
    cuando: e => !!marcaDeTecla(e.key), hacer: e => marcaIr(marcaDeTecla(e.key)) },
  { g:'Transporte y archivo', n:'Reproducir / parar', t:'Espacio',
    code:'Space', hacer: () => E.playing ? stop() : play() },
  /* ⇧F9 al lado de F9: las dos grabaciones en la misma tecla. Va DELANTE —gana
     el primero que casa— y F9 prohíbe la mayúscula, para que ⇧F9 nunca grabe
     audio aunque alguien cambie el orden. */
  { g:'Transporte y archivo', n:'Grabar automatización', t:'⇧F9',
    key:'F9', shift:true, hacer: () => arecConmutar() },
  { g:'Transporte y archivo', n:'Grabar', t:'F9',
    key:'F9', shift:false, hacer: () => toggleRec() },
  { g:'Transporte y archivo', n:'Capturar MIDI', t:'⌥C',
    code:'KeyC', alt:true, meta:false, hacer: () => capturarMIDI() },
  { g:'Transporte y archivo', n:'Modo relleno', t:'⌥F',
    code:'KeyF', alt:true, meta:false, hacer: () => rellenoConmutar(null, true) },
  /* ENTRADA POR PASOS: con la herramienta Pasos, las flechas y ⌫ son del cursor. */
  { g:'Editor MIDI', n:'Entrada por pasos: silencio, atrás y borrar el paso', t:'→ ← ⌫',
    keys:['ArrowRight', 'ArrowLeft', 'Backspace'], alt:false, meta:false,
    cuando: () => pasosEn(), hacer: e => pasosTecla(e.key) },

  /* Pistas nuevas: ⌥ y la inicial. Van aqui arriba, antes que las letras
     sueltas de herramienta: en Windows Alt no cambia el caracter y ⌥M se lo
     comeria la herramienta de silencio. */
  { g:'Pistas', n:'Nueva pista de audio', t:'⌥A',
    code:'KeyA', alt:true, meta:false, hacer: () => nuevaPistaAudio() },
  { g:'Pistas', n:'Nueva pista MIDI', t:'⌥M',
    code:'KeyM', alt:true, meta:false, hacer: () => nuevaPistaMidi() },
  { g:'Pistas', n:'Nueva pista de transposición', t:'⌥T',
    code:'KeyT', alt:true, meta:false, hacer: () => nuevaPistaTransposicion() },
  { g:'Pistas', n:'Nueva pista Drum Aux', t:'⌥D',
    code:'KeyD', alt:true, meta:false, hacer: () => nuevaPistaDrumAux() },
  { g:'Pistas', n:'Nuevo grupo', t:'⌥G',
    code:'KeyG', alt:true, meta:false, hacer: () => nuevaPistaGrupo() },
  { g:'Pistas', n:'Nuevo retorno', t:'⌥R',
    code:'KeyR', alt:true, meta:false, hacer: () => nuevaPistaRetorno() },
  { g:'Pistas', n:'Nuevo VCA', t:'⌥V',
    code:'KeyV', alt:true, meta:false, hacer: () => nuevoVcaDesdeSeleccion() },
  /* Exportar y bucle: aquí arriba por lo mismo que las pistas. ⌥E tiene que ir
     ANTES que la E suelta de la herramienta de borrar, o en Windows —donde Alt
     no cambia el carácter— se la comería ella. */
  { g:'Transporte y archivo', n:'Exportar', t:'⌥E',
    code:'KeyE', alt:true, meta:false, shift:false, hacer: () => exportModal() },
  { g:'Transporte y archivo', n:'Enviar a DUSKing', t:'⇧⌥E',
    code:'KeyE', alt:true, meta:false, shift:true, hacer: () => DK.enviar() },
  { g:'Edición', n:'Bucle = selección', t:'⌥L',
    code:'KeyL', alt:true, meta:false, hacer: () => bucleALaSeleccion() },

  { g:'Transporte y archivo', n:'Guardar · ⇧ guardar paquete', t:'⌘S',
    key:'s', meta:true,
    hacer: e => { e.shiftKey ? savePack(null) : guardarDondeEsta(); } },
  { g:'Transporte y archivo', n:'Abrir', t:'⌘O',
    key:'o', meta:true, hacer: () => filesModal() },
  /* ⌥ ausente: ⌘N y ⌥⌘N. En una pestaña el navegador se queda ⌘N y llega el
     de ⌥ (GUARDAR UN PROYECTO NUEVO Y PROYECTO NUEVO). */
  { g:'Transporte y archivo', n:'Proyecto nuevo', t:'⌘N / ⌥⌘N', nav:1,
    code:'KeyN', meta:true, shift:false, cuando: () => !$('#veil').classList.contains('on'), hacer: () => proyectoNuevo() },
  /* La vieja. Chrome se queda ⇧⌘W —cerrar ventana— así que sólo llega en
     ventana de aplicación; se deja atada y fuera de la guía, que ahora enseña
     ⌥E. Mismo trato que ⌘T para las pistas nuevas. */
  { doc:false, key:'w', meta:true, shift:true, hacer: () => exportModal() },

  /* Los de siempre en un DAW, y Chrome se los queda: solo llegan en ventana de
     aplicacion. Se quedan atados para quien los tenga en los dedos, pero la
     guia ensena ⌥A y ⌥M, que llegan en cualquier sitio. */
  { doc:false, code:'KeyT', meta:true, shift:false, hacer: () => nuevaPistaAudio() },
  { doc:false, code:'KeyT', meta:true, shift:true, hacer: () => nuevaPistaMidi() },

  { g:'Vista', n:'Cambiar de tema', t:'⌥⌘A',
    code:'KeyA', meta:true, alt:true,
    hacer: () => { const ks = Object.keys(TEMAS); aplicarTema(ks[(ks.indexOf(TEMA_ACTUAL) + 1) % ks.length]); } },
  { g:'Edición', n:'Historial de deshacer', t:'⌥⌘Z',
    code:'KeyZ', meta:true, alt:true, hacer: () => HIST.conmutar() },
  { g:'Edición', n:'Deshacer / rehacer', t:'⌘Z / ⇧⌘Z',
    key:'z', meta:true, hacer: e => { e.shiftKey ? H.redo() : H.undo(); } },
  { doc:false, key:'y', meta:true, hacer: () => H.redo() },
  /* Con algo elegido en la vista Dispositivos, ⌘G mete lo elegido en una
     Cadena y ⇧⌘G la deshace (banner RACKS · AGRUPAR); si no, los clips. */
  { g:'Edición', n:'Agrupar / desagrupar (clips, o dispositivos en una Cadena)', t:'⌘G / ⇧⌘G',
    key:'g', meta:true, hacer: e => { if (rackAtajoG(e)) return; e.shiftKey ? desagruparClips() : agruparClips(); } },
  { g:'Edición', n:'Carril de tomas del clip seleccionado', t:'T',
    key:'t', meta:false, hacer: () => {
      const s2 = selClip();
      if (s2 && !s2.slot && s2.c.tomas && s2.c.tomas.length) carrilTomasDe(s2.t, s2.c);
      else toast('Ese clip no tiene tomas · se crean grabando con el bucle puesto, o grabando encima');
    } },
  /* CARRIL DE TOMAS: ⌥↑/↓ cambia de toma en lo elegido, como ⌘↑/↓ en Live.
     Delante de las flechas del editor MIDI, que transponen sin mirar ⌥. */
  { g:'Edición', n:'Toma anterior / siguiente en lo elegido', t:'⌥↑ / ⌥↓',
    keys:['ArrowUp', 'ArrowDown'], alt:true, meta:false, cuando: () => !(V.pane === 'pr' && NSEL.size),
    hacer: e => tomaSiguiente(e.key === 'ArrowDown' ? 1 : -1) },
  /* QUITAR TRAMO Y REPETIR TRAMO: delante de ⌘D y de ⌫, que no miran ⇧. */
  { g:'Edición', n:'Repetir tramo', t:'⇧⌘D',
    code:'KeyD', meta:true, shift:true, alt:false,
    cuando: () => !lzDelante() && !(V.pane === 'pr' && NSEL.size) && !!tiempoTramo(), hacer: () => tiempoDuplicar() },
  { g:'Edición', n:'Quitar tramo', t:'⇧⌘⌫',
    keys:['Delete', 'Backspace'], meta:true, shift:true, alt:false,
    cuando: () => !lzDelante() && !(V.pane === 'pr' && NSEL.size) && !!tiempoTramo(), hacer: () => tiempoEliminar() },
  { g:'Edición', n:'Duplicar', t:'⌘D',
    key:'d', meta:true, hacer: () => {
      if (lzDelante() && !(V.pane === 'pr' && NSEL.size) && lzDuplicarSel()) return;
      const s = selClip();
      if (V.pane === 'pr' && NSEL.size && s && s.t.type === 'midi') {
        H.push(); prDuplicar(s.c); renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
      } else if (V.rango && !V.sel.size) rangoDuplicar(); else if (s) editDuplicate();
    } },
  /* La vieja: Chrome se queda ⌘L para la barra de direcciones. Atada y fuera
     de la guía, que ahora enseña ⌥L. */
  { doc:false, key:'l', meta:true, hacer: () => bucleALaSeleccion() },
  { g:'Edición', n:'Bucle del clip', t:'⇧⌘K',
    key:'k', meta:true, shift:true, hacer: () => {
      const s = selClip();
      if (s) { H.push(); s.c.loop = !s.c.loop; if (s.c.loop && !s.c.loopLen) s.c.loopLen = s.c.len; renderAll(); }
    } },
  { g:'Edición', n:'Borrar', t:'⌫',
    keys:['Delete', 'Backspace'], hacer: () => {
      if (devElegidoBorrar()) return;         // el panel elegido en la Cadena
      if (borrarPistasElegidas()) return;     // la cabecera, la tira o la del Lanzador
      if (V.rango && !V.sel.size) { rangoBorrar(true); return; }
      if (V.pane === 'pr' && NSEL.size) {
        const s = selClip();
        if (s) { H.push(); prClipsEditor(s.c).forEach(cl => { cl.notes = (cl.notes || []).filter(n => !NSEL.has(n)); }); NSEL.clear(); renderPR(); renderLanes(); }
      } else editDelete();
    } },
  /* Con el piano roll delante y notas seleccionadas, ⌘X es el ⌘C de las notas
     más el Supr de las notas: van a NOTEBOARD —el portapapeles que lee ⌘V en
     el piano roll— y salen del clip, con UN paso de deshacer. Esta rama
     excluía el rango para las notas pero caía después en editCopy(true), que
     se llevaba el CLIP seleccionado entero. */
  { g:'Edición', n:'Cortar', t:'⌘X', key:'x', meta:true, hacer: () => {
      if (lzDelante() && !(V.pane === 'pr' && NSEL.size) && lzCopiar(true)) return;
      const s = selClip();
      if (V.pane === 'pr' && NSEL.size && s) {
        const base = Math.min(...[...NSEL].map(n => prOx(n) + n.s));
        NOTEBOARD = [...NSEL].map(n => Object.assign({ p: n.p, s: prOx(n) + n.s - base, l: n.l, v: n.v }, n.x ? { x: mpeCopia(n.x) } : {}));
        H.push(); prClipsEditor(s.c).forEach(cl => { cl.notes = (cl.notes || []).filter(n => !NSEL.has(n)); }); NSEL.clear();
        renderPR(); renderLanes(); toast(NOTEBOARD.length + T(' nota(s) cortadas'));
      } else if (V.rango && !V.sel.size && !(V.pane === 'pr' && NSEL.size)) rangoCopiar(true);
      else editCopy(true);
    } },
  { g:'Edición', n:'Copiar', t:'⌘C', key:'c', meta:true, hacer: () => {
      if (lzDelante() && !(V.pane === 'pr' && NSEL.size) && lzCopiar(false)) return;
      if (V.pane === 'pr' && NSEL.size) {
        const base = Math.min(...[...NSEL].map(n => prOx(n) + n.s));
        NOTEBOARD = [...NSEL].map(n => Object.assign({ p: n.p, s: prOx(n) + n.s - base, l: n.l, v: n.v }, n.x ? { x: mpeCopia(n.x) } : {}));
        toast(NOTEBOARD.length + ' ' + T('nota(s) copiadas'));
      } else if (V.rango && !V.sel.size) rangoCopiar(false);
      else editCopy(false);
    } },
  { g:'Edición', n:'Pegar', t:'⌘V', key:'v', meta:true, hacer: () => {
      const s = selClip();
      if (V.pane === 'pr' && NOTEBOARD && s && s.t.type === 'midi') {
        H.push();
        const at = snap(clamp(E.playing ? E.position() - s.c.start : 0, 0, s.c.len));
        NSEL.clear();
        NOTEBOARD.forEach(n => {
          const nn = Object.assign({ p: n.p, s: at + n.s, l: n.l, v: n.v }, n.x ? { x: mpeCopia(n.x) } : {});
          if (nn.s < s.c.len) { s.c.notes.push(nn); NSEL.add(nn); }
        });
        resolverSolapes(s.c, NSEL);      // lo pegado manda sobre lo que había
        renderPR(); renderLanes(); toast(NSEL.size + ' ' + T('nota(s) pegadas'));
      } else if (lzDelante()) lzPegar();
      else if (RANGO_PORTA) rangoPegar();
      else editPaste();
    } },
  { g:'Edición', n:'Seleccionar todo', t:'⌘A', key:'a', meta:true, hacer: () => {
      const s = selClip();
      if (V.pane === 'pr' && s && s.t.type === 'midi') {
        NSEL = new Set(prNotasEditor(s.c)); renderPR(); toast(NSEL.size + ' ' + T('nota(s) seleccionadas'));
      } else if (lzDelante()) lzSeleccionarTodo();
      else editSelectAll();
    } },
  { g:'Edición', n:'Partir en el cabezal', t:'⌘E', key:'e', meta:true, hacer: () => editSplitAtPlayhead() },

  /* ⌥←/⌥→ VA ANTES que las flechas a secas. Al reves —que es como estaba— la
     rama de las flechas las capturaba sin mirar modificadores y esta no se
     ejecutaba nunca, aunque estuviera escrita y documentada. */
  { g:'Vista', n:'Marcador anterior / siguiente', t:'⌥← / ⌥→',
    keys:['ArrowLeft', 'ArrowRight'], alt:true, meta:false, hacer: e => {
      const b = E.playing ? E.position() : (E.startBeat || 0);
      const ms = (P.marcas || []).slice().sort((x, y) => x.b - y.b);
      const m = e.key === 'ArrowRight' ? ms.find(x => x.b > b + 1e-6) : [...ms].reverse().find(x => x.b < b - 1e-6);
      if (m) { E.startBeat = m.b; if (E.playing) play(); else setPlayhead(); renderAll(); toast(m.n); }
    } },
  { g:'Editor MIDI', n:'Desplazar en el tiempo · ⇧ un compás', t:'← →',
    keys:['ArrowLeft', 'ArrowRight'], alt:false, hacer: e => {
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (V.pane === 'pr' && NSEL.size) {
        H.push();
        const sc = selClip();
        const tope = sc && sc.c ? prTope(sc.c) : Infinity;   // sin tope, mantener
        const g = prRejilla() || .25;                        // la flecha sacaba
        const paso = e.shiftKey ? g * 4 : g;                 // las notas del clip
        NSEL.forEach(n => { const x = prEntradaDe(n); n.s = clamp(n.s + dir * paso, 0, x ? prTope(x.c) : tope); });
        renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
      } else editNudge(dir, e.shiftKey);
    } },
  { g:'Editor MIDI', n:'Transponer · ⇧ una octava', t:'↑ ↓',
    keys:['ArrowUp', 'ArrowDown'],
    cuando: () => V.pane === 'pr' && NSEL.size, hacer: e => {
      H.push();
      const dp = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : 1);
      // El teclado ignoraba «Solo escala», al revés que el ratón.
      const enEsc = prEscalaLock() && !e.shiftKey;
      NSEL.forEach(n => { let np = clamp(n.p + dp, 0, 127); n.p = enEsc ? alGrado(np, dp) : np; });
      renderPR(); renderLanes(); if (E.playing) E.repicarMidi();
    } },
  { g:'Vista', n:'Ver u ocultar la automatización · ⇧ sólo el canal', t:'A',
    key:'a', meta:false, hacer: e => {
      // ⇧A actúa sólo sobre el canal seleccionado; A sobre todos, como en Live
      const ch = e.shiftKey && curChannel() ? curChannel().t : null;
      alternarAutomatizacion(ch);
    } },
  { g:'Editor MIDI', n:'Cuantizar', t:'Q',
    key:'q', meta:false, cuando: () => V.pane === 'pr', hacer: () => $('#prQuant').click() },
  { g:'Herramientas del arreglo', n:'Puntero', t:'V',
    key:'v', meta:false, pd:false, hacer: () => setTool('sel') },
  { g:'Editor MIDI', n:'Puntero / lápiz / área / goma / aerosol / pasos', t:'1 2 3 4 5 6',
    keys:['1', '2', '3', '4', '5', '6'], meta:false, pd:false,
    cuando: () => V.pane === 'pr', hacer: e => setPrTool(['sel', 'draw', 'range', 'del', 'spray', 'step'][+e.key - 1]) },
  { g:'Herramientas del arreglo', n:'Selección por área', t:'S',
    key:'s', meta:false, pd:false, hacer: () => setTool('range') },
  { g:'Herramientas del arreglo', n:'Cuchilla', t:'B',
    key:'b', meta:false, pd:false, hacer: () => setTool('cut') },
  { g:'Herramientas del arreglo', n:'Goma', t:'E',
    key:'e', meta:false, pd:false, hacer: () => setTool('del') },
  { g:'Herramientas del arreglo', n:'Silenciar', t:'M',
    key:'m', meta:false, pd:false, hacer: () => setTool('mute') },
  { g:'Edición', n:'Silenciar clip', t:'0',
    key:'0', pd:false, hacer: () => { H.push(); editMute(); } },
  { g:'Vista', n:'Ajustar el zoom', t:'F',
    key:'f', meta:false, pd:false, hacer: () => zoomFit() },
  /* Tab recorre las tres vistas —Arreglo, Lanzador y Mezclador, en ese
     orden— desde siempre, y ese atajo se queda… pero
     era también lo que hacía IMPOSIBLE llegar a ningún control con el teclado:
     el recorrido del tabulador no llegaba a existir. Ahora sólo alterna cuando
     no hay nada enfocado —el caso normal—; en cuanto el foco está en un
     control, Tab hace su trabajo de toda la vida y recorre los mandos. Para
     entrar en la zona de controles desde cero está F6, que es la tecla que
     usan los programas de escritorio para saltar de panel en panel, y Escape
     para salirse y devolverle Tab al cambio de vista. */
  { g:'Vista', n:'Cambiar de vista', t:'Tab',
    key:'Tab', cuando: () => enElCuerpo(),
    hacer: () => { irA(vistaSiguiente()); anunciar(T({ arr: 'Arreglo', ses: 'Lanzador', mix: 'Mezclador' }[V.view])); } },
  { g:'Transporte y archivo', n:'Ir al principio', t:'↖ / fn ←',
    key:'Home', pd:false, hacer: () => { E.startBeat = 0; setPlayhead(); } },
  { g:'Vista', n:'Zoom horizontal · ⇧ vertical', t:'+ / −',
    keys:['+', '='], pd:false, hacer: e => e.shiftKey ? zoomV(1.25) : zoomH(1.25) },
  { doc:false, keys:['-', '_'], pd:false, hacer: e => e.shiftKey ? zoomV(1 / 1.25) : zoomH(1 / 1.25) }
];

/* Gestos que no son una tecla suelta y por tanto no pueden salir de la tabla:
   los de raton con modificador, y los dos que funcionan tambien dentro de un
   campo de texto y por eso viven fuera del despachador. */
const ATAJOS_MANUALES = [
  { g:'Edición', n:'Seleccionar un tramo de pistas', t:'⇧+clic en la cabecera' },
  { g:'Edición', n:'Añadir o quitar una pista de la selección', t:'⌘+clic en la cabecera' },
  /* Mover el FOCO es del mapa global; lo que hacen las teclas una vez que un
     control lo tiene —flechas, ajuste fino, mínimo, máximo, fábrica— vive en
     «Mandos y controles», que es el artículo que habla de un control. Cada
     tecla escrita una vez y en el sitio que le toca. */
  { g:'Edición', n:'Entrar en los controles / zona siguiente', t:'F6' },
  { g:'Edición', n:'Zona anterior', t:'⇧F6' },
  { g:'Edición', n:'Recorrer los controles de la zona', t:'Tab / ⇧Tab' },
  { g:'Edición', n:'Soltar el foco', t:'Esc' }
];

function atajoCasa(a, e, meta) {
  if (a.code && e.code !== a.code) return false;
  if (a.key && String(e.key).toLowerCase() !== a.key.toLowerCase()) return false;
  if (a.keys && a.keys.indexOf(e.key) < 0) return false;
  if (a.meta !== undefined && a.meta !== meta) return false;
  if (a.shift !== undefined && a.shift !== e.shiftKey) return false;
  if (a.alt !== undefined && a.alt !== e.altKey) return false;
  return !a.cuando || !!a.cuando(e);
}
/* El PRIMERO que case, como en la cadena de `else if` que habia aqui. */
function atajoDe(e, meta) {
  for (const a of DUSK ? DK.ATAJOS : ATAJOS) if (atajoCasa(a, e, meta)) return a;
  return null;
}

/* La lista de la guia, generada. Los grupos salen en este orden y no en el de
   aparicion en la tabla, que es orden de precedencia y no dice nada al lector.
   Las teclas se escriben como en un Mac —↖ y no «Inicio», ⌫ y no «Supr»—, y
   la columna pasa por `T()`: «Espacio» es Space en la guía inglesa. */
const ATAJOS_GRUPOS = ['Transporte y archivo', 'Edición', 'Herramientas del arreglo',
                       'Pistas', 'Editor MIDI', 'Vista', 'DUSKing'];
function guiaAtajosHTML() {
  const todos = ATAJOS.concat(DK.ATAJOS).filter(a => a.doc !== false).concat(ATAJOS_MANUALES);
  return ATAJOS_GRUPOS.map(gr => {
    const filas = todos.filter(a => a.g === gr);
    if (!filas.length) return '';
    return '<h3>' + T(gr) + '</h3><div class="gatajos">'
      + filas.map(a => '<div><span>' + T(a.n) + (a.nav ? ' <i title="El navegador se queda esta combinación">°</i>' : '')
          + '</span><kbd>' + T(a.t) + '</kbd></div>').join('')
      + '</div>';
  }).join('');
}

})(); // ── fin de los nombres propios
