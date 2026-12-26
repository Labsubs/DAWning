/* ============================ DUSKING · EL DISCO ============================
   DUSKing es la suite de mastering que va al lado de DAWning (Lord Labsubs,
   23-dic-2026). Es la MISMA página abierta con `?dusking`: así usa el mismo
   motor, los mismos efectos y los mismos plugins, y lo que mejora en uno
   mejora en el otro. `DUSK` dice en cuál estamos; lo pone una línea de
   `cabecera.html` antes de que se pinte nada.

   UN DISCO ES UN PROYECTO, con tres reglas que lo hacen disco:
   · va a 60 pulsos por minuto, así que un pulso es un segundo y todo lo que el
     motor cuenta en pulsos aquí se lee en segundos;
   · cada tema es una pista de audio con UN clip, y el orden de las pistas es
     el orden del disco;
   · dónde empieza cada clip no se escribe a mano: sale de `t.dusk` —la pausa
     que lo separa del anterior, sus fundidos y sus curvas— y lo pone
     `discoColocar`. Quitar, mover o recortar un tema corre a los de detrás.

   LA PAUSA es la que hay entre el final de un tema y el principio del
   siguiente. En negativo se pisan: es un CRUCE, y dura lo que se pisan. Los
   fundidos de ese cruce mandan sobre los que el tema tuviera ahí, que se
   guardan para cuando el cruce se quite. Nunca suenan tres temas a la vez.

   LOS BORDES. Un archivo que empieza y acaba donde lo cortó quien lo mezcló
   suena tal cual, sin la rampa de 4 ms que el arreglo pone a todo lo que
   entra: con ella, dos temas seguidos de un directo tendrían un hueco. Donde
   se ha recortado sí la lleva, que ahí la onda puede entrar de golpe. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { DUSK: { get: () => DUSK, enumerable: true, configurable: true }, TALLER: { get: () => TALLER, enumerable: true, configurable: true }, DISCO: { get: () => DISCO, enumerable: true, configurable: true } });
const DUSK = typeof document !== 'undefined' && !!document.documentElement && document.documentElement.classList?.contains('dusk') === true;
/* La ficha de EL TALLER, si esta página es uno: la que mezcla un proyecto sin que nadie la vea. */
const TALLER = typeof location !== 'undefined' && (/[?&]taller=([\w-]+)/.exec(location.search || '') || [])[1] || '';
const PAUSA = 2;                       // segundos entre temas en un disco nuevo
const MINIMO = 0.05;                   // lo más corto que puede quedar un tema recortado

/* `portada`, { id, arch, mime, w, h }: la imagen no va en el proyecto (ver DUSKING · LOS DATOS DEL DISCO). */
function datos() { return { v: 1, titulo: '', artista: '', anio: '', genero: '', sello: '', upc: '', copyright: '', comentario: '', portada: null, pausa: PAUSA, curva: 0, proys: {} }; }
function nuevo() {
  const p = newProject();
  p.bpm = 60; p.tempo = [{ b: 0, bpm: 60, curva: 0 }];
  p.loop = { on: false, a: 0, b: 16 };
  p.tracks = []; p.returns = [escucha()];
  p.panLaw = 0;                        // un estéreo centrado pasa sin tocarse
  p.calidad = 'orig';                  // al guardar, los archivos tal como entraron
  p.dusking = datos();
  return p;
}
/* Lo que un tema sabe de su sitio en el disco. `dur`, lo que dura el archivo
   entero: hace falta aunque el archivo falte. `cruceC`, la curva de su cruce con
   el anterior; sin ella, la del disco. `k`, si es la mezcla de un proyecto de
   DAWning, cuál de `dusking.proys` (ver DUSKING · IDA Y VUELTA CON DAWNING).
   `art`, su artista si no es el del disco; `aut`, quien lo ha escrito. `ancla`,
   dónde estaba cuando se escribió su automatización (LA AUTOMATIZACIÓN, POR DENTRO). */
function tema(dur) { return { pausa: null, ent: 0, sal: 0, cEnt: 0, cSal: 0, dur: dur || 0, arch: '', art: '', aut: '', isrc: '' }; }
/* La cadena de la ESCUCHA, sólo para los altavoces: un retorno marcado, para
   que sea una cadena como las demás (ver DUSKING · LA ESCUCHA). */
function escucha() { const r = newTrack('return', 'Escucha', 3); r.escucha = true; return r; }
const clip = t => (t && t.clips && t.clips[0]) || null;
const inicio = t => { const c = clip(t); return c ? c.start : 0; };
const fin = p => { const t = p.tracks[p.tracks.length - 1], c = clip(t); return c ? c.start + c.len : 0; };

