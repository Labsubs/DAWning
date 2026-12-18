/* ============================================================================
   TECLAS FUERA DEL MAC
   DAWning escribe los atajos como en un Mac: ⌘, ⌥, ⇧, ⌫, ↖… En Windows y en
   Linux se tienen que leer Ctrl, Alt, Mayús, Supr, Inicio… (18-dic-2026,
   portar DAWning a Windows y Linux). Los atajos ya FUNCIONAN con Ctrl: todo lo
   que mira `metaKey` mira también `ctrlKey`, y ⌫ acepta Backspace y Delete.
   Aquí sólo cambia lo que se LEE, y en un solo sitio: un observador pasa por
   cada texto y cada atributo leído (title, aria-label, placeholder) que entra
   o cambia en la página y cambia los símbolos por los nombres. Así los cientos
   de textos, la guía en sus tres idiomas y los menús no se tocan uno a uno, y
   lo que se escriba mañana con ⌘ sale bien también.
   · En el Mac no se instala nada (cero coste).
   · Los modificadores se cambian siempre: ⇧⌘Z → Ctrl+Mayús+Z (el orden de un
     PC: Ctrl, Alt, Mayús), ⌘-clic → Ctrl+clic, ⌥↑ → Alt+↑. «⌘/Ctrl» y
     parecidos quedan en «Ctrl».
   · Las teclas sueltas (⌫ ⇥ ⏎ ↖ ↘ ⇞ ⇟…) sólo detrás de un modificador, entre
     paréntesis o dentro de un <kbd> o de la columna de teclas de un menú
     (.kbd, .nk): fuera de ahí pueden ser un icono.
   · Lo que está dentro de [data-solo="mac"] no se toca (y no se ve fuera del
     Mac); [data-solo="pc"] no se ve en el Mac.
   · Para probarlo desde el Mac: localStorage['dawning.teclas'] = 'pc' (o
     'mac') y volver a cargar.
   No saca ningún nombre: todo queda dentro.
   ============================================================================ */
