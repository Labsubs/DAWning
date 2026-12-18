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
   (Pd-0.57-0.app…), o el de DAWNING_PD. En Linux (18-dic-2026, port a
   Linux), el pd-gui del paquete puredata-gui o de un Pd compilado a mano
   (/usr/local); acepta igual `127.0.0.1:<puerto>`. */
/* En Windows (18-dic-2026, port a Windows, fase 6) la interfaz es el
   wish86.exe de la carpeta bin de Pd, con tcl\pd-gui.tcl delante (como la
   arranca el propio Pd): se busca la carpeta de Pd en Archivos de programa
   (la del instalador, «Pd»), en %LOCALAPPDATA%\Programs y, por si es el .zip,
   en la carpeta personal, en Descargas y en el Escritorio (pd-0.56-0…).
   DAWNING_PD puede ser esa carpeta, su pd.exe o su wish86.exe. */
/* El Pd de DAWning (el del worklet) es el 0.57 y dibuja con las órdenes que
   trae su pd-gui (pdtk_canvas_create_line, _rect, _patchcord…). La interfaz
   0.54–0.56 (el instalador de Windows de antes, los paquetes de Linux) no las
   tiene: sin ellas, el primer objeto da «invalid command name» y la tanda
   entera se pierde (la ventana sale vacía). Se le dan tras pdtk_pd_startup,
   sólo las que falten; son las de tcl/pdtk_canvas.tcl y pdtk_text.tcl de Pd
   0.57, tal cual. */
const TCL_057 = String.raw`foreach {dw_n dw_a dw_c} {
pdtk_canvas_create_line {canvas tag grouptag dashed width color args} {if ($dashed) {set d "-dash -"} else {set d ""}; $canvas create line {*}[concat $args $d] -width $width -fill $color -tags [concat $tag $grouptag]}
pdtk_canvas_create_patchcord {canvas tag grouptag unused width color args} {$canvas create line {*}$args -width $width -fill $color -capstyle projecting -tags [list $tag cord]}
pdtk_canvas_create_poly {canvas tag filled bezier width fillcolor outlinecolor args} {if ($filled) {$canvas create polygon {*}$args -width $width -smooth $bezier -fill $fillcolor -outline $outlinecolor -tags $tag} else {$canvas create line {*}$args -width $width -smooth $bezier -fill $outlinecolor -tags $tag}}
pdtk_canvas_configure_line {canvas tag width color} {$canvas itemconfigure $tag -width $width -fill $color}
pdtk_canvas_create_rect {canvas tag grouptag width fill outline x1 y1 x2 y2} {$canvas create rectangle $x1 $y1 $x2 $y2 -width $width -fill $fill -outline $outline -tags [list $tag $grouptag]}
pdtk_canvas_configure_rect {canvas tag width fill outline} {$canvas itemconfigure $tag -width $width -fill $fill -outline $outline}
pdtk_canvas_create_oval {canvas tag grouptag width fill outline x1 y1 x2 y2} {$canvas create oval $x1 $y1 $x2 $y2 -width $width -fill $fill -outline $outline -tags [list $tag $grouptag]}
pdtk_text_select {canvas tag start end} {if {$end > $start} {$canvas select from $tag $start; $canvas select to $tag [expr {$end - 1}]; $canvas focus ""} else {$canvas select clear; $canvas icursor $tag $start; focus $canvas; $canvas focus $tag}}
pdtk_canvas_delete {canvas tag} {$canvas delete $tag}
pdtk_canvas_move {canvas tag dx dy} {$canvas move $tag $dx $dy}
pdtk_canvas_coords {canvas tag args} {$canvas coords $tag $args}
::pdtk_canvas::update_selection {c state tags} {if {![winfo exists $c]} return; foreach t $tags {if {$state} {$c addtag selected withtag $t} else {$c dtag $t selected}}}
pdtk_clipboard_set {text} {clipboard clear; clipboard append [::pdtk_text::unescape $text]}
} {if {[info commands ::$dw_n] eq ""} {proc ::$dw_n $dw_a $dw_c}}`;
function wishDePd(d) {
  const w = path.join(d, 'bin', 'wish86.exe');
  return fs.existsSync(w) && fs.existsSync(path.join(d, 'tcl', 'pd-gui.tcl')) ? w : null;
}
function buscarPdWindows() {
  const e = process.env.DAWNING_PD;
  if (e) {
    if (/wish\d*\.exe$/i.test(e)) return fs.existsSync(e) ? e : null;
    if (/\.exe$/i.test(e)) return wishDePd(path.dirname(path.dirname(e)));
    return wishDePd(e);
  }
  const casa = os.homedir();
  const raices = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
    casa, path.join(casa, 'Downloads'), path.join(casa, 'Desktop')].filter(Boolean);
  const c = [];
  for (const r of raices) {
    let l = [];
    try { l = fs.readdirSync(r); } catch (err) { globalThis.calla?.(err) }
    for (const n of l) {
      const m = /^pd(?:[-_ ](\d+)\.(\d+)[-.](\d+)\S*)?$/i.exec(n);
      if (!m) continue;
      // El .zip a veces trae la carpeta dentro de otra del mismo nombre.
      const exe = wishDePd(path.join(r, n)) || wishDePd(path.join(r, n, n));
      if (exe) c.push({ exe, v: m[1] ? [+m[1], +m[2], +m[3]] : [0, 0, 0] });
    }
  }
  c.sort((a, b) => b.v[0] - a.v[0] || b.v[1] - a.v[1] || b.v[2] - a.v[2]);
  return c.length ? c[0].exe : null;
}
/* Cómo se arranca la interfaz para que se enganche a 127.0.0.1:puerto: el
   wish86.exe de Windows con su tcl\pd-gui.tcl; un pd-gui.tcl suelto (Linux),
   con wish; si no (el Pd del Mac, el pd-gui de Linux), tal cual. */
