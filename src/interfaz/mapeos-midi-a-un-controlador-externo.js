/* ============================================================================
   MAPEOS MIDI A UN CONTROLADOR EXTERNO
   Un mapeo dice de qué MENSAJE viene y a qué DESTINO va.

   El mensaje: `{ ch, tipo, num }` — canal MIDI 0-15, tipo `cc` | `nota` | `pb`
   y número de control o altura de nota. No lleva puerto: el puerto es de la
   máquina y el mapeo es del proyecto, así que un proyecto abierto en otro
   ordenador con la misma superficie sigue funcionando.

   El destino, una de cuatro formas, y las cuatro caben en una CADENA —`param|…`,
   `boton|…`, `accion|…`, `marca|…`— porque esa cadena es a la vez la dirección y la
   identidad: dos controles son el mismo destino si su cadena coincide, y eso
   es lo que deja marcar en pantalla lo que ya está mapeado sin llevar una
   segunda lista en paralelo.
     · `param`  — canal + clave de carril. Es EXACTAMENTE la dirección de la
                  automatización: `vol`, `pan`, `send0` o `d:<id>:<mando>`, así
                  que cualquier mando de cualquier dispositivo es mapeable sin
                  escribir una segunda lista de lo que se puede mapear.
     · `boton`  — mudo, solo, armado y el encendido de un dispositivo.
     · `accion` — transporte y globales: reproducir, parar, grabar, bucle,
                  volver al principio y metrónomo.
     · `marca`  — saltar a un marcador, por su id (13-dic-2026, ver
                  MARCADORES EN TECLAS DE FUNCIÓN Y EN MANDOS MIDI).

   EL CANAL SE GUARDA POR REFERENCIA Y NO POR POSICIÓN: el id de la pista o del
   retorno, y 'mst' para el máster —que es el único canal sin id—. Con el
   índice, reordenar pistas habría cambiado de golpe qué mueve cada mando.

   Y EL SALTO ES INMEDIATO, elegido por Lord Labsubs frente al enganche: el
   mando físico manda siempre y el parámetro va donde él diga en cuanto se
   mueve. Es lo más predecible de explicar, y el precio —que un mando tocado
   por error se lleva el parámetro de golpe— está dicho en la guía.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { mapRef, mapCanal, mapDestTexto, mapDestDe, mapDestNombre, mapNombreMsg, mapRefrescar, mapRegistrar, mapPonerParam, mapPonerValor, ponerValorDev, mapPonerBoton, mapPonerAccion, mapDestDeMando, mapDestPad, mapPintar, mapModo, ponerPanLaw, ponerPlockProyecto, autoLanesMezclador, autoGruposLigeros, autoGrupos, autoCanales, autoVisible, alternarAutomatizacion, autoEstatico, autoPodar });
Object.defineProperties(globalThis, { MAP_APRENDE: { get: () => MAP_APRENDE, set: v => { MAP_APRENDE = v; }, enumerable: true, configurable: true }, MAP_ESPERA: { get: () => MAP_ESPERA, set: v => { MAP_ESPERA = v; }, enumerable: true, configurable: true }, MAP_UNA_VEZ: { get: () => MAP_UNA_VEZ, set: v => { MAP_UNA_VEZ = v; }, enumerable: true, configurable: true }, AUTO_VER: { get: () => AUTO_VER, enumerable: true, configurable: true }, MAP_GESTO: { get: () => MAP_GESTO, set: v => { MAP_GESTO = v; }, enumerable: true, configurable: true }, MAP_GESTO_T: { get: () => MAP_GESTO_T, set: v => { MAP_GESTO_T = v; }, enumerable: true, configurable: true }, mapEntrada: { get: () => mapEntrada, set: v => { mapEntrada = v; }, enumerable: true, configurable: true }, autoLanes: { get: () => autoLanes, set: v => { autoLanes = v; }, enumerable: true, configurable: true }, autoLaneDe: { get: () => autoLaneDe, set: v => { autoLaneDe = v; }, enumerable: true, configurable: true }, autoLane: { get: () => autoLane, enumerable: true, configurable: true }, H: { get: () => H, enumerable: true, configurable: true } });
const MAP_ACCIONES = [
  { k: 'play', n: 'Reproducir' }, { k: 'stop', n: 'Parar' },
  { k: 'rec', n: 'Grabar' }, { k: 'loop', n: 'Bucle' },
  { k: 'inicio', n: 'Ir al principio' }, { k: 'metro', n: 'Metrónomo' }
];
const MAP_BOTONES = { mute: 'Mudo', solo: 'Solo', arm: 'Armar', devOn: 'Encendido', dado: 'Tirar' };
const MAP_TIPOS = { cc: 'CC', nota: 'Nota', pb: 'Rueda de tono' };

/* El estado del modo de aprendizaje. Es de la SESIÓN y no del proyecto: lo que
   se guarda es el mapa, no que estuvieras aprendiendo cuando guardaste. */
let MAP_APRENDE = false;        // el modo está puesto
let MAP_ESPERA = null;          // destino tocado, esperando a que se mueva un mando
let MAP_UNA_VEZ = false;        // lo abrió el menú de un marcador: se cierra al aprender
/* Los controles pintados AHORA MISMO, por destino: mover el mando físico tiene
   que mover también el de la pantalla, y repintar el mezclador entero a 200 Hz
   no es una opción. Las entradas muertas se tiran al encontrarlas
   —`isConnected`—, igual que hace `sincronizarFader`. */
const MAP_VIVOS = new Map();
/* Los controles pintados que enseñan un parámetro AUTOMATIZABLE, todos —no uno
   por destino como `MAP_VIVOS`: el volumen de una pista está en su cabecera y
   en su tira a la vez—. Cada uno lleva su destino en `data-auto`
   (`param|<canal>|<carril>`) y en `_autoVer(v)` cómo ENSEÑAR un valor, en las
   unidades del carril, sin escribir el proyecto. Ver LOS CONTROLES SIGUEN A LA
   AUTOMATIZACIÓN. Las entradas muertas se tiran al recorrerlo. */
const AUTO_VER = new Set();

