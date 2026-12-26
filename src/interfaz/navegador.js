/* ============================ NAVEGADOR ============================ */

/* Preescucha desde el navegador: una sola voz, por el bus de escucha previa si
   está activo y por el máster si no. Hasta ahora la única forma de oír un
   archivo era soltarlo en una pista y luego deshacer. */
const NAV = { fuente: null, clave: null };
function navParar() {
  if (NAV.fuente) { try { NAV.fuente.stop(); } catch (e) { globalThis.calla?.(e) } try { NAV.fuente.disconnect(); } catch (e) { globalThis.calla?.(e) } }
  NAV.fuente = null; NAV.clave = null;
  document.querySelectorAll('#bBody .bplay.on, #diaPanel .diaoir.on').forEach(b => { b.classList.remove('on'); b.textContent = '▶'; });
}
function navSonar(clave, buf, boton, porMaster) {
  navParar();
  if (!buf) return;
  if (ctx.state === 'suspended') ctx.resume();
  const src = ctx.createBufferSource(); src.buffer = buf;
  /* `porMaster`: lo que no es preescuchar una muestra sino oír la mezcla (el ▶ de
     la Puesta al día) va por el máster aunque haya escucha previa (13-dic-2026). */
  /* En DUSKing, a la Escucha: ni lo tocan los efectos del máster ni cuenta en
     los medidores, que miden el disco. */
  src.connect((!porMaster && E && E.cueActivo && E.cueBus) ? E.cueBus : E.oir ? E.oir.suma : E.masterIn);
  try { src.start(); } catch (e) { return; }
  NAV.fuente = src; NAV.clave = clave;
  if (boton) { boton.classList.add('on'); boton.textContent = '■'; }
  src.onended = () => { if (NAV.fuente === src) navParar(); };
}

/* Volver a leer la carpeta. La lista se llenaba una sola vez al abrirla: si
   grababas un archivo nuevo desde fuera, no aparecía hasta reabrir la carpeta
   entera —con su diálogo de permisos—. */
async function refrescarCarpeta() {
  if (!DIRH) { toast('No hay ninguna carpeta abierta'); return; }
  const antes = new Set(FILES.keys());
  const sueltos = [...FILES.entries()].filter(([, v]) => !v.kind);   // los importados a mano no salen de la carpeta
  FILES.clear();
  try { await walk(DIRH, ''); }
  catch (e) { toast(T('No se pudo leer ') + DIRH.name); }
  sueltos.forEach(([k, v]) => { if (!FILES.has(k)) FILES.set(k, v); });
  const ahora = new Set(FILES.keys());
  const nuevos = [...ahora].filter(k => !antes.has(k)).length;
  const idos = [...antes].filter(k => !ahora.has(k));
  idos.forEach(k => PREV.delete(k));      // ya no están: fuera de la caché de preescucha
  renderBrowser();
  toast(nuevos || idos.length
    ? `Carpeta al día · ${nuevos} nuevo${nuevos === 1 ? '' : 's'}, ${idos.length} ausente${idos.length === 1 ? '' : 's'} · ${FILES.size} en total`
    : `Sin cambios · ${FILES.size} archivos`);
}

/* ============================================================================
   Iconos de dispositivo
   Un icono por efecto, instrumento y dispositivo MIDI, y un color por familia:
   efectos en rojo, instrumentos en naranja, dispositivos MIDI en amarillo. Con
   veinticuatro dispositivos, el nombre solo obliga a leer la lista entera; la
   forma se reconoce antes de leer y el color dice de qué familia es sin tener
   que mirar bajo qué cabecera está.

   Van como SVG en línea sobre una rejilla de 24×24 y pintan con
   `currentColor`, así que el color lo pone la CSS y cambia solo con el tema.
   Nada de imágenes ni de una fuente de iconos: son trazos, escalan sin
   borrarse y no añaden ni una petición de red a un archivo que tiene que
   abrirse con doble clic.

   Cada icono dibuja lo que el dispositivo HACE, no una metáfora: el filtro es
   su propia curva, el compresor su curva de transferencia, el delay sus
   repeticiones decayendo, el goniómetro su figura de Lissajous. Tres o cuatro
   trazos como mucho, porque a 14 px un dibujo detallado es una mancha.
   ========================================================================== */
