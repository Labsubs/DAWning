/* ============================ DUSKING · LA AUTOMATIZACIÓN, POR DENTRO ============================
   La de cada tema y la del máster son las de siempre: carriles de puntos en el
   canal (`t.auto`, `P.master.auto`), en pulsos del arreglo, que aquí son los
   segundos del disco. Así las tocan sin cambiar nada el planificador, la vía
   directa, el render, los mandos que siguen a su curva y la grabación.

   LO QUE ES DE UN DISCO: los temas se mueven. Lo que se dibuja sobre un tema es
   de ese tema, y cambiar el orden, una pausa o un recorte no puede dejar la
   curva sobre otro. Lo arregla `asienta`, que coloca el disco y se lleva detrás
   la automatización; se llama al soltar un cambio y no en cada paso de un
   arrastre, que mientras tanto se sigue oyendo el disco de antes.

   · LA DEL TEMA va pegada a su AUDIO. `t.dusk.ancla` es en qué segundo del disco
     estaba el principio del archivo cuando se escribieron sus puntos: si ahora
     está en otro, se corren todos lo mismo. Recortar no quita ninguno —quitar
     el recorte los devuelve— y partir un tema deja los suyos a cada mitad.
   · LA DEL MÁSTER es una sola curva para todo el disco, y se trocea por temas:
     cada trozo viaja con el suyo, y las pausas con el tema que tienen delante.
     Donde al juntarlos de otra manera un tema fuera a sonar distinto, se fija
     un punto en su borde: mover cosas no cambia cómo suena ninguna.
     Para saber de quién era cada punto hace falta el disco de antes: `SITIO`,
     que vive con la ventana y no se guarda. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip;
const SITIO = new WeakMap();             // el proyecto → sus temas, donde estaban al asentar
const JUNTOS = 1e-7;
const red = x => Math.round(x * 1e9) / 1e9;
const con = (canal, k) => { const p = canal && canal.auto && canal.auto[k]; return p && p.length ? p : null; };
const claves = canal => Object.keys((canal && canal.auto) || {}).filter(k => con(canal, k));
const foto = p => p.tracks.filter(clip).map(t => { const c = clip(t); return { id: t.id, ini: c.start, fin: c.start + c.len, b: c.start - c.offset }; });
const igual = (A, B) => A.length === B.length && A.every((s, i) => s.id === B[i].id && s.ini === B[i].ini && s.fin === B[i].fin && s.b === B[i].b);
/* Los puntos de una automatización, corridos `d` segundos: otra igual, sin tocar ésta. */
const corrida = (auto, d) => auto && Object.keys(auto).reduce((o, k) => { o[k] = (auto[k] || []).map(q => Object.assign({}, q, { b: red(q.b + d) })); return o; }, {});

/* La curva `pts` del máster, llevada del disco `A` al disco `B`. */
function llevar(pts, A, B, esc) {
  const val = (l, b) => l.length ? autoValorLane(l, b, esc) : NaN;
  const tras = (L, i) => i + 1 < L.length ? L[i + 1].ini : Infinity;              // dónde entra el siguiente
  const puesto = new Map(A.map((s, i) => [s.id, i])), l = [];
  const ata = [];                                                                // los tramos que tienen que sonar como sonaban: { a, z } en B y `d` hasta A
  B.forEach((s, j) => {
    const i = puesto.get(s.id); if (i === undefined) return;
    const o = A[i], d = s.b - o.b, z0 = tras(A, i), z1 = tras(B, j);
    pts.forEach((q, n) => {
      /* De quién es: del último tema que ha empezado. Con dos puntos justo donde
         entra uno, el de antes es del que acaba: es el escalón entre los dos. */
      const doble = x => Math.abs(q.b - x) < JUNTOS && pts[n + 1] && pts[n + 1].b - q.b < JUNTOS;
      if ((i && (q.b < o.ini - JUNTOS || doble(o.ini))) || (q.b > z0 - JUNTOS && !doble(z0))) return;
      const antes = q.b < o.ini - JUNTOS, despues = q.b > o.fin + JUNTOS;
      const b = antes ? s.ini + q.b - o.ini : despues ? s.fin + q.b - o.fin : q.b + d;
      if (antes ? j || b < 0 : !despues && (b < s.ini - JUNTOS || b > s.fin + JUNTOS)) return;     // lo recortado
      if (b > z1 + JUNTOS) return;                                               // lo que ahora tapa el siguiente
      /* Justo en un borde, el borde: a una milmillonésima, dos puntos del mismo sitio saldrían desordenados. */
      l.push({ b: red([s.ini, s.fin, z1].find(x => Math.abs(x - b) < JUNTOS) ?? b), j, n, q });
    });
    const a = Math.max(s.ini, o.ini + d), z = Math.min(s.fin, z1, Math.min(o.fin, z0) + d);
    if (z - a > 1e-4) ata.push({ j, a, z, d });
  });
  const orden = () => l.sort((x, y) => x.b - y.b || x.j - y.j || x.n - y.n);
  const pon = (b, v, j, n) => { l.push({ b: red(b), j, n, q: { v } }); orden(); };
  orden();
  const otro = (x, y) => !(Math.abs(x - y) <= 1e-5 * (1 + Math.abs(x)));
  for (let v = 0, hecho = true; hecho && v < 4; v++) {
    hecho = false;
    ata.forEach(r => {
      const ahora = b => val(l.map(x => ({ b: x.b, v: x.q.v })), b), p0 = val(pts, r.a - r.d + 1e-6), p1 = val(pts, r.z - r.d - 1e-6);
      if (otro(p0, ahora(r.a + 1e-6))) { pon(r.a, p0, r.j, -1); hecho = true; }
      if (otro(p1, ahora(r.z - 1e-6))) { pon(r.z, p1, r.j, Infinity); hecho = true; }
    });
  }
  /* De tres o más en el mismo sitio sólo cuentan el primero y el último. */
  const out = [];
  l.forEach(x => {
    const q = Object.assign({}, x.q, { b: x.b }), u = out[out.length - 1], w = out[out.length - 2];
    if (u && q.b - u.b < JUNTOS && (u.v === q.v || (w && q.b - w.b < JUNTOS))) { if (u.v !== q.v) out[out.length - 1] = q; return; }
    out.push(q);
  });
  return out;
}