/* El canal de un mapeo, en los dos sentidos. */
function mapRef(canal) {
  if (!canal) return null;
  if (canal === P.master) return 'mst';
  return canal.id || null;
}
function mapCanal(ref) {
  if (ref === 'mst') return P.master;
  return (P.tracks || []).find(t => t.id === ref)
    || (P.returns || []).find(r => r.id === ref)
    || (P.vcas || []).find(v => v.id === ref) || null;
}
function mapNombreCanal(ref) {
  if (ref === 'mst') return T('MÁSTER');
  const c = mapCanal(ref);
  return c ? c.name : T('(canal que ya no está)');
}
/* El destino, en texto, para el atributo del control y para el menú. */
function mapDestTexto(d) {
  if (!d) return '';
  if (d.k === 'accion') return 'accion|' + d.que;
  if (d.k === 'marca') return 'marca|' + d.id;
  if (d.k === 'boton') return 'boton|' + d.canal + '|' + d.que + (d.devId ? '|' + d.devId : '');
  return 'param|' + d.canal + '|' + d.lane;
}
function mapDestDe(txt) {
  if (!txt) return null;
  const p = String(txt).split('|');
  if (p[0] === 'accion') return { k: 'accion', que: p[1] };
  if (p[0] === 'marca') return { k: 'marca', id: p[1] };
  if (p[0] === 'boton') return { k: 'boton', canal: p[1], que: p[2], devId: p[3] || null };
  if (p[0] === 'param') return { k: 'param', canal: p[1], lane: p.slice(2).join('|') };
  return null;
}
const mapNombreDev = dv => {
  const m = (typeof DEVICES !== 'undefined' && DEVICES[dv.type])
    || (typeof INSTS !== 'undefined' && INSTS[dv.type])
    || (typeof MIDIFX !== 'undefined' && MIDIFX[dv.type]);
  return (m && m.n) || dv.type;
};
function mapBuscaDev(ref, devId) {
  const c = mapCanal(ref); if (!c || !devId) return null;
  return devPorId(c, devId);
}
/* Cómo se llama un destino, para el menú y para el aviso. */
function mapDestNombre(d) {
  if (!d) return '';
  if (d.k === 'accion') {
    const a = MAP_ACCIONES.find(x => x.k === d.que);
    return T(a ? a.n : d.que);
  }
  if (d.k === 'marca') {
    const m = marcaPorId(d.id);
    return T('Marcador') + ' · ' + (m ? m.n : T('(marcador que ya no está)'));
  }
  if (d.k === 'boton') {
    if (d.que === 'devOn') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : T('dispositivo')) + ' ON/OFF';
    }
    if (d.que === 'dado') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'Randomer') + ' · ' + T('Tirar');
    }
    if (d.que === 'aioneshot' || d.que === 'aioneshotPoner' || d.que === 'aioneshotKit') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'Kit Kreaitor') + ' · ' + T({ aioneshot: 'Generar', aioneshotPoner: 'PONER', aioneshotKit: 'Generar kit' }[d.que]);
    }
    if (d.que === 'automid') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'AutoMid') + ' · ' + T('TRANSCRIBIR');
    }
    if (d.que === 'drumx') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'DrumValuta') + ' · ' + T('PASAR A MIDI');
    }
    if (d.que === 'drumxSep') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'DrumValuta') + ' · ' + T(dv && dxModo(dv) === 1 ? 'ANALIZAR' : 'SEPARAR');
    }
    if (d.que === 'markov' || d.que === 'harmoclip') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : d.que === 'markov' ? 'Markov' : 'HarmoClip') + ' · ' + T(d.que === 'markov' ? 'GENERAR' : 'ARMONIZAR');
    }
    if (d.que === 'tongen') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'TonGen') + ' · ' + T('VOLCAR');
    }
    if (d.que === 'ripper' || d.que === 'ripperMez') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'Ripper') + ' · ' + T(d.que === 'ripper' ? 'TROCEAR' : 'Remezclar');
    }
    if (d.que === 'loopai' || d.que === 'loopaiOir' || d.que === 'loopaiVolcar') {
      const dv = mapBuscaDev(d.canal, d.devId);
      return mapNombreCanal(d.canal) + ' · ' + (dv ? mapNombreDev(dv) : 'Loop Kreaitor') + ' · ' + T({ loopai: 'Generar', loopaiOir: 'Escuchar', loopaiVolcar: 'Volcar' }[d.que]);
    }
    return mapNombreCanal(d.canal) + ' · ' + T(MAP_BOTONES[d.que] || d.que);
  }
  const c = mapCanal(d.canal);
  const l = c ? autoLaneDe(c, d.lane) : null;
  if (!l) return mapNombreCanal(d.canal) + ' · ' + d.lane;
  /* El grupo delante sólo cuando dice algo: «Bajo · Volumen» se lee mejor que
     «Bajo · Mezclador · Volumen», y en cambio «Bajo · 2 · Delay · Tiempo» sin
     el grupo sería un «Tiempo» que no se sabe de quién es. */
  const g = (l.grupo && l.grupo !== 'Mezclador') ? T(l.grupo) + ' · ' : '';
  return mapNombreCanal(d.canal) + ' · ' + g + T(l.n);
}
/* Cómo se llama un MENSAJE, para la lista del menú. */
function mapNombreMsg(m) {
  const t = T(MAP_TIPOS[m.tipo] || m.tipo);
  return t + (m.tipo === 'pb' ? '' : ' ' + m.num) + ' · ' + T('canal ') + ((m.ch | 0) + 1);
}

/* Buscar el mapeo de un mensaje que acaba de llegar. */
function mapBuscar(ch, tipo, num) {
  const L = (P && P.midiMap) || [];
  for (let i = 0; i < L.length; i++) {
    const m = L[i];
    if (m.tipo !== tipo || m.ch !== ch) continue;
    if (tipo !== 'pb' && m.num !== num) continue;
    return m;
  }
  return null;
}

/* --------------------------------------------------------------------------
   APLICAR UN MAPEO
   Se mueve el MODELO y no sólo el audio, que es la diferencia entre un mapeo y
   un modulador: mover el mando físico tiene que ser lo mismo que mover el mando
   de la pantalla — se ve, se guarda y se deshace.
   -------------------------------------------------------------------------- */
/* El deshacer se AGRUPA. Un fader físico manda cien mensajes por segundo y cada
   uno no puede ser una entrada del historial: se apila en el primer mensaje de
   un gesto y el gesto se cierra medio segundo después del último, igual que
   hace el teclado de los mandos. */
let MAP_GESTO = '', MAP_GESTO_T = 0;
function mapGesto(dest) {
  if (MAP_GESTO !== dest) { MAP_GESTO = dest; H.push(); }
  clearTimeout(MAP_GESTO_T);
  MAP_GESTO_T = setTimeout(() => { MAP_GESTO = ''; }, 500);
}
/* Mover el control de la pantalla que corresponde a este destino, si está
   pintado. Es lo que evita repintar: el registro lo llena quien dibuja. */
function mapRefrescar(dest, v) {
  const r = MAP_VIVOS.get(dest);
  if (!r) return;
  if (!r.el || !r.el.isConnected) { MAP_VIVOS.delete(dest); return; }
  try { r.poner(v); } catch (e) { globalThis.calla?.(e) }
}
function mapRegistrar(elem, dest, poner) {
  if (!elem || !dest) return elem;
  elem.dataset.map = dest;
  if (poner) MAP_VIVOS.set(dest, { el: elem, poner });
  /* `poner` enseña un valor sin escribir nada —es lo que usa el mapeo DESPUÉS
     de mover el proyecto—, así que es justo lo que necesita la automatización
     para que el control siga a su carril. */
  if (poner) autoVerRegistrar(elem, dest, poner);
  if (MAP_APRENDE) mapPintarUno(elem);
  return elem;
}

