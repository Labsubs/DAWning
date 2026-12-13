# Presets de Velour, NoteLungo, Entropy y Scaler · notas

8-nov-2026. No salen de ninguna fuente externa: son ajustes idiomáticos de cada utilidad, pensados para que
el nombre diga lo que hace y la descripción diga cómo suena. Se escriben en `_parches/midi_utilidades/presets_datos.py`
—con su catalán— y `rehacer_banco.py` vuelca los `.json` de aquí y rehace el banco del HTML.

- **Velour** (7): Todo a cien, Teclado parejo, Pegada máxima, Dinámica abierta, Humanizar, Notas fantasma, Acentos al azar.
- **NoteLungo** (7): Picado, Picado a semicorcheas, Ligado suave, Pad solapado, Stab a corcheas, Pizzicato, Redondas.
- **Entropy** (7): Hasta una octava, Pizca de azar, Melodía a la deriva, Notas que caen, Ascenso nervioso, Huecos, Caos controlado.
- **Scaler** (10): Menor natural, Dórico, Frigio dominante, Pentatónica menor, Blues, Escala del proyecto, Sólo las de la escala,
  Una tercera arriba, Una quinta arriba, Hacia arriba.

Lo que se midió (`_pruebas/probar_midi_utilidades.mjs`, sin navegador): cada preset está dentro del recorrido de su mando
(lo comprueba `rehacer_banco.py` al volcarlo) y los cuatro dispositivos son neutros con los valores de fábrica. Los nombres de
Scaler no llevan tónica porque la de fábrica es C y la tónica la pone el usuario (o la barra superior con ORIGEN en DEL PROYECTO).
