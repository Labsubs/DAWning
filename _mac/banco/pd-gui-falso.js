#!/usr/bin/env node
/* Un pd-gui de mentira: saluda, contesta al ping y muestra cada ventana. */
const net = require('net');
const [h, p] = String(process.argv[2] || '').split(':');
const MET = [8, 5, 11, 10, 6, 13, 12, 7, 16, 16, 10, 19, 24, 14, 29, 36, 22, 44];
const s = net.connect(+p, h);
let buf = '';
s.on('data', d => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i); buf = buf.slice(i + 1);
    let m;
    if (/^pdtk_pd_startup/.test(l)) s.write('pd init /tmp 0 ' + MET.join(' ') + ';\r\n');
    else if (/^pdtk_ping/.test(l)) s.write('pd ping;\r\n');
    else if ((m = /^pdtk_canvas_new (\.x[0-9a-f]+)/.exec(l))) s.write(m[1] + ' map 1;\r\n');
    else if ((m = /^dw_cerrar (\.x[0-9a-f]+)/.exec(l))) s.write(m[1] + ' menuclose 0;\r\n');
    else if (/^exit/.test(l)) process.exit(0);
  }
});
s.on('close', () => process.exit(0));
s.on('error', () => process.exit(1));