function mapPonerParam(d, n01) {
  const c = mapCanal(d.canal); if (!c) return false;
  const l = autoLaneDe(c, d.lane); if (!l) return false;
  const v = l.deY(1 - clamp(n01, 0, 1));
  const dest = mapDestTexto(d);
  mapGesto(dest);
  /* Con la grabación de automatización armada y sonando, lo que hace el mando
     se escribe además en su carril (ver GRABAR AUTOMATIZACIÓN). */
  const ok = arecToca(c, d.lane, () => mapPonerValor(c, d, v));
  if (ok) mapRefrescar(dest, v);
  return ok;
}
function mapPonerValor(c, d, v) {
  const pr = autoPartes(d.lane);
  if (!pr) {
    /* Con grupo de mezcla, las demás pistas lo siguen en relativo. */
    if (d.lane === 'vol') { const a = +c.vol || 0; c.vol = v; enlaceArrastra(c, 'vol', a, MTR_BOT, MTR_TOP); }
    else if (d.lane === 'pan') { const a = +c.pan || 0; c.pan = v; enlaceArrastra(c, 'pan', a, -1, 1); }
    else if (d.lane.startsWith('send')) { c.sends = c.sends || []; c.sends[+d.lane.slice(4)] = v; }
    else return false;
    E.applyMix(); if (DUSK) invalidar('lanes');      // el nivel que enseña la lista de temas
  } else {
    const r = ponerValorDev(c, pr, v);
    if (!r) return false;
    if (r === 'rehacer') E.rebuild();
  }
  return true;
}
/* PONER UN MANDO DE UN DISPOSITIVO DESDE FUERA DE SU PANEL, con el valor en
   las unidades de su carril. Lo usan el mapeo MIDI y Randomer: el modelo y el
   sonido, por la misma puerta. Devuelve false si el mando no está, 'rehacer'
   si no hay nodo vivo que lo aplique —quien llama reconstruye, una vez— y
   true si ya suena.
   `o.hook` pasa además por el `hook` de la ficha (`ponerParam`): lo pide el
   dado, que mueve modelos y tipos de filtro de un golpe y necesita que el
   modelo nuevo corrija lo que ya no vale. El mapeo no lo pide: un CC llega a
   200 mensajes por segundo y varios `hook` repintan la cadena entera. */
function ponerValorDev(c, pr, v, o) {
  o = o || {};
  const bd = autoBuscaDev(c, pr); if (!bd) return false;
  const dv = bd.dev;
  /* El bypass no es un parámetro: es `dev.on`. Cambia el modelo y el sonido
     por la puerta de siempre (`setDeviceOn`; un MIDI no tiene nodo) y repinta,
     porque el conmutador de la cabecera no sigue un cambio hecho por fuera. */
  if (pr.p === '_on') {
    const nx = v >= 0.5;
    if (!!dv.on === nx) return true;
    dv.on = nx;
    const sinNodo = !devsDe(c, 'midi').includes(dv) && !E.setDeviceOn(dv, nx);
    renderAll();
    return sinNodo ? 'rehacer' : true;
  }
  /* El modelo guarda el valor tal como lo guarda el panel, que no siempre es
     el número del carril: un parámetro de lista guarda su TEXTO y uno con
     escalón guarda un entero. Es la misma conversión que hace
     `autoDestinoDev` para el audio, y tienen que coincidir o el panel diría
     una cosa y sonaría otra. */
  const pm = (bd.meta.p || []).find(x => x.k === pr.p);
  let mv = v;
  if (pm && pm.opts) mv = pm.opts[clamp(Math.round(v), 0, pm.opts.length - 1)];
  else if (pm && (pm.step || pm.sw)) mv = Math.round(v);
  const pad = autoPadPartes(pr.p);
  if (pad) {
    const pd = (dv.params.pads || {})[pad.nota];
    if (pd) pd[pad.k] = mv; else return false;
  } else if (o.hook && pm) ponerParam(dv, pm, mv, null);
  else dv.params[pr.p] = mv;
  /* Un dispositivo MIDI no tiene nodo: el motor lee sus parámetros en cada
     pulso, igual que cuando se mueven desde su panel. */
  if (devsDe(c, 'midi').includes(dv)) return true;
  /* `applyDev` mira el canal SELECCIONADO, y un mapeo puede apuntar al
     dispositivo de otra pista. `autoDestinoDev` ya resuelve el nodo del canal
     que se le diga —es el que usa la automatización— y sabe de pads, de
     listas y de si hay un AudioParam detrás. */
  const dst = E.autoDestinoDev(c, pr);
  if (!dst) return 'rehacer';
  if (dst.set) dst.set(v);
  else if (dst.p) {
    const f = dst.f || (x => x);
    try {
      dst.p.cancelScheduledValues(ctx.currentTime);
      /* Con rampa corta y no de golpe: a 200 Hz un salto seco por mensaje es
         un chasquido en cada uno. 5 ms es lo mismo que usa el planificador. */
      dst.p.setTargetAtTime(f(v), ctx.currentTime, 0.005);
    } catch (e) { try { dst.p.value = f(v); } catch (e2) { globalThis.calla?.(e2) } }
  }
  return true;
}
/* Un botón se dispara con el mensaje POR ENCIMA DE LA MITAD y no con cualquier
   mensaje: una nota con velocidad 0 es un Note-Off disfrazado y un CC de botón
   manda 127 al pulsar y 0 al soltar. Sin este umbral, cada pulsación conmutaba
   dos veces y no pasaba nada. */