function ordenPd(exe, port) {
  const destino = '127.0.0.1:' + port;
  if (/wish\d*\.exe$/i.test(exe)) return [exe, [path.join(path.dirname(path.dirname(exe)), 'tcl', 'pd-gui.tcl'), destino]];
  if (/\.tcl$/i.test(exe)) return ['wish', [exe, destino]];
  return [exe, [destino]];
}
function buscarPd() {
  if (process.platform === 'win32') return buscarPdWindows();
  const e = process.env.DAWNING_PD;
  if (e) return fs.existsSync(e) ? e : null;
  if (process.platform === 'linux') {
    for (const x of [path.join(os.homedir(), '.local', 'bin', 'pd-gui'), '/usr/local/bin/pd-gui', '/usr/bin/pd-gui', '/usr/local/lib/pd/tcl/pd-gui.tcl', '/usr/lib/puredata/tcl/pd-gui.tcl'])
      if (fs.existsSync(x)) return x;
    return null;
  }
  const c = [];
  for (const d of ['/Applications', path.join(os.homedir(), 'Applications')]) {
    let l = [];
    try { l = fs.readdirSync(d); } catch (err) { globalThis.calla?.(err) }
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

/* LO QUE PASA A pd-gui (14-dic-2026, auditoría completa). Las órdenes de
   Pd → pd-gui llegan de la página (el Pd del worklet) y pd-gui las evalúa
   como Tcl, que tiene `exec`: sin esto, un JavaScript ajeno en la página
   ejecutaría programas en el Mac. Se mira cada ORDEN entera (una línea, o
   varias si deja llaves abiertas, como los `proc` que define una librería) y
   se tira la que:
   · empieza por una orden que ejecuta código o toca el sistema (`ORDEN_NO`;
     `proc` está: una orden nueva podría llamar a cualquier cosa),
   · lleva, fuera de llaves y sin barra delante, `[` (sustitución de orden),
     `;` con algo detrás (otra orden; el del final es el de Pd) o una opción
     `-…command` (un guion de Tk).
   Una llave sólo agrupa al empezar palabra (en `a{[…]}` el `[` se ejecuta),
   como en Tcl. Lo tirado se cuenta en `this.tiradas` y la primera sale en el
   registro. Lo que pdgui.js añade (títulos, `catch {wm …}`) se añade
   DESPUÉS de mirar. Lo que mandan las librerías al cargarse pasa por su
   huella (`TCL_LIBRERIAS`). */
const ORDEN_NO = new Set(['exec', 'open', 'socket', 'source', 'load', 'interp', 'eval', 'uplevel', 'upvar',
  'proc', 'apply', 'after', 'catch', 'try', 'bind', 'bindtags', 'event', 'namespace', 'package', 'file',
  'cd', 'glob', 'rename', 'trace', 'vwait', 'update', 'unknown', 'auto_load', 'auto_execok', 'subst',
  'expr', 'if', 'for', 'foreach', 'while', 'switch', 'time', 'coroutine', 'tailcall', 'yield', 'fconfigure',
  'puts', 'gets', 'read', 'close', 'chan', 'fileevent', 'send', 'tk', 'option', 'image', 'console', 'exit',
  'history', 'info', 'global', 'variable', 'array', 'dict', 'lmap', 'encoding', 'zlib', 'clock', 'pid']);
/* → { completa, segura }: completa = sin llaves ni comillas abiertas */
function tclMirar(l) {
  const o = /^\s*(\S+)/.exec(l);
  let segura = !(o && ORDEN_NO.has(o[1].replace(/^::/, '')));
  let llaves = 0, comillas = false;
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (c === '\\') { i++; continue; }
    if (llaves) { if (c === '{') llaves++; else if (c === '}') llaves--; continue; }
    if (c === '"') { comillas = !comillas; continue; }
    if (c === '{' && !comillas && (i === 0 || /\s/.test(l[i - 1]))) { llaves++; continue; }
    if (c === '[') segura = false;
    else if (c === ';' && /\S/.test(l.slice(i + 1))) segura = false;
    else if (c === '-' && /^-\w*command\b/.test(l.slice(i))) segura = false;
  }
  return { completa: !llaves && !comillas, segura };
}
const tclSeguro = l => { const m = tclMirar(l); return m.completa && m.segura; };
/* Las órdenes que mandan las librerías de Pd de DAWning al cargarse (ELSE y
   cyclone: los `proc` de sus diálogos, de [comment], de los editores de
   [coll]/[text], el `bind` de [keycode]…) no pasan la regla, y sin ellas esos
   objetos no se ven bien en pd-gui. Pasan por su huella (sha256, 32 cifras):
   son siempre el mismo texto y sólo ésas. Si cambia el paquete de Pd, la
   lista se rehace con `DAWNING_PDGUI_TIRADAS=archivo` y
   `_mac/banco/prueba-pdgui-pagina.js` (cada orden tirada, una por línea, en
   JSON): se miran a mano y se ponen aquí sus huellas. */
const TCL_LIBRERIAS = new Set([
  '042c4db9fdc20e6133f27c58b418d086', '0b7a8787a6465b6eab32357f14dd6393', '0ffb198c002b1bd322070b7f6debc6d5',
  '13200810df8a3169d0439b89e7d30222', '154320c7e4ce6539c54f2d3e957d1342', '2533691257b02b0b100017c293ae393f',
  '2651a4c423d5d46c08aaa11c4208f087', '3233fb047bb3d46a24c42b282b7f53ef', '365f604b5002e4d99566871e94218047',
  '409893ebf05285d5700c3c651d2418ab', '41041a474c780e126bef9065fe5d44be', '4873343d8f686c62ca028fb8c79945e6',
  '5210e532415101342de7950fa2cf640d', '571127dd97bb82f9177810441724121d', '5d5686593ae21af243ef25d69ba0166c',
  '69a7bafaf4f6cfa8d0033c9e6391b67c', '87759fa7bdef42822790ef8f03d100a1', '8948616aacaf182a6b4aae48f5ed37f8',
  '8ae9cf21c790e21248c213442944ddf1', '8ed7ac30d6a677e0ae9bbcc33829445d', '8ed99dc8b440ddb89ed16f1b56563123',
  '953b8c39324eeabd6c6c43b4c3a8e052', '97f7663f547e309a63c756d28d9ec611', 'a0f6f2ee823da7279c30da560a67f76b',
  'a3545d366be8135aa823d667abed81ab', 'a96e1a12d9a80e8d857e240797eac5f8', 'ac53092990fc71a428e56a21ef8f14c9',
  'af808c5dc0f1cd1a2c64c50990d3e717', 'b934f9120e7f3dbfbc20ca31483f14cd', 'bb9cd2a6aa9c77c0e4a68bcbc228de81',
  'c5ca7d62f9c0130b208fd9b1b4afa6bf', 'c7b74cdb3a27aeca8ab4579a51878f69', 'c867b05d053aa4314a0f04bb2a5aa269',
  'c918c2c44b68d14718f09287885387f8', 'ce894e292996a00230340fbdfa454fc4', 'd61730f1e9ee831df3e98475629bdf0f',
  'd750db0bafda741726b005dfea5232fd', 'e1345d8e357006acd6f2688e28d8caa8', 'e4bdf74c6b0e1ea0f32de2e9a2e93ff1',
  'e66bc4a41ce88f21db08b26e0e410374', 'ee760051a1bed4143328b5dd1cfa1a11', 'f8724d1a67d46c4cc31e45ab0efbe3f9'
]);
const huellaTcl = t => require('crypto').createHash('sha256').update(t).digest('hex').slice(0, 32);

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
    this.orden = ''; this.tiradas = 0;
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
        try { const [orden, args] = ordenPd(this.exe, port); p = spawn(orden, args, { stdio: ['ignore', 'pipe', 'pipe'] }); }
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
    const lineas = this.sale.slice(0, k).split('\n');
    this.sale = this.sale.slice(k + 1);
    /* órdenes enteras (ver ORDEN_NO): una que deja llaves abiertas sigue en
       la línea siguiente; las que no son seguras no pasan */
    const ls = [];
    for (const x of lineas) {
      this.orden = this.orden ? this.orden + '\n' + x : x;
      const m = tclMirar(this.orden);
      if (!m.completa && this.orden.length < 1 << 20) continue;
      if (m.completa && (m.segura || TCL_LIBRERIAS.has(huellaTcl(this.orden)))) ls.push(this.orden);
      else {
        if (!this.tiradas++) this.emit('log', 'pd-gui ' + this.id + ': orden tirada (no es de Pd): ' + this.orden.slice(0, 120));
        if (process.env.DAWNING_PDGUI_TIRADAS) try { fs.appendFileSync(process.env.DAWNING_PDGUI_TIRADAS, JSON.stringify(this.orden) + '\n'); } catch (e) { globalThis.calla?.(e) }
      }
      this.orden = '';
    }
    if (!ls.length) return;
    let r;
    for (let i = 0; i < ls.length; i++) {
      const l = ls[i];
      if ((r = /^pdtk_canvas_new (\.x[0-9a-f]+) /.exec(l))) { this.ventanas.add(r[1]); clearTimeout(this.vacio); this.vacio = null; }
      else if ((r = /^destroy (\.x[0-9a-f]+)/.exec(l))) {
        this.ventanas.delete(r[1]);
        if (!this.ventanas.size && !this.vacio) this.vacio = setTimeout(() => { this.vacio = null; if (!this.ventanas.size) this.acabar('ventanas'); }, 400);
      }
      else if (/^pdtk_canvas_reflecttitle \.x[0-9a-f]+ \{\/p\} \{main\.pd\} /.test(l)) ls[i] = l.replace('{/p} {main.pd}', '{DAWning} {' + this.titulo + '}');
      else if (/^pdtk_pd_startup /.test(l)) ls[i] = l + '\n' + TCL_057 + '\ncatch {wm title .pdwindow {Pd · ' + this.titulo + '}}';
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
    this.sale = ''; this.orden = '';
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
    try { if (this.srv) this.srv.close(); } catch (e) { globalThis.calla?.(e) }
    const s = this.sock, p = this.proc;
    if (s) { try { s.end('exit\n'); } catch (e) { globalThis.calla?.(e) } }
    const matar = () => { if (p.exitCode == null && p.signalCode == null) try { p.kill(); } catch (e) { globalThis.calla?.(e) } };
    if (p) { if (ya) matar(); else setTimeout(matar, 1500); }
    this.emit('log', 'pd-gui ' + this.id + ': se acaba (' + motivo + ')');
    this.emit('cerrada', motivo);
  }
}

module.exports = { TCL_057, buscarPd, ordenPd, Sesion, tclSeguro };
