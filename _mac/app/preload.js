/* ============================================================================
   DAWning para Mac · lo que la carcasa le da a la página

   `window.dawningNativo`, el hueco que DAWning ya mira (Loop Kreaitor, Separar
   stems, SPSDrums: hoy no hay ninguno de ésos aquí; llegarán con el motor):
     · app: 'mac', version: la de la carcasa.
     · pdGui: la interfaz de Pd de escritorio para editar un PdFX, PdSynth
       o PdDrums (EDITAR), ver pdgui.js.
     · grabaciones: las tomas que el motor escribe en ~/Música/DAWning/
       Grabaciones (fase 6g, el grabador nativo).
     · carpeta: la carpeta de DAWning (6-dic-2026). La página la crea; aquí
       se averigua su ruta para el motor.
     · programa(cual): la ventana de DAWning o la de DUSKing.
     · alAbrirArchivo(fn): fn({ nombre, url }) con cada .dawning o .dawnpack
       —en la ventana de DUSKing, cada .dusking— abierto con doble clic (o
       arrastrado al icono). `url` sirve el archivo
       con fetch. Llamarla es también decir «la página está lista»: los que
       llegaron antes esperaban.

   Y los atajos de edición en los campos de texto: el menú no registra ⌘C, ⌘V,
   ⌘X, ⌘A ni ⌘Z (son de la página, para los clips), y sin menú macOS no los
   hace en un campo. Lo que la página no atiende en un campo editable lo hace
   la carcasa, después de que la página haya tenido su turno.
   ========================================================================== */
'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

let alAbrir = null, alMenu = null;
const cola = [];
ipcRenderer.on('menu', (e, que) => { if (alMenu) try { alMenu(String(que)); } catch (err) { globalThis.calla?.(err) } });
ipcRenderer.on('motor-puerto', (e, x) => window.postMessage({ dawningMotor: 1, aparte: !!(x && x.aparte) }, '*', e.ports));
ipcRenderer.on('motor-caido', (e, x) => window.postMessage({ dawningMotorCaido: 1, c: x && x.c }, '*'));   // (26-dic-2026) el motor se ha muerto solo
ipcRenderer.on('abrir-archivo', (e, x) => { if (alAbrir) alAbrir(x); else cola.push(x); });
const alPdGui = new Set();
ipcRenderer.on('pdgui', (e, x) => { for (const f of alPdGui) try { f(x); } catch (err) { globalThis.calla?.(err) } });

