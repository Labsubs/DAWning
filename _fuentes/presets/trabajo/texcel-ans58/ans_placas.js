/* ans_placas.js · cuerpo de guion (corre DENTRO de DAWning). Pinta las placas de los
   presets de ANS58 con las funciones de la casa —ansPintor, ansFilaDeNota,
   ansCodificar— y devuelve la lista de presets ya con su `placa`.
   Do4 (fila 288) es la nota de la tecla: lo pintado en Do4 suena en la tecla. */
const C = ANS_COLS_UI, F = ANS_FILAS_UI, R = ansFilaDeNota;
const oct = q => Math.round(72 * Math.log2(q));          // filas de una razón de frecuencias
const L = [];
const add = (n, en, cat, pint, p, d, den) => {
  const P = ansPintor(); pint(P);
  const placa = ansCodificar(P.u8);
  let lit = 0; for (let i = 0; i < P.u8.length; i++) if (P.u8[i]) lit++;
  L.push({ n, en, cat, p: Object.assign({ placa }, p), d, den, _kb: +(placa.length / 1024).toFixed(1), _celdas: lit });
};

/* 1 · Clúster de Solaris — un racimo microtonal alrededor de la tecla que se abre
   de una sola línea a ±2 semitonos (24 filas a 1/6 de semitono) y se vuelve a
   cerrar, con la octava batiendo encima, la duodécima en contrafase y la luz respirando. */
add('Clúster de Solaris', 'Solaris Cluster', 'Drones', P => {
  const r0 = R(60);
  for (let c = 0; c < C; c++) {
    const u = c / C, w = Math.round(1 + 12 * Math.pow(Math.sin(Math.PI * u), 2));
    const resp = 0.75 + 0.25 * Math.sin(2 * Math.PI * u * 3);
    for (let k = -w; k <= w; k++) P.pon(c, r0 + k, (13 - 5 * Math.abs(k) / (w + 1)) * resp);
    P.pon(c, r0 + 72, 9 * resp); P.pon(c, r0 + 73, 7 * resp);             // la octava, batiendo
    P.pon(c, r0 + oct(3), 6 * (1.3 - resp));                               // la duodécima, en contrafase
  }
}, { lect: 1, dur: 24, atk: 1.5, rel: 3, bri: -2, vsens: 0.3, l1s: 0, l1r: 0.125, m1s: 0, m1d: 7, m1a: 0.3, b15: 70, b16: 50, b17: 30, b18: 20, b19: 10, b20: 0, vol: -14 },
'Racimo microtonal que se abre a ±2 semitonos y se cierra, en bucle: la pantalla de Artémiev',
'A microtonal cluster that opens to ±2 semitones and closes again, looping: Artemiev\'s screen');

/* 2 · Zumbido de fibra — el dron grave de El espejo: la tecla
   con sus armónicos 1-8 en líneas dobles que baten, y los altos parpadeando. */
add('Zumbido de fibra', 'Fibrous Drone', 'Drones', P => {
  const r0 = R(60);
  for (let c = 0; c < C; c++) {
    const u = c / C;
    for (let h = 1; h <= 10; h++) {
      const r = r0 + oct(h), a = 14 / Math.pow(h, 0.6);
      const mod = h <= 3 ? 1 : 0.55 + 0.45 * Math.sin(2 * Math.PI * (u * (h % 4 + 1) + h * 0.37));
      P.pon(c, r, a * mod);
      if (h <= 6) P.pon(c, r + 1, a * mod * 0.8);
    }
  }
}, { lect: 1, dur: 16, atk: 0.8, rel: 2.5, bri: -1, vsens: 0.3,
  l1s: 0, l1r: 0.09, m1s: 0, m1d: 11, m1a: 0.25, m2s: 0, m2d: 12, m2a: -0.25, vol: -12 },
'Armónicos 1-10 en líneas dobles que baten, y las fotocélulas de Do y Fa# ondulando en contrafase',
'Harmonics 1-10 in beating double lines, with the C and F# photocells undulating in antiphase');

/* 3 · Coro espectral — los doce primeros armónicos de la tecla, cada uno en dos filas
   pegadas (batido de coro), pesados por los formantes de una vocal que pasa de /a/ a
   /o/ y vuelve (Peterson y Barney: 730/1090/2440 → 570/840/2410 Hz). */
