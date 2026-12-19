/* ============================================================================
   AAF · EL FORMATO: LEER Y ESCRIBIR EL ARCHIVO (19-dic-2026)
   Lord Labsubs: «merece la pena correr el riesgo y buscar la integración con
   AAF en importación y exportación». AAF es el formato con el que se pasan
   las sesiones Pro Tools, Media Composer, Premiere, Resolve, Logic o Nuendo:
   Pro Tools no lee DAWproject y su .ptx es cerrado, así que por aquí se va y
   se viene.
   Dos capas, las dos escritas aquí: el CONTENEDOR (un archivo compuesto de
   Microsoft, MS-CFB) y, encima, los OBJETOS de AAF (el modelo de clases y
   tipos está en datos/generado/aaf-modelo.js). Se lee todo lo que trae un
   archivo y se escribe lo que haga falta, con su MetaDictionary.
   Comprobado con los 65 archivos de prueba de LibAAF (Pro Tools 23, Media
   Composer, Premiere, Resolve) y con lo que escribe DAWning, leído de vuelta
   con pyaaf2 y con aaftool de LibAAF. La importación (aaf-importar.js) y la
   exportación (aaf-exportar.js) usan lo de aquí por `AAF`.
   ========================================================================== */
(() => { // ── nombres propios (19-dic-2026): nada de esta parte es global; lo que usan las otras dos de AAF va en `AAF`, al final ──
/* ---- EL CONTENEDOR: Compound File Binary ----
   Un AAF es un archivo compuesto de Microsoft (MS-CFB): un sistema de
   archivos en miniatura, con almacenes —carpetas— y flujos —archivos— en un
   árbol. Cada objeto AAF es un almacén con un flujo «properties» dentro. Se
   lee entero en memoria: los flujos pequeños (menos de 4.096 bytes) viven en
   el miniflujo, en sectores de 64 bytes; los grandes, en sectores de 512 o de
   4.096, encadenados por la FAT. */
const CFB_FIN = 0xFFFFFFFE, CFB_LIBRE = 0xFFFFFFFF, CFB_FATSECT = 0xFFFFFFFD, CFB_DIFSECT = 0xFFFFFFFC;
const CFB_FIRMA = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];

function cfbLeer(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  for (let i = 0; i < 8; i++) if (u8[i] !== CFB_FIRMA[i]) throw new Error('no es un archivo AAF (falta la firma de archivo compuesto)');
  const tam = 1 << dv.getUint16(30, true), mtam = 1 << dv.getUint16(32, true);
  const nFat = dv.getUint32(44, true), dir0 = dv.getUint32(48, true), corte = dv.getUint32(56, true);
  const mfat0 = dv.getUint32(60, true), nMfat = dv.getUint32(64, true);
  let dif = dv.getUint32(68, true);
  const nDif = dv.getUint32(72, true);
  const off = s => (s + 1) * tam;
  // los sectores de la FAT: los 109 de la cabecera y los de la DIFAT
  const sFat = [];
  for (let i = 0; i < 109 && sFat.length < nFat; i++) sFat.push(dv.getUint32(76 + i * 4, true));
  for (let k = 0; k < nDif && sFat.length < nFat && dif < CFB_DIFSECT; k++) {
    const o = off(dif), n = tam / 4 - 1;
    for (let i = 0; i < n && sFat.length < nFat; i++) sFat.push(dv.getUint32(o + i * 4, true));
    dif = dv.getUint32(o + n * 4, true);
  }
  const fat = new Uint32Array(sFat.length * tam / 4);
  sFat.forEach((s, k) => { const o = off(s); for (let i = 0; i < tam / 4; i++) fat[k * tam / 4 + i] = dv.getUint32(o + i * 4, true); });
  const cadena = (s0, tabla) => {
    const out = [];
    for (let s = s0, n = 0; s < CFB_DIFSECT && n <= tabla.length; s = tabla[s], n++) {
      if (s >= tabla.length) throw new Error('cadena de sectores rota');
      out.push(s);
    }
    return out;
  };
  const leerCadena = (s0, largo) => {
    const ss = cadena(s0, fat), total = largo == null ? ss.length * tam : largo;
    /* Sectores seguidos —lo normal en un audio grande—: una vista del
       archivo, sin copiarlo. */
    let seguidos = ss.length > 0;
    for (let i = 1; i < ss.length && seguidos; i++) seguidos = ss[i] === ss[i - 1] + 1;
    if (seguidos && off(ss[0]) + total <= u8.length) return u8.subarray(off(ss[0]), off(ss[0]) + total);
    const out = new Uint8Array(total);
    let p = 0;
    for (const s of ss) {
      if (p >= out.length) break;
      const o = off(s), n = Math.min(tam, out.length - p);
      out.set(u8.subarray(o, o + n), p); p += n;
    }
    return out;
  };
  const dir = leerCadena(dir0, null), ddv = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
  const entradas = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const nl = ddv.getUint16(o + 64, true), tipo = dir[o + 66];
    let nombre = '';
    for (let i = 0; i < Math.max(0, nl / 2 - 1); i++) nombre += String.fromCharCode(ddv.getUint16(o + i * 2, true));
    entradas.push({
      nombre, tipo, izq: ddv.getUint32(o + 68, true), der: ddv.getUint32(o + 72, true), hijo: ddv.getUint32(o + 76, true),
      clsid: dir.slice(o + 80, o + 96), s0: ddv.getUint32(o + 116, true),
      largo: tam === 512 ? ddv.getUint32(o + 120, true) : Number(ddv.getBigUint64(o + 120, true))
    });
  }
  const raiz = entradas[0];
  if (!raiz || raiz.tipo !== 5) throw new Error('archivo compuesto sin raíz');
  const mini = leerCadena(raiz.s0, raiz.largo);
  const mfat = new Uint32Array(nMfat * tam / 4);
  if (nMfat) { const b = leerCadena(mfat0, nMfat * tam); const bv = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < mfat.length; i++) mfat[i] = bv.getUint32(i * 4, true); }
  const leerMini = (s0, largo) => {
    const out = new Uint8Array(largo);
    let p = 0;
    for (const s of cadena(s0, mfat)) {
      if (p >= largo) break;
      const n = Math.min(mtam, largo - p);
      out.set(mini.subarray(s * mtam, s * mtam + n), p); p += n;
    }
    return out;
  };
  const nodo = (k, visto) => {
    const e = entradas[k];
    const n = { nombre: e.nombre, tipo: e.tipo === 2 ? 'flujo' : 'almacen', clsid: e.clsid, hijos: new Map(), datos: null };
    if (e.tipo === 2) n.datos = e.largo === 0 ? new Uint8Array(0) : e.largo < corte ? leerMini(e.s0, e.largo) : leerCadena(e.s0, e.largo);
    else if (e.hijo < CFB_DIFSECT) {
      const pila = [e.hijo];
      while (pila.length) {
        const h = pila.pop();
        if (h >= entradas.length || visto.has(h)) continue;
        visto.add(h);
        const x = entradas[h];
        if (x.izq < CFB_DIFSECT) pila.push(x.izq);
        if (x.der < CFB_DIFSECT) pila.push(x.der);
        if (x.tipo === 1 || x.tipo === 2) n.hijos.set(x.nombre, nodo(h, visto));
      }
    }
    return n;
  };
  return nodo(0, new Set([0]));
}

