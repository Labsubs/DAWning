/* ============================ RTA ============================
   Bandas de fraccion de octava, calculadas una vez por resolucion y frecuencia
   de muestreo. Centros en la serie de base 2 desde 1 kHz —fc = 1000·2^(k/N)— y
   bordes en fc/r y fc·r con r = 2^(1/2N), que es la definicion, no una
   aproximacion. La tabla se cachea porque el reparto no cambia entre
   fotogramas y recalcular 31 logaritmos sesenta veces por segundo para obtener
   siempre lo mismo es trabajo tirado. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rtaPanel, oscopePanel, monTexto });
const RTA_BANDAS = new Map();
function rtaBandas(porOct, sr) {
  const clave = porOct + '|' + sr;
  if (RTA_BANDAS.has(clave)) return RTA_BANDAS.get(clave);
  const r = Math.pow(2, 1 / (2 * porOct));
  const bs = [];
  /* Los extremos se redondean HACIA FUERA —floor abajo, ceil arriba—, no hacia
     dentro. Con ceil/floor el rango audible quedaba cubierto por defecto: en
     1/3 salian 29 bandas de 24,8 Hz a 16 kHz, o sea sin los 20 Hz y sin toda
     la ultima octava y media, que es justo donde se mira un RTA. Asi salen las
     31 de siempre, de 20 Hz a 20 kHz. */
  const kMin = Math.floor(porOct * Math.log2(20 / 1000));
  const kMax = Math.ceil(porOct * Math.log2(20000 / 1000));
  for (let k = kMin; k <= kMax; k++) {
    const fc = 1000 * Math.pow(2, k / porOct);
    /* Se admite la banda si su CENTRO cabe, y se recorta el borde superior en
       Nyquist. Descartarla entera por el borde le costaba a 44,1 kHz la banda
       de 20 kHz completa —su borde cae en 22,6 kHz, 570 Hz por encima de
       Nyquist— y la pantalla se quedaba en 16 kHz sin decir por que. */
    if (fc >= sr / 2) break;
    bs.push({ fc, lo: fc / r, hi: Math.min(fc * r, sr / 2) });
  }
  RTA_BANDAS.set(clave, bs);
  return bs;
}
const RTA_ETIQ = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const rtaHz = f => f >= 1000 ? (f / 1000).toFixed(f < 10000 ? 1 : 0) + 'k' : String(Math.round(f));

