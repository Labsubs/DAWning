# Dead Man's Catch → WebAssembly

Envoltorio C mínimo para usar los procesadores de Peaks / Dead Man's Catch desde
el AudioWorklet de BouncingGrooves.

## Fuentes

- Dead Man's Catch: https://github.com/timchurches/Mutated-Mutables (carpeta `peaks`, Tim Churches)
- stmlib en el commit del submódulo de Mutated-Mutables: https://github.com/pichenettes/stmlib (fcef586)
- Peaks original: https://github.com/pichenettes/eurorack (Émilie Gillet, Mutable Instruments)

Licencia MIT en todos los casos.

## Compilar

```sh
git clone --depth 1 https://github.com/timchurches/Mutated-Mutables
git clone https://github.com/pichenettes/stmlib.git stmlib-full && (cd stmlib-full && git checkout fcef586)
ln -s Mutated-Mutables/peaks peaks
ln -s stmlib-full stmlib
sh build.sh          # clang 18 + wasm-ld, sin Emscripten
```

`shim/` sustituye las pocas cabeceras de la biblioteca estándar que usa el
firmware (`<algorithm>`, `<cstring>`…): se compila en modo freestanding.

## API exportada

| función | qué hace |
|---|---|
| `dmc_init(i, canal)` | inicializa el procesador `i` como canal 0 o 1 de Peaks |
| `dmc_function(i, fn)` | `ProcessorFunction` de `peaks/processors.h` |
| `dmc_mode(i, 0)` | modo de control completo (4 mandos) |
| `dmc_param(i, k, v)` | mando `k` (0–3), valor 0–65535 |
| `dmc_gates(i)` / `dmc_outs(i)` | punteros a los buffers de puertas (uint8) y salida (int16) |
| `dmc_process(i, n)` | procesa `n` muestras en bloques de 4, como el módulo |

32 procesadores: cuatro por slot (la fuente y tres moduladores). 48 kHz.

## Dos retoques sobre el firmware

### 1 · `high_hat.h` y `high_hat.cc` (copias parcheadas aquí al lado)

El Peaks original de Émilie Gillet corre el pasa-banda del charles **dos veces
por muestra**; Dead Man's Catch dejó la segunda llamada comentada —y el
comentario «Run the SVF at the double of the original sample rate» huérfano
encima—, así que su charles trabaja a la mitad de frecuencia efectiva: una
octava por debajo del módulo. El `noise_.set_frequency(105 << 7); // 8kHz` del
`Init()` sólo cuadra con dos pasadas (nota 105 = 3520 Hz a una pasada, ~7 kHz a
dos). Se ha restaurado la segunda llamada, y se **promedian** en vez de sumarse,
porque el original tiene detrás una etapa de salida —la coloración de paso alto a
13 kHz y un `<< 1`— que Dead Man's Catch también dejó comentada; sumándolas sin
esa etapa el charles saldría 6 dB más alto.

Además, `set_frequency` mapeaba el mando entero en 1024 de las 32768 unidades que
admite `lut_svf_cutoff`: el recorrido completo movía el filtro **ocho semitonos**
(nota 101 a 109). Ahora recorre de la nota 89 a la 115 —26 semitonos, poco más de
dos octavas, de 2794 Hz a 12 kHz—, y 115 es donde la tabla se satura. El extremo
grave queda donde estaba; lo que se gana es por arriba.

Los valores de fábrica de los dos charles se recolocaron (40000 → 14200 y
38000 → 14100) para que suenen donde sonaban: centroide medido 3,0 y 4,2 kHz,
el mismo que antes del cambio.

### 2 · `bytebeats.cc` (copia parcheada aquí al lado)
Varias de las ocho ecuaciones dividen por valores derivados de los mandos P0/P1
que pueden valer cero:

| ecuación | expresión |
|---|---|
| 3 | `t_ % p1`, con `p1 = p1_ >> 9` (cero si P1 < 512) |
| 4 | `% p0`, con `p0 = p0_ >> 12` (cero si P0 < 4096) |
| 5 | `t_ / ((500*p1) % 5)` — cero **siempre**, porque 500 es múltiplo de 5 |
| 7 | `t_ % p1_` y luego `t_ % p1`, cero cada vez que `t_` cae en un múltiplo de P1 |

En el Cortex-M4 de Peaks eso no molesta: con `DIV_0_TRP` desactivado —el valor
por omisión— `UDIV`/`SDIV` por cero devuelven cero y la música sigue. En
WebAssembly es una trampa: aborta la llamada, el navegador da por muerto el
AudioWorkletProcessor y la aplicación se queda muda hasta recargar la página.

El parche encamina esas divisiones por `bb_div`/`bb_mod`, que devuelven cero con
divisor cero igual que el hardware, y los desplazamientos de cuenta libre de las
ecuaciones 5 y 6 por `bb_shr`/`bb_shl`, que devuelven cero a partir de 32 como el
ARM en vez de envolver módulo 32 como wasm. El sonido es el del módulo.

Un fuzz de 23 400 casos sobre los 26 procesadores (`tfuzz.mjs`) pasa de 331
trampas —todas en Bytebeats— a ninguna.