/* El orden de los hermanos en el árbol rojinegro: primero el largo del
   nombre, luego letra a letra en mayúsculas. */
function cfbCompara(a, b) {
  if (a.length !== b.length) return a.length - b.length;
  const A = a.toUpperCase(), B = b.toUpperCase();
  return A < B ? -1 : A > B ? 1 : 0;
}

/* Escribe un árbol {nombre, tipo, clsid, hijos: Map, datos} como archivo
   compuesto de versión 3 (sectores de 512 bytes), el mismo que escribe Pro
   Tools. Devuelve los trozos del archivo en orden, para hacer un Blob sin
   copiar los audios. */
function cfbEscribir(raiz) {
  const TAM = 512, MTAM = 64, CORTE = 4096;
  const lista = [];                                   // entradas del directorio, en orden
  const meter = n => {
    const e = { n, id: lista.length, izq: CFB_LIBRE, der: CFB_LIBRE, hijo: CFB_LIBRE, s0: CFB_FIN, largo: 0 };
    lista.push(e);
    if (n.tipo !== 'flujo') {
      const hs = [...n.hijos.values()].sort((a, b) => cfbCompara(a.nombre, b.nombre)).map(meter);
      const arbol = (a, z) => {                       // árbol equilibrado: la mitad hace de raíz
        if (a > z) return CFB_LIBRE;
        const m = (a + z) >> 1;
        hs[m].izq = arbol(a, m - 1); hs[m].der = arbol(m + 1, z);
        return hs[m].id;
      };
      e.hijo = arbol(0, hs.length - 1);
    } else e.largo = n.datos.length;
    return e;
  };
  meter(raiz);
  // el miniflujo: los flujos pequeños, uno detrás de otro en sectores de 64
  const minis = lista.filter(e => e.n.tipo === 'flujo' && e.largo > 0 && e.largo < CORTE);
  const mfat = [];
  let mlargo = 0;
  for (const e of minis) {
    const k = Math.ceil(e.largo / MTAM);
    e.s0 = mlargo / MTAM;
    for (let i = 0; i < k; i++) mfat.push(i === k - 1 ? CFB_FIN : e.s0 + i + 1);
    mlargo += k * MTAM;
  }
  const miniflujo = new Uint8Array(mlargo);
  for (const e of minis) miniflujo.set(e.n.datos, e.s0 * MTAM);
  // lo que va en sectores normales: el directorio, la miniFAT, el miniflujo y los flujos grandes
  const nDir = Math.ceil(lista.length * 128 / TAM);
  const nMfat = Math.ceil(mfat.length * 4 / TAM);
  const grandes = lista.filter(e => e.n.tipo === 'flujo' && e.largo >= CORTE);
  const bloques = [];                                  // {sectores, datos}
  const pon = (datos, n) => { const b = { n: n != null ? n : Math.ceil(datos.length / TAM), datos }; bloques.push(b); return b; };
  const bDir = pon(null, nDir), bMfat = nMfat ? pon(null, nMfat) : null, bMini = mlargo ? pon(miniflujo) : null;
  grandes.forEach(e => { e.b = pon(e.n.datos); });
  let nDatos = bloques.reduce((s, b) => s + b.n, 0);
  // la FAT se cuenta a sí misma (y a la DIFAT si pasa de 109 sectores)
  let nFat = 1, nDif = 0;
  for (; ;) {
    nDif = nFat > 109 ? Math.ceil((nFat - 109) / (TAM / 4 - 1)) : 0;
    const total = nDatos + nFat + nDif;
    const hace = Math.ceil(total / (TAM / 4));
    if (hace <= nFat) break;
    nFat = hace;
  }
  const total = nDatos + nFat + nDif;
  const fat = new Uint32Array(nFat * TAM / 4).fill(CFB_LIBRE);
  let s = 0;
  for (const b of bloques) {
    b.s0 = b.n ? s : CFB_FIN;
    for (let i = 0; i < b.n; i++) fat[s + i] = i === b.n - 1 ? CFB_FIN : s + i + 1;
    s += b.n;
  }
  const sFat = [], sDif = [];
  for (let i = 0; i < nFat; i++) { fat[s] = CFB_FATSECT; sFat.push(s++); }
  for (let i = 0; i < nDif; i++) { fat[s] = CFB_DIFSECT; sDif.push(s++); }
  grandes.forEach(e => { e.s0 = e.b.s0; });
  const R = lista[0];
  R.s0 = bMini ? bMini.s0 : CFB_FIN; R.largo = mlargo;
  // el directorio
  const dir = new Uint8Array(nDir * TAM), dv = new DataView(dir.buffer);
  for (let k = 0; k < nDir * TAM / 128; k++) {
    const o = k * 128;
    dv.setUint32(o + 68, CFB_LIBRE, true); dv.setUint32(o + 72, CFB_LIBRE, true); dv.setUint32(o + 76, CFB_LIBRE, true);
  }
  lista.forEach((e, k) => {
    const o = k * 128, nom = e.n.nombre;
    if (nom.length > 31) throw new Error('nombre de más de 31 letras en el archivo compuesto: ' + nom);
    for (let i = 0; i < nom.length; i++) dv.setUint16(o + i * 2, nom.charCodeAt(i), true);
    dv.setUint16(o + 64, (nom.length + 1) * 2, true);
    dir[o + 66] = k === 0 ? 5 : e.n.tipo === 'flujo' ? 2 : 1;
    dir[o + 67] = 1;                                  // negro
    dv.setUint32(o + 68, e.izq, true); dv.setUint32(o + 72, e.der, true); dv.setUint32(o + 76, e.hijo, true);
    if (e.n.clsid) dir.set(e.n.clsid, o + 80);
    dv.setUint32(o + 116, e.largo ? e.s0 : (k === 0 || e.n.tipo === 'flujo') ? CFB_FIN : 0, true);
    dv.setUint32(o + 120, e.largo, true);
  });
  bDir.datos = dir;
  if (bMfat) {
    const m = new Uint8Array(nMfat * TAM), mv = new DataView(m.buffer);
    for (let i = 0; i < nMfat * TAM / 4; i++) mv.setUint32(i * 4, i < mfat.length ? mfat[i] : CFB_LIBRE, true);
    bMfat.datos = m;
  }
  // la cabecera
  const cab = new Uint8Array(TAM), cv = new DataView(cab.buffer);
  cab.set(CFB_FIRMA, 0);
  cv.setUint16(24, 0x3E, true); cv.setUint16(26, 3, true); cv.setUint16(28, 0xFFFE, true);
  cv.setUint16(30, 9, true); cv.setUint16(32, 6, true);
  cv.setUint32(44, nFat, true); cv.setUint32(48, bDir.s0, true); cv.setUint32(56, CORTE, true);
  cv.setUint32(60, bMfat ? bMfat.s0 : CFB_FIN, true); cv.setUint32(64, nMfat, true);
  cv.setUint32(68, nDif ? sDif[0] : CFB_FIN, true); cv.setUint32(72, nDif, true);
  for (let i = 0; i < 109; i++) cv.setUint32(76 + i * 4, i < sFat.length ? sFat[i] : CFB_LIBRE, true);
  // los trozos, en orden de sector
  const trozos = [cab];
  const relleno = n => { const r = n % TAM; return r ? new Uint8Array(TAM - r) : null; };
  for (const b of bloques) {
    if (!b.n) continue;
    trozos.push(b.datos);
    const r = relleno(b.datos.length); if (r) trozos.push(r);
  }
  const f8 = new Uint8Array(fat.buffer.slice(0));
  const fv = new DataView(f8.buffer);
  for (let i = 0; i < fat.length; i++) fv.setUint32(i * 4, fat[i], true);   // en little-endian siempre
  trozos.push(f8);
  if (nDif) {
    const d = new Uint8Array(nDif * TAM), v = new DataView(d.buffer);
    const resto = sFat.slice(109);
    for (let k = 0; k < nDif; k++) {
      for (let i = 0; i < TAM / 4 - 1; i++) { const j = k * (TAM / 4 - 1) + i; v.setUint32((k * TAM / 4 + i) * 4, j < resto.length ? resto[j] : CFB_LIBRE, true); }
      v.setUint32((k * TAM / 4 + TAM / 4 - 1) * 4, k + 1 < nDif ? sDif[k + 1] : CFB_FIN, true);
    }
    trozos.push(d);
  }
  if (s !== total) throw new Error('cuenta de sectores descuadrada');
  return trozos;
}

