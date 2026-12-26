# TouchDAWn by Labsubs

La superficie de control táctil de DAWning para el iPad y el iPhone: mezclador,
Lanzador, dispositivos de la pista elegida, teclado y pads, y el disco abierto en
DUSKing (temas, línea de tiempo y medidores). Una aplicación web
(se deja en la pantalla de inicio desde Safari) alojada en Netlify.

## Qué hay aquí

| Archivo | Qué es |
|---|---|
| `index.html` | La aplicación entera: estilos, vistas, conexión por wifi (WebRTC) y por MIDI (Mackie Control) |
| `instrucciones.html` | Cómo ponerla en la pantalla de inicio y conectarla, en castellano, inglés y catalán |
| `manifest.webmanifest`, `sw.js`, `iconos/` | Lo que la hace aplicación: nombre, icono, pantalla completa y funcionar sin red |
| `netlify/functions/senal.mjs` | La señalización: guarda unos minutos la oferta de DAWning y la respuesta del iPad con el código de seis letras (de un solo uso) o en la «casa» de los aparatos emparejados, que firman su respuesta. Es lo único que pasa por internet. Desde la 1.1 (emparejar) no cambió: lo nuevo va dentro del campo `sdp` |
| `netlify.toml`, `package.json` | La configuración del sitio y la dependencia de la función (`@netlify/blobs`) |

## Publicarla

La función necesita que Netlify la empaquete, así que **no vale arrastrar la
carpeta a Netlify Drop** (Drop sólo publica archivos estáticos). Dos formas:

**Con la línea de órdenes** (una vez instalado Node):

```
cd "~/Documents/Dawning Files/touchdawn"
npm install
node csp.mjs
npx netlify-cli@27.29.0 login
npx netlify-cli@27.29.0 deploy --prod
```

La primera vez pregunta si crear un sitio nuevo: el nombre que se elija es la
dirección (`https://<nombre>.netlify.app`). Si no es `touchdawn`, se escribe en
DAWning, en **MIDI ▸ Superficie de Control ▸ TouchDAWn… ▸ Dónde está publicada**.

**Desde GitHub**: sube esta carpeta a un repositorio y en Netlify, *Add new
site ▸ Import an existing project*, con *Base directory* `touchdawn` (o la raíz,
si el repositorio es sólo esto). Netlify lee `netlify.toml` y lo hace solo.

Netlify Blobs viene con el plan gratuito y no hay que configurarlo. Cada
conexión gasta unas pocas llamadas a la función mientras DAWning espera (cada
2 s los primeros cinco minutos, cada 15 s hasta una hora y luego se para).

## Al cambiar algo

La cabecera `Content-Security-Policy` de `netlify.toml` lleva la huella de
cada `<script>` en línea: la rehace `node csp.mjs` (lo hace solo «Publicar
TouchDAWn.command»). Si se publica desde GitHub, correr antes `node csp.mjs`
y subir el `netlify.toml`: con la huella vieja, el script no corre.
`_pruebas/probar_touchdawn.mjs` sirve las páginas con esa cabecera.

La función admite 240 peticiones por minuto y por IP (`rateLimit` en su
`config`); una conexión normal gasta unas 60.

Sube `VERSION` en `sw.js`: así el iPad recoge la versión nueva la siguiente vez
que abre la aplicación.

## Probarla en local

`_pruebas/probar_touchdawn.mjs` levanta un servidor con la función de verdad
(con un almacén en memoria en lugar de Blobs), abre DAWning y TouchDAWn en dos
pestañas de Chromium y comprueba que se conectan y que lo que se toca llega.
`_pruebas/probar_touchdawn_dusking.mjs` hace lo mismo con DUSKing abierto, con
DAWning y a solas.