add('Coro espectral', 'Spectral Choir', 'Pads', P => {
  const f0 = 261.63, r0 = R(60);
  const vocal = (f, F1, F2, F3) => { let g = 1; [[F1, 110], [F2, 130], [F3, 180]].forEach(([Fq, B]) => { const x = f / Fq, q = Fq / B; g *= 1 / Math.sqrt(Math.pow(1 - x * x, 2) + Math.pow(x / q, 2)); }); return g; };
  for (let c = 0; c < C; c++) {
    const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * c / C);           // 0 → 1 → 0
    const F1 = 730 - 160 * u, F2 = 1090 - 250 * u, F3 = 2440 - 30 * u;
    const g = []; for (let h = 1; h <= 12; h++) g.push(vocal(h * f0, F1, F2, F3) / Math.pow(h, 0.7));
    const mx = Math.max(...g);
    for (let h = 1; h <= 12; h++) {
      const v = 15 * Math.pow(g[h - 1] / mx, 0.5);                // en amplitud: √ deja oír los débiles
      if (v < 1.5) continue;
      const r = r0 + oct(h); P.pon(c, r, v); P.pon(c, r + 1, v);
    }
  }
}, { lect: 1, dur: 14, atk: 0.6, rel: 1.8, vsens: 0.4, vol: -16.7 },
'Doce armónicos en filas dobles que baten, pesados por una vocal que va de /a/ a /o/ y vuelve',
'Twelve harmonics in beating double rows, weighted by a vowel moving from /a/ to /o/ and back');

/* 4 · Serie que respira — los armónicos 1-12 quietos, en su sitio natural (el 7.º y el
   11.º fuera del temperado), con la luz de cada uno subiendo y bajando a su ritmo:
   el espectro hace olas. */
add('Serie que respira', 'Breathing Series', 'Pads', P => {
  const r0 = R(60);
  for (let c = 0; c < C; c++) for (let h = 1; h <= 12; h++) {
    const u = c / C, ola = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 2 - h / 7));
    const v = h === 1 ? 12 : 3 + 12 * ola / Math.pow(h, 0.35);
    P.pon(c, r0 + oct(h), v);
  }
}, { lect: 1, dur: 20, atk: 0.9, rel: 2, vsens: 0.3, vol: -17.4 },
'Doce armónicos naturales quietos —7.º y 11.º sin temperar— cuya luz sube y baja en olas',
'Twelve natural harmonics held —7th and 11th untempered— their light rising and falling in waves');

/* 5 · Acorde que respira — Do menor abierto (Do Sol Mib Sib Re, desde la tecla hacia arriba);
   cada nota tiene una vecina a 1/6 de semitono que entra y sale, y el conjunto se hincha
   tres veces por vuelta. La luz va baja a propósito: el nivel por energía sólo baja,
   así que un acorde flojo se oye hincharse de verdad (unos 10 dB). */
add('Acorde que respira', 'Breathing Chord', 'Pads', P => {
  const notas = [60, 67, 75, 82, 86];
  for (let c = 0; c < C; c++) {
    const u = c / C, sw = 0.5 - 0.5 * Math.cos(2 * Math.PI * u * 3);   // 0 → 1 → 0, tres veces
    notas.forEach((n, i) => {
      const r = R(n), vec = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 2 + i * 0.21));
      P.pon(c, r, 1 + 6.5 * sw); P.pon(c, r + 1, 5 * vec * sw);
    });
  }
}, { lect: 1, dur: 12, atk: 0.7, rel: 2.2, vsens: 0.4, vol: -15.4 },
'Do menor con novena, abierto; cada nota con una vecina microtonal que entra y sale, en bucle',
'Open C minor ninth; each note with a microtonal neighbour that fades in and out, looping');

/* 6 · Campanas que se deshacen — tres golpes de campana de tercera menor (hum, prime,
   tierce, quint, nominal, superquint, octava del nominal: 0,5 1 1,2 1,5 2 3 4) que, al
   apagarse, se desafinan cada parcial hacia su lado y se pierden. */
add('Campanas que se funden', 'Melting Bells', 'Campanas', P => {
  const Q = [[0.5, 11, 1], [1, 13, 0.8], [1.2, 15, 0.6], [1.5, 9, 0.35], [2, 14, 0.45], [3, 8, 0.25], [4, 7, 0.18]];
  [[0, 0], [88, 7], [170, -5]].forEach(([c0, dn]) => Q.forEach(([q, a, larg], i) => {
    const r = R(60 + dn) + oct(q), N = Math.round(110 * larg) + 20, deriva = (i % 2 ? 1 : -1) * (2 + i);
    for (let c = 0; c < N; c++) {
      const t = c / N, v = a * Math.pow(1 - t, 1.6);
      P.pon(c0 + c, r + deriva * t * t, v);
    }
  }));
}, { lect: 0, dur: 11, atk: 0.002, rel: 1.5, vsens: 0.8, vol: -12.3 },
'Tres golpes de campana de tercera menor cuyos parciales se desafinan, cada uno a su lado, al morir',
'Three minor-third bell strikes whose partials drift out of tune, each its own way, as they die');

/* 7 · Abanico de glissandi — de la tecla salen cinco líneas: dos suben, dos bajan, una
   se queda; a mitad de placa vuelven a juntarse una quinta arriba. El gesto de Solaris. */
