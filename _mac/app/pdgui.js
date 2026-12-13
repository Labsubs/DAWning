/* ============================================================================
   DAWning para Mac · la interfaz de Pd (2-dic-2026)

   EDITAR en un PdFX, PdSynth o PdDrums abre su parche en la interfaz de Pd de
   escritorio (pd-gui, la del Pd vanilla de /Applications) enganchada al MISMO
   Pd que suena dentro de DAWning, el del worklet: lo que se cambia en la
   ventana suena al momento, como en Max for Live.

   pd-gui sabe engancharse a un Pd que ya está en marcha (`Pd
   127.0.0.1:<puerto>`). Aquí se abre ese puerto (uno por dispositivo) y los
   bytes van y vienen entre pd-gui y la página, que los pasa al worklet; allí
   el Pd de WebAssembly los lee y los escribe por su fd 1000 (ver
   claude/pure-data.md).

   Lo que pd-gui le manda a Pd (mensajes que acaban en «;\n») pasa por aquí:
   · «pd init …», el saludo, se guarda: si el dispositivo se rehace (otro Pd),
     se le repite al nuevo. Pd 0.57 sólo manda las medidas de las letras de un
     zoom; las del zoom 2 se completan con el doble, como las espera el 0.56.
   · Cerrar una ventana la esconde («vis 0»): el parche es del dispositivo, y
     lo que había cambiado ya se ha guardado solo.
   · «Guardar como» es «Guardar»: el archivo es el del proyecto.
   · Fuera lo que aquí no tiene sentido: el audio, el MIDI y el DSP de Pd, las
     preferencias, abrir, nuevo y la ayuda de inicio.
   · Salir de pd-gui (⌘Q) acaba la edición.
   Lo que Pd le manda a pd-gui (órdenes de Tcl, una por línea) se mira para
   saber qué ventanas tiene abiertas: si el dispositivo se rehace se cierran
   (el Pd nuevo abre las suyas) y si se cierra la última se acaba la edición.
   Los títulos llevan el nombre del dispositivo.

   Sin Electron: lo usan la carcasa (main.js) y el banco de pruebas.
   ========================================================================== */
'use strict';
const net = require('net');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { StringDecoder } = require('string_decoder');
const { EventEmitter } = require('events');

/* El Pd de escritorio más nuevo de /Applications o ~/Applications
   (Pd-0.57-0.app…), o el de DAWNING_PD. */
function buscarPd() {
  const e = process.env.DAWNING_PD;
  if (e) return fs.existsSync(e) ? e : null;
  const c = [];
  for (const d of ['/Applications', path.join(os.homedir(), 'Applications')]) {
    let l = [];
    try { l = fs.readdirSync(d); } catch (err) { }
    for (const n of l) {
      const m = /^Pd(?:-(\d+)\.(\d+)-(\d+)[^/]*)?\.app$/.exec(n);
      if (!m) continue;
      const exe = path.join(d, n, 'Contents', 'MacOS', 'Pd');
      if (fs.existsSync(exe)) c.push({ exe, v: m[1] ? [+m[1], +m[2], +m[3]] : [0, 0, 0] });
    }
  }
  c.sort((a, b) => b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]);
  return c.length ? c[0].exe : null;
}

