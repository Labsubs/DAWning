# Saca el núcleo de Oktowallet de core.js (Wavelet Synthesizer beta 0.7.1, GPL-3.0 o posterior)
# con cambios mínimos y contados: python3 hacer_nucleo.py core.js salida.js
import sys
s = open(sys.argv[1], encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:80]); s = s.replace(a, b)
i = s.index('function WSCoreFactory(SPEC) {'); j = s.index("if (typeof module !== 'undefined') module.exports = WSCoreFactory;")
s = s[i:j].rstrip() + '\n'
rep('function WSCoreFactory(SPEC) {', 'function okwNucleo(SPEC) {')
# 1 · las tablas se construyen por pasos (un generador que cede tras cada capa)
rep('  function buildSet(params, mode, withMips) {', '  function* buildSetG(params, mode, withMips) {')
rep("""      layers.push(new Float64Array(N));
      kept = nonzero = N - 1;
    }
""", """      layers.push(new Float64Array(N));
      kept = nonzero = N - 1;
    }
    if (withMips) yield 1;
""")
rep("""        rms[m * NL + l] = Math.sqrt(e / N);
      }
    }
""", """        rms[m * NL + l] = Math.sqrt(e / N);
      }
      yield 1;
    }
""")
# las versiones de siempre, de una vez; y las de por pasos
a = s.index('  function buildTables(params, withMips) {'); b = s.index('  // The morph needs the WAVELET 2 tables')
s = s[:a] + '''  /* (DAWning) De una vez: lo que hace el generador sin parar. */
  function correr(g) { let r; while (!(r = g.next()).done); return r.value; }
  function buildSet(params, mode, withMips) { return correr(buildSetG(params, mode, withMips)); }
  function buildTables(params, withMips) {
    if (!withMips) return buildSet(params, Math.round(params[P.engine]), false);
    return correr(buildTablesG(params));
  }
  /* (DAWning) buildTables, buildSound y phaseSets del original, por pasos: cada `yield` es una capa. */
  function* buildTablesG(params) {
    const view = Math.round(params[P.engine]);
    const out = yield* buildSoundG(params, view);
    if (morphNeeded(params)) {
      const p2 = Float64Array.from(params); p2[P.wavelet] = params[P.wav2];
      const w2 = yield* buildSoundG(p2, view);
      out.w2 = { mode: w2.mode, mips: w2.mips, rms: w2.rms, alt: w2.alt || null };
    }
    if (phaseModNeeded(params)) {
      const add = function* (set, wav) { if (set && set.mode === 0) set.ph = yield* phaseSetsG(params, wav); };
      yield* add(out, params[P.wavelet]); yield* add(out.alt, params[P.wavelet]);
      if (out.w2) { yield* add(out.w2, params[P.wav2]); yield* add(out.w2.alt, params[P.wav2]); }
    }
    return out;
  }
  function phaseModNeeded(params) {
    return LFO2_T[Math.round(params[P.lfo2_target])] === P.a_phase && params[P.lfo2_amt] !== 0 && (tableNeeds(params) & 1) !== 0;
  }
  function* phaseSetsG(params, wav) {
    const pk = Float64Array.from(params);
    pk[P.wavelet] = wav;
    const sets = [];
    for (let k = 1; k < PHASE_K; k++) {
      let v = params[P.a_phase] + k / PHASE_K; v -= Math.floor(v);
      pk[P.a_phase] = v;
      const s = yield* buildSetG(pk, 0, true);
      sets.push({ mode: 0, mips: s.mips, rms: s.rms });
    }
    return sets;
  }
  function* buildSoundG(params, view) {
    const need = tableNeeds(params);
    if (need !== 3) return yield* buildSetG(params, need === 1 ? 0 : 1, true);
    const out = yield* buildSetG(params, view, true), alt = yield* buildSetG(params, 1 - view, true);
    out.alt = { mode: alt.mode, mips: alt.mips, rms: alt.rms };
    return out;
  }
''' + s[b:]
# 2 · la expresión por nota (MPE): la inflexión de la voz, su presión y su deslizamiento. A cero, nada cambia.
rep("""    const semis = vc.pitch + 12 * p[P.v_oct] + p[P.v_fine] / 100 + 2 * p[P.bend] +
      this.lfo * (p[P.lfo_pitch] + 50 * p[P.modwheel]) / 100;""",
"""    const semis = vc.pitch + 12 * p[P.v_oct] + p[P.v_fine] / 100 + 2 * p[P.bend] +
      this.lfo * (p[P.lfo_pitch] + 50 * p[P.modwheel]) / 100 + vc.xbs * this.mpr;""")
