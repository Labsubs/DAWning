/* Las macros que declara un parche: «#X text x y dw.pN Nombre min max unidad curva defecto».
   Sin declaración, cada [r dw.pN] es una macro de 0 a 1. Devuelve una lista
   indexada por N-1 (huecos a null). */
function pdMacros(txt) {
  const M = [];
  const lineas = String(txt || '').replace(/\r/g, '').split(/;\s*\n/);
  for (const l0 of lineas) {
    const l = l0.replace(/\s+/g, ' ').trim();
    let m = l.match(/^#X text -?\d+ -?\d+ dw\.p(\d+)\s+(.*)$/);
    if (m) {
      const k = +m[1] - 1, t = m[2].replace(/\\,/g, ',').split(' ');
      if (k < 0 || k >= 64) continue;
      const num = (v, d) => (v !== undefined && isFinite(+v) ? +v : d);
      const lo = num(t[1], 0), hi = num(t[2], 1);
      const cur = /^(log|int|lin)$/.test(t[4]) ? t[4] : 'lin';
      M[k] = { r: 'dw.p' + (k + 1), n: (t[0] || ('Macro ' + (k + 1))).replace(/_/g, ' '), min: lo, max: hi > lo ? hi : lo + 1,
        u: t[3] && t[3] !== '-' ? t[3] : '', curva: cur === 'log' && lo <= 0 ? 'lin' : cur, d: num(t[5], lo) };
      continue;
    }
    m = l.match(/^#X obj -?\d+ -?\d+ (?:r|receive) dw\.p(\d+)$/);
    if (m) { const k = +m[1] - 1; if (k >= 0 && k < 64 && !M[k]) M[k] = { r: 'dw.p' + (k + 1), n: 'Macro ' + (k + 1), min: 0, max: 1, u: '', curva: 'lin', d: 0, auto: 1 }; }
  }
  return M;
}
/* 0..1 del mando → valor de la macro, y al revés */
function pdMacroValor(m, x) {
  x = Math.max(0, Math.min(1, +x || 0));
  let v = m.curva === 'log' ? m.min * Math.pow(m.max / m.min, x) : m.min + (m.max - m.min) * x;
  if (m.curva === 'int') v = Math.round(v);
  return v;
}
function pdMacroNorm(m, v) {
  v = Math.max(m.min, Math.min(m.max, +v));
  return m.curva === 'log' ? Math.log(v / m.min) / Math.log(m.max / m.min) : (v - m.min) / (m.max - m.min);
}
