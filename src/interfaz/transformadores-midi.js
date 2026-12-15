/* ============================ TRANSFORMADORES MIDI ============================
   Pedido por Lord Labsubs el 28-oct-2026: «incluye transformadores MIDI en la
   vista piano roll. Un selector con los distintos transformadores y un botón OK
   para aplicar […] Los transformadores deben seguir a la escala musical del
   proyecto». La lista la elegí yo; está en `PR_TRANS`, por grupos.

   Actúan como Cuantizar, Humanizar o Legato: sobre las notas seleccionadas, o
   sobre todas si no hay selección, con un paso de deshacer.

   · TIEMPO — todo se cuenta desde el principio de la primera nota del grupo
     (`a`), que se queda donde está: doblar la velocidad no mueve el sitio donde
     empieza la frase. A la mitad de velocidad el clip crece si no cabe, como al
     Duplicar. El retrógrado refleja dentro del tramo [a, b): la nota que acaba
     la última empieza la primera. El rasgueo separa las notas de cada acorde
     PR_RASGUEO_MS de grave a agudo, recortando la duración para que el final
     no se mueva.
   · ALTURAS y ARMONÍA — en GRADOS de la escala del proyecto (`P.key`), no en
     semitonos: subir un grado en Re dórico lleva de Do a Re y de Mi a Fa. Una
     nota fuera de la escala se cuenta desde el grado de debajo y conserva su
     alteración (`r`), así que una nota de paso sigue siéndolo. Con Cromática
     un grado es un semitono, que es el neutro de la casa. Ajustar a la escala
     usa `snapToKey`, la misma puerta que el resto del archivo. La inversión es
     el espejo en grados alrededor de la primera nota; lo que se saldría de las
     128 notas vuelve por octavas. Subir, bajar y armonizar no tocan una nota
     que se saldría: se queda donde está o no se añade.
   · VELOCIDAD — crescendo y decrescendo MULTIPLICAN la velocidad de cada nota
     por una rampa del 35 % al 100 % (o al revés) según cuándo empieza: los
     acentos que hubiera siguen ahí.
   · Tres más, del 8-dic-2026 (Lord Labsubs pidió llegar a veinte): ROTAR
     ALTURAS (cada nota, en orden de tiempo, toma la altura de la siguiente; la
     última, la de la primera), INVERTIR ACORDES (la nota más grave de cada
     acorde sube una octava, saltando las alturas que el acorde ya tiene) y VOZ
     DE ARRIBA (de cada acorde queda la más aguda; las demás se borran). Un
     acorde son las notas que empiezan a la vez, como en el rasgueo. Ninguno
     de los tres lee la escala: mueven alturas que ya están o suben octavas.

   `prTransformar(c, id, key, o)` no toca la interfaz —ni el DOM ni NSEL—:
   devuelve lo que ha cambiado y quien la llama decide la selección. Por eso se
   puede probar a pelo. Detrás, `resolverSolapes`, como al Duplicar: lo
   transformado manda sobre lo que hubiera debajo en el mismo tono. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { prTransNombre, prTransEscala, prTransformar, prTransLlenar, alGrado, totalBeats });
Object.defineProperties(globalThis, { PR_TRANS_ESCALA: { get: () => PR_TRANS_ESCALA, enumerable: true, configurable: true }, prTransDentro: { get: () => prTransDentro, enumerable: true, configurable: true }, prTransPlegar: { get: () => prTransPlegar, enumerable: true, configurable: true } });
const PR_TRANS = [
  ['Tiempo', [['dobleVel', 'Doble velocidad'], ['mitadVel', 'Mitad de velocidad'], ['retro', 'Retrógrado'],
              ['rasgueo', 'Rasgueo'], ['staccato', 'Staccato']]],
  ['Alturas', [['ajustar', 'Ajustar a la escala'], ['inversion', 'Inversión'], ['gradoMas', 'Subir un grado'],
               ['gradoMenos', 'Bajar un grado'], ['octMas', 'Subir una octava'], ['octMenos', 'Bajar una octava'],
               ['barajar', 'Barajar alturas'], ['rotar', 'Rotar alturas']]],
  ['Armonía', [['terceras', 'Añadir terceras'], ['triadas', 'Tríadas'], ['octavas', 'Añadir octavas'],
               ['invAcorde', 'Invertir acordes'], ['vozArriba', 'Voz de arriba']]],
  ['Velocidad', [['cresc', 'Crescendo'], ['decresc', 'Decrescendo']]]
];
/* Los que leen la escala: el aviso la nombra. */
const PR_TRANS_ESCALA = new Set(['ajustar', 'inversion', 'gradoMas', 'gradoMenos', 'terceras', 'triadas']);
const PR_RASGUEO_MS = 18;              // entre dos voces de un acorde, en milisegundos
const PR_DINAMICA_MIN = 0.35;          // donde empieza un crescendo, en fracción de la velocidad