/* ---- LOS OBJETOS AAF ----
   Sobre el contenedor, el modelo de objetos de AAF (SMPTE ST 377 y la
   especificación de objetos de la AAF Association): cada objeto es un
   almacén cuyo CLSID dice su clase y cuyo flujo «properties» lleva sus
   propiedades, cada una con su identificador local (pid), su forma de
   guardarse y sus bytes. Las clases y los tipos de fábrica están en
   `AAF.CLASES` y `AAF.TIPOS` (datos/generado/aaf-modelo.js); los que un programa añade (Avid, Pro Tools)
   vienen en el MetaDictionary del propio archivo, y se leen de ahí.

   Un objeto leído es `{ c: 'SourceClip', p: { Length: 100, … } }`. Las
   referencias fuertes son el objeto (o la lista de objetos); las débiles,
   `{ ref: clave }` con la clave del objeto al que apuntan (un AUID o un
   MobID, en texto); un flujo, sus bytes. Para escribir se pasa lo mismo. */

const SF_DATOS = 0x82, SF_FLUJO = 0x42, SF_FUERTE = 0x22, SF_FUERTE_VEC = 0x32, SF_FUERTE_SET = 0x3A,
  SF_DEBIL = 0x02, SF_DEBIL_VEC = 0x12, SF_DEBIL_SET = 0x1A;
const AAF_RAIZ_CLSID = 'b3b398a5-1c90-11d4-8053-080036210804';
const AAF_T = {
  auid: '01030100-0000-0000-060e-2b3401040101', mobid: '01030200-0000-0000-060e-2b3401040101',
  rational: '03010100-0000-0000-060e-2b3401040101', cadena: '01100200-0000-0000-060e-2b3401040101',
  car: '01100100-0000-0000-060e-2b3401040101', u8: '01010100-0000-0000-060e-2b3401040101',
  int32: '01010700-0000-0000-060e-2b3401040101', bool: '01040100-0000-0000-060e-2b3401040101'
};

/* ---- AUID y MobID ----
   Un AUID se escribe como lo escribe pyaaf2 («0d010101-0101-0100-060e-…»):
   Data1, Data2 y Data3 van en little-endian en el archivo. Un MobID son 32
   bytes; en texto, los 32 en hexadecimal tal como están en el archivo. */
const hex2 = b => (b < 16 ? '0' : '') + b.toString(16);
function aafAuidTexto(u8, o = 0) {
  const h = i => hex2(u8[o + i]);
  return h(3) + h(2) + h(1) + h(0) + '-' + h(5) + h(4) + '-' + h(7) + h(6) + '-' + h(8) + h(9) + '-' + h(10) + h(11) + h(12) + h(13) + h(14) + h(15);
}
function aafAuidBytes(s) {
  const x = s.replace(/-/g, '');
  if (x.length !== 32) throw new Error('AUID mal escrito: ' + s);
  const b = new Uint8Array(16);
  const byte = i => parseInt(x.substr(i * 2, 2), 16);
  [3, 2, 1, 0, 5, 4, 7, 6].forEach((k, i) => { b[i] = byte(k); });
  for (let i = 8; i < 16; i++) b[i] = byte(i);
  return b;
}
const aafMobTexto = (u8, o = 0) => { let s = ''; for (let i = 0; i < 32; i++) s += hex2(u8[o + i]); return s; };
const aafMobBytes = s => { const b = new Uint8Array(32); for (let i = 0; i < 32; i++) b[i] = parseInt(s.substr(i * 2, 2), 16); return b; };
/* Un MobID nuevo: la etiqueta SMPTE de un UMID básico con el material de un
   UUID al azar, como pyaaf2 y como el SDK. */