const ICO_FX = {
  /* Plugin: un enchufe. */
  plugin:  '<path d="M9 3v5M15 3v5"/><rect x="6" y="8" width="12" height="6" rx="2"/><path d="M12 14v3.5a3 3 0 0 1-3 3H7"/>',
  /* tres controles escalonados sobre sus carriles: una tira de canal. La
     primera versión —un fader y un potenciómetro sueltos— se leía como puntos
     dispersos a tamaño de lista. */
  strip:   '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" opacity=".35"/><rect x="6" y="4.4" width="3.4" height="4.2" rx="1.2"/><rect x="13.5" y="9.9" width="3.4" height="4.2" rx="1.2"/><rect x="8.8" y="15.4" width="3.4" height="4.2" rx="1.2"/>',
  oscope:  '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 12q2.2-4.5 4.4 0t4.4 0 4.2 0"/>',
  marps:   '<circle cx="9.5" cy="12" r="5"/><circle cx="14.5" cy="12" r="5"/><path d="M12 5v14" opacity=".4"/>',
  /* Cuatro puntos sobre la curva, que es lo que de verdad lo distingue: EQ4 se
     toca arrastrando los puntos del visor. */
  eq4:     '<path d="M2.5 15.5c2.5 0 2-5 4.5-5s2 4 4.5 4 2-7 4.5-7 2.5 4 5.5 4"/><circle cx="7" cy="10.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="11.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="16" cy="7.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="21.5" cy="11.5" r="1.3" fill="currentColor" stroke="none"/>',
  filter:  '<path d="M3 9h6.5c1.6 0 1.6-3 3-3s2 3 2.4 6c.5 3.6 2 6 4.1 6"/>',
  /* dos flechas apretando una onda. La curva de transferencia era exacta y a
     14 px se leía como una raya diagonal con un bulto. */
  comp:    '<path d="M12 2.5v4.2M12 21.5v-4.2"/><path d="M9.6 5 12 2.5 14.4 5M9.6 19 12 21.5l2.4-2.5"/><path d="M3.5 12q2.6-3.4 5.2 0t5.2 0 5.2 0"/>',
  limiter: '<path d="M3 7h18"/><path d="M5 19v-5M9 19v-8M12.5 19v-12M16 19v-9M20 19v-6"/>',
  /* Maxim: las barras todas contra el techo. */
  maxim: '<path d="M3 4.5h18"/><path d="M5 19.5V7M8.5 19.5V6.5M12 19.5V6.5M15.5 19.5V6.5M19 19.5V7" stroke-width="2.4"/>',
  /* OTTer: tres bandas, cada una con sus dos umbrales. */
  otter: '<path d="M3 7.5h5M9.5 6.5h5M16 8h5"/><path d="M3 15.5h5M9.5 16.5h5M16 14.5h5" opacity=".55"/><path d="M5.5 3v3M5.5 21v-4M12 3v2.5M12 21v-3.5M18.5 3v3.5M18.5 21v-5" opacity=".72"/>',
  /* Deess: una ese y la flecha que la baja. */
  deess: '<path d="M14.5 6.2q-1-1.7-3.3-1.7-3.2 0-3.2 2.7 0 2.2 3.3 3t3.3 3.2q0 2.8-3.4 2.8-2.5 0-3.6-2"/><path d="M19 13.5v6M16.8 17.3l2.2 2.2 2.2-2.2"/>',
  /* Transit: un golpe afilado y su cola. */
  transit: '<path d="M3 19h3.5L9 4.5l2.3 8.5 2.4-2.5 2.8 4.5H21"/>',
  sat:     '<path d="M4 8.5h16M4 15.5h16" opacity=".4"/><path d="M3 17c3.2 0 2.8-10 6-10s2.8 10 6 10 2.8-10 6-10"/>',
  delay:   '<path d="M4 5v14"/><path d="M10 8v8" opacity=".72"/><path d="M15.5 10.5v3" opacity=".48"/><path d="M20 11.5v1" opacity=".3"/>',
  reverb:  '<path d="M3.5 12h2.5"/><path d="M9 7.5a7 7 0 0 1 0 9"/><path d="M13.5 5a11 11 0 0 1 0 14" opacity=".62"/><path d="M18 3a15 15 0 0 1 0 18" opacity=".35"/>',
  chorus:  '<path d="M3 10q3-4.5 6 0t6 0 6 0"/><path d="M3 15.5q3-4.5 6 0t6 0 6 0" opacity=".5"/>',
  util:    '<path d="M12 4v16"/><path d="M8 9 4.5 12 8 15M16 9l3.5 3-3.5 3"/>',
  /* Shavr: un mando con la curva de un barrido detrás. */
  shavr:   '<path d="M2.5 8h5c3.5 0 5.5 9 9 9h5" opacity=".45"/><circle cx="12" cy="12" r="4.2"/><path d="M12 12 9.5 9"/>',
  /* RotEQ: una flecha que gira. */
  pdbox:   '<rect x="3.5" y="4" width="8" height="5.5" rx="1.2"/><rect x="12.5" y="14.5" width="8" height="5.5" rx="1.2"/><path d="M6 9.5v3.2c0 2 1.2 3 3.2 3h3.3"/><path d="M16.5 9.5v5" opacity=".45"/>',
  roteq:   '<path d="M18.5 12a6.5 6.5 0 1 1-1.9-4.6"/><path d="M17.2 3.6v4.2H13"/><path d="M2.5 12h3M18.5 12h3" opacity=".45"/>',
  /* Bandito: una fila de bandas, una encendida. */
  bandito: '<path d="M3 18c1.2-5 2.4-5 3.6 0s2.4-5 3.6 0" opacity=".45"/><path d="M10.2 18c1.2-10 2.4-10 3.6 0"/><path d="M13.8 18c1.2-5 2.4-5 3.6 0s2.4-5 3.6 0" opacity=".45"/><path d="M2.5 20.5h19" opacity=".35"/>',
  /* EQlibrum: una curva con dos puntos y su eje de simetría. */
  eqlibrum: '<path d="M2.5 13c3 0 4.5-6 7.5-6s3.5 10 6.5 10 3-4 5-4"/><circle cx="10" cy="7" r="1.7"/><circle cx="16.5" cy="17" r="1.7"/><path d="M12 3v18" opacity=".35"/>',
  /* EQRes: un espectro con un pico, y el pico rebajado. */
  eqres:   '<path d="M2.5 17c2.5 0 3.5-3 5.5-3s2-9 3-9 1 9 3 9 3.5-2 7.5-2"/><path d="M9.5 9.5c.6 2.5 1 3.5 1.5 3.5s.9-1 1.5-3.5" opacity=".45"/><path d="M8 3.5l3 2.5 3-2.5" opacity=".6"/>',
  /* ExtInsert: una caja aparte; la señal sale hacia ella y vuelve. */
  extinsert: '<rect x="13" y="5.5" width="8" height="13" rx="1.5"/><path d="M3 9.5h10M10.5 7l2.5 2.5-2.5 2.5"/><path d="M13 14.5H3M5.5 12L3 14.5 5.5 17"/>',
  /* Align: dos ondas iguales, una corrida, y la raya donde se juntan. */
  align:   '<path d="M3 8.5q2.2-4.5 4.4 0t4.4 0"/><path d="M9.8 15.5q2.2-4.5 4.4 0t4.4 0"/><path d="M9.8 3.5v17" opacity=".45"/>',
  /* Tuning: un diapasón. */
  tuning:  '<path d="M8.5 3v7.5a3.5 3.5 0 0 0 7 0V3"/><path d="M12 14v7.5"/><path d="M9.5 21.5h5" opacity=".5"/>',
  /* arriba el modulador, una cuadrada; abajo lo que le hace a la senal, que se
     estrangula donde el modulador cierra. Eso es lo que hace el aparato. */
  ristle:  '<path d="M2.5 8.5h4v-4h5v4h5v-4h5" opacity=".5"/><path d="M4 19.5v-4M7 19.5v-1.2M10 19.5v-4M13 19.5v-1.2M16 19.5v-4M19 19.5v-1.2" /><path d="M2.5 21.5h19" opacity=".3"/>',
  lufs:    '<path d="M4 16.5a8 8 0 0 1 16 0"/><path d="M12 16.5l3.6-5.2"/><path d="M4 20h16" opacity=".45"/><circle cx="12" cy="16.5" r="1.2"/>',
  gonio:   '<circle cx="12" cy="12" r="8.5"/><path d="M6.5 17.5 17.5 6.5M6.5 6.5l11 11" opacity=".3"/><ellipse cx="12" cy="12" rx="2.8" ry="6.4"/>',
  /* cuatro barras y, flotando sobre cada una, su marca de pico. El limitador
     tambien lleva barras, pero con una linea de techo cruzandolas: lo que
     distingue a este a 14 px son las marcas sueltas. */
  rta:     '<path d="M4.5 20v-5M9.5 20v-11M14.5 20v-8M19.5 20v-14"/><path d="M3.2 13.4h2.6M8.2 7.4h2.6M13.2 10.4h2.6M18.2 4.4h2.6" opacity=".55"/>',
  /* Media onda lisa y la otra media rota en peldanos: es un LFO y ademas
     avisa de que puede romperse, que es lo que lo distingue de AutoPan. */
  /* ModMax: la rejilla de pasos, con uno encendido. */
  /* Randomer: un dado ladeado, con la cara de cinco. */
  randomer: '<rect x="5" y="5" width="14" height="14" rx="3" transform="rotate(12 12 12)"/>'
    + '<circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.77" cy="16.27" r="1.3" fill="currentColor" stroke="none"/>'
    + '<circle cx="7.73" cy="14.77" r="1.3" fill="currentColor" stroke="none"/><circle cx="16.27" cy="9.23" r="1.3" fill="currentColor" stroke="none"/>'
    + '<circle cx="9.23" cy="7.73" r="1.3" fill="currentColor" stroke="none"/>',
  /* Loop Kreaitor: una onda que sale de una chispa —es audio, y sale de la nada—. */
  loopai: '<path d="M3 15c1.6-3.2 2.6 3.2 4.2 0s2.6-6.4 4.2 0 2.6 2.4 4.2 0"/><path d="M18.5 3.5v5M16 6h5"/>',
  ripper: '<path d="M3 12h2l1.5-5 2 10 1.5-5h3l1.5-6 2 12 1.5-6h2"/><path d="M8 3v3M16 18v3"/>',
  tongen: '<path d="M3 9c2-5 4-5 6 0s4 5 6 0"/><path d="M3 17l1.5-2 1.5 3 1.5-4 1.5 4 1.5-3 1.5 2 1.5-1 1.5 2 1.5-3 1.5 2"/>',
  markov: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.5 7h7M16.8 9.2l-3.6 6.6M10.8 15.8L7.2 9.2"/>',
  harmoclip: '<path d="M4 18V8M4 8l4-2v10"/><circle cx="4" cy="18" r="1.6"/><path d="M13 5h7M13 9h7M13 13h7M13 17h7"/>',
  rack: '<path d="M2.5 12h3.5M18 12h3.5"/><path d="M6 12c1.6 0 2-5 4-5h4c2 0 2.4 5 4 5"/><path d="M6 12c1.6 0 2 5 4 5h4c2 0 2.4-5 4-5"/><circle cx="12" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="17" r="1.3" fill="currentColor" stroke="none"/>',
  aioneshot: '<rect x="3" y="11" width="10" height="10" rx="1.6"/><path d="M6.5 16h3"/><path d="M17.5 2.5l1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1z"/>',
  automid: '<path d="M2.5 12c1.2-5 2.3-5 3.5 0s2.3 5 3.5 0"/><path d="M12.5 12h2"/><path d="M14 10.5l1.5 1.5-1.5 1.5"/><rect x="17" y="5" width="4.5" height="2.6" rx=".6"/><rect x="17" y="10.7" width="4.5" height="2.6" rx=".6"/><rect x="17" y="16.4" width="4.5" height="2.6" rx=".6"/>',
  /* DrumXchanger: un tambor y dos flechas que se cruzan —un golpe que sale y otro que entra—. */
  drumx: '<ellipse cx="8" cy="7" rx="5" ry="2"/><path d="M3 7v9c0 1.1 2.2 2 5 2s5-.9 5-2V7"/><path d="M15.5 9h6M19 6.5l2.5 2.5-2.5 2.5"/><path d="M21.5 16h-6M18 13.5L15.5 16l2.5 2.5"/>',
  modmax:  '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/>'
    + '<path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" opacity=".45"/>'
    + '<rect x="9.2" y="9.2" width="5.6" height="5.6" fill="currentColor" stroke="none"/>',
  /* Stepper: la raya del centro y barras que salen de ella, arriba y abajo. */
  stepper: '<path d="M2.5 12h19" opacity=".45"/><path d="M5 12V5.5M9 12V9M13 12v5.5M17 12V7.5M20 12v3"/>',
  /* KnobiOne: un mando grande, con su raya, y las marcas de los extremos y del centro. */
  knobione: '<circle cx="12" cy="13" r="7.5"/><path d="M12 13L7.6 8.4"/><path d="M4.1 20.3l1.3-1.1M19.9 20.3l-1.3-1.1M12 2.6v1.8" opacity=".5"/>',
  /* DataMod: una señal que cruza un globo. */
  datamod: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h3.2l1.8-4.2 3 8.4 2.4-6.2 1.8 2h4.8"/>',
  /* Dublay: el carrete y las tres tomas, cada una más floja. */
  dublay:  '<circle cx="12" cy="8" r="4.2"/><circle cx="12" cy="8" r="1.1" fill="currentColor" stroke="none"/>'
    + '<path d="M4 20.5V15"/><path d="M10 20.5v-3.5" opacity=".65"/><path d="M16 20.5v-2" opacity=".4"/>'
    + '<path d="M2 20.5h20" opacity=".35"/>',
  /* Brigadier: la cadena de cubos, cada uno pasándole el agua al siguiente. */
  brigadier: '<path d="M3 10h4.2l-.6 5.5h-3zM9.9 10h4.2l-.6 5.5h-3zM16.8 10H21l-.6 5.5h-3z"/>'
    + '<path d="M5.4 7.6c1.5-2 4.4-2 5.9 0M12.3 7.6c1.5-2 4.4-2 5.9 0" opacity=".6"/>'
    + '<path d="M2.5 19.5h19" opacity=".35"/>',
  /* Modalic: una cuerda vibrando en sus dos primeros modos. */
  modalic: '<path d="M2.5 12h19" opacity=".35"/><path d="M2.5 12c3.2-6.5 6.3-6.5 9.5 0s6.3 6.5 9.5 0"/>'
    + '<path d="M2.5 12c1.6-3.6 3.2-3.6 4.8 0s3.2 3.6 4.8 0 3.2-3.6 4.8 0 3.2 3.6 4.8 0" opacity=".6"/>',
  /* CloudVerb: la nube y, debajo, las cuentas que caen de ella. */
  cloudverb: '<path d="M7.2 15.5h9.9a3.4 3.4 0 0 0 .3-6.8 5 5 0 0 0-9.5-1.3 3.9 3.9 0 0 0-.7 8.1z"/>'
    + '<circle cx="8" cy="19.6" r="1" fill="currentColor" stroke="none"/>'
    + '<circle cx="12" cy="20.6" r="1" fill="currentColor" stroke="none" opacity=".7"/>'
    + '<circle cx="16" cy="19.6" r="1" fill="currentColor" stroke="none" opacity=".45"/>',
  /* aTuna: la voz cantada, una curva, y la corregida, en escalones. */
  atuna: '<path d="M2.5 19h5v-5h5v-5h5v-5h4"/><path d="M2.5 21C8 18 9 12 13.5 11.5S18 6 21.5 2.5" opacity=".5"/>',
  /* Gospelia: la misma línea, tres veces, a tres alturas. */
  gospelia: '<path d="M2.5 19c4-3.5 7-3.5 9.5 0s5.5 3.5 9.5 0"/><path d="M2.5 12.5c4-3.5 7-3.5 9.5 0s5.5 3.5 9.5 0" opacity=".7"/>'
    + '<path d="M2.5 6c4-3.5 7-3.5 9.5 0s5.5 3.5 9.5 0" opacity=".45"/>',
  /* VariPitch: una onda y su copia más arriba. */
  varipitch: '<path d="M2 17c2.5-3 4.5-3 7 0s4.5 3 7 0"/><path d="M8 9c2.5-3 4.5-3 7 0s4.5 3 7 0"/><path d="M19 3.5v4M17.2 5.3L19 3.5l1.8 1.8"/>',
  /* Fluxova: el poste de barbero, la espiral que sube sin llegar. */
  fluxova: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/>'
    + '<path d="M7 9.5l10-4.5M7 15l10-4.5M7 20.5l10-4.5"/>'
    + '<path d="M3.5 17V7M2 8.5l1.5-1.5 1.5 1.5" opacity=".55"/>',
  /* Resonix: los seis parciales de un banco, decayendo. */
  resonix: '<path d="M3 20.5V11"/><path d="M6.6 20.5V6.5"/><path d="M10.2 20.5v-9"/>'
    + '<path d="M13.8 20.5V4"/><path d="M17.4 20.5v-7"/><path d="M21 20.5V9"/>'
    + '<path d="M2 20.5h20" opacity=".35"/>',
  /* EQDyn: cuatro bandas y una que se hunde, que es lo que hace. */
  eqdyn:   '<path d="M3.5 3.5v17h17" opacity=".35"/>'
    + '<rect x="5" y="9" width="3" height="8" rx="1"/>'
    + '<rect x="9.5" y="6" width="3" height="11" rx="1"/>'
    + '<rect x="14" y="12.5" width="3" height="4.5" rx="1" fill="currentColor" stroke="none"/>'
    + '<rect x="18.5" y="8" width="3" height="9" rx="1"/>',
  /* BeatFlux: el trozo capturado, solido, y sus dos copias apagandose. */
  bflux:   '<rect x="3" y="6.8" width="4.4" height="10.4" rx="1.2" fill="currentColor" stroke="none"/>'
    + '<rect x="9.8" y="6.8" width="4.4" height="10.4" rx="1.2" opacity=".62"/>'
    + '<rect x="16.6" y="6.8" width="4.4" height="10.4" rx="1.2" opacity=".3"/>',
  /* Glitcheler: una onda que se corta y se repite a escalones. */
  glitch:  '<path d="M2 12c1.5-5 3-5 4.5 0s3 5 4.5 0"/><path d="M11 12V6.5h3.2V12"/><path d="M14.2 12v4.5h3.2V12" opacity=".62"/><path d="M17.4 12V8.5h3.2V12" opacity=".35"/>',
  /* Chompwand: la varita y sus chispas. */
  chompwand: '<path d="M4 20 14.5 9.5"/><path d="M17 3v5M14.5 5.5h5"/><path d="M20.5 10.5v2.6M19.2 11.8h2.6" opacity=".6"/><path d="M8.5 4v2.6M7.2 5.3h2.6" opacity=".6"/>',
  /* Chomploop: la vuelta del bucle y la cinta en medio. */
  chomploop: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M17.5 2.8v4.4h-4.4"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
  /* PeakMod: los botes de la Bouncing Ball, cada vez más bajos. */
  peakmod: '<path d="M2 20h20"/><path d="M3 20Q5.5 3 8 20q2.2-9 4.4 0q1.8-5 3.6 0q1.4-2.6 2.8 0"/>',
  /* TapeLab: las dos bobinas y la cinta que baja a la cabeza. */
  tapelab: '<circle cx="7" cy="9.5" r="4.5"/><circle cx="17" cy="9.5" r="4.5"/>'
    + '<circle cx="7" cy="9.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="17" cy="9.5" r="1.1" fill="currentColor" stroke="none"/>'
    + '<path d="M3 20h18M3.2 12.2 6 20M20.8 12.2 18 20"/>',
  /* RetrAmp: el triángulo de un amplificador y la onda que sale de él. */
  retramp: '<path d="M3.5 5v14l10-7z"/><path d="M1 12h2.5"/><path d="M13.5 12q2.3-6.5 4.6 0t4.6 0"/>',
  lefo:    '<path d="M2 14q2.6-8 5.2 0"/><path d="M7.2 14h2.1v-5h2.1v8h2.1v-6h2.1v4h2.1v-6H22"/>',
  apan:    '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17V9.5"/><circle cx="4" cy="17" r="1.2" fill="currentColor" stroke="none"/><circle cx="20" cy="17" r="1.2" fill="currentColor" stroke="none"/>',
  /* El phaser: la respuesta con sus muescas, que es lo que hace. El flanger:
     dos ondas iguales desfasadas, que es de donde sale el peine. */
  desphas: '<path d="M2 9h2.4l1.6 6 1.6-6 1.6 6 1.6-6 1.6 6 1.6-6 1.6 6 1.6-6H22"/>',
  flangelico: '<path d="M2 12q2.5-7 5 0t5 0 5 0 5 0"/><path d="M2 15q2.5-7 5 0t5 0 5 0 5 0" opacity=".55"/>',
  /* Media onda lisa que se vuelve escalera: entra una senoidal y sale una
     escalera de pasos. Es literalmente lo que hace. */
  mycrush: '<path d="M2 12q3-7 6 0"/><path d="M8 12h3v4h3v-7h3v5h3" /><path d="M2 12q3 7 6 0" opacity=".45"/>',
  /* Los ejes de una funcion y una curva que sube y BAJA: eso es lo que separa
     una tabla de transferencia de un saturador, cuya curva solo sube. */
  ws01: '<path d="M3.5 3.5v17h17" opacity=".35"/><path d="M4 18.5c2.2 0 2.4-11 4.8-11s2.4 11 4.8 11 2.4-11 5.4-11"/>',
  /* Jupiter: el planeta, con sus bandas y su mancha. */
  /* Vamp: el cono de un altavoz de doce pulgadas visto de frente —el aro,
     el cono y el guardapolvo— y los cuatro tornillos del bafle. */
  vamp: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.8" opacity=".55"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21" opacity=".5"/>',
  jupiter: '<circle cx="12" cy="12" r="8.5"/><path d="M4.2 9h15.6M3.5 12.4h17M4.6 15.8h14.8" opacity=".5"/><ellipse cx="15.3" cy="14.1" rx="2.1" ry="1.1"/>',
  /* La Revolution son arcos —el sonido abriéndose en una sala—. Ésta es lo otro
     que tiene una reverb: un tren de ecos que se apaga, y encima la flecha de
     la señal volviendo a entrar, que es de donde salen. A 14 px lo que se
     distingue es la flecha: el resto de dispositivos con barras no la tienen. */
  riiiverb: '<path d="M3 20.5V8"/><path d="M7 20.5v-7.5M11 20.5v-5M15 20.5v-3.2M19 20.5v-2" opacity=".6"/><path d="M3.5 4.5h13.5a3 3 0 0 1 0 6" opacity=".55"/><path d="M14.8 8l2.4 2.5-2.4 2.5" opacity=".55"/>'
};
const ICO_INST = {
  /* Un plugin de instrumento: el enchufe de los plugins, del color de los instrumentos. */
  plugininst: ICO_FX.plugin,
  /* La Cadena de instrumentos: un teclado del que salen dos ramas. */
  rackinst: '<path d="M3 4h7v16H3z"/><path d="M5.5 4v9M7.5 4v9" opacity=".6"/><path d="M10 12c2 0 2.5-5 4.5-5H21M10 12c2 0 2.5 5 4.5 5H21"/>',
  /* CVoltura: dos clavijas de 3,5 mm y el cable que las une. */
  cvoltura: '<circle cx="6" cy="17.5" r="2.6"/><circle cx="18" cy="6.5" r="2.6"/><path d="M8.2 16c4.5-1.2 2.4-8.4 7.6-8.6"/><path d="M6 14.9v-3.4M18 9.1v3.4" opacity=".55"/>',
  raids:   '<path d="M3 12q2.2-5.5 4.4 0t4.4 0"/><path d="M13 17l3.2-9 .8 9 3-8.6"/>',
  drammar: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.6"/>',
  /* dos operadores y la flecha del modulador al portador: eso es FM, y es como
     lo dibuja cualquier síntesis por frecuencia. Con círculos —la primera
     versión— se leía como un ocho, y encima había ya cuatro iconos redondos
     con los que confundirse; la caja los separa. */
  surgeon: '<rect x="7.6" y="3.2" width="8.8" height="6.2" rx="1.7"/><rect x="7.6" y="14.6" width="8.8" height="6.2" rx="1.7"/><path d="M12 9.4v5.2"/><path d="M10.2 12.8 12 14.8l1.8-2"/>',
  synth:   '<path d="M3 16.5 6.5 8v8.5L10 8v8.5"/><path d="M12.5 9.5h2.6c2.2 0 1.8 7 5.4 7"/>',
  drums:   '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/><path d="M17.3 6.7 21 3" opacity=".55"/>',
  romplakt: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M8 19.5v-6M12 19.5v-6M16 19.5v-6" opacity=".6"/><path d="M7 8.5h4M13 8.5h4M9 11h6"/>',
  sampler: '<path d="M6.5 4.5h-2v15h2M17.5 4.5h2v15h-2" opacity=".6"/><path d="M8.5 15.5v-7M11.5 18V6M14.5 14.5v-5"/>',
  chompler: '<rect x="3.5" y="6.5" width="17" height="11" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/><path d="M10.5 12h3" opacity=".6"/>',
  /* Granulizer: cuatro esferas en una mesa, una de ellas soltando granos. */
  granulizer: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5" opacity=".45"/><circle cx="8" cy="8.5" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="8.5" cy="16" r="2"/><circle cx="15.5" cy="15.5" r="2"/><path d="M18.6 11.6h.01M19.4 13h.01M17.8 12.6h.01" stroke-width="2"/>',
  /* la serie armónica dibujada: ocho parciales sobre una línea de suelo, la
     fundamental la más alta. Es lo que enseña el propio panel */
  /* dos filas de cuatro pads y, encima, la onda del modulador: la rejilla dice
     caja de ritmos y la onda dice que lo que hay dentro es FM. Sin la onda se
     confundía con Drammar de un vistazo. */
  /* Tres modulos en un bastidor y un cable de parcheo cruzando: es literalmente
     lo que se ve al abrirlo. */
  modulor: '<rect x="3" y="4" width="7" height="6" rx="1"/><rect x="3" y="14" width="7" height="6" rx="1"/>'
    + '<rect x="14" y="9" width="7" height="6" rx="1"/>'
    + '<path d="M10 7q4 0 4 5" opacity=".6"/><path d="M10 17q4 0 4-5" opacity=".6"/>',
  fmdrums: '<path d="M2.6 5.6q1.4-3.4 2.8 0t2.8 0 2.8 0 2.8 0 2.8 0 2.8 0" opacity=".6"/>'
    + '<rect x="2.8" y="9.6" width="4.2" height="4.8" rx="1.2"/><rect x="8.3" y="9.6" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="13.8" y="9.6" width="4.2" height="4.8" rx="1.2"/><rect x="19.3" y="9.6" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="2.8" y="16.1" width="4.2" height="4.8" rx="1.2"/><rect x="8.3" y="16.1" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="13.8" y="16.1" width="4.2" height="4.8" rx="1.2"/><rect x="19.3" y="16.1" width="4.2" height="4.8" rx="1.2"/>',
  /* las dos filas de pads de FMDrums y, encima, un pico: es el nombre, y es
     la montaña que dibuja el panel de Peaks. */
  peakdrums: '<path d="M2.6 7.4 6.8 3.2l2.6 2.6 3.4-3.4 4 4 1.6-1.6 3.2 3" opacity=".6"/>'
    + '<rect x="2.8" y="9.6" width="4.2" height="4.8" rx="1.2"/><rect x="8.3" y="9.6" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="13.8" y="9.6" width="4.2" height="4.8" rx="1.2"/><rect x="19.3" y="9.6" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="2.8" y="16.1" width="4.2" height="4.8" rx="1.2"/><rect x="8.3" y="16.1" width="4.2" height="4.8" rx="1.2"/>'
    + '<rect x="13.8" y="16.1" width="4.2" height="4.8" rx="1.2"/><rect x="19.3" y="16.1" width="4.2" height="4.8" rx="1.2"/>',
  /* el aparato visto desde arriba: la caja, tres mandos en fila y debajo la
     tira de teclas de las pistas, que es lo que se ve de una Machinedrum. */
  spsdrums: '<rect x="2.5" y="5" width="19" height="14" rx="1.6"/><circle cx="7" cy="10" r="1.7"/><circle cx="12" cy="10" r="1.7"/><circle cx="17" cy="10" r="1.7" opacity=".6"/>',
  lxrdrums: '<rect x="2.5" y="6" width="19" height="12" rx="1.6"/><path d="M5.5 14.5h2M9 14.5h2M12.5 14.5h2M16 14.5h2.5"/><path d="M6 9.5h12" opacity=".6"/>'
    + '<path d="M5 15.5h1.6M8.3 15.5h1.6M11.6 15.5h1.6M14.9 15.5h1.6M18.2 15.5h.8" opacity=".6"/>',
  /* la rejilla del Grapher: cinco columnas de puntos que bajan de izquierda a
     derecha, que es un espectro dibujado con luces */
  texcel: '<path d="M4 20V4M8 20V8M12 20v-8.5M16 20v-6M20 20v-4" stroke-dasharray=".1 3.2"/><path d="M2.5 21.5h19" opacity=".45"/>',
  harmosc: '<path d="M2.5 20.5h19" opacity=".5"/><path d="M3.5 20.5V4M6.2 20.5V9M8.9 20.5v-6M11.6 20.5v-9.5M14.3 20.5v-4.5M17 20.5v-7.5M19.7 20.5v-3.5"/>',
  /* la placa de cristal con la masilla rascada: dos tonos quietos y un
     glissando que los cruza */
  pdsynth: '<rect x="3.5" y="4" width="8" height="5.5" rx="1.2"/><path d="M7.5 9.5v4"/><path d="M3 18.5c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
  pddrums: '<rect x="3.5" y="4" width="8" height="5.5" rx="1.2"/><path d="M7.5 9.5v3"/><ellipse cx="14" cy="16" rx="6.5" ry="3"/><path d="M7.5 16v2.5c0 1.6 2.9 3 6.5 3s6.5-1.4 6.5-3V16"/>',
  ans58: '<rect x="2.5" y="3.5" width="19" height="17" rx="1.5"/>'
    + '<path d="M5 16.5c3.5-.5 6-6.5 14-10" /><path d="M5 9.5h7M11 13.5h8" opacity=".6"/>',
  /* el hilo del manual con el dedo apoyado y, debajo, dos dientes de sierra,
     el segundo al doble de periodo: un subarmónico es eso */
  /* Padsoniq: tres armónicos ensanchados, cada uno en su campana, sobre la línea */
  padsoniq: '<path d="M2 20h20"/><path d="M3 20c2 0 2.5-14 4-14s2 14 4 14"/><path d="M10 20c1.6 0 2-10 3.2-10s1.6 10 3.2 10"/><path d="M16 20c1.2 0 1.6-6 2.5-6s1.3 6 2.5 6"/>',
  /* Borg: los tiradores de un manual, a distintas alturas, sobre su ranura */
  borg: '<path d="M3 4h18"/><path d="M5 4v12M8 4v9M11 4v15M14 4v6M17 4v11M20 4v7"/>',
  /* Obi: dos osciladores de sierra y la curva de un paso bajo con su pico */
  obi: '<path d="M2 9l4-5v5l4-5v5M13 9l4-5v5l4-5v5"/><path d="M2 15h10c2 0 2.5-2.5 4-2.5s1.5 4 3 6.5l2 2"/>',
  /* Bishop: un algoritmo, dos operadores que modulan a uno que suena, con su lazo */
  bishop: '<rect x="3" y="3" width="6" height="5" rx=".8"/><rect x="15" y="3" width="6" height="5" rx=".8"/>'
    + '<rect x="9" y="12" width="6" height="5" rx=".8"/><path d="M6 8v2h12V8M12 10v2M12 17v4M21 5.5h1.5V1.5H18V3"/>',
  /* Chorail: una boca que canta una O, y la voz que sale */
  choirucca: '<ellipse cx="8.5" cy="12" rx="5.5" ry="7"/><ellipse cx="8.5" cy="12.5" rx="2.2" ry="3.2"/>'
    + '<path d="M16.5 9.5q1.6 2.5 0 5M19.5 7q3 5 0 10"/>',
  /* Retrochips: un chip con sus patas, y en él una cruceta y un botón */
  retrochips: '<rect x="4" y="6" width="16" height="12" rx="1"/><path d="M7 6V3M10 6V3M14 6V3M17 6V3M7 18v3M10 18v3M14 18v3M17 18v3"/>'
    + '<path d="M7 12h4M9 10v4"/><circle cx="15.5" cy="12" r="1.2"/>',
  /* CZ-Top: un seno con la fase torcida, que sube de golpe y baja despacio */
  /* Morty: una rejilla de conexiones, con las que están puestas. */
  morty: '<path d="M4 4v16h16M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16M20 4v16M4 4h16" opacity=".45"/><circle cx="9.3" cy="9.3" r="1.9"/><circle cx="14.7" cy="14.7" r="1.9"/><circle cx="20" cy="9.3" r="1.9"/>',
  cztop: '<path d="M2 16C3 6 4 5 5 5c2.5 0 4.5 11 7 11C13 6 14 5 15 5c2.5 0 4.5 11 7 11"/><path d="M2 20h20" opacity=".5"/>',
  /* Oktowallet: una ondícula y, debajo, sus átomos, más estrechos en cada banda */
  oktowallet: '<path d="M2.5 9h5c1.2 0 1.6-6 3-6s1.8 10 3.2 10 1.3-4 2.3-4h5.5"/>'
    + '<path d="M3 17.5h18M3 21h18" opacity=".35"/><path d="M3 17.5h9M3 21h4.5M12 21h4.5"/>',
  /* Elemental: el mazo que cae sobre una barra, y la barra que vibra */
  elemental: '<circle cx="16" cy="5.5" r="2.6"/><path d="M14.2 7.4L8.5 13.2"/>'
    + '<rect x="3" y="15" width="18" height="3.4" rx="1"/><path d="M5 21.2h14" opacity=".45"/>',
  /* tres senos apilados, cada uno más apretado que el de encima: un ensamble */
  fourms: '<path d="M2.5 7c1.6-3.2 3.2-3.2 4.8 0s3.2 3.2 4.8 0 3.2-3.2 4.8 0 3.2 3.2 4.8 0"/>'
    + '<path d="M2.5 12c1.2-2.4 2.4-2.4 3.6 0s2.4 2.4 3.6 0 2.4-2.4 3.6 0 2.4 2.4 3.6 0 2.4-2.4 3.6 0" opacity=".75"/>'
    + '<path d="M2.5 17c.9-1.8 1.8-1.8 2.7 0s1.8 1.8 2.7 0 1.8-1.8 2.7 0 1.8 1.8 2.7 0 1.8-1.8 2.7 0 1.8 1.8 2.7 0 1.8-1.8 2.7 0" opacity=".5"/>',
  /* La sierra de la 303 con el pico de la resonancia encima. */
  tb303: '<path d="M2.5 18.5l5-9v9l5-9v9l5-9v9" opacity=".6"/>'
    + '<path d="M2.5 6.5h9c2.2 0 2.6-3.5 4.3-3.5s2 3.5 3.4 3.5h2.3"/>',
  mixtronium: '<path d="M2.5 5.5h19"/><circle cx="14.5" cy="5.5" r="1.9"/>'
    + '<path d="M3 14l4.5-3.5V14l4.5-3.5V14l4.5-3.5V14l4.5-3.5V14" opacity=".85"/>'
    + '<path d="M3 21l9-3.5V21l9-3.5V21" opacity=".6"/>'
};
const ICO_MIDI = {
  /* una nota y dos ecos más pequeños y más tenues: lo que hace, sin rótulo */
  notecho: '<circle cx="6" cy="16.5" r="2.6"/><path d="M8.6 16.5V5"/><circle cx="13.5" cy="16.5" r="2" opacity=".6"/><circle cx="19.2" cy="16.5" r="1.5" opacity=".35"/>',
  pdmidi: '<rect x="3.5" y="4" width="8" height="5.5" rx="1.2"/><path d="M7.5 9.5v3.5h5"/><rect x="12.5" y="11" width="8" height="9" rx="1.2"/><path d="M15 11v5M18 11v5"/>',
  /* cuatro barras que suben: la velocidad, sin metáfora que descifrar */
  velour:  '<path d="M4.5 19.5v-4M9.5 19.5v-8M14.5 19.5v-12M19.5 19.5v-6"/>',
  /* una barra con dos topes —lo que dura una nota— y otra más corta encima, la que era */
  notelungo: '<path d="M3.5 12.5h17"/><path d="M3.5 9v7M20.5 9v7"/><path d="M3.5 6h7" opacity=".5"/>',
  /* un dado: la cara de lo que se sortea */
  entropy: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  /* los escalones de una escala, cada uno a su altura */
  scaler:  '<path d="M4 18h4M10 13h4M16 8h4"/><path d="M3 21.5h18" opacity=".4"/>',
  pitch:   '<circle cx="7" cy="16.5" r="2.8"/><path d="M9.8 16.5V5.5l5 1.7"/><path d="M17.5 15l3-3-3-3" opacity=".8"/><path d="M20.5 12h-4" opacity=".8"/>',
  arpeg:   '<path d="M3 19.5h4.5V15H12v-4.5h4.5V6H21"/>',
  /* tres cabezas de nota sobre una plica: un acorde, sin metafora que descifrar */
  chord:   '<circle cx="8" cy="17.4" r="2.5"/><circle cx="8" cy="12" r="2.5"/><circle cx="8" cy="6.6" r="2.5"/><path d="M10.5 17.4v-10.8"/>',
  monitor: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6.5 10h11M6.5 14h6.5"/>',
  /* el registro de desplazamiento girando sobre sí mismo. Los tres puntos
     sobre el anillo se fundían con él al reducir; ahora el giro es la flecha y
     el registro el círculo de dentro. */
  turing:  '<path d="M20 12a8 8 0 1 1-2.9-6.2"/><path d="M20.6 3.4V8h-4.6"/><circle cx="12" cy="12" r="2.6"/>',
  /* La espiral de Fibonacci dentro de su rectángulo: los cuadrados de 8, 5, 3,
     2 y 1 y un arco en cada uno. Es de donde sale la palabra que leen las voces. */
  auralbeats: '<rect x="2.25" y="6" width="19.5" height="12" rx="1" opacity=".55"/><path d="M14.25 6v12M14.25 13.5h7.5" opacity=".55"/>'
    + '<path d="M2.25 18A12 12 0 0 1 14.25 6A7.5 7.5 0 0 1 21.75 13.5A4.5 4.5 0 0 1 17.25 18A3 3 0 0 1 14.25 15A1.5 1.5 0 0 1 15.75 13.5"/>',
  /* Un contorno de cinco notas, con la cabeza de cada una: lo que dibuja la
     columna CONTORNO del panel, sin metáfora que descifrar. */
  auralseq: '<path d="M2.5 20.5h19" opacity=".45"/><path d="M4 16.5L8 10l4 4 4-8.5 4 5" opacity=".6"/>'
    + '<circle cx="4" cy="16.5" r="1.8" fill="currentColor" stroke="none"/><circle cx="8" cy="10" r="1.8" fill="currentColor" stroke="none"/>'
    + '<circle cx="12" cy="14" r="1.8" fill="currentColor" stroke="none"/><circle cx="16" cy="5.5" r="1.8" fill="currentColor" stroke="none"/>'
    + '<circle cx="20" cy="10.5" r="1.8" fill="currentColor" stroke="none"/>',
  /* La rejilla de pasos con dos casillas encendidas: es literalmente lo que
     se ve en el panel, sin metáfora que descifrar. */
  beatcells: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M9 6v12M15 6v12M3 12h18"/><rect x="3.9" y="6.9" width="4.2" height="4.2" rx=".6" fill="currentColor" stroke="none"/><rect x="9.9" y="12.9" width="4.2" height="4.2" rx=".6" fill="currentColor" stroke="none"/>',
  /* Tres deslizadores a distinta altura: la cara del aparato, sin metáfora
     que descifrar, igual que la rejilla de BeatCells. */
  minisq: '<path d="M6.5 4.5v15M12 4.5v15M17.5 4.5v15"/><rect x="4.6" y="14" width="3.8" height="3" rx="1" fill="currentColor" stroke="none"/><rect x="10.1" y="8.5" width="3.8" height="3" rx="1" fill="currentColor" stroke="none"/><rect x="15.6" y="11" width="3.8" height="3" rx="1" fill="currentColor" stroke="none"/>',
  /* Dos filas del mismo patrón, la de abajo corrida: el phasing en una
     imagen, sin metáfora que descifrar. */
  reichier: '<path d="M3 9h18M3 15h18" opacity=".35"/><rect x="3.4" y="6.6" width="3.2" height="4.8" rx=".6"/><rect x="8.4" y="6.6" width="3.2" height="4.8" rx=".6"/><rect x="15.4" y="6.6" width="3.2" height="4.8" rx=".6"/>'
    + '<rect x="5.9" y="12.6" width="3.2" height="4.8" rx=".6" fill="currentColor" stroke="none"/><rect x="10.9" y="12.6" width="3.2" height="4.8" rx=".6" fill="currentColor" stroke="none"/><rect x="17.9" y="12.6" width="3.2" height="4.8" rx=".6" fill="currentColor" stroke="none"/>',
  /* Dieciséis pasos en dos filas, con un deslizar que une dos. */
  tbstep: '<rect x="3" y="13" width="3.2" height="3.2" rx=".5" fill="currentColor" stroke="none"/><rect x="8" y="13" width="3.2" height="3.2" rx=".5" opacity=".45"/>'
    + '<rect x="13" y="13" width="3.2" height="3.2" rx=".5" fill="currentColor" stroke="none"/><rect x="18" y="13" width="3.2" height="3.2" rx=".5" fill="currentColor" stroke="none"/>'
    + '<path d="M14.6 10.6c1-2.6 4-2.6 5 0"/><path d="M3 20h18" opacity=".35"/>',
  /* Tres anillos concéntricos con sus golpes: la interfaz en una imagen. */
  euclidbeats: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2" opacity=".55"/>'
    + '<circle cx="12" cy="3" r="1.7" fill="currentColor" stroke="none"/><circle cx="20.6" cy="14.8" r="1.7" fill="currentColor" stroke="none"/><circle cx="6.7" cy="19.3" r="1.7" fill="currentColor" stroke="none"/>'
    + '<circle cx="12" cy="6.8" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="17.2" r="1.3" fill="currentColor" stroke="none"/>'
};
/* El color de familia para lo que se DIBUJA. En CSS basta con `--kc`, que el
   panel pone y todo lo de dentro hereda; el canvas no lee CSS —por eso existe
   `TEMA`— así que ahí hay que pedirlo por el tipo de dispositivo. Las dos
   funciones son la misma decisión que la clase `fam-*` del panel, tomada desde
   el otro lado. */