function prTransNombre(id) {
  for (const [, items] of PR_TRANS) for (const [k, n] of items) if (k === id) return n;
  return null;
}
/* La escala como grados: `grado(p)` → {d, r} (grado contado desde la tónica de
   la octava −1 y la alteración sobre él) y `altura(d, r)` al revés. */
function prTransEscala(key) {
  const sc = SCALES[key && key.scale] || SCALES['Cromática'];
  const root = (((key && key.root) | 0) % 12 + 12) % 12, n = sc.length;
  const grado = p => {
    const rel = p - root, oct = Math.floor(rel / 12), pc = rel - oct * 12;
    let i = n - 1; while (i > 0 && sc[i] > pc) i--;
    return { d: oct * n + i, r: pc - sc[i] };
  };
  const altura = (d, r) => { const o = Math.floor(d / n); return root + o * 12 + sc[d - o * n] + (r || 0); };
  return { grado, altura, n };
}
const prTransDentro = p => p >= 0 && p <= 127;
const prTransPlegar = p => { while (p > 127) p -= 12; while (p < 0) p += 12; return p; };

/* o: { sel: Set de notas (vacío o null = todas), g: rejilla en pulsos,
        ppms: pulsos por milisegundo, azar: () => [0, 1) } */
function prTransformar(c, id, key, o = {}) {
  c.notes = c.notes || [];
  if (!prTransNombre(id)) return { n: 0, error: 'desconocido' };
  const sel = o.sel && o.sel.size ? c.notes.filter(x => o.sel.has(x)) : c.notes.slice();
  if (!sel.length) return { n: 0 };
  const ES = prTransEscala(key), azar = o.azar || Math.random, corta = l => Math.max(PR_MIN_LEN, l);
  const a = Math.min(...sel.map(x => x.s)), b = Math.max(...sel.map(x => x.s + x.l));
  const orden = sel.slice().sort((x, y) => x.s - y.s || x.p - y.p);
  const nuevas = [];
  const armonizar = saltos => sel.forEach(x => {
    const g = ES.grado(x.p);
    saltos.forEach(k => {
      const q = k === 'oct' ? x.p + 12 : ES.altura(g.d + k, g.r);
      if (!prTransDentro(q)) return;
      if (c.notes.some(m => m.p === q && Math.abs(m.s - x.s) < 1e-6) || nuevas.some(m => m.p === q && Math.abs(m.s - x.s) < 1e-6)) return;
      nuevas.push({ ...x, p: q });
    });
  });
  switch (id) {
    case 'dobleVel': sel.forEach(x => { x.s = a + (x.s - a) / 2; x.l = corta(x.l / 2); }); break;
    case 'mitadVel': {
      sel.forEach(x => { x.s = a + (x.s - a) * 2; x.l = x.l * 2; });
      const fin = Math.max(...sel.map(x => x.s + x.l)), g = o.g > 0 ? o.g : 0;
      const hasta = g ? Math.ceil(fin / g - 1e-9) * g : fin;
      const A = bucA(c), L = bucLen(c);
      if (hasta > A + L + 1e-9) {               // el clip crece, como al Duplicar
        if (bucEn(c)) c.loopLen = hasta - A;
        c.len = Math.max(c.len, hasta);
      }
      break;
    }
    case 'retro': sel.forEach(x => { x.s = Math.max(0, a + b - (x.s + x.l)); }); break;
    case 'rasgueo': {
      const paso = (o.ppms || 0) * PR_RASGUEO_MS, grupos = new Map();
      sel.forEach(x => { const k = Math.round(x.s * 1e6); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
      grupos.forEach(v => v.sort((x, y) => x.p - y.p).forEach((x, i) => {
        const d = Math.min(i * paso, x.l - PR_MIN_LEN);
        if (d > 0) { x.s += d; x.l = corta(x.l - d); }
      }));
      break;
    }
    case 'staccato': sel.forEach(x => { x.l = corta(x.l / 2); }); break;
    case 'ajustar': sel.forEach(x => { x.p = prTransPlegar(snapToKey(x.p, key.scale, ES.altura(0, 0))); }); break;
    case 'inversion': {
      const eje = ES.grado(orden[0].p).d;
      sel.forEach(x => { const g = ES.grado(x.p); x.p = prTransPlegar(ES.altura(2 * eje - g.d, -g.r)); });
      break;
    }
    case 'gradoMas': case 'gradoMenos': {
      const k = id === 'gradoMas' ? 1 : -1;
      sel.forEach(x => { const g = ES.grado(x.p), q = ES.altura(g.d + k, g.r); if (prTransDentro(q)) x.p = q; });
      break;
    }
    case 'octMas': case 'octMenos': {
      const k = id === 'octMas' ? 12 : -12;
      sel.forEach(x => { if (prTransDentro(x.p + k)) x.p += k; });
      break;
    }
    case 'barajar': {
      const ps = sel.map(x => x.p);
      for (let i = ps.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [ps[i], ps[j]] = [ps[j], ps[i]]; }
      sel.forEach((x, i) => { x.p = ps[i]; });
      break;
    }
    case 'rotar': {
      const ps = orden.map(x => x.p);
      orden.forEach((x, i) => { x.p = ps[(i + 1) % ps.length]; });
      break;
    }
    case 'invAcorde': case 'vozArriba': {
      const grupos = new Map();
      sel.forEach(x => { const k = Math.round(x.s * 1e6); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
      const fuera = new Set();
      grupos.forEach(v => {
        if (v.length < 2) return;
        v.sort((x, y) => x.p - y.p);
        if (id === 'vozArriba') { v.slice(0, -1).forEach(x => fuera.add(x)); return; }
        const tiene = new Set(v.map(x => x.p)), x = v[0];
        let q = x.p + 12; while (tiene.has(q)) q += 12;
        if (prTransDentro(q)) x.p = q;
      });
      if (fuera.size) {                       // se borran del clip y de lo transformado
        for (let i = c.notes.length - 1; i >= 0; i--) if (fuera.has(c.notes[i])) c.notes.splice(i, 1);
        for (let i = sel.length - 1; i >= 0; i--) if (fuera.has(sel[i])) sel.splice(i, 1);
      }
      break;
    }
    case 'terceras': armonizar([2]); break;
    case 'triadas': armonizar([2, 4]); break;
    case 'octavas': armonizar(['oct']); break;
    case 'cresc': case 'decresc': {
      const s0 = orden[0].s, s1 = orden[orden.length - 1].s;
      sel.forEach(x => {
        const u = s1 > s0 + 1e-9 ? (x.s - s0) / (s1 - s0) : 1;
        const f = PR_DINAMICA_MIN + (1 - PR_DINAMICA_MIN) * (id === 'cresc' ? u : 1 - u);
        x.v = clamp(Math.round((x.v || 100) * f), 1, 127);
      });
      break;
    }
  }
  // Nada fuera del contenido: donde el planificador ya no lee, la nota calla.
  const cont = bucCont(c), tope = Math.max(0, cont - PR_MIN_LEN);
  sel.concat(nuevas).forEach(x => {
    x.s = clamp(x.s, 0, tope);
    if (x.s + x.l > cont) x.l = corta(cont - x.s);
  });
  if (nuevas.length) c.notes.push(...nuevas);
  const todas = sel.concat(nuevas);
  resolverSolapes(c, todas);
  return { n: sel.length, nuevas: nuevas.length, todas: todas.filter(x => c.notes.includes(x)) };
}

/* El desplegable se llena desde la tabla, con sus `<optgroup>`: un `label` no
   lo traduce el marcado capturado. Se rehace al cambiar el idioma —lo llama
   `renderPR`, que repinta `aplicarIdioma`— y conserva lo elegido. */
function prTransLlenar() {
  const s = document.getElementById('prTrans');
  if (!s || s.dataset.idioma === IDIOMA) return;
  const v = s.value;
  s.innerHTML = '';
  PR_TRANS.forEach(([grupo, items]) => {
    const og = document.createElement('optgroup');
    og.label = T(grupo);
    items.forEach(([k, n]) => { const op = document.createElement('option'); op.value = k; op.textContent = T(n); og.appendChild(op); });
    s.appendChild(og);
  });
  if (v && prTransNombre(v)) s.value = v;
  s.dataset.idioma = IDIOMA;
}

Object.assign(EN, {
  'Transformar': 'Transform', 'OK': 'OK', 'Alturas': 'Pitches', 'Armonía': 'Harmony',
  'Doble velocidad': 'Double speed', 'Mitad de velocidad': 'Half speed', 'Retrógrado': 'Retrograde',
  'Rasgueo': 'Strum', 'Staccato': 'Staccato', 'Ajustar a la escala': 'Snap to scale', 'Inversión': 'Inversion',
  'Subir un grado': 'Up one degree', 'Bajar un grado': 'Down one degree', 'Subir una octava': 'Up one octave',
  'Bajar una octava': 'Down one octave', 'Barajar alturas': 'Shuffle pitches', 'Añadir terceras': 'Add thirds',
  'Tríadas': 'Triads', 'Añadir octavas': 'Add octaves',
  'Rotar alturas': 'Rotate pitches', 'Invertir acordes': 'Invert chords', 'Voz de arriba': 'Top voice', 'Crescendo': 'Crescendo', 'Decrescendo': 'Decrescendo',
  '{x} · {n} notas': '{x} · {n} notes', '{x} · {n} notas · {e}': '{x} · {n} notes · {e}',
  'Sin notas que transformar': 'No notes to transform',
  'Transformador MIDI: actúa sobre las notas seleccionadas, o sobre todas si no hay selección. Lo que toca alturas sigue a la escala del proyecto.':
    'MIDI transformer: acts on the selected notes, or on all of them if there is no selection. What touches pitches follows the project scale.',
  'Aplicar el transformador elegido': 'Apply the chosen transformer'
});

/* El grado de la escala más cercano, buscando en AMBOS sentidos. La versión
   anterior sólo miraba hacia arriba (`np + k`), así que al bajar una nota un
   semitono rebotaba a la de partida y el arrastre parecía no responder. */
function alGrado(np, dir) {
  if (inScale(np)) return np;
  const d = dir < 0 ? -1 : 1;
  for (let k = 1; k <= 12; k++) {
    const a = np + k * d, b = np - k * d;
    if (a >= 0 && a <= 127 && inScale(a)) return a;
    if (b >= 0 && b <= 127 && inScale(b)) return b;
  }
  return np;
}
function totalBeats() {
  let m = 64;
  P.tracks.forEach(t => t.clips.forEach(c => m = Math.max(m, c.start + c.len + 16)));
  return Math.max(m, P.loop.b + 16);
}
})(); // ── fin de los nombres propios