(() => {
  let forzado = '';
  try { forzado = localStorage.getItem('dawning.teclas') || ''; } catch (e) { globalThis.calla?.(e) }
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const pc = forzado ? forzado === 'pc' : !/Mac|iPhone|iPad|iPod/i.test(plat);
  document.documentElement.classList.toggle('teclas-pc', pc);
  const css = document.createElement('style');
  css.textContent = 'html.teclas-pc [data-solo="mac"],html:not(.teclas-pc) [data-solo="pc"]{display:none!important}';
  (document.head || document.documentElement).appendChild(css);
  if (!pc) return;

  const NOMBRES = {
    es: { '⌘': 'Ctrl', '⌥': 'Alt', '⇧': 'Mayús', '⌫': 'Supr', '⌦': 'Supr', '⇥': 'Tab', '↩': 'Intro', '⏎': 'Intro', '↵': 'Intro', '↖': 'Inicio', '↘': 'Fin', '⇞': 'Re Pág', '⇟': 'Av Pág', '⎋': 'Esc' },
    en: { '⌘': 'Ctrl', '⌥': 'Alt', '⇧': 'Shift', '⌫': 'Delete', '⌦': 'Delete', '⇥': 'Tab', '↩': 'Enter', '⏎': 'Enter', '↵': 'Enter', '↖': 'Home', '↘': 'End', '⇞': 'Page Up', '⇟': 'Page Down', '⎋': 'Esc' },
    ca: { '⌘': 'Ctrl', '⌥': 'Alt', '⇧': 'Maj', '⌫': 'Supr', '⌦': 'Supr', '⇥': 'Tab', '↩': 'Retorn', '⏎': 'Retorn', '↵': 'Retorn', '↖': 'Inici', '↘': 'Fi', '⇞': 'Re Pàg', '⇟': 'Av Pàg', '⎋': 'Esc' }
  };
  const nombres = () => { let i = 'es'; try { i = IDIOMA; } catch (e) { globalThis.calla?.(e) } return NOMBRES[i] || NOMBRES.es; };
  const ORDEN = '⌘⌥⇧';                       // Ctrl, Alt, Mayús: el orden de un PC
  const HAY = /[⌘⌥⇧⌃⌫⌦⇥↩⏎↵↖↘⇞⇟⎋]/;
  const SUELTAS = /[⌫⌦⇥↩⏎↵↖↘⇞⇟⎋]/g;
  const AMBAS = /⌘\s?\/\s?Ctrl|Ctrl\s?\/\s?⌘|⌘ \(Ctrl\)|⌘ (?:o|or) Ctrl|Ctrl (?:o|or) ⌘/g;
  const FN = /([↖↘⇞⇟])\s?\/\s?fn\s?[←→↑↓]/g;
  /* Un grupo de modificadores (⇧⌘, ⌥ + ⇧…), y detrás, si lo hay, lo que dice
     que el grupo acompaña a algo: una tecla pegada (⌘Z, ⇧F9, ⌥↑, ⇧⌘⌫) o un
     «-clic», «+arrastrar»… */
  const GRUPO = /[⌘⌥⇧⌃](?:\s?\+\s?[⌘⌥⇧⌃]|[⌘⌥⇧⌃])*(\s?[-+‑]\s?(?=clic|click|arrastr|drag|rueda|roda|wheel|scroll))?/g;
  const PEGADA = /^(?:Tab|Esc|Space|Espacio|Espai|Enter|Intro|Retorn|F\d|[A-Za-z0-9](?![a-záéíóúñçàèòï])|[←→↑↓⌫⌦⇥↩⏎↵↖↘⇞⇟⎋\[\]\\\/,.;'`´=<>-])/;

  function convertir(s, kbd) {
    if (!HAY.test(s)) return s;
    const N = nombres();
    s = s.replace(AMBAS, 'Ctrl').replace(FN, '$1');
    s = s.replace(GRUPO, (g, junto, i, todo) => {
      const mods = [];
      for (const c of g) { const m = c === '⌃' ? '⌘' : c; if (ORDEN.includes(m) && !mods.includes(m)) mods.push(m); }
      mods.sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b));
      const pegada = junto || PEGADA.test(todo.slice(i + g.length));
      return mods.map(m => N[m]).join('+') + (pegada ? '+' : '');
    });
    /* Las sueltas: detrás de un modificador ya cambiado (Ctrl+⌫), entre
       paréntesis, o todas si es una tecla escrita (<kbd>, columna de menú). */
    s = s.replace(/\+([⌫⌦⇥↩⏎↵↖↘⇞⇟⎋])/g, (m, c) => '+' + N[c]);
    s = s.replace(/\(([⌫⌦⇥↩⏎↵↖↘⇞⇟⎋])\)/g, (m, c) => '(' + N[c] + ')');
    if (kbd) s = s.replace(SUELTAS, c => N[c]);
    return s;
  }

  const NO = '[data-solo="mac"],script,style,textarea,[contenteditable=""],[contenteditable="true"]';
  const TECLA = 'kbd,.kbd,.nk';
  const ATR = ['title', 'aria-label', 'placeholder'];
  function texto(n) {
    const v = n.nodeValue, p = n.parentElement;
    if (!v || !p || !HAY.test(v) || p.closest(NO)) return;
    const w = convertir(v, !!p.closest(TECLA));
    if (w !== v) n.nodeValue = w;
  }
  function atributo(e, a) {
    const v = e.getAttribute(a);
    if (!v || !HAY.test(v) || e.closest(NO)) return;
    const w = convertir(v, false);
    if (w !== v) e.setAttribute(a, w);
  }
  function arbol(n) {
    if (n.nodeType === 3) return texto(n);
    if (n.nodeType !== 1 || n.closest(NO)) return;
    if (HAY.test(n.textContent)) {
      const it = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      for (let t = it.nextNode(); t; t = it.nextNode()) texto(t);
    }
    ATR.forEach(a => { if (n.hasAttribute(a)) atributo(n, a); });
    n.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e => ATR.forEach(a => { if (e.hasAttribute(a)) atributo(e, a); }));
  }
  const mo = new MutationObserver(rs => {
    for (const r of rs) {
      if (r.type === 'characterData') texto(r.target);
      else if (r.type === 'attributes') atributo(r.target, r.attributeName);
      else r.addedNodes.forEach(arbol);
    }
  });
  const empezar = () => {
    arbol(document.documentElement);
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar, { once: true }); else empezar();
  /* El texto que se pinta en un lienzo no pasa por el DOM. */
  try {
    const f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { return f.call(this, typeof t === 'string' ? convertir(t, false) : t, ...r); };
  } catch (e) { globalThis.calla?.(e) }
})();
