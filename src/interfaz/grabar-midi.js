/* ============================================================================
   GRABAR MIDI: LAS NOTAS A LA VISTA Y CUÁNDO SE CUANTIZAN (5-dic-2026)

   Lord Labsubs, grabando desde un Push: «cuando grabas MIDI no ves en el
   arreglo que se esté grabando nada. Sólo cuando detienes la grabación se
   genera el clip MIDI […] Si se pudieran ver las notas que se van grabando
   en tiempo real ya sería estupendo». Y: «el parámetro Rejilla marca si se
   graban las notas MIDI cuantizadas […] Sería de ayuda algún tipo de
   preferencia». Eligió que por omisión se graben como se tocan.

   LAS NOTAS A LA VISTA. Como la toma de audio (LA TOMA A LA VISTA): cada
   pista MIDI armada enseña, mientras se graba, una capa `.clip.recvivo` en su
   carril, del principio de la toma (o de la vuelta) al cabezal, con las notas
   que ya se han soltado (`t._midiRec`, las mismas que guardará finishRec) y
   las que siguen pulsadas, creciendo hasta el cabezal. Con el bucle, las de
   la vuelta que suena: cada vuelta es una toma y queda la última. La altura
   se reparte entre la más grave y la más aguda de lo que se ve (una octava
   como poco), como en la miniatura de un clip.

   CUÁNDO SE CUANTIZA. `grabarNota` cuadraba el principio de cada nota a la
   rejilla del arreglo (`snap`), sin decirlo y contando desde donde empezó la
   toma, no desde el compás: con la rejilla a 1/4 y la toma empezada a media
   negra, todo caía media negra corrido. Ahora lo decide MIDI ▸
   «Cuantizar las notas grabadas» (`AUD.recCuant`; hasta el 12-dic-2026 estaba
   en Audio ▸ Ajustes de audio…): como se tocan (por
   omisión), con la rejilla del arreglo o a un valor fijo (1/4, 1/8, 1/16,
   1/32). Se cuadra la posición en el compás —la del arreglo, no la de la
   toma— y sólo el principio: lo que dura la nota es lo que se tocó.
   ========================================================================== */
const REC_CUANT = [['no', 'Como se tocan'], ['rejilla', 'Con la rejilla del arreglo'], ['1', '1/4'], ['0.5', '1/8'], ['0.25', '1/16'], ['0.125', '1/32']];
function recCuantPoner(v) {
  AUD.recCuant = v; guardarAudio();
  const n = (REC_CUANT.find(x => x[0] === v) || [, v])[1];
  toast(T('Cuantizar las notas grabadas') + ': ' + T(n));
}
/* El principio de una nota grabada: `s`, en pulsos desde `base` (el principio
   de la toma, o del bucle). */
function cuantGrabar(s, base) {
  const c = AUD.recCuant || 'no';
  const g = c === 'rejilla' ? V.snap : +c;
  if (!(g > 0)) return s;
  return Math.max(0, Math.round((base + s) / g) * g - base);
}
/* La capa de cada pista MIDI armada (la llama recVivo, con su mapa de capas y
   el tramo que se ve). */