function aafMobNuevo() {
  const b = new Uint8Array(32);
  b.set([0x06, 0x0a, 0x2b, 0x34, 0x01, 0x01, 0x01, 0x05, 0x01, 0x01, 0x0f, 0x20, 0x13, 0, 0, 0]);
  const r = new Uint8Array(16);
  crypto.getRandomValues(r);
  r[6] = (r[6] & 0x0f) | 0x40; r[8] = (r[8] & 0x3f) | 0x80;
  // el material: 16 bytes al azar, como un UUID de versión 4
  b.set(r, 16);
  return aafMobTexto(b);
}
const aafAuidNuevo = () => { const r = new Uint8Array(16); crypto.getRandomValues(r); r[6] = (r[6] & 0x0f) | 0x40; r[8] = (r[8] & 0x3f) | 0x80; return aafAuidTexto(r); };

function aafU16(s) { const out = new Uint8Array(s.length * 2 + 2), v = new DataView(out.buffer); for (let i = 0; i < s.length; i++) v.setUint16(i * 2, s.charCodeAt(i), true); return out; }
function aafDeU16(u8) {
  let s = '';
  for (let i = 0; i + 1 < u8.length; i += 2) { const c = u8[i] | (u8[i + 1] << 8); if (!c) break; s += String.fromCharCode(c); }
  return s;
}
function aafJuntar(partes) {
  const n = partes.reduce((s, p) => s + p.length, 0), out = new Uint8Array(n);
  let o = 0; for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}
/* El nombre de un almacén o de un flujo: el de la propiedad y su pid en
   hexadecimal, apretado si no cabe (`mangle_name` de pyaaf2). */
function aafNombre(nombre, pid, tam) {
  const p = pid.toString(16), max = tam - p.length - 2;
  let n = nombre;
  if (n.length > max) {
    const m = max >> 1; let r = '';
    for (let i = 0; i < max; i++) r += i < m ? n[i] : i === m ? '-' : n[n.length - (max - i)];
    n = r;
  }
  return n + '-' + p;
}

/* ---- EL MODELO ----
   Las clases por AUID y por nombre, con sus propiedades por pid (las de sus
   antepasados incluidas); los tipos por AUID. `aafModelo()` da el de
   fábrica; `aafModeloDeArchivo` le suma lo que trae el MetaDictionary. */
function aafModelo() {
  const M = { clases: new Map(), nombres: new Map(), tipos: new Map(), cache: new Map() };
  for (const [nombre, auid, padre, concreta, props] of AAF.CLASES)
    M.clases.set(auid, { nombre, auid, padre, concreta: !!concreta, props: props.map(([n, pid, tipo, opc, unico, pauid]) => ({ nombre: n, pid, tipo, opc: !!opc, unico: !!unico, auid: pauid })) });
  for (const c of M.clases.values()) { M.nombres.set(c.nombre, c); if (c.padre && !c.padreAuid) c.padreAuid = null; }
  for (const c of M.clases.values()) c.padreAuid = c.padre ? (M.nombres.get(c.padre) || {}).auid || null : null;
  for (const [auid, nombre, k, ...r] of AAF.TIPOS) M.tipos.set(auid, { auid, nombre, k, r });
  return M;
}
function aafPropsDe(M, auid) {
  if (M.cache.has(auid)) return M.cache.get(auid);
  const porPid = new Map(), porNombre = new Map();
  for (let c = M.clases.get(auid); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null)
    for (const p of c.props) { if (p.pid != null && !porPid.has(p.pid)) porPid.set(p.pid, p); if (!porNombre.has(p.nombre)) porNombre.set(p.nombre, p); }
  const r = { porPid, porNombre };
  M.cache.set(auid, r);
  return r;
}
function aafEsDe(M, auid, nombre) {
  for (let c = M.clases.get(auid); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null) if (c.nombre === nombre) return true;
  return false;
}

/* El tamaño en bytes de un valor de tipo fijo (para las listas). */
function aafTam(M, t) {
  const d = M.tipos.get(t);
  if (!d) throw new Error('tipo desconocido ' + t);
  switch (d.k) {
    case 'i': return d.r[0];
    case 'e': return aafTam(M, d.r[0]);
    case 'rn': return aafTam(M, d.r[0]);
    case 'r': return d.r[0].reduce((s, [, ft]) => s + aafTam(M, ft), 0);
    case 'fa': return aafTam(M, d.r[0]) * d.r[1];
    case 'xe': return 16;
    case 'ch': return 2;
    case 'gc': return d.r[0];
    case 'sr': case 'wr': return null;
  }
  throw new Error('el tipo ' + d.nombre + ' no tiene tamaño fijo');
}

