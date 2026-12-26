/* ============================================================================
   NAVEGADOR NO COMPATIBLE (21-dic-2026)
   Lo pidió Lord Labsubs: avisar cuando DAWning se abre donde no va, o donde va
   a medias. En septiembre quitó los avisos de arranque, así que éste sale sólo
   cuando hace falta: en Chrome, Edge y los demás Chromium, y en las apps, nunca.
   · NO ARRANCA (`tipo` 'viejo', 'inseguro' o 'motor'): un cuadro en el centro.
     'viejo', el programa no ha llegado al final (un navegador que no entiende
     el código corta el <script> entero); 'inseguro', servido por http desde
     otro ordenador, donde ni Chrome da AudioWorklet; 'motor', no lo tiene.
   · VA A MEDIAS ('medias'; 'movil' en un teléfono o una tableta de Apple): una
     tarjeta pequeña abajo a la derecha, con lo que falta EN ESE navegador
     —mirado, no supuesto—. «Entendido» o «Saber más» la apagan para siempre
     (localStorage 'dawning.navegador'); sin tocarla, vuelve la próxima vez.
   Medido el 21-dic-2026 con Firefox 162 y WebKitGTK 2.52: los dos arrancan, y
   los 104 instrumentos y efectos suenan como en Chrome (Vamp, en Firefox,
   3 dB más flojo).
   POR QUÉ VA EN SU PROPIO <script>, al final y en JavaScript de 2009: si el
   programa no se entiende, su bloque no corre, y lo que estuviera dentro
   tampoco. Aquí nada de `const`, flechas ni plantillas (lo vigila
   `probar_navegador.mjs`), y los textos van aquí, en los tres idiomas, porque
   el diccionario puede no existir. No saca ningún nombre.
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body || !document.body.appendChild) return;
  var CLAVE = 'dawning.navegador', ua = navigator.userAgent || '';
  if (window.dawningNativo) return;

  function guardado(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var TX = {
    es: {
      viejo: ['DAWning no ha podido arrancar', 'Este navegador no entiende el programa: seguramente es antiguo. DAWning necesita Chrome o Edge al día, en un ordenador.'],
      motor: ['Aquí DAWning no puede sonar', 'Este navegador no tiene lo que usa el motor de audio (AudioWorklet). DAWning necesita Chrome o Edge al día, en un ordenador.'],
      inseguro: ['Desde esta dirección DAWning no puede sonar', 'El navegador sólo deja funcionar el motor de audio en una dirección segura, y ésta es http. Abre dawning.html desde este mismo ordenador, con doble clic o por localhost, o sírvelo por https.'],
      medias: ['DAWning está hecho para Chrome y Edge', 'En este navegador se abre y suena, pero:'],
      movil: ['DAWning está hecho para un ordenador', 'Con Chrome o Edge va entero. En este aparato:'],
      memoria: 'gasta más memoria, y un proyecto grande puede sonar a tirones;',
      midi: 'no hay teclados ni controladores MIDI;',
      midiTalVez: 'los teclados y controladores MIDI pueden no funcionar;',
      carpeta: 'no guarda en una carpeta: el proyecto se descarga cada vez;',
      salida: 'el sonido va siempre a la salida del sistema.',
      mas: 'Saber más', bien: 'Entendido', chrome: 'Descargar Chrome', app: 'DAWning como aplicación', cerrar: 'Cerrar'
    },
    en: {
      viejo: ['DAWning could not start', 'This browser does not understand the program: it is probably an old one. DAWning needs an up-to-date Chrome or Edge, on a computer.'],
      motor: ['DAWning cannot play here', 'This browser lacks what the audio engine uses (AudioWorklet). DAWning needs an up-to-date Chrome or Edge, on a computer.'],
      inseguro: ['DAWning cannot play from this address', 'The browser only lets the audio engine run on a secure address, and this one is http. Open dawning.html on this same computer, with a double click or through localhost, or serve it over https.'],
      medias: ['DAWning is made for Chrome and Edge', 'In this browser it opens and plays, but:'],
      movil: ['DAWning is made for a computer', 'With Chrome or Edge you get all of it. On this device:'],
      memoria: 'it uses more memory, and a large project may stutter;',
      midi: 'there are no MIDI keyboards or controllers;',
      midiTalVez: 'MIDI keyboards and controllers may not work;',
      carpeta: 'it cannot save to a folder: the project is downloaded each time;',
      salida: 'sound always goes to the system output.',
      mas: 'Learn more', bien: 'Got it', chrome: 'Download Chrome', app: 'DAWning as an application', cerrar: 'Close'
    },
    ca: {
      viejo: ['DAWning no ha pogut arrencar', 'Aquest navegador no entén el programa: segurament és antic. DAWning necessita Chrome o Edge al dia, en un ordinador.'],
      motor: ['Aquí DAWning no pot sonar', 'Aquest navegador no té el que fa servir el motor d’àudio (AudioWorklet). DAWning necessita Chrome o Edge al dia, en un ordinador.'],
      inseguro: ['Des d’aquesta adreça DAWning no pot sonar', 'El navegador només deixa funcionar el motor d’àudio en una adreça segura, i aquesta és http. Obre dawning.html des d’aquest mateix ordinador, amb doble clic o per localhost, o serveix-lo per https.'],
      medias: ['DAWning està fet per a Chrome i Edge', 'En aquest navegador s’obre i sona, però:'],
      movil: ['DAWning està fet per a un ordinador', 'Amb Chrome o Edge va sencer. En aquest aparell:'],
      memoria: 'gasta més memòria, i un projecte gran pot sonar a estrebades;',
      midi: 'no hi ha teclats ni controladors MIDI;',
      midiTalVez: 'els teclats i controladors MIDI poden no funcionar;',
      carpeta: 'no desa en una carpeta: el projecte es descarrega cada vegada;',
      salida: 'el so va sempre a la sortida del sistema.',
      mas: 'Saber-ne més', bien: 'Entesos', chrome: 'Descarregar Chrome', app: 'DAWning com a aplicació', cerrar: 'Tancar'
    }
  };
  /* El mismo criterio que `idiomaGuardado`, que puede no existir. */
  function idioma() {
    var v = guardado('dawning.idioma');
    if (v && TX.hasOwnProperty(v)) return v;
    v = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^en\b/i.test(v) ? 'en' : /^ca\b/i.test(v) ? 'ca' : 'es';
  }

  function nodo(tag, css, txt, padre) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (txt) n.appendChild(document.createTextNode(txt));
    if (padre) padre.appendChild(n);
    return n;
  }
  function quitar() { var n = document.getElementById('navaviso'); if (n) n.parentNode.removeChild(n); }

  function caja(tipo, css) {
    quitar();
    var L = idioma(), c = nodo('div', css);
    c.id = 'navaviso'; c.lang = L;
    c.setAttribute('translate', 'no'); c.setAttribute('data-tipo', tipo);
    c.setAttribute('role', 'status');
    nodo('b', 'display:block;margin:0 0 4px', TX[L][tipo][0], c);
    nodo('div', '', TX[L][tipo][1], c);
    return c;
  }
  function pie(c) { return nodo('div', 'margin-top:10px;text-align:right', '', c); }
  function boton(p, txt, fn, on) {
    var b = nodo('button', 'margin-left:6px', txt, p);
    b.className = 'pill' + (on ? ' on' : ''); b.onclick = fn;
    return b;
  }

  /* NO ARRANCA. Los colores, fijos: los del tema pueden no haber llegado. */
  function noArranca(tipo) {
    var t = TX[idioma()], c = caja(tipo, 'position:fixed;left:50%;top:22%;width:420px;max-width:80%;margin-left:-230px;padding:20px;'
      + 'background:#1B1E22;color:#E8EAED;border:1px solid #E86A33;border-radius:8px;font:14px/1.5 sans-serif;z-index:300');
    var p = pie(c), a, i, l = tipo === 'inseguro' ? [] : [[t.chrome, 'https://www.google.com/chrome/']];
    l.push([t.app, 'https://github.com/Labsubs/DAWning/releases']);
    p.style.textAlign = 'left';
    for (i = 0; i < l.length; i++) {
      a = nodo('a', 'color:#F08A5B;margin-right:16px', l[i][0], p);
      a.href = l[i][1]; a.target = '_blank'; a.rel = 'noopener noreferrer';
    }
    a = nodo('button', 'float:right;font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline', t.cerrar, p);
    a.onclick = quitar;
    document.body.appendChild(c);
  }

  var movil = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  function faltas() {
    var l = [], ff = /Firefox\//.test(ua), AC = window.AudioContext;
    if (!ff) l.push('memoria');
    if (!navigator.requestMIDIAccess) l.push('midi'); else if (ff) l.push('midiTalVez');
    if (!window.showDirectoryPicker) l.push('carpeta');
    if (!(AC && 'setSinkId' in AC.prototype)) l.push('salida');
    return l;
  }
  function aMedias() {
    /* No se tapa otro diálogo: se espera a que se cierre. */
    var v = document.getElementById('veil');
    if (v && /\bon\b/.test(v.className)) { setTimeout(aMedias, 3000); return; }
    var t = TX[idioma()], l = faltas(), i;
    var c = caja(movil ? 'movil' : 'medias', 'position:fixed;right:14px;bottom:14px;width:300px;max-width:86vw;padding:12px 14px;'
      + 'background:var(--n0);color:var(--ink-med);border:1px solid var(--line);border-left:2px solid var(--amber);border-radius:6px;'
      + 'box-shadow:0 10px 30px var(--sombra-2);font-size:11.5px;line-height:1.5;z-index:90');
    c.firstChild.style.color = 'var(--n9)';
    var u = nodo('ul', 'margin:4px 0 0;padding-left:16px', '', c);
    for (i = 0; i < l.length; i++) nodo('li', '', i === l.length - 1 ? t[l[i]].replace(/;$/, '.') : t[l[i]], u);
    function visto() { try { localStorage.setItem(CLAVE, 'visto'); } catch (e) { if (window.calla) window.calla(e); } quitar(); }
    var p = pie(c);
    boton(p, t.mas, function () { visto(); window.guiaAbrir('navegadores'); });
    boton(p, t.bien, visto, true);
    document.body.appendChild(c);
  }

  /* `ACERCA` es lo último que define el programa: si falta, no llegó al final.
     Y se mira `AudioWorklet`: por http, Chrome lo quita pero deja `AudioWorkletNode`. */
  if (!window.ACERCA) noArranca('viejo');
  else if (!window.AudioWorklet) noArranca(window.isSecureContext === false ? 'inseguro' : 'motor');
  else if (!/Chrome\/|Chromium\//.test(ua) && guardado(CLAVE) !== 'visto') setTimeout(aMedias, 2500);
})();
