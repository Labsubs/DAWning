# SPSDrums · cómo se escribe una máquina

SPSDrums es la caja de ritmos de DAWning que reinterpreta las máquinas de la
Elektron Machinedrum SPS-1 UW (OS 1.63) con Web Audio. Cada máquina es código
JavaScript que acaba pegado **tal cual** en el `AudioWorkletGlobalScope` de
DAWning (un único HTML, licencia propia de Lord Labsubs). Por eso:

- **Nada de licencias contagiosas.** Se escribe desde lo que se MIDE en el
  oráculo (`/home/claude/oracle`, la Machinedrum real emulada) y desde lo
  publicado (manual de la Machinedrum, artículos de síntesis de percusión).
  **Prohibido** leer, desensamblar o copiar el código del firmware o del DSP,
  y prohibido copiar código de Gearmulator (GPL). Sí se pueden escuchar y medir
  todos los WAV del oráculo, y renderizar más con `md_oracle` (ver su README).
- **Todo seno es `fmdSin(fase)`**, el seno de tabla de FMDrums (fase en CICLOS,
  de 0 a 1; ya existe en el worklet y en el arnés). Lo pidió Lord Labsubs: nada
  de `Math.sin` en el hilo de audio para un oscilador senoidal. Triángulos,
  dientes y cuadradas pueden ir por cuenta propia (con polyBLEP si aliasean).
- **Nada se aloja en `bloque()`**: ni arrays, ni objetos, ni closures. El estado
  vive en la voz (`v.f`, un `Float64Array(64)` ya reservado, o propiedades
  numéricas de `v`). Si una máquina necesita un buffer (un retardo, un peine),
  se reserva UNA vez, la primera vez que la voz lo pide, y se guarda en la voz.
- **El ruido sale de `v.rnd()`** (−1..1, determinista por voz), nunca de
  `Math.random()`: lo exportado tiene que ser lo que se oye.
- El código y los comentarios, **en castellano**, explicando el porqué (estilo
  de la casa: «el anterior hacía X, fallaba en Y, por eso Z»).

## Contrato

```js
SPS_DSP['TRX-BD'] = {
  disparar(v, p, sr) { ... },          // golpe nuevo
  bloque(v, p, out, a, b, sr, mira) { ... }  // ESCRIBE out[a..b) (=, no +=)
};
```

- **`mira`** (30-nov-2026, fase 1 del motor nativo): verdadero si el tramo
  acaba en la rejilla de 128 muestras o en un golpe, que son justo los finales
  de tramo cuando los bloques son de 128. Con otro tamaño de bloque llegan más
  tramos y más cortos. Lo que una máquina haga UNA VEZ POR LLAMADA —rehacer una
  envolvente desde su valor (`ge = e^0,54`), sumar el tiempo, contar «bloques»
  de silencio, quedarse con el pico— se hace sólo cuando `mira`, y entre medias
  se guarda en `v.f` y se sigue. Así suena igual con cualquier tamaño de bloque
  (`_pruebas/probar_cuanto.mjs`) y con 128 exactamente igual que antes. Las TRX
  usan `f[60]` (se sigue a mitad) y `f[61]` (lo guardado); la E12, `f[54..57]`.

- `v` es una `SpsVoz` (ver `nucleo.js`): `v.f` (64 dobles libres), `v.rnd()`,
  `v.vivo`. La misma voz sirve a máquinas distintas a lo largo del tiempo (el
  pad puede cambiar de máquina), así que `disparar` deja inicializado TODO lo
  que su `bloque` vaya a leer.
- `p` es un `Float64Array(8)` con P1..P8 en **0..127**, como los manda la
  Machinedrum. Puede cambiar entre un bloque y el siguiente (automatización,
  locks): leerlo en `bloque` tiene que ser seguro. Qué parámetros responden en
  marcha y cuáles sólo al disparar se decide midiendo/razonando; anótalo.
- Redisparo: `disparar` puede llegar con la voz sonando. Evita escalones de
  continua grandes (un clic de redisparo moderado es aceptable si la MD lo
  hace igual; mídelo si puedes).
- `v.vivo = false` cuando la máquina ya no suena (por debajo de −100 dB más o
  menos): la voz deja de calcularse.