function colorFam(tipo) {
  const f = familiaDev(tipo);
  return f === 'inst' ? TEMA.famInst : f === 'drum' ? TEMA.famDrum : f === 'mfx' ? TEMA.famMidi
    : f === 'mod' ? TEMA.famMod : f === 'ana' ? TEMA.famAna : f === 'gen' ? TEMA.famGen : f === 'rack' ? TEMA.famRack : f === 'plug' ? TEMA.famPlug : TEMA.famFx;
}
/* El color de la familia para pintar SOBRE LA PANTALLA de un visor: sólo los
   analizadores lo tienen propio —su azul de Crema está hecho para el papel—;
   los demás pintan con el de siempre. */
function pantFam(tipo) { return familiaDev(tipo) === 'ana' ? TEMA.famAnaPant : colorFam(tipo); }
function tinteFam(tipo) {
  const f = familiaDev(tipo);
  return f === 'inst' ? TEMA.tinteFamInst : f === 'drum' ? TEMA.tinteFamDrum : f === 'mfx' ? TEMA.tinteFamMidi
    : f === 'mod' ? TEMA.tinteFamMod : f === 'ana' ? TEMA.tinteFamAna : f === 'gen' ? TEMA.tinteFamGen : f === 'rack' ? TEMA.tinteFamRack : f === 'plug' ? TEMA.tinteFamPlug : TEMA.tinteFamFx;
}
/* La familia sale de en qué tabla está el tipo, no de una lista escrita a
   mano: un dispositivo nuevo hereda su color sin que nadie lo copie. */
