/* ============================ SFZ ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { rmpSfz });
Object.defineProperties(globalThis, { RMP_SFZ_INC: { get: () => RMP_SFZ_INC, enumerable: true, configurable: true } });
/* Los opcodes que tienen otro nombre en alguna versión del formato. */
const RMP_SFZ_ALIAS = {
  loopmode: 'loop_mode', loopstart: 'loop_start', loopend: 'loop_end', loop_direction: 'loop_type',
  pitch: 'tune', cutoff1: 'cutoff', fil1_type: 'fil_type', filtype: 'fil_type', resonance1: 'resonance',
  fil1_keytrack: 'fil_keytrack', fil1_veltrack: 'fil_veltrack', fil1_keycenter: 'fil_keycenter',
  polyphony_group: 'group', bend_up: 'bend_up', bendup: 'bend_up', benddown: 'bend_down'
};
const RMP_SFZ_INC = 500, RMP_SFZ_CHARS = 64 * 1024 * 1024;
async function rmpSfz(texto, ruta, leerTexto) {
  const avisos = [];
  const defs = new Map();
  /* Topes (auditoría, 14-dic-2026): un archivo que se incluye a sí mismo, o
     veinte que se incluyen entre sí, daban 20⁸ lecturas. Ahora no se entra en
     un archivo que ya está en la cadena de inclusiones, y entre todos no se
     leen más de RMP_SFZ_INC archivos ni RMP_SFZ_CHARS caracteres. */
  const cadena = new Set(); let leidos = 0, chars = texto.length, cortado = false;
  const expandir = async (t, prof, desde) => {
    t = t.replace(/\/\*[\s\S]*?\*\//g, ' ');
    const out = [];
    for (let ln of t.split(/\r?\n/)) {
      const c = ln.indexOf('//'); if (c >= 0) ln = ln.slice(0, c);
      let m = /^\s*#define\s+(\$\w+)\s+(.*?)\s*$/.exec(ln);
      if (m) { defs.set(m[1], m[2]); continue; }
      if (defs.size && ln.indexOf('$') >= 0) ln = ln.replace(/\$\w+/g, x => defs.has(x) ? defs.get(x) : x);
      m = /^\s*#include\s+"([^"]+)"/.exec(ln);
      if (m) {
        const r = rmpUnir(rmpDir(ruta), m[1]);
        if (prof >= 8 || cadena.has(r) || leidos >= RMP_SFZ_INC || chars > RMP_SFZ_CHARS) {
          if (!cortado) avisos.push(T('#include de más: se para aquí') + ': ' + m[1]);
          cortado = true; continue;
        }
        leidos++;
        const inc = leerTexto ? await leerTexto(r) : null;
        if (inc == null) { avisos.push(T('#include sin encontrar') + ': ' + m[1]); continue; }
        chars += inc.length;
        cadena.add(r); out.push(await expandir(inc, prof + 1, r)); cadena.delete(r);
        continue;
      }
      out.push(ln);
    }
    return out.join('\n');
  };
  cadena.add(ruta);
  const t = await expandir(texto, 0, ruta);
  const ctl = { default_path: '', note_offset: '0', octave_offset: '0' };
  let glo = {}, mas = {}, gru = {}, reg = null, cab = '';
  const regiones = [];
  /* La herencia: lo de abajo pisa lo de arriba, y un `key` pisa además el
     `lokey`, el `hikey` y la raíz que vinieran de más arriba. */
  const mezclar = (...ns) => {
    const o = {};
    for (const n of ns) { if (n.key !== undefined) { delete o.lokey; delete o.hikey; delete o.pitch_keycenter; } Object.assign(o, n); }
    return o;
  };
  const cerrar = () => { if (reg) regiones.push(mezclar(glo, mas, gru, reg)); reg = null; };
  const re = /<(\w+)>|([A-Za-z0-9_]+)=/g;
  const toks = [];
  let m;
  while ((m = re.exec(t))) toks.push({ i: m.index, fin: re.lastIndex, h: m[1], k: m[2] });
  for (let j = 0; j < toks.length; j++) {
    const tk = toks[j];
    if (tk.h) {
      cerrar();
      cab = tk.h.toLowerCase();
      if (cab === 'global') { glo = {}; mas = {}; gru = {}; }
      else if (cab === 'master') { mas = {}; gru = {}; }
      else if (cab === 'group') gru = {};
      else if (cab === 'region') reg = {};
      continue;
    }
    let val = t.slice(tk.fin, j + 1 < toks.length ? toks[j + 1].i : t.length);
    const nl = val.search(/[\r\n]/); if (nl >= 0) val = val.slice(0, nl);
    val = val.trim();
    let k = tk.k.toLowerCase();
    k = RMP_SFZ_ALIAS[k] || k;
    if (k !== 'sample' && k !== 'default_path') { const sp = val.search(/\s/); if (sp >= 0) val = val.slice(0, sp); }
    if (cab === 'control') ctl[k] = val;
    else if (cab === 'global') glo[k] = val;
    else if (cab === 'master') mas[k] = val;
    else if (cab === 'group') gru[k] = val;
    else if (cab === 'region' && reg) reg[k] = val;
  }
  cerrar();
  const nOff = (parseInt(ctl.note_offset, 10) || 0) + 12 * (parseInt(ctl.octave_offset, 10) || 0);
  const ccDef = k => { const v = parseFloat(ctl['set_cc' + k]); return isFinite(v) ? v : 0; };
  const ins = rmpCrudo(rmpBase(ruta).replace(/\.sfz$/i, ''), 'SFZ');
  ins.rrk = 1; ins.avisos = avisos;
  let ksLo = 128, ksHi = -1, ksDef = NaN, pbIn = NaN, sinMuestra = 0, porCc = 0;
  const grupos = new Map();
  for (const R of regiones) {
    if (!R.sample) continue;
    if (/^\*/.test(R.sample)) { sinMuestra++; continue; }
    /* Las condiciones de controlador se evalúan con el controlador en su sitio
       de reposo: así un piano con muestras de pedal abajo y pedal arriba no
       dispara las dos. Las zonas que se disparan con un CC no se tocan. */
    let fuera = false;
    for (const k in R) {
      const mm = /^(lo|hi)cc(\d+)$/.exec(k);
      if (mm) { const v = ccDef(mm[2]), x = parseFloat(R[k]); if (mm[1] === 'lo' ? v < x : v > x) fuera = true; }
      if (/^on_(lo|hi)cc\d+$/.test(k) || k === 'sw_down' || k === 'sw_up') fuera = true;
    }
    if (fuera) { porCc++; continue; }
    const num = (k, d) => { const v = parseFloat(R[k]); return isFinite(v) ? v : d; };
    const nota = (k, d) => { const v = rmpNota(R[k]); return isFinite(v) ? v + nOff : d; };
    let lk = nota('lokey', 0), hk = nota('hikey', 127), r = nota('pitch_keycenter', 60);
    const z = {};
    if (R.key !== undefined) {
      const k = nota('key', NaN);
      if (isFinite(k)) { if (R.lokey === undefined) lk = k; if (R.hikey === undefined) hk = k; if (R.pitch_keycenter === undefined) r = k; }
    }
    if (String(R.pitch_keycenter).toLowerCase() === 'sample') z.rS = 1;
    z.ruta = rmpUnir(rmpDir(ruta), (ctl.default_path || '') + R.sample.replace(/\\/g, '/'));
    z.lk = Math.max(0, lk); z.hk = Math.min(127, hk); z.r = r;
    z.lv = num('lovel', 0); z.hv = num('hivel', 127);
    z.t = num('transpose', 0) + num('tune', 0) / 100;
    z.v = num('volume', 0) + (R.amplitude !== undefined ? rmpDb(num('amplitude', 100) / 100) : 0);
    z.p = Math.max(-1, Math.min(1, num('pan', 0) / 100));
    if (R.offset) z.s0 = num('offset', 0);
    if (R.end !== undefined && num('end', 0) > 0) z.s1 = num('end', 0) + 1;
    const lm = String(R.loop_mode || '').toLowerCase();
    if (lm === 'one_shot') z.os = 1;
    else if (lm === 'loop_continuous') z.lm = 1;
    else if (lm === 'loop_sustain') z.lm = 2;
    else if (lm !== 'no_loop') z.lS = 1;               // sin decir: el bucle de la muestra, si lo trae
    if (R.loop_start !== undefined || R.loop_end !== undefined) {
      z.la = num('loop_start', 0); z.lb = num('loop_end', 0) + 1;
      if (z.lS) { z.lS = 0; z.lm = 1; }
      if (R.loop_end === undefined) z.lbS = 1;
    }
    if (R.loop_crossfade) z.xfS = num('loop_crossfade', 0);
    if (/alternate/i.test(R.loop_type || '')) z.pp = 1;
    const tr = String(R.trigger || 'attack').toLowerCase();
    if (tr === 'release' || tr === 'release_key') z.rt = 1;
    if (R.seq_length && num('seq_length', 1) > 1) { z.rr = num('seq_length', 1) | 0; z.ri = num('seq_position', 1) | 0; }
    if (R.lorand !== undefined || R.hirand !== undefined) { z.rl = num('lorand', 0); z.rh = num('hirand', 1); }
    if (R.group && num('group', 0)) z.xg = num('group', 0) | 0;
    if (R.off_by && num('off_by', 0)) z.xb = num('off_by', 0) | 0;
    if (/normal/i.test(R.off_mode || '')) z.xm = 1;
    if (R.pitch_keytrack !== undefined) z.kt = num('pitch_keytrack', 100) / 100;
    if (R.amp_veltrack !== undefined) z.vt = num('amp_veltrack', 100) / 100;
    if (R.rt_decay) z.rd = num('rt_decay', 0);
    z.e = [num('ampeg_attack', 0), num('ampeg_hold', 0), num('ampeg_decay', 0),
      Math.max(0, Math.min(1, num('ampeg_sustain', 100) / 100)), Math.max(0.001, num('ampeg_release', 0.001))];
    if (R.cutoff !== undefined) {
      const ty = String(R.fil_type || 'lpf_2p').toLowerCase();
      z.f = { m: /^hpf/.test(ty) ? 2 : /^bpf/.test(ty) ? 1 : 0, c: num('cutoff', 20000),
        q: Math.max(0, Math.min(1, num('resonance', 0) / 24)), kt: num('fil_keytrack', 0),
        kc: nota('fil_keycenter', 60), vt: num('fil_veltrack', 0) };
    }
    const kx = ['xfin_lokey', 'xfin_hikey', 'xfout_lokey', 'xfout_hikey'];
    if (kx.some(k => R[k] !== undefined))
      z.kx = [nota(kx[0], z.lk), nota(kx[1], z.lk), nota(kx[2], z.hk), nota(kx[3], z.hk)];
    const vx = ['xfin_lovel', 'xfin_hivel', 'xfout_lovel', 'xfout_hivel'];
    if (vx.some(k => R[k] !== undefined))
      z.vx = [num(vx[0], z.lv), num(vx[1], z.lv), num(vx[2], z.hv), num(vx[3], z.hv)];
    if (R.sw_last !== undefined) {
      const k = nota('sw_last', NaN);
      if (isFinite(k)) {
        z.ks = k;
        const lo = nota('sw_lokey', k), hi = nota('sw_hikey', k);
        ksLo = Math.min(ksLo, lo, k); ksHi = Math.max(ksHi, hi, k);
        if (R.sw_default !== undefined) ksDef = nota('sw_default', NaN);
      }
    }
    if (!isFinite(pbIn) && (R.bend_up !== undefined || R.bend_down !== undefined))
      pbIn = Math.max(Math.abs(num('bend_up', 200)), Math.abs(num('bend_down', -200))) / 100;
    if (/reverse/i.test(R.direction || '')) avisos.push(T('Reproducción al revés: suena hacia delante'));
    /* El grupo para el visor: el nombre que traiga, o el orden de las
       cabeceras <group>. */
    const gk = R.group_label || R.name || ('g' + (R.group || '') + ':' + (R.trigger || ''));
    if (!grupos.has(gk)) grupos.set(gk, grupos.size);
    z.g = grupos.get(gk);
    ins.z.push(z);
  }
  ins.gn = [...grupos.keys()].map((k, i) => /^g\d*:/.test(k) ? 'Grupo ' + (i + 1) : k);
  if (ksHi >= ksLo) ins.ks = { lo: ksLo, hi: ksHi, def: isFinite(ksDef) ? ksDef : ksLo };
  if (isFinite(pbIn)) ins.pb = pbIn; else ins.pb = 2;
  if (sinMuestra) avisos.push(T('zonas de oscilador sin muestra') + ': ' + sinMuestra);
  if (porCc) avisos.push(T('zonas que dependen de un controlador') + ': ' + porCc);
  return ins;
}

})(); // ── fin de los nombres propios