/* ---- LEER Y ESCRIBIR UN VALOR ---- */
function aafDecodifica(M, t, u8) {
  const d = M.tipos.get(t);
  if (!d) return u8;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  switch (d.k) {
    case 'i': {
      const [n, s] = d.r;
      if (u8.length < n) return null;
      if (n === 1) return s ? dv.getInt8(0) : dv.getUint8(0);
      if (n === 2) return s ? dv.getInt16(0, true) : dv.getUint16(0, true);
      if (n === 4) return s ? dv.getInt32(0, true) : dv.getUint32(0, true);
      return Number(s ? dv.getBigInt64(0, true) : dv.getBigUint64(0, true));
    }
    case 'e': {
      const v = aafDecodifica(M, d.r[0], u8);
      if (t === AAF_T.bool) return !!v;
      return d.r[1][String(v)] != null ? d.r[1][String(v)] : v;
    }
    case 'xe': { const a = aafAuidTexto(u8); return d.r[0][a] || a; }
    case 'rn': return aafDecodifica(M, d.r[0], u8);
    case 'r': {
      if (t === AAF_T.auid) return aafAuidTexto(u8);
      if (t === AAF_T.mobid) return aafMobTexto(u8);
      if (t === AAF_T.rational) return { num: dv.getInt32(0, true), den: dv.getInt32(4, true) };
      const o = {}; let p = 0;
      for (const [fn, ft] of d.r[0]) { const n = aafTam(M, ft); o[fn] = aafDecodifica(M, ft, u8.subarray(p, p + n)); p += n; }
      return o;
    }
    case 'fa': case 'va': case 'set': {
      const e = d.r[0];
      if (e === AAF_T.u8) return u8.slice();
      if (e === AAF_T.car) { const out = []; let s = ''; for (let i = 0; i + 1 < u8.length; i += 2) { const c = u8[i] | (u8[i + 1] << 8); if (c) s += String.fromCharCode(c); else { out.push(s); s = ''; } } if (s) out.push(s); return out; }
      const n = aafTam(M, e), out = [];
      for (let p = 0; p + n <= u8.length; p += n) out.push(aafDecodifica(M, e, u8.subarray(p, p + n)));
      return out;
    }
    case 's': {
      const de = M.tipos.get(d.r[0]);
      if (de && de.k === 'gc' || d.r[0] === '01100300-0000-0000-060e-2b3401040101') { let s = ''; for (const c of u8) { if (!c) break; s += String.fromCharCode(c); } return s; }
      return aafDeU16(u8);
    }
    case 'ch': return String.fromCharCode(dv.getUint16(0, true));
    case 'ix': case 'op': {
      if (u8.length < 17) return null;
      const tt = aafAuidTexto(u8, 1);
      return { tipo: tt, v: d.k === 'op' ? u8.slice(17) : aafDecodifica(M, tt, u8.subarray(17)) };
    }
  }
  return u8.slice();
}
function aafCodifica(M, t, v) {
  const d = M.tipos.get(t);
  if (!d) throw new Error('tipo desconocido ' + t);
  const num = (n, s, x) => {
    const b = new Uint8Array(n), dv = new DataView(b.buffer);
    if (n === 1) s ? dv.setInt8(0, x) : dv.setUint8(0, x);
    else if (n === 2) s ? dv.setInt16(0, x, true) : dv.setUint16(0, x, true);
    else if (n === 4) s ? dv.setInt32(0, x, true) : dv.setUint32(0, x, true);
    else s ? dv.setBigInt64(0, BigInt(Math.round(x)), true) : dv.setBigUint64(0, BigInt(Math.round(x)), true);
    return b;
  };
  switch (d.k) {
    case 'i': return num(d.r[0], d.r[1], v);
    case 'e': {
      let x = v;
      if (typeof v === 'boolean') x = v ? 1 : 0;
      else if (typeof v === 'string') { const k = Object.keys(d.r[1]).find(k => d.r[1][k] === v); if (k == null) throw new Error('valor «' + v + '» fuera de ' + d.nombre); x = +k; }
      return aafCodifica(M, d.r[0], x);
    }
    case 'xe': { const k = Object.keys(d.r[0]).find(k => d.r[0][k] === v); return aafAuidBytes(k || v); }
    case 'rn': return aafCodifica(M, d.r[0], v);
    case 'r': {
      if (t === AAF_T.auid) return aafAuidBytes(v);
      if (t === AAF_T.mobid) return aafMobBytes(v);
      if (t === AAF_T.rational) return aafJuntar([num(4, 1, v.num), num(4, 1, v.den)]);
      return aafJuntar(d.r[0].map(([fn, ft]) => aafCodifica(M, ft, v[fn])));
    }
    case 'fa': case 'va': case 'set': {
      const e = d.r[0];
      if (e === AAF_T.u8) return v instanceof Uint8Array ? v : Uint8Array.from(v);
      if (e === AAF_T.car) return aafJuntar(v.map(aafU16));
      return aafJuntar(v.map(x => aafCodifica(M, e, x)));
    }
    case 's': return aafU16(String(v));
    case 'ix': return aafJuntar([Uint8Array.of(0x4c), aafAuidBytes(v.tipo), aafCodifica(M, v.tipo, v.v)]);
  }
  throw new Error('no se sabe escribir el tipo ' + d.nombre);
}

/* ---- LEER UN ARCHIVO ----
   Devuelve { md, cabecera, M }: el MetaDictionary y el Header como objetos,
   y el modelo con lo que el archivo añade. */
function aafLeer(u8) {
  const raiz = cfbLeer(u8);
  const M = aafModelo();
  const rp = raiz.hijos.get('referenced properties');
  // la tabla de referencias débiles: listas de pids
  const tabla = [];
  if (rp && rp.datos.length >= 7) {
    const dv = new DataView(rp.datos.buffer, rp.datos.byteOffset, rp.datos.byteLength);
    let camino = [];
    const n = dv.getUint32(3, true);
    for (let i = 0; i < n; i++) { const pid = dv.getUint16(7 + i * 2, true); if (pid) camino.push(pid); else { tabla.push(camino); camino = []; } }
  }
  const leerProps = nodo => {
    const s = nodo.hijos.get('properties');
    if (!s) return [];
    const u = s.datos, dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    if (u[0] !== 0x4c) throw new Error('propiedades en big-endian: no se saben leer');
    const n = dv.getUint16(2, true), out = [];
    let p = 4 + n * 6;
    for (let i = 0; i < n; i++) {
      const pid = dv.getUint16(4 + i * 6, true), sf = dv.getUint16(6 + i * 6, true), tam = dv.getUint16(8 + i * 6, true);
      out.push({ pid, sf, datos: u.subarray(p, p + tam) }); p += tam;
    }
    return out;
  };
  const indice = (nodo, nombre) => { const x = nodo.hijos.get(nombre + ' index'); return x ? x.datos : null; };
  const debil = u => {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), kt = u[4];
    return { ref: kt === 32 ? aafMobTexto(u, 5) : aafAuidTexto(u, 5) };
  };
  function objeto(nodo) {
    const clsid = aafAuidTexto(nodo.clsid);
    const cls = M.clases.get(clsid);
    const o = { c: cls ? cls.nombre : clsid, auid: clsid, p: {} };
    const pp = aafPropsDe(M, clsid);
    for (const e of leerProps(nodo)) {
      const def = pp.porPid.get(e.pid);
      const nom = def ? def.nombre : '0x' + e.pid.toString(16);
      try {
        switch (e.sf) {
          case SF_DATOS: o.p[nom] = def ? aafDecodifica(M, def.tipo, e.datos) : e.datos.slice(); break;
          case SF_FUERTE: { const h = nodo.hijos.get(aafDeU16(e.datos)); if (h) o.p[nom] = objeto(h); break; }
          case SF_FUERTE_VEC: case SF_FUERTE_SET: {
            const n = aafDeU16(e.datos), ix = indice(nodo, n);
            if (!ix) break;
            const dv = new DataView(ix.buffer, ix.byteOffset, ix.byteLength), k = dv.getUint32(0, true), lista = [];
            if (e.sf === SF_FUERTE_VEC) {
              for (let i = 0; i < k; i++) { const h = nodo.hijos.get(n + '{' + dv.getUint32(12 + i * 4, true).toString(16) + '}'); if (h) lista.push(objeto(h)); }
            } else {
              const kt = ix[14], paso = 8 + kt;
              for (let i = 0; i < k; i++) { const h = nodo.hijos.get(n + '{' + dv.getUint32(15 + i * paso, true).toString(16) + '}'); if (h) lista.push(objeto(h)); }
            }
            o.p[nom] = lista; break;
          }
          case SF_DEBIL: o.p[nom] = debil(e.datos); break;
          case SF_DEBIL_VEC: case SF_DEBIL_SET: {
            const ix = indice(nodo, aafDeU16(e.datos));
            if (!ix) break;
            const dv = new DataView(ix.buffer, ix.byteOffset, ix.byteLength), k = dv.getUint32(0, true), kt = ix[8], lista = [];
            for (let i = 0; i < k; i++) { const at = 9 + i * kt; lista.push({ ref: kt === 32 ? aafMobTexto(ix, at) : aafAuidTexto(ix, at) }); }
            o.p[nom] = lista; break;
          }
          case SF_FLUJO: { const h = nodo.hijos.get(aafDeU16(e.datos.subarray(1))); o.p[nom] = h ? h.datos : new Uint8Array(0); break; }
          default: o.p[nom] = e.datos.slice();
        }
      } catch (err) { o.p[nom] = e.datos.slice(); }
    }
    return o;
  }
  const props = leerProps(raiz);
  const hijo = pid => { const e = props.find(x => x.pid === pid); return e ? raiz.hijos.get(aafDeU16(e.datos)) : null; };
  const nMd = hijo(1), nCab = hijo(2);
  if (!nCab) throw new Error('el archivo compuesto no lleva un Header de AAF');
  // primero el MetaDictionary, con el modelo de fábrica, para conocer lo que añade el archivo
  const md = nMd ? objeto(nMd) : null;
  if (md) aafModeloDeArchivo(M, md);
  return { md, cabecera: objeto(nCab), M, tabla };
}

