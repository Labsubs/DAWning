/* ARA 2, A2 · en DAWning (Mac): exportar una pista con Melodyne cuyo clip no tiene ruta en el disco (el
   modelo va sin clips). En la 417 se quedó colgado. Mismas reglas que ara-app.js: nada guardado cambia. */
(async () => {
  const esp = ms => new Promise(z => setTimeout(z, ms)), o = { pasos: [] }, T0 = performance.now();
  const paso = (n, ok, x) => o.pasos.push(Object.assign({ n, ok: !!ok, t: Math.round((performance.now() - T0) / 100) / 10 }, x || {}));
  const hasta = async (f, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { let r = null; try { r = f(); } catch (e) { } if (r) return r; await esp(100); } return null; };
  autoguardar = async () => { }; autoguardarPronto = () => { };
  try { clearTimeout(autoTimer); autoTimer = null; } catch (e) { }
  if (!(typeof ctx !== 'undefined' && ctx && ctx.__nativo)) return { saltado: 'no suena el motor nativo' };
  const sr = ctx.sampleRate;
  const pistasAntes = P.tracks.map(t => [t, t.mute, t.solo]), selAntes = V.selTrack, nuestras = [];
  const restaurar = () => {
    pistasAntes.forEach(([t, m, s]) => { t.mute = m; t.solo = s; });
    nuestras.forEach(t => { const i = P.tracks.indexOf(t); if (i >= 0) P.tracks.splice(i, 1); });
    V.selTrack = Math.min(selAntes, P.tracks.length - 1);
    try { E.rebuild(); renderAll(); } catch (e) { }
    try { MOD = false; } catch (e) { }
  };
  const exportar = async (nombre, t, hastaB) => {
    const t0 = performance.now(); let prog = 0, r = null, eR = null;
    const plazo = new Promise(z => setTimeout(() => z('PLAZO'), 40000));
    try { r = await Promise.race([renderRango(sr, 0, hastaB, 0, t, p => { prog = p; }, null, true), plazo]); } catch (e) { eR = String(e && e.message || e); }
    const ms = Math.round(performance.now() - t0);
    if (r === 'PLAZO') return paso(nombre, false, { ms, colgado: true, progreso: prog });
    if (!r) return paso(nombre, false, { ms, error: eR });
    const sal = r.getChannelData(0); let pico = 0; for (const x of sal) pico = Math.max(pico, Math.abs(x));
    paso(nombre, true, { ms, s: +(sal.length / sr).toFixed(3), pico: +pico.toFixed(4) });
  };
  try {
    P.tracks.forEach(t => { t.mute = true; t.solo = false; });
    const n = 2 * sr, buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr });
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = 0.2 * Math.sin(2 * Math.PI * 220 * i / sr); }
    const bid = uid('b'); BUFFERS.set(bid, buf); BUFNAMES.set(bid, 'Sin ruta');
    ARA_RUTAS.set(bid, { e: 'prueba: sin ruta' });
    const t = newTrack('audio', 'Prueba ARA sin ruta', P.tracks.length); P.tracks.push(t); nuestras.push(t);
    t.clips.push({ id: uid('c'), bufId: bid, name: 'Tono', start: 4, len: 4, offset: 0, loop: false, loopLen: 4, warp: false, mute: false, color: 0 });
    const dev = plNuevoDev({ t: 'efecto', f: 'VST3', r: '/Library/Audio/Plug-Ins/VST3/Melodyne.vst3', u: '', n: 'Melodyne', v: 'Celemony' });
    t.chain.push(dev); E.rebuild(); renderAll();
    const v = await hasta(() => { const x = PL_VIVO.get(dev.id); return x && x.estado === 'listo' && 'ara' in x ? x : null; }, 60000);
    await hasta(() => v && v.araN, 5000);
    paso('nace con ARA, sin clips', v && v.ara && v.araN && v.araN.clips === 0, { araN: v && v.araN, sinRuta: v && v.araSinRuta });
    o.modelo = araModelo(dev, E);
    await exportar('exportar (modelo sin clips)', t, 12);
    await exportar('exportar otra vez', t, 12);
    return o;
  } catch (e) { o.error = String(e && e.stack || e).slice(0, 600); return o; }
  finally { restaurar(); }
})()