- **Escala**: la salida es la de la MÁQUINA, antes de velocidad, VOL, LEVEL y
  panorama. El arnés multiplica por `K = (100/127)² · cos(π/4) · vel/127`, que
  es lo que hace la Machinedrum con la pista neutra (VOL 127, LEVEL 100, pan
  centrado, velocidad lineal). O sea: ajusta el nivel para que `PICO` salga
  cerca de 0 dB en `evaluar.py`.

Helpers del núcleo: `spsK60(t, sr)` (caída a −60 dB en t s), `spsKtau(tau, sr)`.
Si una máquina necesita algo que tendría sentido compartir (un SVF, un
diferenciador, un polyBLEP), ponlo en tu archivo con prefijo de familia y
apúntalo en tus notas: lo subiré al núcleo al integrar.

## El arnés

```
node render.mjs --machine TRX-BD --p 64,64,0,0,0,0,0,0 --out x.wav
python3 evaluar.py TRX-BD [--detalle] [--png] [--solo p2|default]
python3 evaluar.py --fam TRX
```

`evaluar.py` renderiza el caso de fábrica y los barridos de cada mando (0, 32,
64, 96, 127) y los compara con el oráculo: ENV (envolvente), ESPa (espectro de
0–80 ms), ESPb (80–600 ms), en dB de error medio; NOTA = suma. `--png` deja una
imagen por caso en `out/png/` (envolventes, espectros y espectrogramas) que se
puede mirar. También imprime el factor de tiempo real del render: **cuida la
CPU** — una voz no debería bajar de ×200 tiempo real en node (dieciséis voces
sonando a la vez en el hilo de audio).

No toques `render.mjs`, `evaluar.py`, `nucleo.js` ni `fmd_sin.js` (los comparten
varios agentes); si necesitas otra herramienta, hazla con tu prefijo.

## Lo que se entrega

1. `maq_<familia>.js` con las máquinas.
2. `NOTAS_<familia>.md`: por máquina, qué hace cada uno de los 8 mandos (en
   castellano, para la guía de usuario: lo que se oye, no cómo está hecho), las
   leyes medidas (altura en Hz contra el mando, tiempos de caída…), qué se ha
   simplificado y la NOTA final de `evaluar.py` contra la inicial. Y lo que no
   se ha conseguido, dicho claro.

## Muestras UW de la ROM: `SPS_UW` y el mensaje `uw` (familia ROM)

Las máquinas ROM-01 … ROM-32 tocan las 32 muestras UW de fábrica que vienen dentro
de la imagen de 8 MiB que carga el usuario. No van en el código: las saca, en el
hilo principal, `/home/claude/e12/uw_extraer.js` (UMD, sin dependencias; para los
nombres usa el descompresor de `e12_extraer.js` si está cargado):

```js
const r = spsUwExtraer(u8);   // { muestras, nombres, avisos }
// r.muestras['ROM-01'] = { m: Float32Array en [−1, 1) (16 bits / 32768), sr, ls, le, bucle }
// r.nombres['ROM-01']  = 'BD01'   (leídos del programa del OS; si no, 'ROM-01' y un aviso)
port.postMessage({ t: 'uw', m: r.muestras });
```

En el worklet, `maq_rom.js` declara `const SPS_UW = new Map();` y el procesador lo
rellena al recibir el mensaje:

```js
case 'uw': for (const id in d.m) SPS_UW.set(id, d.m[id]); break;
```

- `sr` es la frecuencia de la muestra (44 100, 32 000, 22 050, 22 500 u 11 025);
  la máquina la convierte sola a la del contexto.
- `ls`/`le`: bucle, con `le` INCLUIDO (periodo `le + 1 − ls`, medido); `bucle`
  dice si lo tiene (en el OS 1.63, ROM-20, 22, 26 y 28).
- Las `m` se pueden pasar como transferibles (`postMessage(msg, [buffers])`); la
  máquina sólo las lee, al disparar se queda con la referencia.
- Sin la muestra en el mapa (sin ROM cargada) la máquina dispara y calla
  (`v.vivo = false`). Si llega un mapa nuevo con voces sonando, las que ya
  sonaban siguen con la muestra vieja hasta el próximo golpe.
- `SPS_DSP['GND--']` (la máquina vacía de la MD) también está en `maq_rom.js`:
  dispara y calla.