/* Lo que el MetaDictionary añade al modelo: clases que no son de fábrica,
   propiedades de pid dinámico (de 0x8000 en adelante) y sus tipos. */
function aafModeloDeArchivo(M, md) {
  const ref = x => x && x.ref;
  for (const td of (md.p.TypeDefinitions || [])) {
    const a = td.p.Identification;
    if (!a || M.tipos.has(a)) continue;
    const q = td.p, n = q.Name || a;
    let d = null;
    switch (td.c) {
      case 'TypeDefinitionInteger': d = ['i', q.Size, q.IsSigned ? 1 : 0]; break;
      case 'TypeDefinitionEnumeration': { const v = {}; (q.ElementNames || []).forEach((nm, i) => { v[String((q.ElementValues || [])[i])] = nm; }); d = ['e', ref(q.ElementType), v]; break; }
      case 'TypeDefinitionExtendibleEnumeration': { const v = {}; (q.ElementNames || []).forEach((nm, i) => { v[(q.ElementValues || [])[i]] = nm; }); d = ['xe', v]; break; }
      case 'TypeDefinitionRecord': d = ['r', (q.MemberNames || []).map((nm, i) => [nm, ref((q.MemberTypes || [])[i])])]; break;
      case 'TypeDefinitionFixedArray': d = ['fa', ref(q.ElementType), q.ElementCount]; break;
      case 'TypeDefinitionVariableArray': d = ['va', ref(q.ElementType)]; break;
      case 'TypeDefinitionSet': d = ['set', ref(q.ElementType)]; break;
      case 'TypeDefinitionString': d = ['s', ref(q.ElementType)]; break;
      case 'TypeDefinitionRename': d = ['rn', ref(q.RenamedType)]; break;
      case 'TypeDefinitionStrongObjectReference': d = ['sr', ref(q.ReferencedType)]; break;
      case 'TypeDefinitionWeakObjectReference': d = ['wr', ref(q.ReferencedType), []]; break;
      case 'TypeDefinitionStream': d = ['st']; break;
      case 'TypeDefinitionIndirect': d = ['ix']; break;
      case 'TypeDefinitionOpaque': d = ['op']; break;
      case 'TypeDefinitionCharacter': d = ['ch']; break;
      case 'TypeDefinitionGenericCharacter': d = ['gc', 1]; break;
    }
    if (d) M.tipos.set(a, { auid: a, nombre: n, k: d[0], r: d.slice(1) });
  }
  for (const cd of (md.p.ClassDefinitions || [])) {
    const a = cd.p.Identification;
    if (!a) continue;
    let c = M.clases.get(a);
    if (!c) {
      c = { nombre: cd.p.Name || a, auid: a, padre: null, padreAuid: ref(cd.p.ParentClass) || null, concreta: !!cd.p.IsConcrete, props: [] };
      if (c.padreAuid === a) c.padreAuid = null;
      M.clases.set(a, c);
      if (!M.nombres.has(c.nombre)) M.nombres.set(c.nombre, c);
    }
    for (const pd of (cd.p.Properties || [])) {
      const pid = pd.p.LocalIdentification;
      if (pid == null) continue;
      const ya = c.props.find(p => p.auid === pd.p.Identification);
      if (ya) { if (ya.pid == null) ya.pid = pid; continue; }
      if (pid < 0x8000 && c.props.some(p => p.pid === pid)) continue;
      c.props.push({ nombre: pd.p.Name || ('0x' + pid.toString(16)), pid, tipo: pd.p.Type, opc: !!pd.p.IsOptional, unico: !!pd.p.IsUniqueIdentifier, auid: pd.p.Identification });
    }
  }
  M.cache.clear();
}

/* ---- ESCRIBIR UN ARCHIVO ----
   `aafEscribir(md, cabecera)` con los objetos como los da `aafLeer` (basta
   `c` y `p`; el AUID de la clase sale del nombre). Devuelve los trozos del
   archivo compuesto. El MetaDictionary lo hace `aafMetaDe` con las clases y
   los tipos que se usan. */