function recVivoMidi(lanes, m, vivos, xa, xb, v0, v1) {
  if (!REC.midi || !REC.midi.length || xb - xa <= 1e-6) return;
  const B = REC.bucle, base = B ? B.a : REC.start, pos = E.position();
  const vuelta = B && REC.pass0 != null ? Math.max(0, (E.pass | 0) - REC.pass0) : 0;
  /* Las que siguen pulsadas: en el nodo de la pista que las recibe (la primera
     armada), con dónde empezaron. Las sueltas con el pedal ya están grabadas. */
  const vivas = [];
  REC.midi.forEach(t => {
    const h = E.nodes.get(t.id);
    if (h && h._live) h._live.forEach((L, vk) => {
      if (L.suelta || !(L.t >= 0)) return;
      let a = L.t, b = pos;
      if (B) { if (b < a) b = B.b; a = Math.max(a, B.a); }
      else a = Math.max(a, REC.start);
      vivas.push({ p: +String(vk).split('|')[2] || 0, a, b });
    });
  });
  REC.midi.forEach(t => {
    const i = P.tracks.indexOf(t);
    if (i < 0 || !t._midiRec) return;
    vivos.add(t);
    let d = m.get(t);
    if (!d) {
      d = el('div', 'clip recvivo');
      d.innerHTML = '<div class="cn"></div><canvas></canvas>';
      d.firstElementChild.textContent = '● ' + T('Grabando') + ' · ' + t.name;
      lanes.appendChild(d); m.set(t, d);
    }
    const th = TH_BASE(t), chh = th - 5 - 13;
    d.style.left = xa * V.ppb + 'px';
    d.style.width = Math.max(2, (xb - xa) * V.ppb) + 'px';
    d.style.top = trackY(i) + 2 + 'px'; d.style.height = th - 5 + 'px';
    d.style.background = colPista(t.color);
    const va = Math.max(xa, v0), vb = Math.min(xb, v1);
    const cv = d.querySelector('canvas');
    const ns = t._midiRec.filter(n => (n.k | 0) === vuelta);
    if (vb <= va || chh < 4 || (!ns.length && !vivas.length)) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    const w = Math.max(1, Math.round((vb - va) * V.ppb)), dpr = devicePixelRatio || 1;
    cv.style.position = 'absolute'; cv.style.left = (va - xa) * V.ppb + 'px'; cv.style.top = '13px';
    cv.style.width = w + 'px'; cv.style.height = chh + 'px';
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(chh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(chh * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, chh);
    let lo = 127, hi = 0;
    ns.forEach(n => { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; });
    vivas.forEach(n => { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; });
    if (hi - lo < 11) { const c = (hi + lo) / 2; lo = Math.max(0, Math.floor(c - 5.5)); hi = lo + 11; }
    /* (con 3 px de aire abajo: el borde del clip tapa lo último del lienzo) */
    const fila = (chh - 4) / (hi - lo + 1), alto = Math.max(1.5, fila - 1);
    const caja = (a, b, p) => {
      if (b <= va || a >= vb) return;
      const x0 = (Math.max(a, va) - va) * V.ppb, x1 = (Math.min(b, vb) - va) * V.ppb;
      g.fillRect(x0, 1 + (hi - p) * fila + (fila - alto) / 2, Math.max(1.5, x1 - x0 - 1), alto);
    };
    g.fillStyle = TEMA.sobreClip; g.globalAlpha = .85;
    ns.forEach(n => caja(base + n.s, base + n.s + n.l, n.p));
    g.globalAlpha = 1;
    vivas.forEach(n => caja(n.a, Math.max(n.b, n.a + 1 / 64), n.p));
  });
}
Object.assign(EN, {
  'Dispositivo de entrada': 'Input device', 'Dispositivo de salida': 'Output device',
  'Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira': 'What audio tracks hear when they pick no other interface on their strip’s IN button',
  'Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira. Si no es el de salida, el motor lo lee aparte y lo alinea con el reloj de la salida': 'What audio tracks hear when they pick no other interface on their strip’s IN button. If it is not the output device, the engine reads it separately and lines it up with the output’s clock',
  'Su reloj manda: el buffer y la frecuencia son los suyos': 'Its clock leads: the buffer and the sample rate are its own',
  'Entrada del sistema': 'System input', '(no conectado)': '(not connected)',
  'Cuantizar las notas grabadas': 'Quantize recorded notes',
  'Al grabar MIDI, dónde empieza cada nota. Lo que dura es siempre lo que se tocó.': 'When recording MIDI, where each note starts. Its length is always what was played.',
  'Como se tocan': 'As played',
  'Con la rejilla del arreglo': 'With the arrangement grid'
});
Object.assign(CATALA, {
  'Dispositivo de entrada': 'Dispositiu d’entrada', 'Dispositivo de salida': 'Dispositiu de sortida',
  'Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira': 'El que senten les pistes d’àudio que no trien una altra interfície al botó IN de la seva tira',
  'Lo que oyen las pistas de audio que no eligen otra interfaz en el botón IN de su tira. Si no es el de salida, el motor lo lee aparte y lo alinea con el reloj de la salida': 'El que senten les pistes d’àudio que no trien una altra interfície al botó IN de la seva tira. Si no és el de sortida, el motor el llegeix a part i l’alinea amb el rellotge de la sortida',
  'Su reloj manda: el buffer y la frecuencia son los suyos': 'El seu rellotge mana: el buffer i la freqüència són els seus',
  'Entrada del sistema': 'Entrada del sistema', '(no conectado)': '(no connectat)',
  'Cuantizar las notas grabadas': 'Quantitzar les notes gravades',
  'Al grabar MIDI, dónde empieza cada nota. Lo que dura es siempre lo que se tocó.': 'En gravar MIDI, on comença cada nota. El que dura és sempre el que es va tocar.',
  'Como se tocan': 'Com es toquen',
  'Con la rejilla del arreglo': 'Amb la graella de l’arranjament'
});
/* ----------------------------------------------------------------------------
   Anotar una nota tocada durante la grabación
   Antes era una línea con un `if (s >= 0)` que TIRABA la nota sin decir nada.
   Y a partir de la segunda vuelta del bucle esa condición se cumplía siempre
   que la grabación hubiera empezado fuera del tramo: `E.position()` da la
   vuelta al llegar al final, así que el desplazamiento contra el punto de
   arranque se volvía negativo y no se guardaba ni una nota de las pasadas
   segunda en adelante. Se tocaba, se oía, y no quedaba nada.
   Con bucle, cada vuelta es una TOMA: la nota se coloca dentro del tramo del
   bucle y se apunta en qué pasada se tocó. Sin bucle, se coloca desde el
   principio de la grabación, como siempre, y lo que caiga antes se pega al cero
   en vez de desaparecer.
   -------------------------------------------------------------------------- */
function grabarNota(altura, vel, L, finA) {
  const B = REC.bucle;
  const fin = finA != null ? finA : E.position();
  let s, l, pasada = 0;
  if (B) {
    s = L.t - B.a;
    l = fin - L.t;
    if (l < 0) l += B.largo;              // la nota cruzó el final del bucle
    pasada = Math.max(0, (L.pass | 0) - (REC.pass0 == null ? (REC.pass0 = L.pass | 0) : REC.pass0));
    if (s < 0) s = 0;                     // empezó antes de entrar al tramo
    l = Math.max(0.0625, Math.min(l, B.largo - s));
  } else {
    s = L.t - REC.start;
    l = fin - REC.start - s;
    if (s < 0) { l += s; s = 0; }         // recortada, no descartada
    l = Math.max(0.0625, l);
  }
  /* Dónde empieza: como se tocó, o cuadrado al compás (ver GRABAR MIDI: … CUÁNDO SE CUANTIZAN). */
  s = cuantGrabar(s, B ? B.a : REC.start);
  if (B) { s = Math.min(s, B.largo - 0.0625); l = Math.max(0.0625, Math.min(l, B.largo - s)); }
  REC.midi.forEach(m => {
    if (!m._midiRec) return;
    const x = mpeDeVivo(L.x);
    m._midiRec.push(Object.assign({ p: altura, s, l, v: vel || 100, k: pasada }, x ? { x } : {}));
  });
}