function rtaPanel(dev, apply) {
  const defs = DEVICES.rta.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'osc');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const row = (...e) => { const r = el('div', 'row'); e.forEach(x => r.appendChild(x)); return r; };
  const K = k => c1Knob(byKey[k], dev, apply);
  /* La CUARTA copia de este botón vivía aquí, calcada en OSCope, RTA y el
     goniómetro, y escribía su texto sin pasar por `T()`: de ahí salían SUBIDA,
     EN VIVO, LIBRE, PLANA y PUNTOS en castellano con la interfaz en inglés. */
  const btn = k => swBoton(byKey[k], dev, apply, { cls: 'sw' });

  const s1 = sect('ANALIZADOR');
  const pant = el('div', 'pantalla');
  const cv = el('canvas', 'scr');
  const lect = el('div', 'lect');
  pant.append(cv, lect);
  s1.appendChild(pant);
  wrap.appendChild(s1);

  const s2 = sect('BANDAS');
  s2.appendChild(btn('res'));
  s2.appendChild(btn('tilt'));
  s2.appendChild(btn('canal'));
  wrap.appendChild(s2);

  const s3 = sect('NIVEL');
  s3.appendChild(row(K('techo'), K('rango')));
  wrap.appendChild(s3);

  const s4 = sect('BALÍSTICA');
  s4.appendChild(row(K('caida')));
  s4.appendChild(btn('pico'));
  s4.appendChild(btn('freeze'));
  wrap.appendChild(s4);

  let nivel = null, picos = null, tPico = null, nB = 0;
  let congelado = null, tUlt = 0, plano = 0, lectUlt = '';

  function pinta() {
    const ahora = performance.now();
    /* 30 fotogramas por segundo, no 60. Un medidor con balistica propia no gana
       nada por encima de eso —la caida la marca el mando, no la pantalla— y
       cada fotograma cuesta recorrer varios miles de bins convirtiendo dB a
       potencia. Y mientras no entra senal, el mismo freno del osciloscopio. */
    if (ahora - tUlt < (plano > 3 ? 120 : 28)) return;
    const dt = tUlt ? Math.min(0.25, (ahora - tUlt) / 1000) : 0.033;
    tUlt = ahora;
    const b = asaVista(dev);        // también dentro de una Cadena
    const w = cv.clientWidth || 340, h = cv.clientHeight || 152;
    if (cv.width !== w * devicePixelRatio) { cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio; }
    const g = cv.getContext('2d');
    g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const p = dev.params;

    g.fillStyle = `rgb(${TEMA.pantalla})`;
    g.fillRect(0, 0, w, h);

    const sr = (b && b.anL && b.anL.context) ? b.anL.context.sampleRate : 48000;
    const porOct = [1, 3, 6][Math.round(p.res)] || 3;
    const bandas = rtaBandas(porOct, sr);
    if (nB !== bandas.length) {
      nB = bandas.length;
      nivel = new Float32Array(nB).fill(-200);
      picos = new Float32Array(nB).fill(-200);
      tPico = new Float64Array(nB);
      congelado = null;
    }

    let mag = null;
    if (Math.round(p.freeze) > 0.5 && congelado) mag = congelado;
    else if (b && b.anL) {
      b.anL.getFloatFrequencyData(b.espL);
      b.anR.getFloatFrequencyData(b.espR);
      const modo = Math.round(p.canal);
      const df = sr / b.anL.fftSize;
      const tope = b.espL.length - 1;
      mag = new Float32Array(nB);
      for (let i = 0; i < nB; i++) {
        const B = bandas[i];
        let i0 = Math.round(B.lo / df), i1 = Math.round(B.hi / df);
        /* Guardia para la banda mas estrecha que un bin. Medido con 16384
           puntos: a 44,1 y 48 kHz NO se dispara nunca —la banda mas pobre es la
           de 19,7 Hz con dos o tres bins—, pero a 96 kHz en 1/6 de octava caen
           tres bandas por debajo de un bin y a 192 kHz, ocho. Promediar cero
           bins daria -infinito y una columna muerta sin explicacion, asi que
           esas leen el bin del centro. Es la limitacion de analizar por FFT en
           vez de por filtros, y se prefiere admitirla a disimularla. */
        if (i1 <= i0) { i0 = i1 = Math.round(B.fc / df); }
        i0 = Math.max(0, i0); i1 = Math.min(tope, i1);
        let pot = 0, n = 0;
        for (let j = i0; j <= i1; j++) {
          const pl = Math.pow(10, b.espL[j] / 10), pr = Math.pow(10, b.espR[j] / 10);
          pot += modo === 1 ? pl : modo === 2 ? pr : (pl + pr) / 2;
          n++;
        }
        mag[i] = n ? 10 * Math.log10(pot / n + 1e-30) : -200;
      }
      congelado = mag;
    }
    if (!mag) { plano++; return; }

    const inc = [0, 3, 4.5][Math.round(p.tilt)] || 0;
    const caida = p.caida * dt;
    const modoP = Math.round(p.pico);
    let maxV = -300, maxI = 0;
    for (let i = 0; i < nB; i++) {
      const v = mag[i] + (inc ? inc * Math.log2(bandas[i].fc / 1000) : 0);
      // sube al instante, baja a lo que marque el mando: eso es lo que se lee
      nivel[i] = v > nivel[i] ? v : Math.max(v, nivel[i] - caida);
      if (nivel[i] > maxV) { maxV = nivel[i]; maxI = i; }
      if (modoP > 0) {
        if (nivel[i] >= picos[i]) { picos[i] = nivel[i]; tPico[i] = ahora; }
        else if (modoP < 3 && ahora - tPico[i] > (modoP === 1 ? 1000 : 3000)) {
          picos[i] = Math.max(nivel[i], picos[i] - caida);
        }
      } else picos[i] = -300;
    }
    plano = maxV < -110 ? plano + 1 : 0;

    const techo = p.techo, rango = p.rango, suelo = techo - rango;
    const mIz = 3, mDe = 3, mAr = 3, mAb = 11;
    const x0 = mIz, ancho = w - mIz - mDe, alto = h - mAr - mAb;
    const paso = ancho / nB;
    const yDe = db => mAr + alto * (1 - clamp((db - suelo) / rango, 0, 1));
    const yAmb = yDe(suelo + rango * 0.78), yRoj = yDe(suelo + rango * 0.92);

    /* Barras macizas: cuerpo apagado y, encima, la parte encendida en tres
       tramos de color. Cuatro rectangulos por banda y ninguna pasada mas. */
    for (let i = 0; i < nB; i++) {
      const cx = x0 + i * paso, bw = Math.max(1.2, paso - 1.4);
      g.fillStyle = TEMA.n1;
      g.fillRect(cx, mAr, bw, alto);
      const yv = yDe(nivel[i]), yFin = mAr + alto;
      const tramo = (yTop, yBot, col) => {
        const a = Math.max(yv, yTop), z = Math.min(yFin, yBot);
        if (z > a) { g.fillStyle = col; g.fillRect(cx, a, bw, z - a); }
      };
      tramo(yAmb, yFin, TEMA.acid);
      tramo(yRoj, yAmb, TEMA.aviso);
      tramo(mAr, yRoj, TEMA.red);
    }

    // marca de pico, por encima de la barra
    if (modoP > 0) {
      g.fillStyle = TEMA.n9;
      for (let i = 0; i < nB; i++) {
        if (picos[i] < suelo) continue;
        const cx = x0 + i * paso, bw = Math.max(1.2, paso - 1.4);
        g.fillRect(cx, yDe(picos[i]) - 1, bw, 1.6);
      }
    }

    // rejilla de nivel, por encima de las columnas y muy tenue
    g.globalAlpha = 0.3; g.fillStyle = TEMA.n6;
    for (let db = techo - 12; db > suelo; db -= 12) g.fillRect(x0, Math.round(yDe(db)) + 0.5, ancho, 1);
    g.globalAlpha = 1;

    // eje de frecuencia
    g.fillStyle = TEMA.n7; g.font = '600 7px ' + TEMA.mono; g.textAlign = 'center';
    RTA_ETIQ.forEach(f => {
      if (f > sr / 2) return;
      let mejor = -1, d = 1e9;
      for (let i = 0; i < nB; i++) { const dd = Math.abs(Math.log2(bandas[i].fc / f)); if (dd < d) { d = dd; mejor = i; } }
      if (mejor < 0 || d > 0.5 / porOct + 1e-6) return;
      const cx = x0 + (mejor + 0.5) * paso;
      g.fillRect(cx - 0.5, mAr + alto, 1, 2.5);
      g.fillText(rtaHz(f), cx, h - 2);
    });
    g.textAlign = 'left';

    if (plano > 3) { if (lectUlt !== 'sin señal') { lect.textContent = T('sin señal'); lectUlt = 'sin señal'; } return; }
    /* Por piezas y por `T()`, como la del VScope: «pico» salía en castellano. */
    const tx = (porOct === 1 ? '1/1' : porOct === 3 ? '1/3' : '1/6') + ' ' + T('oct') + ' · ' + T('pico') + ' '
      + rtaHz(bandas[maxI].fc) + 'Hz · ' + maxV.toFixed(1) + ' dB';
    if (tx !== lectUlt) { lect.textContent = tx; lectUlt = tx; }
  }
  PANEL_DRAW.push(pinta);
  return wrap;
}