function aafEscribir(md, cabecera, M) {
  M = M || aafModelo();
  const pidDeProp = new Map([['0d010301-0101-0100-060e-2b3401010102', 1], ['0d010301-0102-0100-060e-2b3401010102', 2]]);
  for (const c of M.clases.values()) for (const p of c.props) if (p.pid != null) pidDeProp.set(p.auid, p.pid);
  const tabla = [], clave = new Map();
  const indiceDebil = camino => {
    const k = camino.join('.');
    if (!clave.has(k)) { clave.set(k, tabla.length); tabla.push(camino); }
    return clave.get(k);
  };
  const claseDe = o => { const c = o.auid ? M.clases.get(o.auid) : M.nombres.get(o.c); if (!c) throw new Error('clase AAF desconocida: ' + o.c); return c; };
  const unicoDe = auid => { for (let c = M.clases.get(auid); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null) { const p = c.props.find(x => x.unico); if (p) return p; } return null; };
  const u16 = n => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n, true); return b; };
  const u32 = n => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n >>> 0, true); return b; };
  const bytesClave = (t, v) => t === AAF_T.mobid || (typeof v === 'string' && v.length === 64) ? aafMobBytes(v) : aafAuidBytes(v);
  const debil = (td) => {
    // td: el tipo de referencia débil; su camino y la clave de la clase a la que apunta
    const camino = td.r[1].map(a => { const p = pidDeProp.get(a); if (p == null) throw new Error('camino de referencia débil desconocido: ' + a); return p; });
    const u = unicoDe(td.r[0]);
    return { ix: indiceDebil(camino), kp: u.pid, kt: u.tipo };
  };
  function nodo(o, nombre) {
    const cls = claseDe(o);
    const n = { nombre, tipo: 'almacen', clsid: aafAuidBytes(cls.auid), hijos: new Map(), datos: null };
    const pp = aafPropsDe(M, cls.auid);
    const ents = [];
    for (const k in o.p) {
      const v = o.p[k];
      if (v == null) continue;
      const def = pp.porNombre.get(k);
      if (!def) throw new Error(cls.nombre + ' no tiene la propiedad ' + k);
      const td = M.tipos.get(def.tipo);
      if (!td) throw new Error('tipo desconocido de ' + k);
      const elem = (td.k === 'va' || td.k === 'set') ? M.tipos.get(td.r[0]) : null;
      if (td.k === 'sr') {
        const nm = aafNombre(def.nombre, def.pid, 32);
        n.hijos.set(nm, nodo(v, nm));
        ents.push([def.pid, SF_FUERTE, aafU16(nm)]);
      } else if (elem && elem.k === 'sr') {
        const ix = aafNombre(def.nombre, def.pid, 32 - 10);
        const lista = v;
        lista.forEach((x, i) => { const nm = ix + '{' + i.toString(16) + '}'; n.hijos.set(nm, nodo(x, nm)); });
        let idx;
        if (td.k === 'va') idx = aafJuntar([u32(lista.length), u32(lista.length), u32(0xFFFFFFFF)].concat(lista.map((x, i) => u32(i))));
        else {
          const u = unicoDe(claseDe(lista[0] || { c: 'InterchangeObject' }).auid) || { pid: 0, tipo: AAF_T.auid };
          const kt = u.tipo === AAF_T.mobid ? 32 : 16;
          idx = aafJuntar([u32(lista.length), u32(lista.length), u32(0xFFFFFFFF), u16(u.pid), Uint8Array.of(kt)]
            .concat(...lista.map((x, i) => [u32(i), u32(1), bytesClave(u.tipo, x.p[u.nombre])])));
        }
        n.hijos.set(ix + ' index', { nombre: ix + ' index', tipo: 'flujo', clsid: null, hijos: new Map(), datos: idx });
        ents.push([def.pid, td.k === 'va' ? SF_FUERTE_VEC : SF_FUERTE_SET, aafU16(ix)]);
      } else if (td.k === 'wr') {
        const w = debil(td);
        const kb = bytesClave(w.kt, v.ref);
        ents.push([def.pid, SF_DEBIL, aafJuntar([u16(w.ix), u16(w.kp), Uint8Array.of(kb.length), kb])]);
      } else if (elem && elem.k === 'wr') {
        const w = debil(elem), ix = aafNombre(def.nombre, def.pid, 32 - 10);
        const ks = v.map(x => bytesClave(w.kt, x.ref));
        n.hijos.set(ix + ' index', { nombre: ix + ' index', tipo: 'flujo', clsid: null, hijos: new Map(),
          datos: aafJuntar([u32(ks.length), u16(w.ix), u16(w.kp), Uint8Array.of(w.kt === AAF_T.mobid ? 32 : 16)].concat(ks)) });
        ents.push([def.pid, td.k === 'va' ? SF_DEBIL_VEC : SF_DEBIL_SET, aafU16(ix)]);
      } else if (td.k === 'st') {
        const nm = aafNombre(def.nombre, def.pid, 32);
        n.hijos.set(nm, { nombre: nm, tipo: 'flujo', clsid: null, hijos: new Map(), datos: v });
        ents.push([def.pid, SF_FLUJO, aafJuntar([Uint8Array.of(0x55), aafU16(nm)])]);
      } else {
        const b = aafCodifica(M, def.tipo, v);
        if (b.length > 0xFFFF) throw new Error('la propiedad ' + k + ' no cabe en 64 KB');
        ents.push([def.pid, SF_DATOS, b]);
      }
    }
    const cab = new Uint8Array(4 + ents.length * 6), cv = new DataView(cab.buffer);
    cab[0] = 0x4c; cab[1] = 0x20; cv.setUint16(2, ents.length, true);
    ents.forEach(([pid, sf, b], i) => { cv.setUint16(4 + i * 6, pid, true); cv.setUint16(6 + i * 6, sf, true); cv.setUint16(8 + i * 6, b.length, true); });
    n.hijos.set('properties', { nombre: 'properties', tipo: 'flujo', clsid: null, hijos: new Map(), datos: aafJuntar([cab].concat(ents.map(e => e[2]))) });
    return n;
  }
  const raiz = { nombre: 'Root Entry', tipo: 'almacen', clsid: aafAuidBytes(AAF_RAIZ_CLSID), hijos: new Map(), datos: null };
  raiz.hijos.set('MetaDictionary-1', nodo(md, 'MetaDictionary-1'));
  raiz.hijos.set('Header-2', nodo(cabecera, 'Header-2'));
  const rp = raiz.hijos.get('properties') || null; void rp;
  {
    const cab = new Uint8Array(4 + 12), cv = new DataView(cab.buffer);
    cab[0] = 0x4c; cab[1] = 0x20; cv.setUint16(2, 2, true);
    const a = aafU16('MetaDictionary-1'), b = aafU16('Header-2');
    cv.setUint16(4, 1, true); cv.setUint16(6, SF_FUERTE, true); cv.setUint16(8, a.length, true);
    cv.setUint16(10, 2, true); cv.setUint16(12, SF_FUERTE, true); cv.setUint16(14, b.length, true);
    raiz.hijos.set('properties', { nombre: 'properties', tipo: 'flujo', clsid: null, hijos: new Map(), datos: aafJuntar([cab, a, b]) });
  }
  {
    const pids = tabla.reduce((s, c) => s + c.length + 1, 0);
    const b = new Uint8Array(7 + pids * 2), v = new DataView(b.buffer);
    b[0] = 0x4c; v.setUint16(1, tabla.length, true); v.setUint32(3, pids, true);
    let o = 7; for (const c of tabla) { for (const p of c) { v.setUint16(o, p, true); o += 2; } v.setUint16(o, 0, true); o += 2; }
    raiz.hijos.set('referenced properties', { nombre: 'referenced properties', tipo: 'flujo', clsid: null, hijos: new Map(), datos: b });
  }
  return cfbEscribir(raiz);
}

