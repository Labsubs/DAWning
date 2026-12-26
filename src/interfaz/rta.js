/* ============================ OSCOPE Y EL MONITOR MIDI ============================
   El panel del osciloscopio, y cómo se escribe cada mensaje del monitor MIDI.
   Aquí vivió el analizador por barras, RTA, hasta el 25-dic-2026: ahora es el de
   SPEKTRA (`spektra.js`). */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { oscopePanel, monTexto });
function oscopePanel(dev, apply) {
  const defs = DEVICES.oscope.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'osc');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const col = (...e) => { const c = el('div', 'col'); c.append(...e); return c; };
  const K = k => c1Knob(byKey[k], dev, apply);

  const s1 = sect('PANTALLA');
  const pant = el('div', 'pantalla');
  const cv = el('canvas', 'scr');
  const lect = el('div', 'lect');
  pant.append(cv, lect);
  s1.appendChild(pant);
  wrap.appendChild(s1);

  const s2 = sect('BASE DE TIEMPOS');
  /* Los mandos en columna y sus botones debajo, a su ancho (Labsubs, 25-dic-2026). */
  const btn = k => swBoton(byKey[k], dev, apply, { cls: 'sw peq', ancho: 1 });
  s2.appendChild(col(K('time'), K('gain')));
  s2.appendChild(btn('mode'));
  wrap.appendChild(s2);

  const s3 = sect('DISPARO');
  s3.appendChild(col(K('level'), K('persist')));
  s3.appendChild(btn('trig'));
  s3.appendChild(btn('freeze'));
  wrap.appendChild(s3);

  /* --- dibujo ---
     Corría a 60 fps pasara lo que pasase: con el proyecto parado y en silencio
     hacía dos lecturas de 4096 muestras, trazaba la retícula, buscaba disparos
     recorriendo miles de muestras y parseaba HTML, sesenta veces por segundo
     para dibujar una línea plana. Ahora, si no hay nada que mirar —transporte
     parado y sin monitorización— baja a ~8 fps, y si además la señal es plana
     se salta la búsqueda de disparo y el trazado. */
  let congelado = null, tUlt = 0, lectUlt = '', plano = 0;
  function pinta() {
    /* El freno depende de si HAY SEÑAL, no de si el transporte está en marcha:
       un osciloscopio se mira sobre todo con el transporte parado, mirando lo
       que entra por el micro. Mientras la traza esté plana va a ~8 fps; en
       cuanto aparece algo, vuelve a 60 en el fotograma siguiente. */
    const ahora = performance.now();
    if (plano > 3 && ahora - tUlt < 120) return;
    tUlt = ahora;
    const b = asaVista(dev);        // también dentro de una Cadena
    const w = cv.clientWidth || 268, h = cv.clientHeight || 198;
    const W = Math.round(w * devicePixelRatio), A = Math.round(h * devicePixelRatio);
    if (cv.width !== W || cv.height !== A) { cv.width = W; cv.height = A; }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

    const p = dev.params;
    // la persistencia se consigue borrando solo en parte
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(${TEMA.pantalla},${1 - clamp(p.persist, 0, 0.95)})`;
    g.fillRect(0, 0, w, h);

    // retícula de 10 × 8 divisiones
    g.strokeStyle = tinteFam(dev.type); g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i < 10; i++) { const x = i * w / 10; g.moveTo(x + .5, 0); g.lineTo(x + .5, h); }
    for (let i = 1; i < 8; i++) { const y = i * h / 8; g.moveTo(0, y + .5); g.lineTo(w, y + .5); }
    g.stroke();
    g.strokeStyle = tinteFam(dev.type);
    g.beginPath(); g.moveTo(0, h / 2 + .5); g.lineTo(w, h / 2 + .5);
    g.moveTo(w / 2 + .5, 0); g.lineTo(w / 2 + .5, h); g.stroke();

    if (!b || !b.anL) { lect.textContent = '—'; return; }
    const modo = Math.round(p.mode), sr = ctx ? ctx.sampleRate : 48000;
    if (Math.round(p.freeze) > 0.5) {
      if (!congelado) congelado = { L: b.bufL.slice(), R: b.bufR.slice() };
    } else congelado = null;
    if (congelado) { b.bufL.set(congelado.L); b.bufR.set(congelado.R); }
    else VECTOR.lee(b.anL, b.anR, b.bufL, b.bufR);
    const L = b.bufL, R = b.bufR;

    /* Si la señal es plana no hay traza que buscar ni disparo que encontrar:
       se cuenta cuántos fotogramas lleva callada y a partir del tercero se
       dibuja la línea de cero y se sale, que es lo que se ve igualmente. */
    let picoRap = 0;
    for (let i = L.length - 512; i < L.length; i += 8) { const v = Math.abs(L[i] || 0); if (v > picoRap) picoRap = v; }
    plano = picoRap < 1e-4 ? plano + 1 : 0;
    if (plano > 3 && !congelado) {
      g.strokeStyle = pantFam(dev.type); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.lineWidth = 1;
      if (lectUlt !== 'silencio') { lectUlt = 'silencio'; lect.textContent = T('sin señal'); }
      return;
    }

    const n = Math.max(8, Math.min(L.length - 2, Math.round(p.time * 10 * sr / 1000)));
    const amp = p.gain;
    const yDe = v => h / 2 - clamp(v * amp, -1.2, 1.2) * (h / 2 - 2);

    if (modo === 2) {                       // X / Y: canal izquierdo contra derecho
      g.strokeStyle = pantFam(dev.type); g.lineWidth = 1.4;
      g.beginPath();
      const m = Math.min(n, 4000);
      for (let i = 0; i < m; i++) {
        const x = w / 2 + clamp(L[L.length - m + i] * amp, -1.2, 1.2) * (w / 2 - 2);
        const y = h / 2 - clamp(R[R.length - m + i] * amp, -1.2, 1.2) * (h / 2 - 2);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke(); g.lineWidth = 1;
    } else {
      const centro = L.length - Math.floor(n / 2) - 2;
      const t0 = oscDisparo(L, Math.round(p.trig), p.level, Math.max(2, centro));
      const ini = clamp(t0 - Math.floor(n / 2), 0, L.length - n - 1);
      const traza = (buf, color) => {
        g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath();
        const paso = Math.max(1, Math.floor(n / w));
        for (let x = 0; x < w; x++) {
          const k = ini + Math.floor(x / w * n);
          let mn = 1, mx = -1;
          for (let j = 0; j < paso; j++) { const v = buf[k + j] || 0; if (v < mn) mn = v; if (v > mx) mx = v; }
          if (paso > 2) { g.moveTo(x + .5, yDe(mx)); g.lineTo(x + .5, yDe(mn)); }
          else x ? g.lineTo(x, yDe(buf[k] || 0)) : g.moveTo(x, yDe(buf[k] || 0));
        }
        g.stroke(); g.lineWidth = 1;
      };
      /* El izquierdo va del color del dispositivo y el derecho se queda en
         cian: ahí el color no dice familia, dice CANAL, y hacen falta dos
         distintos para poder separarlos. */
      traza(L, pantFam(dev.type));
      if (modo === 1) traza(R, TEMA.cyan);
      if (Math.round(p.trig)) {             // marca del nivel de disparo
        g.strokeStyle = TEMA.glowAmber;
        g.beginPath(); g.moveTo(0, yDe(p.level)); g.lineTo(w, yDe(p.level)); g.stroke();
      }
    }

    // lecturas
    let pico = 0, sum = 0;
    const m2 = Math.min(n, L.length);
    for (let i = L.length - m2; i < L.length; i++) { const v = Math.abs(L[i]); if (v > pico) pico = v; sum += L[i] * L[i]; }
    const rms = Math.sqrt(sum / m2);
    const per = oscPeriodo(L, L.length - m2, L.length - 1, p.level);
    const hz = per > 1 ? sr / per : 0;
    /* Antes esto reasignaba innerHTML —o sea, parseaba HTML— sesenta veces por
       segundo. Ahora son tres nodos de texto y sólo se tocan si el texto ha
       cambiado de verdad. */
    const l1 = `${p.time < 1 ? (p.time * 1000).toFixed(0) + ' µs' : p.time.toFixed(2) + ' ms'}/div · ${amp.toFixed(2)}×`;
    const l2 = `pico ${(pico <= 1e-5 ? '−∞' : gainToDb(pico).toFixed(1))} dBFS · RMS ${(rms <= 1e-5 ? '−∞' : gainToDb(rms).toFixed(1))}`;
    const l3 = hz > 0 ? `≈ ${hz < 1000 ? hz.toFixed(1) + ' Hz' : (hz / 1000).toFixed(2) + ' kHz'}` : 'sin señal periódica';
    const txt = l1 + '\n' + l2 + '\n' + l3;
    if (txt !== lectUlt) {
      lectUlt = txt;
      if (!lect.firstChild) {
        lect.appendChild(document.createTextNode(''));
        lect.appendChild(document.createElement('br'));
        lect.appendChild(document.createTextNode(''));
        lect.appendChild(document.createElement('br'));
        lect.appendChild(document.createTextNode(''));
      }
      lect.childNodes[0].nodeValue = l1;
      lect.childNodes[2].nodeValue = l2;
      lect.childNodes[4].nodeValue = l3;
    }
  }
  PANEL_DRAW.push(pinta);
  requestAnimationFrame(pinta);
  return wrap;
}

const MON_CC = { 1: 'MODULACIÓN', 2: 'ALIENTO', 4: 'PEDAL', 7: 'VOLUMEN', 10: 'PANORAMA', 11: 'EXPRESIÓN', 64: 'SOSTENIDO', 65: 'PORTAMENTO', 71: 'RESONANCIA', 74: 'BRILLO', 91: 'REVERB', 93: 'CHORUS', 120: 'SILENCIO', 121: 'RESET', 123: 'ALL NOTES OFF' };
function monTexto(e) {
  const nota = p => noteName(p) + ' <i>' + p + '</i>';
  switch (e.k) {
    case 'on': return ['NOTE ON', nota(e.p), 'vel ' + e.v, 'on'];
    case 'off': return ['NOTE OFF', nota(e.p), e.v ? 'vel ' + e.v : '—', 'off'];
    case 'pat': return ['PRESIÓN NOTA', nota(e.p), String(e.v), 'at'];
    case 'at': return ['PRESIÓN CANAL', '—', String(e.v), 'at'];
    case 'cc': return ['CONTROL', 'CC ' + e.n + (MON_CC[e.n] ? ' <i>' + MON_CC[e.n] + '</i>' : ''), String(e.v), 'cc'];
    case 'bend': return ['PITCH BEND', '—', (e.v > 0 ? '+' : '') + e.v, 'bend'];
    case 'prog': return ['PROGRAMA', String(e.v + 1), '—', 'otro'];
    default: return [e.txt || 'SISTEMA', '—', '—', 'otro'];
  }
}
})(); // ── fin de los nombres propios