function oscopePanel(dev, apply) {
  const defs = DEVICES.oscope.p, byKey = {};
  defs.forEach(d => byKey[d.k] = d);
  const wrap = el('div', 'osc');
  const sect = t => { const s = el('div', 'sect'); s.appendChild(el('div', 'stitle', t)); return s; };
  const row = (...e) => { const r = el('div', 'row'); e.forEach(x => r.appendChild(x)); return r; };
  const K = k => c1Knob(byKey[k], dev, apply);

  const s1 = sect('PANTALLA');
  const pant = el('div', 'pantalla');
  const cv = el('canvas', 'scr');
  const lect = el('div', 'lect');
  pant.append(cv, lect);
  s1.appendChild(pant);
  wrap.appendChild(s1);

  const s2 = sect('BASE DE TIEMPOS');
  const btn = k => swBoton(byKey[k], dev, apply, { cls: 'sw' });
  s2.appendChild(row(K('time'), K('gain')));
  s2.appendChild(btn('mode'));
  wrap.appendChild(s2);

  const s3 = sect('DISPARO');
  s3.appendChild(row(K('level'), K('persist')));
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
    const w = cv.clientWidth || 340, h = cv.clientHeight || 152;
    if (cv.width !== w * devicePixelRatio) { cv.width = w * devicePixelRatio; cv.height = h * devicePixelRatio; }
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
    else { b.anL.getFloatTimeDomainData(b.bufL); b.anR.getFloatTimeDomainData(b.bufR); }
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
