/* ============================================================================
   RACKS · LAS MACROS DE LA CADENA (fase 2, 16-nov-2026)
   Ocho mandos de 0 a 100 en la propia Cadena (`m1`…`m8`, parámetros de
   verdad: se automatizan, se mapean por MIDI y salen en el Push y en la
   Superficie de Control como los de cualquier dispositivo). Cada macro mueve
   los mandos de DENTRO que se le asignen —botón derecho sobre un mando de un
   dispositivo de la Cadena ▸ Asignar a macro—, cada uno con su RANGO.

   LA ASIGNACIÓN, `dev.asig = [{ m, d, desde, hasta }]`: `m` la macro (0…7),
   `d` la clave del carril del destino (`d:<id>:<k>`, la de siempre), y
   `desde`/`hasta` de −100 a +100, en tanto por ciento del RECORRIDO DEL MANDO
   contado desde donde está puesto. Con la macro a 0 el destino va a `desde`;
   a 100, a `hasta`; en recta entre medias (en recorrido de mando: un corte de
   filtro se mueve en octavas). De fábrica 0 y +100, así que asignar no cambia
   nada hasta mover la macro. Si se pasa del borde, se queda en el borde.
   Lo decidió Lord Labsubs: «los macros van de 0 a 100, pero a la hora de
   asignar decido el rango, incluyendo valores negativos».

   VA POR EL MOTOR DE LOS MODULADORES, como KnobiOne: `compilarMods` abre una
   vía por macro con asignaciones, `modCrudo` lee el valor (el vivo en
   `RK_VIVO`, que apunta el asa —un carril o un mapeo escriben en el asa y no
   en el proyecto—; exportando, el del carril) y `rackAplicar` lo lleva a cada
   destino. La base es la de siempre (`modBase`): el valor del panel o lo que
   diga el carril del destino. Lo que se oye y lo que se exporta salen de la
   misma cuenta (`planModOffline`).
   ========================================================================== */
const RACK_MACROS = 12;     // RACKS · DOCE MACROS (16-nov-2026): eran ocho
const RACK_ASIG_MAX = 9;                 // por macro: las filas que caben en su columna
const RK_VIVO = new Map();               // id de Cadena + ':' + macro → 0…1, lo que suena
const rackAsig = d => (d && Array.isArray(d.asig)) ? d.asig : [];
function rackMacNombre(d, m) {
  const n = d && Array.isArray(d.macNom) ? d.macNom[m] : '';
  return n || T('Macro') + ' ' + (m + 1);
}
function rackMacSel(d) { return clamp(Math.round(+(d && d.macSel) || 0), 0, RACK_MACROS - 1); }
/* ¿Vive este dispositivo dentro de la Cadena, a cualquier profundidad? */
function rackTieneDentro(rk, id) {
  return devRamas(rk).some(rm => !!devPorId(rm, id));
}
function rackDevDentro(rk, id) {
  for (const rm of devRamas(rk)) { const x = devPorId(rm, id); if (x) return x; }
  return null;
}
/* «Filtr · Corte»: el nombre de un destino, o null si ya no existe. */
function rackDestNombre(rk, lane) {
  const pr = autoPartes(lane); if (!pr) return null;
  const d = rackDevDentro(rk, pr.devId); if (!d) return null;
  const meta = DEVICES[d.type] || INSTS[d.type] || MIDIFX[d.type];
  const p = meta && (meta.p || []).find(x => x.k === pr.p);
  return (meta ? meta.n : d.type) + ' · ' + (p ? T(p.n) : pr.p);
}
/* HASTA DÓNDE: `x` es la macro de 0 a 1 y la ruta trae su asignación (`a`,
   leída en vivo: cambiar el rango no recompila nada). */
function rackAplicar(car, base, x, r) {
  const a = (r && r.a) || {};
  const de = clamp(+a.desde || 0, -100, 100), ha = clamp(a.hasta == null ? 100 : +a.hasta, -100, 100);
  const pct = (de + (ha - de) * clamp(x, 0, 1)) / 100;
  const n0 = 1 - car.aY(base);
  return car.deY(1 - clamp(n0 + pct, 0, 1));
}
function rackMacVivo(v, p) {
  const x = RK_VIVO.get(v.dev.id + ':' + v.mac);
  return clamp(x != null ? x : (+p['m' + (v.mac + 1)] || 0) / 100, 0, 1);
}
function rackMacOffline(v, p, beat) {
  const c = v.canal, pts = c && c.auto && c.auto[AUTO_PRE + v.dev.id + ':m' + (v.mac + 1)];
  { const x = c ? acValor(null, c, AUTO_PRE + v.dev.id + ':m' + (v.mac + 1), beat, null, false) : null; if (x != null) return clamp(x / 100, 0, 1); }
  if (pts && pts.length) return clamp(autoValorLane(pts, beat, false) / 100, 0, 1);
  return clamp((+p['m' + (v.mac + 1)] || 0) / 100, 0, 1);
}
/* Asignar y quitar: un paso de deshacer cada uno. */
function rackAsignar(rk, m, lane) {
  if (!rk || !lane || !rackTieneDentro(rk, (autoPartes(lane) || {}).devId)) return false;
  const as = rk.asig || (rk.asig = []);
  if (as.some(a => a.m === m && a.d === lane)) return false;
  if (as.filter(a => a.m === m).length >= RACK_ASIG_MAX) return false;
  H.push();
  as.push({ m, d: lane, desde: 0, hasta: 100 });
  rk.macSel = m;
  if (E.modOlvidar) E.modOlvidar();
  renderAll();
  return true;
}
function rackDesasignar(rk, m, lane) {
  const as = rackAsig(rk), i = as.findIndex(a => a.m === m && a.d === lane);
  if (i < 0) return false;
  H.push();
  as.splice(i, 1);
  if (E.modOlvidar) E.modOlvidar();
  renderAll();
  return true;
}

