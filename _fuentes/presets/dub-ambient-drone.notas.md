# Dub techno, ambient y drone · notas (17-nov-2026)

Pedido por Lord Labsubs: «más presets, especialmente de instrumentos. Presets para
dub techno, para ambient, para drone y también cadenas de efectos para procesar
baterías, sintes, guitarras, etc…».

## Instrumentos (23, en sus `<tipo>.json`)

Medidos con `herramientas/nivelar.mjs` (nuevo: ajusta `vol` a −20 LUFS en la prueba
de su categoría, la misma de `validar.mjs`, en dos o tres pasadas) y pasados por
`validar.mjs` sin avisos.

- **Modulor** (7): *Acorde de cinta dub* (CHORD menor 7ª por un SEM, LFO aleatorio
  al tono: la cinta), *Stab dub sus4*, *Acorde dub que se abre* (menor 9ª, LFO de
  cuatro compases al corte), *Bajo dub de seno*, *Pad aditivo de niebla* (dos voces
  aditivas con el barrido a la deriva), *Drone de racimo primo* (NPlethora, banco B,
  racimo primo), *Drone de quintas que baten*.
- **Raids** (5): *Stab dub de Chain Reaction*, *Sub dub* (HARM casi seno + SUB SQR
  muy bajo, mono), *Pad de enjambre en la niebla* (SWARM + HARM por Moog),
  *Drone de zumbido* (BUZZ por paso banda SEM), *Pad de tabla ambient* (WTBL a dos
  alturas).
- **FourMS** (3): *Pad de quintas ambient* (escala Quinta y octava),
  *Coro de Messiaen* (octatónica, Messiaen 2), *Drone justo* (Justa de seis).
- **Elemental** (4): *Cuerda frotada en la niebla*, *Campana en la niebla*,
  *Flauta lejana* (sólo soplo), *Drone de arco infinito*.
- **HarmOSC** (2): *Drone de armónicos impares*, *Pad de órgano lejano*.
- **Surgeon** (2): *Piano eléctrico de niebla*, *Campanas de hielo* (1:3,5).

Lo que se vigiló: los bajos en su octava (un primer *Bajo dub de seno* con la
octava a −1 caía a 32 Hz en la prueba de Do2: se quitó), que los drones no se
fueran al sub, y el pico por debajo de −1 dBFS.

Referencias de estilo: Basic Channel / Maurizio y Chain Reaction (acorde menor de
una tecla, filtro cerrado que se abre, eco de cinta largo y reverb oscura); Eno y el
ambient de pads lentos que derivan; La Monte Young y Éliane Radigue para los drones
de entonación justa y armónicos que giran despacio.

## Cadenas (RACK_FAB, en `_parches/presets_dub_ambient/`)

Escritas a mano. La receta puede partir de un **preset de fábrica por su nombre**
(`[tipo, cambios, 'Nombre del preset']`) y la rama de una Cadena de instrumentos
puede llevar **dispositivos MIDI** (`midi: [...]`). Las ramas de envío llevan un
Util a −24 dB al final y su macro lo sube hasta 0 dB (`hasta: 50` sobre un recorrido
de 48 dB), o menos donde dos envíos a tope pasaban de 0 dBFS.

- Efectos (12): Batería: bus con paralela · Batería: breaks de sampler ·
  Batería: sala de dub · Sinte: ancho y caliente · Lead: que corta ·
  Guitarra: crunch británico · Guitarra: ambient · Voz: lista para mezclar ·
  Bajo: distorsión en paralelo · Eco de dub techno · Lavado ambient ·
  Resonadores para drone.
- Instrumentos (5): Dub techno: acorde con eco · Dub techno: sub y acorde ·
  Ambient: pad en capas · Ambient: campanas en la niebla (con un Pitch +12 en la
  rama de Surgeon) · Drone en capas.

Medidas (`probar_presets_dub`): las de efectos dejan la sonoridad entre −1,7 y
+1,7 LU de la entrada; las de instrumentos, entre −23,4 y −19,2 LUFS; con todas las
macros a tope ninguna pasa de 0 dBFS.

**Nadie las ha oído todavía.**