/* El MetaDictionary de un archivo: las clases que aparecen (con sus
   antepasados) y todos los tipos que usan sus propiedades, como hace el
   SDK. Las propiedades de pid dinámico (sin pid de fábrica) no se escriben. */
function aafMetaDe(cabecera, M) {
  M = M || aafModelo();
  const clases = new Set(), tipos = new Set();
  const mira = o => {
    if (Array.isArray(o)) { o.forEach(mira); return; }
    if (!o || typeof o !== 'object' || !o.c || !o.p) return;
    for (let c = M.nombres.get(o.c); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null) clases.add(c.auid);
    for (const k in o.p) mira(o.p[k]);
  };
  mira(cabecera);
  ['MetaDictionary', 'ClassDefinition', 'PropertyDefinition'].forEach(n => { for (let c = M.nombres.get(n); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null) clases.add(c.auid); });
  const tipo = a => {
    if (!a || tipos.has(a)) return;
    const d = M.tipos.get(a); if (!d) return;
    tipos.add(a);
    if (['e', 'rn', 'fa', 'va', 'set', 's'].includes(d.k)) tipo(d.r[0]);
    if (d.k === 'r') d.r[0].forEach(([, t]) => tipo(t));
  };
  for (const a of clases) for (const p of M.clases.get(a).props) if (p.pid != null) tipo(p.tipo);
  // los tipos de los metaobjetos mismos y de los valores indirectos que lleve el archivo
  const ind = o => { if (Array.isArray(o)) o.forEach(ind); else if (o && typeof o === 'object' && !(o instanceof Uint8Array)) { if (o.tipo && 'v' in o) tipo(o.tipo); for (const k in o) ind(o[k]); } };
  ind(cabecera);
  const md = c => (c && c.padreAuid) || c.auid;
  const claseObj = a => {
    const c = M.clases.get(a), ps = c.props.filter(p => p.pid != null);
    return { c: 'ClassDefinition', p: {
      Identification: c.auid, Name: c.nombre, ParentClass: { ref: md(c) }, IsConcrete: c.concreta,
      Properties: ps.length ? ps.map(p => ({ c: 'PropertyDefinition', p: {
        Identification: p.auid, Name: p.nombre, Type: p.tipo, IsOptional: p.opc, LocalIdentification: p.pid, IsUniqueIdentifier: p.unico ? true : null } })) : null } };
  };
  const tipoObj = a => {
    const d = M.tipos.get(a), p = { Identification: a, Name: d.nombre }, R = x => ({ ref: x });
    switch (d.k) {
      case 'i': return { c: 'TypeDefinitionInteger', p: Object.assign(p, { Size: d.r[0], IsSigned: !!d.r[1] }) };
      case 'e': { const ks = Object.keys(d.r[1]); return { c: 'TypeDefinitionEnumeration', p: Object.assign(p, { ElementType: R(d.r[0]), ElementNames: ks.map(k => d.r[1][k]), ElementValues: ks.map(Number) }) }; }
      case 'xe': { const ks = Object.keys(d.r[0]); return { c: 'TypeDefinitionExtendibleEnumeration', p: Object.assign(p, { ElementNames: ks.map(k => d.r[0][k]), ElementValues: ks }) }; }
      case 'r': return { c: 'TypeDefinitionRecord', p: Object.assign(p, { MemberTypes: d.r[0].map(([, t]) => R(t)), MemberNames: d.r[0].map(([n]) => n) }) };
      case 'fa': return { c: 'TypeDefinitionFixedArray', p: Object.assign(p, { ElementType: R(d.r[0]), ElementCount: d.r[1] }) };
      case 'va': return { c: 'TypeDefinitionVariableArray', p: Object.assign(p, { ElementType: R(d.r[0]) }) };
      case 'set': return { c: 'TypeDefinitionSet', p: Object.assign(p, { ElementType: R(d.r[0]) }) };
      case 's': return { c: 'TypeDefinitionString', p: Object.assign(p, { ElementType: R(d.r[0]) }) };
      case 'rn': return { c: 'TypeDefinitionRename', p: Object.assign(p, { RenamedType: R(d.r[0]) }) };
      case 'sr': return { c: 'TypeDefinitionStrongObjectReference', p: Object.assign(p, { ReferencedType: R(d.r[0]) }) };
      case 'wr': return { c: 'TypeDefinitionWeakObjectReference', p: Object.assign(p, { ReferencedType: R(d.r[0]), TargetSet: d.r[1] }) };
      case 'st': return { c: 'TypeDefinitionStream', p };
      case 'ix': return { c: 'TypeDefinitionIndirect', p };
      case 'op': return { c: 'TypeDefinitionOpaque', p };
      case 'ch': return { c: 'TypeDefinitionCharacter', p };
    }
    return null;
  };
  // los metaobjetos usan también estos tipos: hay que declararlos
  for (const n of ['ClassDefinition', 'PropertyDefinition', 'TypeDefinitionInteger', 'TypeDefinitionEnumeration', 'TypeDefinitionExtendibleEnumeration', 'TypeDefinitionRecord', 'TypeDefinitionFixedArray', 'TypeDefinitionVariableArray', 'TypeDefinitionSet', 'TypeDefinitionString', 'TypeDefinitionRename', 'TypeDefinitionStrongObjectReference', 'TypeDefinitionWeakObjectReference', 'TypeDefinitionStream', 'TypeDefinitionIndirect', 'TypeDefinitionOpaque', 'TypeDefinitionCharacter', 'MetaDictionary'])
    for (let c = M.nombres.get(n); c; c = c.padreAuid ? M.clases.get(c.padreAuid) : null) { clases.add(c.auid); for (const p of c.props) if (p.pid != null) tipo(p.tipo); }
  const tObjs = [...tipos].map(tipoObj).filter(Boolean);
  const cObjs = [...clases].map(claseObj);
  return { c: 'MetaDictionary', p: { ClassDefinitions: cObjs, TypeDefinitions: tObjs } };
}

Object.assign(AAF, { leer: aafLeer, escribir: aafEscribir, metaDe: aafMetaDe, modelo: aafModelo, T: AAF_T,
  mobNuevo: aafMobNuevo, auidNuevo: aafAuidNuevo, juntar: aafJuntar, cfbLeer, cfbEscribir });
})(); // ── fin de los nombres propios