rep("""      lfo2Value(p, P.f_env, t2, d2) * mod + p[P.lfo_cut] * this.lfo + lfo2Value(p, P.f_vel, t2, d2) * (vc.vel - 1);""",
"""      lfo2Value(p, P.f_env, t2, d2) * mod + p[P.lfo_cut] * this.lfo + lfo2Value(p, P.f_vel, t2, d2) * (vc.vel - 1) +
      OKW_PRESION * (vc.xps > this.at ? vc.xps : this.at);""")
rep("""    let pc = lfo2Value(p, P.p_center, t2, d2) + p[P.lfo_pos] * this.lfo; pc -= Math.floor(pc);""",
"""    let pc = lfo2Value(p, P.p_center, t2, d2) + p[P.lfo_pos] * this.lfo + 0.5 * vc.xss; pc -= Math.floor(pc);""")
rep("""    this.fresh = true;
    this.wm0 = 0;""", """    this.fresh = true;
    this.id = null; this.xb = 0; this.xs = 0; this.xp = 0; this.xbs = 0; this.xss = 0; this.xps = 0;   // (DAWning) MPE
    this.wm0 = 0;""")
rep("""    this.tempo = 0;   // beta 0.6: the host's tempo (BPM), 0 = none""", """    this.tempo = 0;   // beta 0.6: the host's tempo (BPM), 0 = none
    this.mpr = 48; this.at = 0;   // (DAWning) el rango MPE en semitonos y la presión del canal""")
# el alisado de la expresión, por bloque de control (antes de calcular la voz)
rep("""  E.control = function (vc, n) {
    const p = this.p, sr = this.sr;""", """  E.control = function (vc, n) {
    const p = this.p, sr = this.sr;
    mpeVozTramo(vc, n);""")
# 3 · procesar desde un desplazamiento (las notas caen en su muestra sin partir el búfer)
rep("""  E.process = function (outL, outR, n) {
    let done = 0;""", """  E.processAt = function (outL, outR, o0, n) {
    let done = 0;
    while (done < n) {
      const m = Math.min(CTRL, n - done);
      this.block(outL, outR, o0 + done, m);
      done += m;
    }
  };
  E.process = function (outL, outR, n) {
    let done = 0;""")

# 5 · (DAWning) lo que no cambia de un bloque al siguiente no se recalcula: las
# ganancias del filtro de escala de cada voz si sus cuatro entradas son las
# mismas, y lo del motor B que es igual para todas las voces (barras, ritmos
# de la envolvente de escala). Mismas expresiones, mismo orden: el mismo
# resultado bit a bit, con menos potencias y exponenciales.
rep("""    filterGains(Math.round(p[P.f_type]), cut, lfo2Value(p, P.f_slope, t2, d2), lfo2Value(p, P.f_res, t2, d2), this.fg);

    // Engine B: drawbars, tilt and scale envelope
    let norm = 0;
    const atk = p[P.b_atk], spread = p[P.b_spread], body = p[P.b_body], bright = p[P.b_bright], sus = p[P.b_sus];
    for (let b = 0; b < NB; b++) {
      const bar = p[P.b_bar1 + b] * Math.pow(10, p[P.b_tilt] * b / 20);
      norm += bar;
      const t = b / 10;
      let lv = vc.scale[b];
      if (vc.scaleAtk[b]) {
        lv += n / (atk * Math.pow(16, spread * (t - 0.5)) * sr);
        if (lv >= 1) { lv = 1; vc.scaleAtk[b] = 0; }
      } else {
        const dt = body * Math.pow(bright / body, t);
        lv = sus + (lv - sus) * Math.exp(-n * LN1000 / (dt * sr));
      }
      vc.scale[b] = lv;
      this.tmpB[b] = bar * lv * this.fg[b];
    }
    norm = Math.max(1, norm);
    for (let b = 0; b < NB; b++) {
      const tA = this.fg[b], tB = this.tmpB[b] / norm;""",
"""    const fT = Math.round(p[P.f_type]), fS = lfo2Value(p, P.f_slope, t2, d2), fR = lfo2Value(p, P.f_res, t2, d2);
    if (vc.fcT !== fT || vc.fcC !== cut || vc.fcS !== fS || vc.fcR !== fR) {
      filterGains(fT, cut, fS, fR, vc.fg); vc.fcT = fT; vc.fcC = cut; vc.fcS = fS; vc.fcR = fR;
    }
    const FG = vc.fg;

    // Engine B: drawbars, tilt and scale envelope
    const BC = this.bComun(n);
    let norm = BC.norm;
    const sus = p[P.b_sus];
    for (let b = 0; b < NB; b++) {
      const bar = BC.bar[b];
      let lv = vc.scale[b];
      if (vc.scaleAtk[b]) {
        lv += n / BC.atk[b];
        if (lv >= 1) { lv = 1; vc.scaleAtk[b] = 0; }
      } else {
        lv = sus + (lv - sus) * BC.dec[b];
      }
      vc.scale[b] = lv;
      this.tmpB[b] = bar * lv * FG[b];
    }
    norm = Math.max(1, norm);
    for (let b = 0; b < NB; b++) {
      const tA = FG[b], tB = this.tmpB[b] / norm;""")