contextBridge.exposeInMainWorld('dawningNativo', {
  app: 'mac',
  version: '2026.12.23',
  /* El sistema, la arquitectura y el paquete (Linux: appimage, deb o
     carpeta), para que Archivo ▸ Versión baje lo que toca (fase 6 de Linux). */
  so: process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'windows' : 'linux',
  arq: process.arch,
  paquete: (process.argv.find(a => a.startsWith('--dawning-paquete=')) || '').slice(18),
  /* El motor nativo (fase 3): el puerto llega a la página por un
     postMessage de la ventana ({ dawningMotor: 1 }, con el puerto), porque
     un MessagePort no cruza el contextBridge. abrirMotor({ aparte: true }):
     uno más, sin cerrar el que suena (exportar; 3-dic-2026), y su puerto
     llega marcado ({ dawningMotor: 1, aparte: true }). */
  abrirMotor(o) { ipcRenderer.send('motor-abrir', o && o.aparte ? { aparte: true } : null); },
  /* La interfaz de Pd de escritorio para un PdFX, PdSynth o PdDrums (ver
     pdgui.js): abrir(id, título) → { ok } o { error: 'sin-pd' | … };
     enviar(id, bytes): lo que el Pd del dispositivo le manda; recibir(fn):
     fn({ id, t: 'datos', b }) con lo que manda ella, fn({ id, t: 'saludo',
     b }) con su «pd init» y fn({ id, t: 'cerrada', m }) cuando se acaba; reenganchar(id) → el saludo, para el Pd
     nuevo de un dispositivo rehecho; cerrar(id). */
  pdGui: {
    abrir: (id, titulo) => ipcRenderer.invoke('pdgui-abrir', String(id), String(titulo || '')),
    enviar: (id, b) => ipcRenderer.send('pdgui-datos', String(id), b),
    reenganchar: id => ipcRenderer.invoke('pdgui-reenganchar', String(id)),
    cerrar: id => ipcRenderer.send('pdgui-cerrar', String(id)),
    recibir: fn => { if (typeof fn === 'function') alPdGui.add(fn); }
  },
  /* (6g) EL GRABADOR NATIVO: las tomas de ~/Música/DAWning/Grabaciones.
     url(nombre): de dónde leerla (por trozos, con Range); info(nombre) →
     { nombre, size, t } o null; lista() → todas; borrar(nombres, papelera):
     las ya guardadas en un proyecto (o, con papelera, a la papelera);
     abrir(): la carpeta en el Finder. */
  grabaciones: {
    url: n => 'dawning-archivo://g/' + encodeURIComponent(String(n)),
    info: n => ipcRenderer.invoke('grab-info', String(n)),
    lista: () => ipcRenderer.invoke('grab-lista'),
    borrar: (l, papelera) => ipcRenderer.send('grab-borrar', [].concat(l || []).map(String), !!papelera),
    abrir: () => ipcRenderer.send('grab-abrir')
  },
  /* El medidor de la barra (6-dic-2026): sistema() → { cpu, nucleos, ram,
     ramTotal, disco, discoOcupado, discoNombre, discoTodos, procesos }. CPU
     y RAM son de DAWning entero —la carcasa y todo lo que cuelga de ella: la
     página, el motor, los ayudantes de plugins—; el disco, el del proyecto:
     `ruta` es la de un archivo o carpeta suyos (sin ella, el de la carpeta
     de DAWning; discoTodos, si no se supo y son todos). cpu, disco y
     discoOcupado faltan en la primera llamada (son deltas). nucleosCpu
     (8-dic-2026): { modelo, tipo ('E'/'P' por núcleo, '' en Intel), grupo
     (clúster), ocupado, total } —ticks ACUMULADOS en ms, del Mac entero—.
     rutaDe(file): la ruta en el disco de un File (el de un asa del File
     System Access, o soltado), o '' si no tiene. */
  sistema: ruta => ipcRenderer.invoke('sistema', typeof ruta === 'string' ? ruta : ''),
  rutaDe: f => { try { return (webUtils && webUtils.getPathForFile(f)) || ''; } catch (e) { return ''; } },
  /* (13-dic-2026) hojasCentradas(true|false): los paneles de macOS que cuelgan
     de la ventana (Guardar, elegir carpeta) salen a media altura y no
     pegados arriba. Lo pide Exportar antes de su panel y lo quita después. */
  hojasCentradas: on => ipcRenderer.invoke('hojas-centro', !!on),
  /* LA CARPETA DE DAWNING: fijar(ficha, nombre) → { raiz, grabaciones,
     proxima } (raiz null si no la encuentra); info() → { raiz, grabaciones };
     abrir(): en el Finder. */
  carpeta: {
    fijar: (f, n) => ipcRenderer.invoke('carpeta-fijar', String(f), String(n || '')),
    info: () => ipcRenderer.invoke('carpeta-info'),
    abrir: () => ipcRenderer.send('carpeta-abrir')
  },
  /* alMenu(fn): fn('nuevo' | 'abrir' | 'guardar' | 'paquete') con cada clic
     en el menú Archivo de la carcasa, y fn('acerca') con DAWning ▸ Acerca de
     DAWning (main.js; las teclas van por la
     página, no por aquí). */
  alMenu(fn) { if (typeof fn === 'function') alMenu = fn; },
  /* DUSKING (23-dic-2026): programa('dusking' | 'dawning') saca delante la
     ventana de ese programa, y la abre si no lo está. */
  programa: cual => ipcRenderer.send('programa-abrir', String(cual)),
  /* EL TALLER (24-dic-2026): una ventana escondida de la misma página que mezcla
     un proyecto sin abrirlo (src/interfaz/dusking-el-taller.js). `ficha`, su
     nombre: la página y ella se hablan por un canal que lo lleva. */
  taller: { abrir: f => ipcRenderer.send('taller-abrir', String(f)), cerrar: f => ipcRenderer.send('taller-cerrar', String(f)) },
  alAbrirArchivo(fn) {
    if (typeof fn !== 'function') return;
    alAbrir = fn;
    while (cola.length) fn(cola.shift());
    ipcRenderer.send('pagina-lista');
  }
});

const TECLAS = { c: 'copy', x: 'cut', v: 'paste', a: 'selectAll', z: 'undo' };
const editable = t => !!t && (t.isContentEditable || (t.tagName === 'TEXTAREA') ||
  (t.tagName === 'INPUT' && !/^(button|checkbox|radio|range|color|file|submit|reset|image)$/i.test(t.type || '')));
window.addEventListener('keydown', e => {
  if (!e.metaKey || e.ctrlKey || e.altKey) return;
  const k = (e.key || '').toLowerCase();
  let que = TECLAS[k];
  if (!que || !editable(e.target)) return;
  if (k === 'z' && e.shiftKey) que = 'redo';
  else if (e.shiftKey) return;
  /* Después de toda la propagación: si la página lo ha atendido, no se toca. */
  setTimeout(() => { if (!e.defaultPrevented) ipcRenderer.send('editar', que); }, 0);
}, true);