const FUERA = /^pd (dsp|audio-|midi-|start-|save-preferences|load-preferences|forget-preferences|add-to-path|open|menunew|help-intro|watchdog)/;
const tcl = s => String(s).replace(/[{}\\\[\]$"\n;]/g, '');

class Sesion extends EventEmitter {
  /* o.pd: el ejecutable (si no, buscarPd); o.titulo: el nombre del
     dispositivo, para las ventanas. Eventos: 'aPd' (Buffer para el Pd),
     'saludo' (el «pd init», para guardarlo junto al Pd), 'cerrada' (motivo),
     'log' (texto) y 'dw' (lo que le llega a «__dw», el canal de las
     pruebas). */
  constructor(id, o = {}) {
    super();
    this.id = id; this.exe = o.pd || buscarPd(); this.titulo = tcl(o.titulo || 'Pd');
    this.sock = null; this.srv = null; this.proc = null;
    this.ventanas = new Set(); this.saludo = null; this.pend = [];
    this.dGui = new StringDecoder('utf8'); this.dPd = new StringDecoder('utf8');
    this.entra = ''; this.sale = ''; this.fin = false; this.vacio = null; this.espera = null;
  }
  abrir() {
    return new Promise((res, rej) => {
      if (!this.exe) return rej(new Error('sin-pd'));
      const srv = net.createServer(s => {
        if (this.sock || this.fin) { s.destroy(); return; }
        this.sock = s; clearTimeout(this.espera); srv.close();
        s.setNoDelay(true);
        s.on('data', d => this.deGui(d));
        s.on('close', () => this.acabar('pd-gui'));
        s.on('error', () => { });
        if (this.pend.length) { s.write(Buffer.concat(this.pend)); this.pend = []; }
        this.emit('log', 'pd-gui ' + this.id + ': conectada');
      });
      this.srv = srv;
      srv.on('error', e => { rej(e); this.acabar('puerto'); });
      srv.listen(0, '127.0.0.1', () => {
        const port = srv.address().port;
        let p;
        try { p = spawn(this.exe, ['127.0.0.1:' + port], { stdio: ['ignore', 'pipe', 'pipe'] }); }
        catch (e) { rej(e); this.acabar('arranque'); return; }
        this.proc = p;
        p.stdout.on('data', d => this.emit('log', 'pd-gui ' + this.id + ': ' + String(d).trim()));
        p.stderr.on('data', d => this.emit('log', 'pd-gui ' + this.id + ' (error): ' + String(d).trim()));
        p.on('error', e => { this.emit('log', 'pd-gui ' + this.id + ': ' + e.message); this.acabar('arranque'); });
        p.on('exit', c => { if (this.proc === p) this.proc = null; this.acabar('pd-gui ha salido (' + c + ')'); });
        this.espera = setTimeout(() => { if (!this.sock) this.acabar('pd-gui no se conecta'); }, 20000);
        res(port);
      });
    });
  }
  /* pd-gui → Pd. Cada mensaje acaba en «;» y un salto de línea, que en
     macOS es «\r\n» (el socket de Tcl) y a menudo llega en otro paquete. */
  deGui(d) {
    this.entra += this.dGui.write(d);
    const sal = [];
    let k = 0;
    for (;;) {
      const e = this.entra, i = e.indexOf(';', k);
      if (i < 0) break;
      if (i > 0 && e[i - 1] === '\\') { k = i + 1; continue; }
      let j = i + 1;
      if (e[j] === '\r') j++;
      if (j >= e.length) break;
      if (e[j] !== '\n') { k = i + 1; continue; }
      const m = e.slice(0, i).trim();
      this.entra = e.slice(j + 1); k = 0;
      const r = this.filtro(m);
      if (r != null) sal.push(r + ';\n');
    }
    if (sal.length) this.emit('aPd', Buffer.from(sal.join(''), 'utf8'));
  }
  filtro(m) {
    let r;
    if (/^pd init /.test(m)) {
      const t = m.split(/\s+/);
      let n = 0;
      while (n < t.length && /^-?\d+$/.test(t[t.length - 1 - n])) n++;
      const r1 = n === 19 && /^(.*?)\s+((?:-?\d+\s+){18}-?\d+)$/.exec(m);
      if (r1) { const x = r1[2].split(/\s+/); m = r1[1] + ' ' + x.join(' ') + ' ' + x.slice(1).map(v => 2 * v).join(' '); }
      this.saludo = m + ';\n';
      this.emit('saludo', Buffer.from(this.saludo, 'utf8'));
      return m;
    }
    if (/^pd (quit|verifyquit)\b/.test(m)) { this.acabar('salir'); return null; }
    if (FUERA.test(m)) return null;
    if ((r = /^(\.x[0-9a-f]+) menuclose\b/.exec(m))) return r[1] + ' vis 0';
    if ((r = /^(\.x[0-9a-f]+) menusaveas\b/.exec(m))) return r[1] + ' menusave';
    if (/^__dw /.test(m)) { this.emit('dw', m.slice(5)); return null; }
    return m;
  }
  /* Pd → pd-gui */
  dePd(b) {
    this.sale += this.dPd.write(Buffer.isBuffer(b) ? b : Buffer.from(b));
    const k = this.sale.lastIndexOf('\n');
    if (k < 0) return;
    const ls = this.sale.slice(0, k).split('\n');
    this.sale = this.sale.slice(k + 1);
    let r;
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i];
      if ((r = /^pdtk_canvas_new (\.x[0-9a-f]+) /.exec(l))) { this.ventanas.add(r[1]); clearTimeout(this.vacio); this.vacio = null; }
      else if ((r = /^destroy (\.x[0-9a-f]+)/.exec(l))) {
        this.ventanas.delete(r[1]);
        if (!this.ventanas.size && !this.vacio) this.vacio = setTimeout(() => { this.vacio = null; if (!this.ventanas.size) this.acabar('ventanas'); }, 400);
      }
      else if (/^pdtk_canvas_reflecttitle \.x[0-9a-f]+ \{\/p\} \{main\.pd\} /.test(l)) ls[i] = l.replace('{/p} {main.pd}', '{DAWning} {' + this.titulo + '}');
      else if (/^pdtk_pd_startup /.test(l)) ls[i] = l + '\ncatch {wm title .pdwindow {Pd · ' + this.titulo + '}}';
    }
    this.escribir(ls.join('\n') + '\n');
  }
  escribir(t) {
    const b = Buffer.from(t, 'utf8');
    if (this.sock) this.sock.write(b); else if (!this.fin) this.pend.push(b);
  }
  /* Tcl directo a pd-gui (las pruebas) */
  tcl(t) { this.escribir(t + '\n'); }
  /* El dispositivo se ha rehecho: otro Pd. Se cierran las ventanas del de
     antes y se devuelve el saludo, para el nuevo. */
  reenganchar() {
    for (const w of this.ventanas) this.escribir('destroy ' + w + '\n');
    this.ventanas.clear(); clearTimeout(this.vacio); this.vacio = null;
    this.sale = '';
    return this.saludo;
  }
  /* EDITAR otra vez con la edición abierta: sus ventanas, delante. */
  alFrente() {
    for (const w of this.ventanas) this.escribir('catch {wm deiconify ' + w + '; raise ' + w + '; focus -force ' + w + '}\n');
  }
  /* `ya`: sin esperar a que pd-gui salga sola (al cerrar DAWning) */
  acabar(motivo, ya) {
    if (this.fin) return;
    this.fin = true;
    clearTimeout(this.vacio); clearTimeout(this.espera);
    try { if (this.srv) this.srv.close(); } catch (e) { }
    const s = this.sock, p = this.proc;
    if (s) { try { s.end('exit\n'); } catch (e) { } }
    const matar = () => { if (p.exitCode == null && p.signalCode == null) try { p.kill(); } catch (e) { } };
    if (p) { if (ya) matar(); else setTimeout(matar, 1500); }
    this.emit('log', 'pd-gui ' + this.id + ': se acaba (' + motivo + ')');
    this.emit('cerrada', motivo);
  }
}

module.exports = { buscarPd, Sesion };
