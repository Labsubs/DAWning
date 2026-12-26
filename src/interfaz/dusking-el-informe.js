/* ============================ DUSKING · EL INFORME ============================
   La hoja que acompaña al disco: los tiempos de cada tema, sus códigos y lo que
   mide lo que se ha publicado —no lo que marcaba la ventana mientras sonaba—, con
   los avisos. Es una página suelta, sin nada de fuera: se abre en cualquier
   navegador, se imprime y se guarda en PDF. Va siempre en claro, que es papel. */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
const clip = DISCO.clip, h = s => escHtml(String(s == null ? '' : s));
const ESTILO = `:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#fff;color:#2A2126;font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:1040px;margin:0 auto;padding:34px 34px 44px}header{display:flex;gap:20px;align-items:flex-end;border-bottom:2px solid #B8436C;padding-bottom:16px}header img{width:104px;height:104px;object-fit:cover;border-radius:6px}
h1{font-size:27px;line-height:1.15;margin:0;letter-spacing:-.01em}header p{margin:4px 0 0;font-size:15px;color:#5F5259}header .q{margin-left:auto;text-align:right;color:#75686F;font-size:12px}header .q b{color:#B8436C;letter-spacing:.04em}
h2{font-size:14px;margin:28px 0 9px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px 22px;margin:18px 0 0}dt{font-size:11px;color:#75686F}dd{margin:1px 0 0;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th{font-size:11px;font-weight:500;color:#75686F;text-align:right;padding:5px 7px;border-bottom:1px solid #CFC5CA;vertical-align:bottom}td{padding:7px;text-align:right;border-bottom:1px solid #ECE6E9;white-space:nowrap}
.i{text-align:left}td.i.t{white-space:normal;font-weight:600}td small{display:block;font-weight:400;color:#75686F}tfoot td{font-weight:600;border-bottom:0;border-top:1px solid #CFC5CA}ul{margin:0;padding:0;list-style:none}li{padding:6px 0 6px 20px;border-bottom:1px solid #ECE6E9;position:relative}
li::before{content:"·";position:absolute;left:6px;color:#75686F}li.mal::before{content:"!";font-weight:700;color:#A82A2A}.arch td{padding:5px 7px}.ef td:first-child{width:34px}.ef td:nth-child(2){width:36%}.arch td.i{white-space:normal}svg{display:block;width:100%;height:auto}svg text{font:11px system-ui,sans-serif;fill:#75686F}.pie{color:#75686F;font-size:12px;margin-top:26px}
@media print{main{padding:0;max-width:none}h2{break-after:avoid}tr,li,svg{break-inside:avoid}@page{margin:14mm}}`;
const n1 = x => x == null || !isFinite(x) ? '—' : DK.num(x, 1);
const nombreDe = d => (d.params && d.params.pn) || T((DEVICES[d.type] && DEVICES[d.type].n) || d.type);
const cadena = (c, auto) => (c || []).filter(d => MEDIDA.activos([d], auto).length).map(nombreDe).join(', ');