Object.assign(DISCO, {
  /* Colocar el disco y llevarse la automatización. Los puntos se cambian en su
     misma lista, que es la que tiene en la mano el que la está tocando. */
  asienta(p) {
    const f = DISCO.colocar(p), A = SITIO.get(p), B = foto(p);
    p.tracks.forEach(t => {
      const c = clip(t); if (!c) return;
      const b = c.start - c.offset, d = t.dusk.ancla == null ? 0 : b - t.dusk.ancla;
      if (Math.abs(d) > 1e-9) claves(t).forEach(k => t.auto[k].forEach(q => { q.b = red(q.b + d); }));
      t.dusk.ancla = b;
    });
    if (A && A.length && B.length && !igual(A, B)) claves(p.master).forEach(k => {
      const l = p.master.auto[k], n = llevar(l, A, B, acEscalon(p.master, k));
      l.length = 0; n.forEach(q => l.push(q));
    });
    SITIO.set(p, B);
    return f;
  },
  /* Un disco que ya está en su sitio: abierto, o el que ha vuelto al deshacer. */
  recuerda(p) { SITIO.set(p, foto(p)); },
  /* ¿Se ha movido algo desde que se asentó? */
  movido(p) { const A = SITIO.get(p); return !A || !igual(A, foto(p)); },
  autoClaves: claves,
  hayAuto: p => claves(p.master).length > 0 || p.tracks.some(t => claves(t).length > 0),
  /* Dónde están ahora los puntos del tema `t` respecto a su clip: lo que hay que
     sumarles para tener segundos del clip. A mitad de un arrastre no es donde se dibujan. */
  autoCorre: t => { const c = clip(t); return -(t.dusk && t.dusk.ancla != null ? t.dusk.ancla : c.start - c.offset) - c.offset; },
  /* El nivel del tema en el segundo `s` de su clip, en dB. */
  nivelEn(t, s) { const v = con(t, 'vol'); return v ? autoValorEn(v, s - DISCO.autoCorre(t)) : t.vol || 0; },
  /* EL TEMA SOLO, desde el segundo 0: un disco de un tema con lo que el máster
     hace mientras suena. Es una copia por encima: el disco no se toca. */
  solo(p, t) {
    const c = clip(t), d = DISCO.autoCorre(t), A = SITIO.get(p), s = A && A.find(x => x.id === t.id);
    const u = Object.assign({}, t, { mute: false, solo: false, clips: [Object.assign({}, c, { start: 0 })], dusk: Object.assign({}, t.dusk, { ancla: -c.offset }) });
    if (t.auto) u.auto = corrida(t.auto, d);
    const m = p.master && p.master.auto ? Object.assign({}, p.master, { auto: corrida(p.master.auto, -(s ? s.ini : c.start)) }) : p.master;
    return Object.assign({}, p, { tracks: [u], returns: [], master: m });
  },
  /* Lo que la automatización hace mientras suena `t`, en un texto: para la
     firma de LA MEDIDA. Los dispositivos, por su puesto y no por su id. */
  autoFirma(p, t) {
    const q = DISCO.solo(p, t), L = clip(t).len, o = [], r = (x, n) => +x.toFixed(n);
    [q.tracks[0], q.master].forEach((c, i) => {
      const l = claves(c); if (!l.length) return;
      const puesto = new Map(); devsRecorrer(c, d => { puesto.set(d.id, puesto.size); });
      l.forEach(k => {
        const pr = autoPartes(k); if (pr && !puesto.has(pr.devId)) return;
        const pts = c.auto[k], v = b => r(autoValorLane(pts, b, acEscalon(c, k)), 4);
        /* Los extremos, por dentro: justo en el borde puede haber un escalón, que es del vecino. */
        o.push(i + (pr ? '#' + puesto.get(pr.devId) + ':' + pr.p : k) + '=' + [v(1e-6), ...pts.filter(x => x.b > 1e-6 && x.b < L - 1e-6).map(x => r(x.b, 3) + '/' + r(x.v, 4)), v(L - 1e-6)].join(' '));
      });
    });
    return o.sort().join(';');
  }
});
})(); // ── fin de los nombres propios