function mapPonerBoton(d, n01) {
  if (n01 < 0.5) return true;                 // aceptado y consumido, sin hacer nada
  const c = mapCanal(d.canal); if (!c) return false;
  /* El dado de Randomer: la misma tirada que su botón, con su deshacer y su
     aviso. Se repinta YA para que gire el dado que se ve. */
  if (d.que === 'dado') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'randomer') return false;
    if (rndDisparar(dv)) { renderAll(); repintarYa(); rndAnimar(dv); }
    return true;
  }
  /* GENERAR, PONER y GENERAR KIT de Kit Kreaitor, como sus botones: GENERAR y
     GENERAR KIT, pulsados mientras generan, cancelan. */
  if (d.que === 'aioneshot' || d.que === 'aioneshotPoner' || d.que === 'aioneshotKit') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'aioneshot') return false;
    if (d.que === 'aioneshotPoner') aioPoner(dv);
    else if (LAI.enMarcha && LAI.enMarcha.devId === dv.id) laiCancelar();
    else if (d.que === 'aioneshot') aioGenerar(dv); else aioKit(dv);
    return true;
  }
  /* TRANSCRIBIR de AutoMid, como su botón. */
  if (d.que === 'automid') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'automid') return false;
    amdTranscribir(dv);
    return true;
  }
  /* PASAR A MIDI y SEPARAR (o ANALIZAR) de DrumValuta, como sus botones. */
  if (d.que === 'drumx' || d.que === 'drumxSep') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'drumx') return false;
    if (d.que === 'drumx') dxReemplazar(dv); else dxSeparar(dv.id);
    return true;
  }
  /* GENERAR de Markov y ARMONIZAR de HarmoClip, como sus botones. */
  if (d.que === 'markov' || d.que === 'harmoclip') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== d.que) return false;
    if (d.que === 'markov') mkvGenerarClip(dv); else hcArmonizar(dv);
    return true;
  }
  /* VOLCAR de TonGen, como su botón. */
  if (d.que === 'tongen') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'tongen') return false;
    tgVolcar(dv);
    return true;
  }
  /* TROCEAR y REMEZCLAR de Ripper, como sus botones. */
  if (d.que === 'ripper' || d.que === 'ripperMez') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'ripper') return false;
    if (d.que === 'ripper') ripTrocear(dv); else ripRemezclar(dv);
    return true;
  }
  /* GENERAR de Loop Kreaitor: como su botón; con una generación en marcha, la cancela. */
  if (d.que === 'loopai') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'loopai') return false;
    if (LAI.enMarcha && LAI.enMarcha.devId === dv.id) laiCancelar(); else laiGenerar(dv);
    return true;
  }
  /* ESCUCHAR y VOLCAR de Loop Kreaitor, como sus botones: para generar loops al vuelo
     sin tocar el ratón. */
  if (d.que === 'loopaiOir' || d.que === 'loopaiVolcar') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv || dv.type !== 'loopai') return false;
    if (d.que === 'loopaiOir') laiEscuchar(dv); else laiVolcar(dv);
    return true;
  }
  if (d.que === 'devOn') {
    const dv = mapBuscaDev(d.canal, d.devId); if (!dv) return false;
    H.push();
    dv.on = !dv.on;
    if (!E.setDeviceOn(dv, dv.on)) E.rebuild();
  } else if (d.que === 'mute') { H.push(); c.mute = !c.mute; enlaceConmutar(c, 'mute', c.mute); E.applyMix(); }
  else if (d.que === 'solo') { H.push(); c.solo = !c.solo; enlaceConmutar(c, 'solo', c.solo); E.applyMix(); }
  else if (d.que === 'arm') { c.arm = !c.arm; enlaceConmutar(c, 'arm', c.arm); }   // armar no entra en el historial, igual que en la tira
  else return false;
  renderAll();
  return true;
}
function mapPonerAccion(d, n01) {
  if (n01 < 0.5) return true;
  const q = d.que;
  if (q === 'play') { if (E && E.playing) stop(); else play(); }
  else if (q === 'stop') stop();
  else if (q === 'rec') toggleRec();
  else if (q === 'loop') { const b = $('#bLoop'); if (b) b.click(); }
  else if (q === 'inicio') { E.startBeat = 0; setPlayhead(); }
  else if (q === 'metro') { const b = $('#bMet'); if (b) b.click(); }
  else return false;
  return true;
}
function mapAplicar(m, n01) {
  const d = m.destino;
  if (!d) return false;
  if (d.k === 'param') return mapPonerParam(d, n01);
  if (d.k === 'boton') return mapPonerBoton(d, n01);
  if (d.k === 'accion') return mapPonerAccion(d, n01);
  /* Un marcador es un botón: salta con el mensaje por encima de la mitad. */
  if (d.k === 'marca') { if (n01 >= 0.5) { const mk = marcaPorId(d.id); if (!mk) return false; marcaIr(mk); } return true; }
  return false;
}

/* --------------------------------------------------------------------------
   TOCAR Y MOVER
   El gesto entero: se pone el modo, se pulsa el control de la pantalla y se
   mueve el mando físico. No hay diálogo, ni lista de parámetros, ni un campo
   donde escribir un número de CC — que es como se hacía esto antes de que los
   secuenciadores aprendieran a mirar lo que llega.

   El destino de un control sale de DÓNDE ESTÁ PINTADO y no de una tabla: un
   mando de dispositivo es `DEV_EN_PANEL` más su clave, y ese mismo destino es
   el que usa la automatización para marcarlo y para moverlo (`AUTO_VER`). Por
   eso un dispositivo nuevo es mapeable el día que se escribe, sin tocar esto.
   -------------------------------------------------------------------------- */
function mapDestDeMando(k) {
  const dev = DEV_EN_PANEL;
  if (!dev || !k) return '';
  const ch = curChannel(); if (!ch || !ch.t) return '';
  const ref = mapRef(ch.t); if (!ref) return '';
  return 'param|' + ref + '|' + autoClave(dev, k);
}
/* El destino de un mando de PAD —Drammar, FMDrums, PeakDrums—. Se dibujan al
   elegir el pad y no al construir el panel, así que `DEV_EN_PANEL` ya no dice
   de quién son: se escribe con la clave del carril de pad, «36/tim». Con él
   se mapean, se graban y se marcan como cualquier otro mando. */
function mapDestPad(dev, nota, k) {
  const t = (P.tracks || []).find(x => x.inst === dev);
  const ref = t ? mapRef(t) : null;
  return ref ? 'param|' + ref + '|' + autoClave(dev, nota + '/' + k) : '';
}
function mapPintarUno(elem) {
  const d = elem.dataset.map;
  const hay = (P.midiMap || []).some(m => mapDestTexto(m.destino) === d);
  elem.classList.toggle('mapeado', hay);
  elem.classList.toggle('mapesp', MAP_ESPERA === d);
}
function mapPintar() {
  document.querySelectorAll('[data-map]').forEach(e => {
    if (!MAP_APRENDE) { e.classList.remove('mapeado', 'mapesp'); return; }
    mapPintarUno(e);
  });
  const av = $('#mapAviso');
  if (!MAP_APRENDE) { if (av) av.remove(); return; }
  const caja = av || document.body.appendChild(el('div', '', ''));
  caja.id = 'mapAviso';
  caja.textContent = MAP_ESPERA
    ? T('MAPEO MIDI · ') + mapDestNombre(mapDestDe(MAP_ESPERA)) + T(' — mueve el mando físico (⌫ lo quita, Esc cancela)')
    : T('MAPEO MIDI · pulsa el control que quieras asignar');
}
function mapModo(on) {
  const nx = on === undefined ? !MAP_APRENDE : !!on;
  if (nx === MAP_APRENDE) { mapPintar(); return; }
  MAP_APRENDE = nx; MAP_ESPERA = null; MAP_UNA_VEZ = false;
  document.body.classList.toggle('mapmodo', MAP_APRENDE);
  mapPintar();
  toast(MAP_APRENDE
    ? T('Mapeo MIDI: pulsa un control y mueve el mando físico')
    : T('Mapeo MIDI apagado'));
}
/* El clic, EN CAPTURA y frenado del todo: dentro del modo, pulsar un fader lo
   elige para mapear y no lo mueve. Sin `stopImmediatePropagation` el mando
   seguía girando debajo y se quedaba en otro valor por haberlo asignado. */
function mapClic(e) {
  if (!MAP_APRENDE) return;
  const c = e.target && e.target.closest && e.target.closest('[data-map]');
  if (!c) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.type !== 'pointerdown') return;          // el click y el dblclick sólo se frenan
  const d = c.dataset.map;
  MAP_ESPERA = (MAP_ESPERA === d) ? null : d;    // volver a pulsarlo lo suelta
  mapPintar();
}
['pointerdown', 'click', 'dblclick'].forEach(t =>
  document.addEventListener(t, mapClic, true));

/* Quitar el mapeo del control elegido, o salir. Va en captura por lo mismo:
   ⌫ es «borrar el clip» en el arreglo, y aquí no puede serlo. */