add('Abanico de glissandi', 'Glissando Fan', 'Experimentales', P => {
  const r0 = R(60), rz = R(67), S = [-24, -10, 0, 12, 19];
  for (let c = 0; c < C; c++) {
    const u = c / C, ab = Math.sin(Math.PI * u);
    S.forEach((s, i) => {
      const r = r0 + (rz - r0) * u + s * 6 * ab;
      P.pon(c, r, 12 - Math.abs(s) / 6); P.pon(c, r + 1, 6);
    });
  }
}, { lect: 2, dur: 10, atk: 0.3, rel: 1.5, vsens: 0.5, vol: -11.3 },
'Cinco líneas que se abren desde la tecla y se juntan una quinta arriba, de ida y vuelta',
'Five lines fanning out from the key and meeting a fifth higher, there and back');

/* 8 · Marea de ruido — una franja de una octava rascada entera (72 tonos a 1/6 de
   semitono: más que tonos, un soplo coloreado) cuyo centro sube y baja dos octavas,
   con poros sueltos, y un rumor grave debajo. */
add('Marea de ruido', 'Noise Tide', 'Texturas', P => {
  for (let c = 0; c < C; c++) {
    const u = c / C, cen = R(84) + 120 * Math.sin(2 * Math.PI * u), w = 20 + 16 * Math.sin(2 * Math.PI * u * 3);
    for (let k = -w; k <= w; k++) if (P.azar() > 0.08) P.pon(c, cen + k, 6 - 3 * Math.abs(k) / w);
    for (let k = -14; k <= 14; k++) P.pon(c, R(40) + k, 3);
  }
}, { lect: 1, dur: 18, atk: 1.2, rel: 2.5, vsens: 0.2, bri: -1, vol: -17.2 },
'Una octava rascada entera es soplo, no tono: su centro sube y baja dos octavas sobre un rumor grave',
'A fully scratched octave is breath, not tone: its centre sweeps two octaves over a low rumble');

/* 9 · Gotas — las gotas de agua artificiales de El espejo: barridos muy cortos hacia
   arriba, sueltos por cuatro octavas, cada uno con su rebote más flojo. */
add('Gotas', 'Drops', 'Texturas', P => {
  for (let k = 0; k < 46; k++) {
    const c0 = Math.floor(P.azar() * (C - 6)), r0 = R(72) + Math.floor(P.azar() * 216), v = 8 + 7 * P.azar();
    for (let j = 0; j < 4; j++) P.pon(c0 + j, r0 + j * 9, v * (1 - j / 5));
    if (P.azar() < 0.5) for (let j = 0; j < 3; j++) P.pon(c0 + 5 + j, r0 + 30 + j * 9, v * 0.4);
  }
}, { lect: 1, dur: 9, atk: 0.005, rel: 1.2, vsens: 0.6, oct: -1, vol: -12.5 },
'Barridos cortísimos hacia arriba, sueltos por cuatro octavas: gotas de agua hechas de luz',
'Very short upward sweeps scattered over four octaves: water drops made of light');

/* 10 · Bajo fotoeléctrico — la tecla con sus armónicos 1-6, que se apagan antes cuanto
   más altos, y la fundamental doblada a 1/6 de semitono para que tenga cuerpo. Una vez. */
add('Bajo fotoeléctrico', 'Photoelectric Bass', 'Bajos', P => {
  const r0 = R(60);
  for (let c = 0; c < C; c++) {
    const t = c / C;
    for (let h = 1; h <= 6; h++) P.pon(c, r0 + oct(h), 15 / Math.pow(h, 0.5) * Math.pow(1 - t, 0.6 + 0.9 * h));
    P.pon(c, r0 + 1, 9 * Math.pow(1 - t, 1.2));
  }
}, { lect: 0, dur: 1.6, atk: 0.003, rel: 0.12, vsens: 0.6, vol: -11 },
'Armónicos 1-6 que se apagan de arriba abajo y la fundamental doblada: un bajo de cristal',
'Harmonics 1-6 dying from the top down with a doubled fundamental: a glass bass');

/* 11 · Reloj de luz — al tempo, un compás: un golpe grave que cae una octava en cada
   negra, barras finas a corcheas y una campanita a contratiempo. */
add('Reloj de luz', 'Clock of Light', 'Percusión', P => {
  for (let b = 0; b < 4; b++) {
    const c0 = b * 64;
    for (let j = 0; j < 12; j++) { P.pon(c0 + j, R(48) - j * 6, 15 - j); P.pon(c0 + j, R(48) - j * 6 + 1, 12 - j); }
    for (let e = 0; e < 2; e++) for (let r = R(84); r < R(108); r += 5) P.pon(c0 + e * 32, r, e ? 5 : 8);
    for (let j = 0; j < 10; j++) P.pon(c0 + 32 + j, R(91) + 2, 10 * (1 - j / 10));
  }
}, { sinc: 1, comp: 2, lect: 1, atk: 0.001, rel: 0.2, vsens: 0.7, vol: -4 },
'Al tempo, un compás en bucle: bombo que cae, chasquidos a corcheas y una campanita a contratiempo',
'Tempo-synced one-bar loop: a falling kick, eighth-note clicks and an offbeat bell');

return L;