/* La pausa que de verdad hay delante del tema `i` y lo que dura su cruce. */
function pausa(p, i) {
  const c = clip(p.tracks[i]), a = i > 0 ? clip(p.tracks[i - 1]) : null;
  return c ? c.start - (a ? a.start + a.len : 0) : 0;
}
const cruce = (p, i) => i > 0 ? Math.max(0, -pausa(p, i)) : 0;
/* Lo más que se puede pisar el tema `i` con el anterior: ni más de lo que dura
   él, ni lo que el anterior aún comparte con el suyo de antes. */
function topeCruce(p, i) {
  const c = clip(p.tracks[i]), a = i > 0 ? clip(p.tracks[i - 1]) : null;
  return c && a ? Math.max(0, Math.min(c.len, a.len - cruce(p, i - 1))) : 0;
}

function colocar(p) {
  const D = p.dusking || (p.dusking = datos()), ts = p.tracks;
  const ej = (typeof ctx !== 'undefined' && ctx && ctx.sampleRate) || 48000;
  const red = x => Math.round(x * ej) / ej;       // en la rejilla de muestras: dos temas pegados no dejan ni una en medio
  let f = 0;
  ts.forEach((t, i) => {
    const c = clip(t); if (!c) return;
    const d = t.dusk || (t.dusk = tema(c.len));
    if (!d.dur) d.dur = c.offset + c.len;
    c.loop = false; c.warp = false; c.transpose = 0;
    c.offset = clamp(+c.offset || 0, 0, Math.max(0, d.dur - MINIMO));
    c.len = c.loopLen = clamp(+c.len || d.dur, Math.min(MINIMO, d.dur), d.dur - c.offset);
    let x = d.pausa == null ? (i ? D.pausa : 0) : +d.pausa || 0;
    if (!i) x = Math.max(0, x);
    else if (x < 0) x = -Math.min(-x, topeCruce(p, i));
    /* Sin pausa propia sigue a la de fábrica del disco; con ella, se queda con
       lo que cabe: así lo que dice la lista es lo que suena. El primero no
       puede pisar a nadie, pero si tenía un cruce lo guarda para cuando deje
       de serlo. */
    if (d.pausa != null && (i || d.pausa > 0)) d.pausa = x;
    c.start = red(f + x);
    f = c.start + c.len;
  });
  ts.forEach((t, i) => {
    const c = clip(t); if (!c) return;
    const d = t.dusk, X = cruce(p, i), Y = i < ts.length - 1 ? cruce(p, i + 1) : 0;
    const curva = k => { const q = ts[k].dusk && ts[k].dusk.cruceC; return q == null ? D.curva || 0 : q; };
    d.ent = clamp(+d.ent || 0, 0, d.dur); d.sal = clamp(+d.sal || 0, 0, d.dur);
    c.fin = X > 0 ? X : Math.min(d.ent, c.len - Y);
    c.fout = Y > 0 ? Y : Math.min(d.sal, c.len - c.fin);
    c.curvaE = X > 0 ? curva(i) : d.cEnt | 0;
    c.curvaS = Y > 0 ? curva(i + 1) : d.cSal | 0;
    /* Pegado al de antes y sacado del mismo archivo justo donde acaba el otro:
       es un corte dentro de una toma seguida, y ahí tampoco hay rampa. */
    const m = 1.5 / ej, sigue = (a, b) => a && b && a.bufId === b.bufId
      && Math.abs(a.offset + a.len - b.offset) < m && Math.abs(a.start + a.len - b.start) < m;
    c.anticlicIni = !(c.offset < m || sigue(clip(ts[i - 1]), c));
    c.anticlicFin = !(d.dur - c.offset - c.len < m || sigue(c, clip(ts[i + 1])));
    c.name = t.name;
  });
  return f;
}
/* Un disco leído de un archivo: lo que falte, con lo de fábrica. */
function migrar(p) {
  p.dusking = Object.assign(datos(), p.dusking || {});
  p.tracks = (p.tracks || []).filter(t => t && clip(t));
  p.tracks.forEach(t => {
    t.clips.length = 1; t.mute = t.solo = false;
    const c = clip(t);
    t.dusk = Object.assign(tema(0), t.dusk || {});
    if (t.dusk.k && !(p.dusking.proys && p.dusking.proys[t.dusk.k])) delete t.dusk.k;
    if (!(t.dusk.dur > 0)) t.dusk.dur = (+c.offset || 0) + (+c.len || 1);
  });
  const oye = (p.returns || []).find(r => r && r.escucha);
  p.returns = [oye || escucha()];
  p.tracks.forEach(t => { t.sends = [0]; });
  p.bpm = 60; p.tempo = [{ b: 0, bpm: 60, curva: 0 }];
  DISCO.asienta(p);
  return p;
}
const DISCO = { nuevo, datos, tema, colocar, clip, inicio, fin, topeCruce, cruce, pausa, migrar, MINIMO };
})(); // ── fin de los nombres propios