document.addEventListener('keydown', e => {
  if (!MAP_APRENDE) return;
  if (e.key === 'Escape') {
    e.preventDefault(); e.stopImmediatePropagation();
    if (MAP_ESPERA && !MAP_UNA_VEZ) { MAP_ESPERA = null; mapPintar(); } else mapModo(false);
    return;
  }
  if ((e.key === 'Backspace' || e.key === 'Delete') && MAP_ESPERA) {
    e.preventDefault(); e.stopImmediatePropagation();
    const d = MAP_ESPERA, antes = (P.midiMap || []).length;
    H.push();
    P.midiMap = (P.midiMap || []).filter(m => mapDestTexto(m.destino) !== d);
    MAP_ESPERA = null; mapPintar();
    toast(P.midiMap.length < antes ? T('Mapeo quitado') : T('Ese control no tenía mapeo'));
  }
}, true);

/* Lo que llega del mando físico mientras hay un control esperando.
   DOS reglas de unicidad, y las dos hacen falta: un destino no puede tener dos
   mandos —el segundo pisaría al primero sin que se vea— y un mando no puede
   mover dos cosas —moverlo daría un salto en dos sitios a la vez—. Así que
   asignar limpia las dos direcciones antes de escribir. */
function mapAprender(ch, tipo, num) {
  if (!MAP_ESPERA) return false;
  const dest = MAP_ESPERA;
  const d = mapDestDe(dest); if (!d) return false;
  H.push();
  const fuera = (P.midiMap || []).filter(m =>
    mapDestTexto(m.destino) === dest
    || (m.ch === ch && m.tipo === tipo && (tipo === 'pb' || m.num === num)));
  P.midiMap = (P.midiMap || []).filter(m => fuera.indexOf(m) < 0);
  P.midiMap.push({ ch, tipo, num, destino: d });
  MAP_ESPERA = null;
  /* El que abrió un marcador desde su menú se cierra solo (ver MARCADORES EN
     TECLAS DE FUNCIÓN Y EN MANDOS MIDI). */
  if (MAP_UNA_VEZ) { MAP_UNA_VEZ = false; MAP_APRENDE = false; document.body.classList.remove('mapmodo'); }
  mapPintar();
  toast(mapNombreMsg({ ch, tipo, num }) + ' → ' + mapDestNombre(d)
    + (fuera.length ? '  (' + fuera.length + T(' mapeo(s) sustituido(s)') + ')' : ''), 4000);
  return true;
}
/* La puerta de entrada: devuelve true si el mensaje era de un mapeo y no tiene
   que seguir su camino hacia el instrumento de la pista armada. Un mando
   mapeado deja de ser una nota. */
function mapEntrada(st, d1, d2) {
  const cmd = st & 0xf0, ch = st & 0x0f;
  let tipo = null, num = 0, v = 0;
  if (cmd === 0xB0) { tipo = 'cc'; num = d1; v = d2 / 127; }
  else if (cmd === 0xE0) { tipo = 'pb'; num = 0; v = ((d2 << 7) | d1) / 16383; }
  else if (cmd === 0x90) { tipo = 'nota'; num = d1; v = d2 / 127; }
  else if (cmd === 0x80) { tipo = 'nota'; num = d1; v = 0; }
  else return false;
  /* Aprender con un NOTE-OFF asignaría el botón al soltarlo y no al pulsarlo,
     y con un CC a cero asignaría el fader al llegar abajo. Se aprende con algo
     que se mueve; la rueda de tono en reposo manda 0.5 y también vale. */
  if (MAP_APRENDE && MAP_ESPERA && (tipo === 'pb' || v > 0)) {
    if (mapAprender(ch, tipo, num)) return true;
  }
  const m = mapBuscar(ch, tipo, num);
  if (!m) return false;
  mapAplicar(m, v);
  return true;
}

/* Cambiar la regla es una acción del proyecto: entra en el historial y se
   aplica a todos los canales de golpe. No hace falta reconstruir el grafo: los
   nodos de compensación ya están puestos y sólo cambia su ganancia. */
function ponerPanLaw(i) {
  const n = clamp(Math.round(i), 0, PAN_LEYES.length - 1);
  if (Math.round(P.panLaw || 0) === n) return;
  H.push();
  P.panLaw = n;
  E.applyMix();
  if (E.playing) E.limpiarAutomatizacion();   // las rampas viejas llevan la ley anterior
  renderAll();
  toast(T('Regla de panorama: ') + PAN_LEY_NOMBRE[n]
    + (n ? ' en los extremos' : ' — panoramizar no baja el nivel'));
}

/* Bloqueo de fase del fluxing para todo el proyecto. Sólo mueve los clips de
   Phase Vocoder que siguen al proyecto (plock 0); los que lo deciden ellos se
   quedan como están. Con el transporte en marcha se reprograman sus pistas,
   para oír el cambio sin esperar a la vuelta del bucle. */
function ponerPlockProyecto() {
  H.push();
  P.plock = P.plock ? 0 : 1;
  const pistas = (P.tracks || []).filter(t => (t.clips || []).some(c => c.algo === 'pv' && !(c.wp && c.wp.plock)));
  if (E && E.playing && pistas.length) E.repicarClips(null, pistas);
  renderAll();
  toast(T(P.plock ? 'Bloqueo de fase puesto en los clips de Phase Vocoder que siguen al proyecto'
    : 'Bloqueo de fase quitado en los clips de Phase Vocoder que siguen al proyecto'));
}

/* Los cuatro del mezclador, aparte: son los que más se piden por su clave
   —«vol», «pan», «send0»— y resolverlos no puede costar fabricar los setenta y
   ocho carriles del canal entero. */
function autoLanesMezclador(canal) {
  const l = [
    { k: 'vol', n: 'Volumen', grupo: 'Mezclador', min: MTR_BOT, max: MTR_TOP, def: 0, u: ' dB',
      aY: v => 1 - meterNorm(v), deY: y => clamp(meterDb(1 - y), MTR_BOT, MTR_TOP), fmt: v => v.toFixed(1) },
    { k: 'pan', n: 'Paneo', grupo: 'Mezclador', min: -1, max: 1, def: 0, u: '',
      aY: v => (1 - v) / 2, deY: y => clamp(y * -2 + 1, -1, 1), fmt: v => (v === 0 ? 'C' : (v < 0 ? 'I' : 'D') + Math.round(Math.abs(v) * 100)) }
  ];
  if (esVca(canal)) return l.slice(0, 1);          // un VCA sólo tiene volumen
  if (DUSK) return DK.carriles(l);                 // los de DUSKing: nivel y paneo
  if (canal && canal.sends) (P.returns || []).forEach((r, i) => l.push({
    k: 'send' + i, n: T('Envío ') + String.fromCharCode(65 + i), grupo: 'Mezclador', min: 0, max: 1, def: 0, u: '',
    aY: v => 1 - v, deY: y => clamp(1 - y, 0, 1), fmt: v => Math.round(v * 100) + '%'
  }));
  return l;
}
function autoLanes(canal) {
  const l = autoLanesMezclador(canal);
  autoDispositivos(canal).forEach(({ dev, meta, grupo }) => {
    (meta.p || []).forEach(p => { if (autoAutomatizable(p) && (!p.siDev || p.siDev(dev))) l.push(autoLaneDeParam(dev, p, grupo)); });   // `siDev`: sólo si ese dispositivo lo usa (la ranura puesta de un plugin)
  });
  return l;
}
/* Resolver UN carril sin construir los demás. `autoLanes` fabrica un objeto
   por cada mando del canal —con un instrumento grande son setenta y ocho— y
   pedirle uno solo para saber su nombre salía carísimo cuando se hace por
   pista y en cada repintado: medido, la cabecera pasaba de 26 a 53 ms con
   treinta pistas. */