rep("""  // Per-voice control update for a block of n samples. Returns false if the voice ended.""",
"""  /* (DAWning) Lo del motor B que es igual para todas las voces en un bloque de n muestras. */
  E.bComun = function (n) {
    const p = this.p, sr = this.sr, c = this.bc || (this.bc = { k: new Float64Array(18).fill(NaN), bar: new Float64Array(NB), atk: new Float64Array(NB), dec: new Float64Array(NB), norm: 0 });
    const k = c.k;
    const atk = p[P.b_atk], spread = p[P.b_spread], body = p[P.b_body], bright = p[P.b_bright], tilt = p[P.b_tilt];
    let igual = k[0] === n && k[1] === atk && k[2] === spread && k[3] === body && k[4] === bright && k[5] === tilt && k[6] === sr;
    for (let b = 0; igual && b < NB; b++) if (k[7 + b] !== p[P.b_bar1 + b]) igual = false;
    if (igual) return c;
    k[0] = n; k[1] = atk; k[2] = spread; k[3] = body; k[4] = bright; k[5] = tilt; k[6] = sr;
    let norm = 0;
    for (let b = 0; b < NB; b++) {
      k[7 + b] = p[P.b_bar1 + b];
      const bar = p[P.b_bar1 + b] * Math.pow(10, tilt * b / 20);
      norm += bar; c.bar[b] = bar;
      const t = b / 10;
      c.atk[b] = atk * Math.pow(16, spread * (t - 0.5)) * sr;
      const dt = body * Math.pow(bright / body, t);
      c.dec[b] = Math.exp(-n * LN1000 / (dt * sr));
    }
    c.norm = norm;
    return c;
  };
  // Per-voice control update for a block of n samples. Returns false if the voice ended.""")
rep("""    this.gA = new Float64Array(NB); this.dA = new Float64Array(NB);""",
"""    this.gA = new Float64Array(NB); this.dA = new Float64Array(NB);
    this.fg = new Float64Array(NB); this.fcT = -1; this.fcC = NaN; this.fcS = NaN; this.fcR = NaN;   // (DAWning) las ganancias del filtro, guardadas""")

# 4 · lo que se exporta
rep("""    filterGains, windowValue, staticGains, displayCycle, atomShape, Engine,""",
    """    filterGains, windowValue, staticGains, displayCycle, atomShape, Engine, buildTablesG, correr,""")
# 5 · (DAWning) la matriz de modulación: ocho ranuras origen → destino × cantidad, por voz.
# Sin ranuras puestas (`mx` vacía) no se suma nada y el sonido es el del original bit a bit.
rep("""    this.mpr = 48; this.at = 0;   // (DAWning) el rango MPE en semitonos y la presión del canal""",
"""    this.mpr = 48; this.at = 0;   // (DAWning) el rango MPE en semitonos y la presión del canal
    this.mx = [];   // (DAWning) la matriz compilada: origen, destino, cantidad, de tres en tres
    this.nAzar = 0;""")
rep("""    vc.note = note; vc.target = note; vc.vel = vel;
    vc.age = ++this.counter;""",
"""    vc.note = note; vc.target = note; vc.vel = vel;
    if (!legato) { let h = (++this.nAzar * 0x9E3779B1) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D) >>> 0; h ^= h >>> 12; vc.azar = (h >>> 0) / 2147483648 - 1; }
    vc.age = ++this.counter;""")
rep("""  E.control = function (vc, n) {
    const p = this.p, sr = this.sr;
    mpeVozTramo(vc, n);""",
"""  /* (DAWning) Lo que suma la matriz a cada destino de esta voz, en vc.md; null si no hay ranuras. */
  E.matriz = function (vc, mod) {
    const mx = this.mx;
    if (!mx.length) return null;
    const md = vc.md; md.fill(0);
    for (let i = 0; i < mx.length; i += 3) {
      const s = mx[i];
      const v = s === 0 ? this.lfo : s === 1 ? this.lfo2 : s === 2 ? mod : s === 3 ? vc.vel : s === 4 ? (vc.note - 60) / 60
        : s === 5 ? vc.azar : s === 6 ? vc.xbs : s === 7 ? vc.xss : s === 8 ? vc.xps : s === 9 ? this.p[P.modwheel] : 0;
      md[mx[i + 1]] += v * mx[i + 2];
    }
    return md;
  };
  E.control = function (vc, n) {
    const p = this.p, sr = this.sr;
    mpeVozTramo(vc, n);
    const mod = vc.mod.step(n, sr, p[P.mod_a], p[P.mod_d], p[P.mod_s], p[P.mod_r]);
    const M = this.matriz(vc, mod);""")
