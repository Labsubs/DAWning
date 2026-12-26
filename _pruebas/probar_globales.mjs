// DAWning · probar_globales (14-dic-2026, auditoría, punto 4 · ver claude/convenciones y claude/montaje.md, «Nombres propios»)
//
// La página es un único ámbito global: miles de nombres que cualquier parte puede pisar sin
// que nada avise (una `function` repetida sustituye a la otra en silencio). Desde el 14-dic-2026
// cada parte que tiene nombres que nadie más usa va encerrada en `(() => { … })();` y sólo saca
// a globalThis lo que usan las demás. Esta suite vigila, leyendo el html (sin la carpeta de partes):
//   1. ningún nombre global se declara dos veces, ni en la página ni en el worklet;
//   2. ninguno tapa una propiedad del navegador (window.*), salvo los que ya se sabe (`stop`);
//   3. cada parte encerrada saca sólo nombres que declara;
//   4. el número de globales de la página no crece: TOPE baja a mano cuando se encierra algo más.
// Uso: node probar_globales.mjs dawning.html
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module';
const TOPE = 3646;                 // globales de la página el 25-dic-2026 (+1 ANALIZADOR, la cuenta y el dibujo del espectro, que usan los dos programas; +1 CRUCES, los fundidos cruzados del arreglo; +1 ESPBANDAS, la puerta de la otra vista del espectro; +5 de publicar en DUSKing: DATOSAUDIO y CODIFICADOR, que son su puerta, y flacTexto, remDisenar y remBuffer, el FLAC y el conversor de la exportación, que usan los dos programas; +3 de la ida y vuelta de DUSKing: TALLER, que dice si la página es el taller, y cargarAudios y leerPaquete, que abren un proyecto sin montar un motor que suene; +4 de los efectos y los medidores de DUSKing: OIR y MEDIDA, que son su puerta, y canalPorIdx y metersUnaVez, que usan los dos programas; +5 de DUSKing: DUSK, DISCO y DK, que son su puerta, y curvaFundido y guardarAudios, que usan los dos programas; +1 pistasConAudio, que usan tres superficies; +1 MORTY; +1 TPU: TEMPO POR PULSOS; 3.623 el 21-dic: 244 menos con ocultar.mjs, que mira ámbitos y no palabras; +3 de src/comun/compartido.js; antes, 3.864: +2 firmaRet, firmaPartes: UN CAMBIO, SU PISTA; +2 calentarArranque, calentarFin: EL PLAY DE CALENTAR; +4 invalidarOculto, aLaVista, zoomHEn, zoomAnclar; +1 pintarSeleccion; +3 de AAF: AAF, importarAAF, exportarAAFDialogo; +1 laiTL, LoopAI fuera del Mac; +1 VIGIA; +1 obreroDeTexto; +1 ACERCA; 5.639 antes de encerrar; 4.542 tras las 98 primeras partes; 3.866 tras otras 93)
const SABIDOS = new Set(['stop']); // `stop()` del transporte tapa window.stop desde siempre
const html = path.resolve(process.argv[2] || 'dawning.html');
let n = 0; const fallos = [];
const ok = (c, t, x) => { n++; console.log((c ? 'OK  ' : 'MAL ') + t + (x === undefined ? '' : ' · ' + JSON.stringify(x))); if (!c) fallos.push(t); };
let acorn = null, walk = null;
for (const d of [path.join(path.dirname(html), 'node_modules'), '/opt/node-tools/node_modules', path.join(os.homedir(), 'node_modules'), ...(process.env.NODE_PATH || '').split(':').filter(Boolean)]) {
  try { const rq = createRequire(path.join(d, 'x.js')); acorn = rq('acorn'); walk = rq('acorn-walk'); break; } catch (e) { }
}
if (!acorn) { console.log('SALTADA: hace falta acorn (npm i acorn acorn-walk, o NODE_PATH)'); process.exit(0); }
const H = fs.readFileSync(html, 'utf8');
const bloques = [...H.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map(m => ({ at: m[1], src: m[2] }));
const pagina = bloques.filter(b => !/\bsrc=|type="(?!module)/.test(b.at) && !/type=/.test(b.at)), wk = bloques.filter(b => /id="wk"/.test(b.at));
const decl = st => { const o = []; if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) o.push(st.id.name);
  if (st.type === 'VariableDeclaration') st.declarations.forEach(d => walk.full(d.id, x => { if (x.type === 'Identifier') o.push(x.name); })); return o; };
const esEncerrada = st => st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && st.expression.callee.type === 'ArrowFunctionExpression'
  && st.expression.callee.body.type === 'BlockStatement' && st.expression.arguments.length === 0;
function globales(bs) {
  const vistos = new Map(), dobles = [], malSaca = []; let encerradas = 0;
  const pon = (nm, d) => { if (vistos.has(nm)) dobles.push(nm + ' (' + vistos.get(nm) + ' y ' + d + ')'); else vistos.set(nm, d); };
  bs.forEach((b, i) => { const ast = acorn.parse(b.src, { ecmaVersion: 'latest' });
    for (const st of ast.body) {
      decl(st).forEach(nm => pon(nm, 'bloque ' + i));
      if (!esEncerrada(st)) continue;
      encerradas++; const cuerpo = st.expression.callee.body.body; const dentro = new Set(cuerpo.flatMap(decl));
      for (const s of cuerpo.slice(0, 2)) {   // Object.assign(globalThis, {…}) y Object.defineProperties(globalThis, {…})
        const e = s.type === 'ExpressionStatement' && s.expression; if (!e || e.type !== 'CallExpression' || !e.arguments[0] || e.arguments[0].name !== 'globalThis' || !e.arguments[1] || e.arguments[1].type !== 'ObjectExpression') continue;
        for (const p of e.arguments[1].properties) { const nm = p.key.name; if (!dentro.has(nm)) malSaca.push(nm); pon(nm, 'saca la encerrada ' + encerradas); }
      }
    } });
  return { vistos, dobles, malSaca, encerradas };
}
const P = globales(pagina), W = globales(wk);
ok(P.dobles.length === 0, 'ningún nombre global de la página se declara dos veces', P.dobles.slice(0, 20));
ok(W.dobles.length === 0, 'ni en el worklet', W.dobles.slice(0, 20));
ok(P.malSaca.length === 0, 'cada parte encerrada saca sólo lo que declara', P.malSaca.slice(0, 20));
ok(P.encerradas > 0, 'hay partes encerradas', P.encerradas);
ok(P.vistos.size <= TOPE, 'la página no tiene más globales que el tope (' + TOPE + '): encierra lo nuevo, o súbelo a sabiendas', P.vistos.size);
if (P.vistos.size < TOPE - 50) console.log('(hay ' + (TOPE - P.vistos.size) + ' globales menos que el tope: bájalo a ' + P.vistos.size + ')');
const pw = await import('/home/claude/.npm-global/lib/node_modules/playwright/index.js').catch(() => null);
if (!pw) console.log('(2 SALTADA: sin playwright)');
else {
  const { chromium } = pw.default || pw;
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const pg = await b.newPage(); await pg.goto('about:blank');
  const nav = new Set(await pg.evaluate(() => { const s = new Set(); for (let o = window; o; o = Object.getPrototypeOf(o)) Object.getOwnPropertyNames(o).forEach(x => s.add(x)); return [...s]; }));
  await b.close();
  const tapa = [...P.vistos.keys()].filter(x => nav.has(x) && !SABIDOS.has(x));
  ok(tapa.length === 0, 'ningún global de la página tapa una propiedad del navegador', tapa);
}
console.log(fallos.length ? `FALLAN ${fallos.length} de ${n}: ${fallos.join(' · ')}` : `TODO BIEN · ${n} de ${n}`);
process.exit(fallos.length ? 1 : 0);