/* La sonoridad del disco, segundo a segundo, y dónde empieza cada tema. */
function curva(R) {
  const p = R.proyecto, W = 972, H = 190, X0 = 34, Y0 = 8, Y1 = H - 34, fin = DISCO.fin(p), o = R.objetivo, v = [];
  p.tracks.forEach((t, i) => { const m = R.temas[i].med, c = clip(t); if (m) m.cu.forEach((y, k) => v.push([c.start + Math.min(k + 0.5, c.len), y])); });
  const bien = v.filter(q => q[1] > -60).map(q => q[1]); if (!bien.length) return '';
  const a = Math.ceil(Math.max(...bien, o) / 6) * 6, b = Math.max(-60, Math.min(a - 24, Math.floor(bien.slice().sort((x, y) => x - y)[Math.floor(bien.length * 0.05)] / 6) * 6));
  const x = s => X0 + (W - X0) * s / fin, y = l => Y0 + (Y1 - Y0) * (a - Math.max(b, Math.min(a, l))) / (a - b), f = z => z.toFixed(1); let s = '';
  for (let l = a; l >= b; l -= 6) s += `<line x1="${X0}" x2="${W}" y1="${f(y(l))}" y2="${f(y(l))}" stroke="#ECE6E9"/><text x="${X0 - 6}" y="${f(y(l) + 4)}" text-anchor="end">${DK.num(l, 0)}</text>`;
  /* De un disco largo, el más alto de cada par de píxeles: los picos se ven. */
  const paso = Math.max(1, Math.ceil(v.length / (W / 2)));
  p.tracks.forEach((t, i) => {
    const m = R.temas[i].med, c = clip(t); if (!m || !m.cu.length) return; const q = [], z1 = c.start + Math.min(c.len, m.seg);   // en un cruce, el archivo acaba donde entra el siguiente
    for (let k = 0; k < m.cu.length; k += paso) q.push([Math.min(z1, c.start + k + paso / 2), Math.max(...m.cu.slice(k, k + paso))]);
    const l = [[c.start, q[0][1]], ...q, [z1, q[q.length - 1][1]]].map(z => f(x(z[0])) + ' ' + f(y(z[1])));
    s += `<g><title>${h((i + 1) + ' · ' + t.name + ' · ' + n1(m.i) + ' LUFS')}</title><path d="M${f(x(c.start))} ${Y1}L${l.join('L')}L${f(x(z1))} ${Y1}Z" fill="#B8436C" fill-opacity=".16"/><path d="M${l.join('L')}" fill="none" stroke="#B8436C" stroke-width="1.5" stroke-linejoin="round"/></g>`;
    s += `<line x1="${f(x(c.start))}" x2="${f(x(c.start))}" y1="${Y0}" y2="${Y1 + 5}" stroke="#CFC5CA"/>`;
    const sig = p.tracks[i + 1], an = (W - X0) * ((sig ? Math.min(clip(sig).start, c.start + c.len) : c.start + c.len) - c.start) / fin, cabe = Math.floor(an / 6.4) - String(i + 1).length - 1; if (an > 14) s += `<text x="${f(x(c.start) + 4)}" y="${Y1 + 15}">${i + 1}${cabe > 4 ? ' ' + h(t.name.length > cabe ? t.name.slice(0, cabe - 1) + '…' : t.name) : ''}</text>`;
  });
  s += `<line x1="${X0}" x2="${W}" y1="${f(y(o))}" y2="${f(y(o))}" stroke="#2A2126" stroke-dasharray="5 4"/>`;
  return `<h2>${T('Sonoridad del disco, en LUFS')}</h2><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${h(T('Sonoridad del disco, en LUFS'))}">${s}</svg><p class="pie" style="margin-top:2px">${h(T('La raya discontinua es el objetivo: {x} LUFS').replace('{x}', DK.num(o, o % 1 ? 1 : 0)))}</p>`;
}
Object.assign(DK, {
  informe(R) {
    const p = R.proyecto, D = p.dusking, N = p.tracks.length, d = MEDIDA.junta(R.temas.map(f => f.med)) || {}, dt = (k, v) => v ? `<div><dt>${h(T(k))}</dt><dd>${h(v)}</dd></div>` : '', tiempo = s => DK.reloj(s, 1);
    const por = R.sitio.escritos.some(e => D.portada && e.nombre === D.portada.arch) ? `<img alt="" src="${h(D.portada.arch)}">` : '', cd = !!R.disco, con = R.ganancia.some(g => Math.abs(g) > 0.005);
    const filas = p.tracks.map((t, i) => {
      const c = clip(t), m = R.temas[i].med || {}, art = t.dusk.art && t.dusk.art !== D.artista ? t.dusk.art : '', sub = [art, t.dusk.aut].filter(Boolean).join(' · ');
      return `<tr><td>${i + 1}</td><td class="i t">${h(t.name)}${sub ? '<small>' + h(sub) + '</small>' : ''}</td><td class="i">${h(DATOSAUDIO.isrcBien(t.dusk.isrc) ? DATOSAUDIO.isrcLeer(t.dusk.isrc) : '—')}</td><td>${cd ? DATOSAUDIO.cuadros(DATOSAUDIO.enCuadro(c.start)) : tiempo(c.start)}</td><td>${tiempo(c.len)}</td><td>${DISCO.cruce(p, i) > 0 ? h(T('Cruce {x} s').replace('{x}', DK.num(DISCO.cruce(p, i), 1))) : DK.num(DISCO.pausa(p, i), 1) + ' s'}</td>`
        + (con ? `<td>${(R.ganancia[i] > 0 ? '+' : '') + DK.num(R.ganancia[i], 1)}</td>` : '') + `<td>${n1(m.i)}</td><td>${n1(m.st)}</td><td>${n1(m.lra)}</td><td>${n1(m.tp)}</td></tr>`;
    }).join('');
    const th = (x, i) => `<th${i ? ' class="i"' : ''}>${h(T(x))}</th>`;
    const de = (f, i) => f.nombre ? `<tr><td class="i">${h(f.carpeta + '/' + f.nombre)}</td><td>${tiempo(f.muestras / f.sr)}</td><td>${f.muestras.toLocaleString(IDIOMA_LOC())}</td><td>${h(DK.khz(f.sr))}</td></tr>` : '';
    const arch = R.temas.concat(R.disco || []).map(de).join(''), ms = cadena(p.master.chain, p.master.auto), ef = p.tracks.map((t, i) => { const x = cadena(t.chain, t.auto); return x ? `<tr><td>${i + 1}</td><td class="i t">${h(t.name)}</td><td class="i" style="white-space:normal">${h(x)}</td></tr>` : ''; }).join('');
    const como = [T('Procesado a {x}').replace('{x}', DK.khz(R.sr)), T(['Sin dither', 'Dither plano', 'Dither moldeado'][R.op.dither]), con ? T('nivel ajustado al objetivo, sin pasar de −1 dBTP') : T('nivel sin tocar')].join(' · ');
    const tit = R.nombre;
    return `<!DOCTYPE html>\n<html lang="${IDIOMA}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(tit)} · ${h(T('Informe del disco'))}</title><style>${ESTILO}</style></head><body><main>
<header>${por}<div><h1>${h(tit)}</h1><p>${h([D.artista, D.anio].filter(Boolean).join(' · '))}</p></div><div class="q"><b>DUSKing</b><br>${h(T('Informe del disco'))}<br>${h(R.cuando.toLocaleString(IDIOMA_LOC(), { dateStyle: 'long', timeStyle: 'short' }))}</div></header>
<dl>${dt('Duración', DK.reloj(DISCO.fin(p)))}${dt('Temas', N)}${dt('Integrada', n1(d.i) + ' LUFS')}${dt('Pico real', n1(d.tp) + ' dBTP')}${dt('UPC o EAN', D.upc)}${dt('Género', D.genero)}${dt('Sello', D.sello)}${dt('Derechos', D.copyright)}</dl>
<h2>${h(T('Temas'))}</h2><table><thead><tr>${th('Nº')}${th('Título', 1)}${th('ISRC', 1)}${th('Empieza')}${th('Dura')}${th('Pausa antes')}${con ? th('Ajuste, dB') : ''}${th('LUFS')}${th('Corto plazo más alto')}${th('Rango, LU')}${th('Pico real, dBTP')}</tr></thead><tbody>${filas}</tbody></table>
${cd ? `<p class="pie" style="margin-top:8px">${h(T('Empieza: minutos, segundos y cuadros de CD, setenta y cinco por segundo.'))}</p>` : ''}
${curva(R)}
${R.avisos.length ? `<h2>${h(T('Lo que conviene mirar'))}</h2><ul>${R.avisos.map(a => `<li${a.n > 1 ? ' class="mal"' : ''}>${h(a.x)}</li>`).join('')}</ul>` : ''}
${arch ? `<h2>${h(T('Archivos'))}</h2><table class="arch"><thead><tr>${th('Archivo', 1)}${th('Dura')}${th('Muestras')}${th('Frecuencia')}</tr></thead><tbody>${arch}</tbody></table>` : ''}
${ms || ef ? `<h2>${h(T('Efectos'))}</h2><table class="ef"><tbody>${ef}${ms ? `<tr><td></td><td class="i t">${h(T('Máster'))}</td><td class="i" style="white-space:normal">${h(ms)}</td></tr>` : ''}</tbody></table>` : ''}
<p class="pie">${h(como)}</p></main></body></html>`;
  },
  verInforme(R) {
    R = R || DK.ultimaPublicacion(); if (!R) return;
    const m = modal(T('Informe del disco'), '<div class="dkinf"></div>', [['Imprimir o guardar en PDF…', () => f.contentWindow.print()], ['Cerrar', () => closeModal(), true]]);
    const f = document.createElement('iframe'); f.title = T('Informe del disco');
    /* La portada está al lado del archivo, y aquí no hay archivo. */
    const b = R.portada, arch = b && R.proyecto.dusking.portada.arch, u = b ? URL.createObjectURL(b) : '';
    f.srcdoc = u ? R.informe.replace('src="' + arch + '"', 'src="' + u + '"') : R.informe; if (u) f.onload = () => URL.revokeObjectURL(u);
    m.querySelector('.dkinf').append(f);
  }
});
})(); // ── fin de los nombres propios
