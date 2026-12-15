
/* ============================================================================
   DAWning · interfaz
   ========================================================================== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ============================================================================
   IDIOMA · español e inglés
   Lo pidió Lord Labsubs el 14-sep-2026: la interfaz, los dispositivos, los
   menús y la guía en los dos idiomas, con el conmutador en Apariencia.

   LA CLAVE ES LA CADENA EN ESPAÑOL. No hay identificadores inventados —nada de
   `T('menu.file.open')`— por dos motivos que pesan más que la pureza: el
   archivo ya está escrito, y con identificadores habría que tocar mil sitios y
   mantener dos listas; y sobre todo, si una cadena NO está en el diccionario,
   `T()` devuelve el español y la aplicación sigue funcionando. Una traducción
   incompleta se ve rara; una traducción con claves rotas se ve vacía.

   Y NO SE TRADUCE CADENA A CADENA, SE TRADUCE EN EL BORDE DEL COMPONENTE.
   Todo lo que se le enseña al usuario pasa por cuatro sitios:
     · `el()`          — crea todos los elementos con su contenido
     · `llenarMenu()`  — todos los menús, el de la barra y los contextuales
     · `toast()`       — todos los avisos
     · `makeKnob()`    — el nombre de cada mando y sus posiciones
   Enganchando ahí se cubre casi todo sin tocar los sitios de llamada. Lo que
   no pasa por ahí —el marcado estático de la página y los `title` que se
   asignan a mano— se resuelve con una pasada sobre el árbol.

   EL MARCADO ESTÁTICO SE CAPTURA AL ARRANCAR, antes del primer render. Así lo
   que se retraduce al cambiar de idioma son exactamente los nodos que escribió
   la página, y nunca lo que ha escrito el usuario: un clip que se llame
   «Copiar» no se convierte en «Copy». Cada nodo guarda su original en español,
   que es lo que permite ir y volver entre idiomas sin degradarse.

   LO QUE NO SE TRADUCE, por decisión de Lord Labsubs: los nombres de los
   dispositivos. Todos son nombres propios —Raids, Marps, Gristleler, Trashpler,
   BeatCells, Labstrip, Drammar, HarmOSC, FMDrums, BasicBeat— y desde el
   15-sep-2026 también los ocho que se llamaban como la cosa que hacen:
   Compresor pasó a **Compress**, Filtro a **Filtr**, Limitador a **Limitor** (Limit hasta el 7-oct-2026),
   Saturador a **Saturn** (Sat hasta el 7-oct-2026), Utilidad a **Util**, EQ Tres a **EQ3**, Delay a
   **Dalai** y Audio Pan a **AutoPan**. Con eso desaparece la última razón por
   la que un nombre de dispositivo podía querer traducción, y la lista del
   navegador se lee igual en los dos idiomas porque ES la misma.

   Ojo: «Filtro» SIGUE en el diccionario, porque lo usan cosas que no son el
   dispositivo —el conmutador de tipo de filtro de Surgeon, el corte del S950,
   dos modelos de Raids— y ésas sí se traducen.

   EL GUARDIÁN: `idiomaHuecos()` recorre el archivo cargado y lista lo que se
   enseña en español y no está en el diccionario. Es el mismo trato que recibe
   la guía con `guiaHuecos()`: una cobertura que se puede medir, no una
   sensación.
   ========================================================================== */
const IDIOMAS = { ca: 'Català', en: 'English', es: 'Español' };
/* La configuración regional de cada idioma, para cifras y fechas. */
const IDIOMA_LOC = () => IDIOMA === 'en' ? 'en' : IDIOMA === 'ca' ? 'ca' : 'es';
let IDIOMA = 'es';
/* El diccionario. Clave: la cadena EXACTA en español, tal como se escribe en
   el código o en el marcado. Lo que no esté aquí sale en español, que es el
   repuesto a propósito. `idiomaHuecos()` dice qué falta.
   NO se traducen los nombres de dispositivo —decisión de Lord Labsubs— ni los
   atajos de teclado, ni las unidades (dB, Hz, ms, %). */