function autoLaneDe(canal, k) {
  const pr = autoPartes(k);
  if (!pr) return autoLanesMezclador(canal).find(x => x.k === k);   // vol, pan, envíos
  const d = autoBuscaDev(canal, pr);
  if (!d) return null;
  const p = (d.meta.p || []).find(x => x.k === pr.p);
  return (p && autoAutomatizable(p)) ? autoLaneDeParam(d.dev, p, d.grupo) : null;
}
const autoLane = (canal, k) => autoLaneDe(canal, k);
/* Nombre del grupo al que pertenece una clave, sin fabricar ningún carril */
function autoGrupoDe(canal, k) {
  const pr = autoPartes(k);
  if (!pr) return 'Mezclador';
  const d = autoBuscaDev(canal, pr);
  return d ? d.grupo : null;
}
/* Los grupos y CUÁLES tienen datos escritos, mirando las claves de `canal.auto`
   —que son pocas— en vez de recorrer todos los mandos posibles. */
function autoGruposLigeros(canal) {
  const gs = ['Mezclador'].concat(autoDispositivos(canal).map(x => x.grupo));
  const con = new Set();
  const auto = canal && canal.auto;
  if (auto) for (const k in auto) {
    if (!auto[k] || !auto[k].length) continue;
    const g = autoGrupoDe(canal, k);
    if (g) con.add(g);
  }
  return gs.map(n => ({ n, datos: con.has(n) }));
}
/* Los carriles de un canal, agrupados por categoría y en el orden en que se
   declaran: Mezclador primero, luego el instrumento y luego la cadena. */
function autoGrupos(canal) {
  const g = [], por = new Map();
  autoLanes(canal).forEach(l => {
    const n = l.grupo || 'Otros';
    if (!por.has(n)) { por.set(n, []); g.push({ n, lanes: por.get(n) }); }
    por.get(n).push(l);
  });
  return g;
}

/* ---------- mostrar u ocultar la automatización con una tecla ----------
   Como en Live y en Logic: `A` enseña u oculta los carriles de todas las
   pistas de golpe. `t.autoView` sigue siendo QUÉ carril se ve —null es
   oculto—, así que al ocultar se guarda esa elección en un campo de sesión
   —los que empiezan por guion bajo no se guardan en el archivo— y al volver a
   enseñarla cada pista recupera el carril que tenía, no uno cualquiera. */
/* Sólo las pistas: los carriles viven en el arreglo, y los retornos y el
   máster no tienen fila ahí. Su automatización existe en el modelo y suena,
   pero no hay dónde dibujarla. */
function autoCanales() { return (P.tracks || []).filter(Boolean); }
function autoVisible() { return autoCanales().some(t => t && t.autoView); }
function autoPorDefecto(t) {
  const ls = autoLanes(t);
  const conPuntos = ls.find(l => t.auto && t.auto[l.k] && t.auto[l.k].length);
  return (conPuntos || ls[0]).k;
}
function alternarAutomatizacion(soloEsta) {
  /* Un retorno o el máster no tienen fila en el arreglo: pedir su carril por
     separado no puede enseñar nada, así que se dice en vez de no hacer nada. */
  if (soloEsta && !(P.tracks || []).includes(soloEsta)) {
    toast('Los carriles se dibujan en el arreglo: los retornos y el máster no tienen fila ahí');
    return;
  }
  const cs = soloEsta ? [soloEsta] : autoCanales();
  const encender = !cs.some(t => t && t.autoView);
  cs.forEach(t => {
    if (!t) return;
    if (encender) t.autoView = t._autoPrev || autoPorDefecto(t);
    else { if (t.autoView) t._autoPrev = t.autoView; t.autoView = null; }
  });
  // los carriles sólo existen en el arreglo: enseñarlos desde el mezclador y
  // dejar al usuario mirando otra vista sería enseñarlos a nadie
  if (encender && V.view !== 'arr' && !soloEsta) $('#vArr').click();
  renderHeads(); renderLanes(); renderMixer();
  toast(soloEsta
    ? (encender ? 'Automatización de «' + soloEsta.name + '» a la vista' : 'Automatización de «' + soloEsta.name + '» oculta')
    : (encender ? 'Automatización a la vista · A para ocultarla' : 'Automatización oculta · A para verla'));
}
/* valor estático del canal para ese parámetro, que es el punto de partida
   cuando se crea un carril desde cero */
function autoEstatico(canal, k) {
  if (k === 'vol') return canal.vol || 0;
  if (k === 'pan') return canal.pan || 0;
  if (k.startsWith('send')) return (canal.sends || [])[+k.slice(4)] || 0;
  const pr = autoPartes(k);
  if (pr) {
    const d = autoBuscaDev(canal, pr);
    if (!d) return 0;
    if (pr.p === '_on') return d.dev.on ? 1 : 0;
    const pad = autoPadPartes(pr.p);
    if (pad) {
      const pd = (d.dev.params.pads || {})[pad.nota];
      return pd ? (+pd[pad.k] || 0) : 0;
    }
    const p = (d.meta.p || []).find(x => x.k === pr.p);
    const v = d.dev.params ? d.dev.params[pr.p] : undefined;
    if (p && p.opts) return Math.max(0, p.opts.indexOf(v));
    return +v || 0;
  }
  return 0;
}
/* Un carril cuyo dispositivo ya no está —se borró de la cadena, o se cambió de
   instrumento— no tiene nada que mover. Se retira al abrir el proyecto y al
   quitar un dispositivo, en vez de quedarse como un carril fantasma que no
   suena y que el selector no sabe nombrar. */
function autoPodar(canal) {
  if (!canal) return 0;
  let vivos = null;
  const vive = k => (vivos || (vivos = new Set(autoLanes(canal).map(l => l.k)))).has(k);
  let fuera = 0;
  if (canal.auto) Object.keys(canal.auto).forEach(k => {
    if (vive(k)) return;
    fuera++; delete canal.auto[k];
    if (canal.autoView === k) canal.autoView = null;
    if (canal._autoPrev === k) canal._autoPrev = null;
  });
  /* Y los de sus clips —arreglo y Lanzador— (AUTO_CLIPS): un clip no
     automatiza lo que su pista ya no tiene. Sin esto, el selector del editor
     seguía ofreciendo el carril de un dispositivo borrado con su clave en
     crudo (8-dic-2026). */
  const clip = cl => {
    if (!cl || !cl.auto) return;
    Object.keys(cl.auto).forEach(k => { if (!vive(k)) { fuera++; delete cl.auto[k]; } });
  };
  (canal.clips || []).forEach(clip);
  (canal.slots || []).forEach(clip);
  return fuera;
}
/* ---------- historial ---------- */
/* FOTOS POR PISTA (19-dic-2026, la prueba del proyecto de una hora). Cada paso
   de deshacer era el proyecto entero en un texto: con 200 pistas, 33 MB por
   paso, cien pasos llevaban la página a 3,5 GB y la Bitácora volvía a leer dos
   fotos enteras en cada cambio. Ahora una foto es el proyecto SIN sus pistas
   (`a` y `z`, lo de antes y lo de después de "tracks") y cada pista en su propio
   texto (`p`), y lo que no ha cambiado desde la foto anterior es EL MISMO
   texto: un paso sólo ocupa las pistas que tocó, y comparar dos fotos es mirar
   qué pistas no son el mismo texto. `String(foto)` es, carácter a carácter, lo
   que daba `H.snapshot()`, que sigue igual para quien quiera el texto entero.
   `p === null`: una foto entera en `a` (un proyecto sin lista de pistas). */