rep("""      this.lfo * (p[P.lfo_pitch] + 50 * p[P.modwheel]) / 100 + vc.xbs * this.mpr;""",
"""      this.lfo * (p[P.lfo_pitch] + 50 * p[P.modwheel]) / 100 + vc.xbs * this.mpr + (M ? 24 * M[1] : 0);""")
rep("""
    const mod = vc.mod.step(n, sr, p[P.mod_a], p[P.mod_d], p[P.mod_s], p[P.mod_r]);
    // LFO 2 moves""", """
    // LFO 2 moves""")
rep("""      OKW_PRESION * (vc.xps > this.at ? vc.xps : this.at);""",
"""      OKW_PRESION * (vc.xps > this.at ? vc.xps : this.at) + (M ? 12 * M[2] : 0);""")
rep("""    const fT = Math.round(p[P.f_type]), fS = lfo2Value(p, P.f_slope, t2, d2), fR = lfo2Value(p, P.f_res, t2, d2);""",
"""    let fS = lfo2Value(p, P.f_slope, t2, d2), fR = lfo2Value(p, P.f_res, t2, d2);
    if (M) { if (M[3]) fS = Math.min(96, Math.max(6, fS + 45 * M[3])); if (M[4]) fR = Math.min(24, Math.max(0, fR + 12 * M[4])); }
    const fT = Math.round(p[P.f_type]);""")
rep("""    for (let b = 0; b < NB; b++) {
      const tA = FG[b], tB = this.tmpB[b] / norm;""",
"""    const vM = M && M[9] ? Math.max(0, 1 + M[9]) : 1;
    for (let b = 0; b < NB; b++) {
      let tA = FG[b], tB = this.tmpB[b] / norm;
      if (vM !== 1) { tA *= vM; tB *= vM; }""")
rep("""    const wm = Math.min(1, Math.max(0, p[P.wmorph] + p[P.lfo_wav] * this.lfo + p[P.env_wav] * mod));""",
"""    const wm = Math.min(1, Math.max(0, p[P.wmorph] + p[P.lfo_wav] * this.lfo + p[P.env_wav] * mod + (M ? M[8] : 0)));""")
rep("""+ 0.5 * vc.xss; pc -= Math.floor(pc);""", """+ 0.5 * vc.xss + (M ? 0.5 * M[5] : 0); pc -= Math.floor(pc);""")
rep("""    vc.pw = Math.min(1, Math.max(lfo2Value(p, P.p_width, t2, d2), 16 * fTop / sr));
    vc.pd = lfo2Value(p, P.p_depth, t2, d2);""",
"""    vc.pw = Math.min(1, Math.max(lfo2Value(p, P.p_width, t2, d2) + (M && M[6] ? 0.5 * M[6] : 0), 16 * fTop / sr, M && M[6] ? 0.05 : 0));
    vc.pd = M && M[7] ? Math.min(1, Math.max(0, lfo2Value(p, P.p_depth, t2, d2) + M[7])) : lfo2Value(p, P.p_depth, t2, d2);""")
rep("""    this.fg = new Float64Array(NB); this.fcT = -1;""", """    this.md = new Float64Array(10); this.azar = 0;   // (DAWning) la matriz de esta voz
    this.fg = new Float64Array(NB); this.fcT = -1;""")
# 6 · (DAWning) una ranura de la matriz en el fundido también necesita las tablas de la ondícula 2:
# lo dice el lugar NP de los mandos del motor (uno más que los del original).
rep("""    this.p = Float64Array.from(defaults());""", """    this.p = Float64Array.from(defaults().concat([0]));""")
rep("""    return (params[P.wmorph] > 0 || params[P.lfo_wav] > 0 || params[P.env_wav] !== 0) &&""",
    """    return (params[P.wmorph] > 0 || params[P.lfo_wav] > 0 || params[P.env_wav] !== 0 || params[NP] > 0) &&""")
open(sys.argv[2], 'w', encoding='utf-8').write(s)
print('ok', s.count('\n'))