/* ============================================================================
   RACKS · ANIDAR (fase 3, 16-nov-2026)
   Una Cadena puede ir dentro de la rama de otra, hasta `RACK_PROF_MAX` niveles
   contando la de arriba (cuatro: lo que se recomendó y Lord Labsubs dio por
   bueno al arrancar la fase; se cambia aquí y en ningún otro sitio).
   El motor no necesita nada: una rama se monta con `insertDevice`, y una
   Cadena de dentro es un dispositivo más que monta las suyas; la latencia
   (`latR`, `offRack`) y el recorrido ya bajaban solos. Lo que pone esta fase:
     · `rackCabe`: si un dispositivo puede entrar en una lista —nunca una
       Cadena dentro de sí misma, nunca más hondo que el tope—;
     · `rackLlevar`: mover o copiar dentro de un canal, entre ramas y niveles;
     · `rackPodarAsig`: lo que sale de una Cadena deja de moverlo su macro;
     · `rackCamino`: las migas de pan de lo elegido («Cadena › Seca › Filtr»).
   ========================================================================== */
const RACK_PROF_MAX = 4;
/* Cuántos niveles de Cadena lleva un dispositivo: 0 si no es Cadena, 1 si es
   una sin Cadenas dentro… */
function rackAltura(d) {
  if (!d || !esRack(d.type)) return 0;
  let m = 0;
  devRamas(d).forEach(rm => (rm.chain || []).forEach(x => { m = Math.max(m, rackAltura(x)); }));
  return 1 + m;
}
/* Los ids de un dispositivo y de todo lo que lleve dentro. */
function rackIds(d) {
  const ids = [d.id];
  devRamas(d).forEach(rm => devsRecorrer(rm, x => { ids.push(x.id); }));
  return ids;
}
/* El nivel de una lista de un canal: 0 su cadena, 1 la de una rama de una
   Cadena de arriba…; −1 si no es suya. */
function rackNivelLista(c, lista) {
  const w = devListas(c).find(x => x.lista === lista);
  return w ? w.nivel : -1;
}
function rackCabe(c, lista, dv) {
  const nv = rackNivelLista(c, lista);
  if (nv < 0 || !dv) return false;
  if (!esRack(dv.type)) return true;
  if (nv + rackAltura(dv) > RACK_PROF_MAX) return false;
  return !devRamas(dv).some(rm => devListas(rm).some(x => x.lista === lista));
}
function rackPodarAsig(c) {
  devsDe(c).forEach(rk => {            // también la de instrumentos (fase 6)
    if (!esRack(rk.type) || !Array.isArray(rk.asig)) return;
    rk.asig = rk.asig.filter(a => { const p = autoPartes(a.d); return !!p && rackTieneDentro(rk, p.devId); });
  });
}
/* Mover o copiar un dispositivo dentro de un canal, entre cualquier par de
   listas de audio: la del canal y las de las ramas. `pos` es el hueco ANTES de
   quitar nada. Un paso de deshacer. */
function rackLlevar(c, origen, lista, pos, copiar) {
  const dv = origen && origen.lista && origen.lista[origen.i];
  if (!dv || !lista || !rackCabe(c, lista, dv)) return false;
  const misma = lista === origen.lista;
  let p = pos == null ? lista.length : clamp(pos, 0, lista.length);
  if (misma && !copiar) {
    if (origen.i < p) p--;
    if (p === origen.i) return false;
  }
  H.push();
  let nuevo = dv;
  if (copiar) {
    nuevo = JSON.parse(JSON.stringify(dv, (k, v) => k.startsWith('_') ? undefined : v));
    nuevo.id = uid('d');
    rackReId(nuevo);
  } else origen.lista.splice(origen.i, 1);
  lista.splice(p, 0, nuevo);
  rackPodarAsig(c);
  DEV_ELEGIDO = nuevo.id;
  E.rebuild(); renderAll();
  return true;
}
/* Dónde vive un dispositivo, de fuera a dentro: [{ rk, rm, i }] por cada
   Cadena que lo contiene (`i`, el número de la rama). null si no está. */
function rackCamino(c, id) {
  const ir = (canal, pre) => {
    if (canal.inst) {
      if (canal.inst.id === id) return pre;
      const ri = devRamas(canal.inst);
      for (let i = 0; i < ri.length; i++) { const r = ir(ri[i], pre.concat([{ rk: canal.inst, rm: ri[i], i }])); if (r) return r; }
    }
    const ls = [canal.chain || [], canal.midiChain || []];
    for (const l of ls) for (const d of l) {
      if (d.id === id) return pre;
      const rs = devRamas(d);
      for (let i = 0; i < rs.length; i++) { const r = ir(rs[i], pre.concat([{ rk: d, rm: rs[i], i }])); if (r) return r; }
    }
    return null;
  };
  return c ? ir(c, []) : null;
}