function familiaDev(tipo) {
  /* Un instrumento es `inst` —SINTETIZADORES— salvo que su ficha declare
     otra familia: los de percusión llevan `fam: 'drum'`, igual que los
     moduladores llevan `fam: 'mod'` en `DEVICES`. */
  if (ICO_INST[tipo] || (typeof INSTS !== 'undefined' && INSTS[tipo]))
    return (typeof INSTS !== 'undefined' && INSTS[tipo] && INSTS[tipo].fam) || 'inst';
  if (ICO_MIDI[tipo] || (typeof MIDIFX !== 'undefined' && MIDIFX[tipo])) return 'mfx';
  /* MODULADORES es la unica familia que NO se deduce de la tabla: sus
     dispositivos viven en `DEVICES` como cualquier efecto, porque la cadena de
     audio es la unica que existe en pistas de audio, retornos y master. Asi que
     la declara la propia ficha con `fam: 'mod'`, que es un dato al lado del
     dispositivo y no una lista aparte que alguien tenga que acordarse de
     actualizar. */
  const d = typeof DEVICES !== 'undefined' && DEVICES[tipo];
  if (d && d.fam) return d.fam;
  return esModulador(tipo) ? 'mod' : 'fx';
}
function iconoDev(tipo) {
  const fam = familiaDev(tipo);
  const d = ICO_FX[tipo] || ICO_INST[tipo] || ICO_MIDI[tipo]
    // un dispositivo sin icono propio no rompe nada: cae en uno genérico
    || '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8" opacity=".6"/>';
  return `<svg class="ico ico-${fam}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
}

/* Lo que salió del navegador y sigue en el aire. Ver el comentario del
   `ondragstart` de abajo: durante el arrastre el payload no se puede leer. */
let NAV_ARRASTRE = null;
/* El color de la caja de cada sección del navegador: el de su familia en los
   grupos de dispositivos, y uno propio en los tres que no son familia. */
/* LOS GRUPOS DE EFECTOS, por tipo: los siete de Live 12, en este orden. Qué
   efecto va en cuál lo declara su ficha con `cat`, como la familia con `fam`:
   así un efecto nuevo no se olvida en una lista de aquí. Uno sin `cat` —o con
   una que no está aquí— sale en «Otros», al final, y `probar_nav_efectos` no
   lo deja pasar. Las claves no se ven: los nombres pasan por el diccionario. */
const NAV_FX_CATS = [
  ['din', 'Dinámica'], ['eq', 'Ecualización y filtros'], ['dist', 'Distorsión'],
  ['mod', 'Tono y modulación'], ['eco', 'Ecos y Loops'], ['rev', 'Reverberación y resonancia'],
  ['util', 'Utilidades'],
];
Object.assign(EN, {
  'Dinámica': 'Dynamics', 'Ecualización y filtros': 'EQ and filters', 'Distorsión': 'Distortion',
  'Tono y modulación': 'Pitch and modulation', 'Ecos y Loops': 'Delay and loops',
  'Reverberación y resonancia': 'Reverb and resonance', 'Utilidades': 'Utilities',
});

/* LOS GRUPOS DE LOS DISPOSITIVOS MIDI, por tipo —como los de los efectos—:
   UTILIDADES (cambian las notas que les llegan: transponer, armar acordes,
   velocidad, duración, azar, escala; y el monitor) y SECUENCIADORES (ponen las
   notas en el tiempo: arpegian, programan o generan). Cuál es cuál lo declara la
   ficha con `cat`, igual que un efecto: uno sin `cat` —o con una que no está
   aquí— sale en «Otros», al final. Cuál está abierto vive en `V.bOpenMfx`. */
const NAV_MFX_CATS = [
  ['util', 'Utilidades'], ['seq', 'Secuenciadores'],
];
const NAV_COLOR = {
  a: 'var(--fam-ana)', e: 'var(--fam-fx)', i: 'var(--fam-inst)', d: 'var(--fam-drum)',
  m: 'var(--fam-midi)', o: 'var(--fam-mod)', g: 'var(--fam-gen)', r: 'var(--fam-rack)',
  p: 'var(--nav-pre)', s: 'var(--nav-mue)', f: 'var(--nav-car)',
  pl: 'var(--fam-plug)',
  pr: 'var(--fam-drum)',                        // DUSKING: los proyectos de DAWning
  v: 'var(--nav-fav)', t: 'var(--nav-eti)',      // FAVORITOS Y ETIQUETAS
};