class FotoP {
  constructor(a, z, p, ids, conIds) { this.a = a; this.z = z; this.p = p; this.ids = ids; this.conIds = conIds; Object.freeze(this); }
  toString() { return this.p ? this.a + '[' + this.p.join(',') + ']' + this.z : this.a; }
  toJSON() { return String(this); }
}
const H_SIN_ = function (k, v) { return k.startsWith('_') ? undefined : v; };
const H = {
  u: [], r: [], max: 100, _ult: null,
  snapshot() { return JSON.stringify(P, (k, v) => k.startsWith('_') ? undefined : v); },
  /* La foto de ahora. Reaprovecha los textos de la última foto (y de la de
     arriba del deshacer) para las pistas que no han cambiado y, si no ha
     cambiado nada, devuelve esa misma foto. */
  foto() {
    const ts = P && P.tracks;
    if (!Array.isArray(ts)) { const f = new FotoP(this.snapshot(), '', null, null, false); this._ult = f; return f; }
    const marca = '\u0002pistas' + Math.random().toString(36).slice(2) + '\u0002';
    const cab = JSON.stringify(P, function (k, v) { return this === P && k === 'tracks' ? marca : H_SIN_(k, v); });
    const q = JSON.stringify(marca), i = cab.indexOf(q);
    if (i < 0 || cab.indexOf(q, i + 1) >= 0) { const f = new FotoP(this.snapshot(), '', null, null, false); this._ult = f; return f; }
    const a = cab.slice(0, i), z = cab.slice(i + q.length);
    const previas = [this._ult, this.u[this.u.length - 1]].filter(f => f && f.p);
    const viejo = new Map();
    previas.forEach(f => f.ids.forEach((id, j) => { const k = typeof id === 'string' ? id : '#' + j; if (!viejo.has(k)) viejo.set(k, []); viejo.get(k).push(f.p[j]); }));
    const ids = new Array(ts.length), p = new Array(ts.length), vistos = new Set();
    let conIds = ts.length > 0;
    for (let j = 0; j < ts.length; j++) {
      const t = ts[j];
      let s = JSON.stringify(t, H_SIN_); if (s === undefined) s = 'null';
      const id = t && typeof t === 'object' ? t.id : undefined;
      ids[j] = id;
      if (!(t && typeof t === 'object' && !Array.isArray(t) && typeof id === 'string') || vistos.has(id)) conIds = false;
      vistos.add(id);
      const cand = viejo.get(typeof id === 'string' ? id : '#' + j);
      if (cand) { const v = cand.find(x => x === s); if (v !== undefined) s = v; }
      p[j] = s;
    }
    for (const f of previas) {
      if (f.a === a && f.z === z && f.p.length === p.length && f.p.every((x, j) => x === p[j])) { this._ult = f; return f; }
    }
    const f = new FotoP(previas[0] && previas[0].a === a ? previas[0].a : a, previas[0] && previas[0].z === z ? previas[0].z : z, p, ids, conIds);
    this._ult = f;
    return f;
  },
  esFoto: x => x instanceof FotoP,
  /* Una foto partida en pistas (las que se pueden comparar pista a pista). */
  esPartida: x => x instanceof FotoP && !!x.p,
  texto: x => typeof x === 'string' ? x : String(x),
  /* El proyecto de una foto (o de un texto), como objeto nuevo. */
  objeto(x) {
    if (!(x instanceof FotoP)) return JSON.parse(x);
    if (!x.p) return JSON.parse(x.a);
    const o = JSON.parse(x.a + '[]' + x.z);
    o.tracks = x.p.map(s => JSON.parse(s));
    return o;
  },
  /* ¿Las dos fotos son el mismo proyecto? Como comparar los textos enteros. */
  igual(x, y) {
    if (x === y) return true;
    if (x == null || y == null) return false;
    if (x instanceof FotoP && y instanceof FotoP && x.p && y.p)
      return x.a === y.a && x.z === y.z && x.p.length === y.p.length && x.p.every((s, j) => s === y.p[j]);
    return String(x) === String(y);
  },
  /* Las etiquetas de los pasos que ya no están en ningún sitio se sueltan:
     antes se quedaban hasta abrir el panel del Historial, cada una con su foto. */
  podarEtq() {
    const m = this.etq;
    if (!m || m.size <= 8) return;
    const vivas = new Set(this.u.concat(this.r)); vivas.add(this._ult);
    const B = typeof BIT !== 'undefined' ? BIT : null;
    if (B) { vivas.add(B.ult); vivas.add(B.antUlt); (B.cola || []).forEach(x => vivas.add(x.s)); }
    [...m.keys()].forEach(k => { if (!vivas.has(k)) m.delete(k); });
  },
  push(etiqueta) {
    const antes = this.foto();
    if (typeof bitApuntar === 'function') bitApuntar(antes, 'u');   // BITÁCORA
    this.u.push(antes);
    if (etiqueta && this.etq) this.etq.set(antes, { txt: etiqueta });
    if (this.u.length > this.max) this.u.shift();
    this.r.length = 0; this.podarEtq(); this.badge();
    // H.push() precede a todo cambio deshacible: es el único sitio donde hace
    // falta engancharse para saber que hay trabajo sin guardar
    if (typeof marcarModificado === 'function') marcarModificado();
    // y el mezclador oculto, que ya no se pinta sin verse, sabe que hay algo
    // nuevo (ver «LO QUE NO SE VE, CUANDO SE VEA»)
    if (typeof invalidarOculto === 'function') invalidarOculto();
  },
  /* Suelta las N últimas entradas de deshacer.
     Un doble clic sobre un control que ya reacciona al clic —un conmutador—
     llega DESPUÉS de sus dos clics, y cada uno de esos clics ya ha apilado su
     propio estado. Sin esto, restablecer un conmutador costaría tres ⌘Z para
     volver a donde estabas. Se suelta lo sobrante y queda la entrada del primer
     clic, que es justo el estado anterior a todo el gesto. */
  soltar(n) {
    while (n-- > 0 && this.u.length) this.u.pop();
    this.r.length = 0; this.badge();
  },
  /* Firma de la TOPOLOGÍA del grafo: qué pistas hay, en qué orden, con qué
     instrumento y qué cadena de dispositivos. Si no cambia, deshacer es un
     cambio de datos y no hace falta reconstruir nada. */
  topologia(o) {
    /* Un Rack lleva su topología dentro: sus ramas, cada una con sus
       cadenas. Sin ramas la firma es la de siempre, carácter a carácter. */
    const ramas = d => { const rs = devRamas(d); return rs.length ? '[' + rs.map(r => r.id + '|' + (r.inst ? r.inst.type + ':' + r.inst.id + ramas(r.inst) : '-') + '|' + cad(r.chain) + '|' + cad(r.midiChain)).join(';') + ']' + (d.rep ? '~' + d.rep : '') : ''; };
    /* UN CAMBIO, SU PISTA: y de qué pista se dispara su cadena lateral (es
       una conexión del grafo: deshacerla dejaba la fuente de después). */
    const cad = l => (l || []).map(d => d.type + ':' + d.id + (d.on === false ? '·off' : '') + (d.sc != null ? '>' + d.sc : '') + ramas(d)).join(',');
    const canal = t => t.id + '|' + t.type + '|' + (t.inst ? t.inst.type + ':' + t.inst.id + ramas(t.inst) : '-') +
      '|' + cad(t.chain) + '|' + cad(t.midiChain) + '|' + (t.out == null ? '-' : t.out) + '|' + (t.cue ? 1 : 0)
      + '|' + (t.vcas || []).join(',');
    /* Los VCA y a cuáles sigue cada canal también: son nodos que montar. */
    return (o.tracks || []).map(canal).join('§') + '¶' +
      (o.returns || []).map(canal).join('§') + '¶' + cad(o.master && o.master.chain) + '¶' + (o.vcas || []).map(v => v.id).join(',');
  },
  /* SÓLO LO QUE CAMBIA (20-dic-2026): los ids de las pistas que no son el
     mismo texto en las dos fotos (las que llegan, las que se van y las que
     cambian), o null si no se sabe: fotos sin partir, o algo fuera de las
     pistas (retornos, máster, VCA, tempo…) que cambia. */
  cambian(x, y) {
    if (!(x instanceof FotoP && y instanceof FotoP && x.p && y.p && x.conIds && y.conIds)) return null;
    if (x.a !== y.a || x.z !== y.z) return null;
    const m = new Map(); x.ids.forEach((id, j) => m.set(id, x.p[j]));
    const c = new Set();
    y.ids.forEach((id, j) => { if (m.get(id) !== y.p[j]) c.add(id); m.delete(id); });
    m.forEach((_, id) => c.add(id));
    return c;
  },
  /* `ahora`: la foto de lo de ahora, si se acaba de sacar (deshacer y
     rehacer): con ella, sólo se vuelve a mandar al motor lo de las pistas que
     cambian. */
  apply(str, ahora) {
    const nuevo = this.objeto(str);
    const cambian = E && ahora ? this.cambian(ahora, str) : null;
    /* Antes esto llamaba a stop() y a E.rebuild() pasara lo que pasara: deshacer
       un empujón de nota paraba el transporte y reconstruía todos los
       AudioWorkletNode, con su chasquido. Ahora sólo se reconstruye cuando la
       topología del grafo ha cambiado de verdad —una pista, un dispositivo, un
       instrumento—; para todo lo demás basta con reponer el modelo, volcar los
       parámetros a los nodos que ya existen y re-planificar. */
    /* UN CAMBIO, SU PISTA (19-dic-2026): `topologia` no ve el grupo al que
       sale una pista, si está congelada, si es una Drum Aux ni a qué aparato
       MIDI toca, y lo montado (`firmaResto`) sí: deshacer «meter en un grupo»
       dejaba el grafo con la ruta de después. */
    const mismaTopo = E && this.topologia(nuevo) === this.topologia(P) && (!E._firmaResto || firmaResto(nuevo) === E._firmaResto);
    const sonaba = E && E.playing;
    /* Si la topología cambió hay que reconstruir el grafo, y eso obliga a
       parar. Lo que no hay que hacer es dejar el cabezal donde caiga: se
       apunta dónde estaba y se vuelve a arrancar desde ahí, así deshacer un
       «añadir dispositivo» en mitad de una escucha no te manda al compás 1. */
    const dondeIba = sonaba ? E.position() : null;
    /* CADENAS EN CALIENTE (3-dic-2026): si lo único que cambia es una cadena
       de audio —deshacer «poner un efecto», «quitarlo», «moverlo»—, ni se para
       ni se reconstruye: se rehacen esas cadenas y sigue sonando. */
    const soloCadenas = !mismaTopo && !!E && !!E.cadenasCaben && E.cadenasCaben(nuevo);
    if (!mismaTopo && !soloCadenas) {
      if (sonaba) stop();
      P = nuevo; E.P = P; tempoInvalidar(); E.rebuild();
      if (sonaba) { E.startBeat = dondeIba; play(dondeIba); }
    } else {
      P = nuevo; E.P = P; tempoInvalidar();
      E.refrescarParams(cambian);
      if (E.envioPreAlDia) E.envioPreAlDia();      // el PRE/POST de los retornos (no es topología)
      if (soloCadenas) E.rehacerCadenas();
      /* Lo que cuelga del grafo por fuera —la monitorización de las entradas
         y la ruta de los ExtInsert— depende de datos que deshacer acaba de
         cambiar: se vuelve a enganchar como tras reconstruir. */
      if (E.onRebuild) E.onRebuild();
      /* Con lo que cambia, sólo esas pistas: repicar todas callaba las notas
         de todas (panic) y volvía a mandar el audio de todas. */
      if (sonaba) {
        if (!cambian) E.repicarClips(null, null);
        else { const ts = P.tracks.filter(t => cambian.has(t.id)); if (ts.length) E.repicarClips(null, ts); }
      }
    }
    NSEL.clear();
    V.selTrack = clamp(V.selTrack, -1, P.tracks.length - 1);
    // deshacer puede haberse llevado pistas por delante: fuera los ids muertos
    if (V.pistasSel.size) {
      const vivos = new Set(P.tracks.map(t => t.id));
      [...V.pistasSel].forEach(id => { if (!vivos.has(id)) V.pistasSel.delete(id); });
    }
    syncTop(); renderAll(); this.badge();
    if (DUSK) DK.asentado();
    if (str instanceof FotoP) this._ult = str;      // lo de ahora es esa foto: la siguiente la reaprovecha
  },
  undo() {
    if (!this.u.length) { toast('Nada que deshacer'); return; }
    const ahora = this.foto(); this.r.push(ahora); this.apply(this.u.pop(), ahora); toast('Deshecho');
    if (typeof marcarModificado === 'function') marcarModificado();
  },
  redo() {
    if (!this.r.length) { toast('Nada que rehacer'); return; }
    const ahora = this.foto(); this.u.push(ahora); this.apply(this.r.pop(), ahora); toast('Rehecho');
    if (typeof marcarModificado === 'function') marcarModificado();
  },
  badge() {
    const a = document.getElementById('bUndo'), b = document.getElementById('bRedo');
    if (a) a.style.opacity = this.u.length ? 1 : .35;
    if (b) b.style.opacity = this.r.length ? 1 : .35;
    if (this.alCambiar) this.alCambiar();     // el panel del historial, si está abierto
  },
  /* Al abrir un proyecto nuevo el historial debe irse con el viejo: si no, un
     ⌘Z resucita el proyecto anterior encima del recién creado. */
  reset() { this.u.length = 0; this.r.length = 0; this._ult = null; if (this.etq) this.etq.clear(); this.badge(); }
};

})(); // ── fin de los nombres propios
