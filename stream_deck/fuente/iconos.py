# -*- coding: utf-8 -*-
"""Las teclas de DAWning para el Stream Deck: qué hace cada una, su atajo y su dibujo.
Los dibujos van en una rejilla de 24, como los botones de transporte de DAWning."""

# Colores de DAWning, tema oscuro (los mismos tokens del :root)
C = {
    'amber': '#E86A33', 'amber_hi': '#F08552',
    'red': '#D9432F', 'red_hi': '#F0644F',
    'cyan': '#47B4C9', 'cyan_hi': '#6FD0E3',
    'verde': '#2FBF6B',
    'midi': '#EFBE2E', 'inst': '#E86A33', 'drum': '#38BF80', 'mod': '#A96BD8', 'ana': '#5A9CED',
    'acid': '#B9C743',
}

# Glifos: SVG dentro de viewBox 0 0 24 24. "f" = relleno con el color; "s" = trazo.
G = {
    'play': '<path class="f" d="M5 5l9 7-9 7z"/><rect class="f" x="15.5" y="6" width="4" height="12" rx=".6"/>',
    # el botón de grabar de cualquier aparato: el punto dentro de su aro
    'rec': '<circle class="s" cx="12" cy="12" r="9"/><circle class="f" cx="12" cy="12" r="5.6"/>',
    # el botón de DAWning —la línea quebrada de un carril con sus puntos— arriba, y el
    # mismo aro de GRABAR abajo a la derecha, sin tocarse: se leen las dos cosas
    'rec_auto': '<path class="s" d="M2 12.5L6 8l3.5 2.5L14 4l4.5 2.5"/>'
                '<circle class="f" cx="6" cy="8" r="1.7"/><circle class="f" cx="9.5" cy="10.5" r="1.7"/><circle class="f" cx="14" cy="4" r="1.7"/>'
                '<circle class="s" cx="16.5" cy="17" r="4.9" style="stroke-width:1.9"/><circle class="f" cx="16.5" cy="17" r="2.9"/>',
    'inicio': '<rect class="f" x="5" y="5.5" width="2.4" height="13" rx=".5"/><path class="f" d="M19 5.5v13L9 12z"/>',
    'bucle': '<path class="f" d="M7 8h9v2.6l3.6-3.6L16 3.4V6H5v6h2zm10 8H8v-2.6L4.4 17 8 20.6V18h11v-6h-2z"/>',
    'marca_ant': '<path class="s" d="M14 4v16"/><path class="f" d="M14 4.5h6.5l-2 2.75 2 2.75H14z"/><path class="f" d="M10 12l-6.5-4.2v8.4z"/>',
    'marca_sig': '<path class="s" d="M10 4v16"/><path class="f" d="M10 4.5H3.5l2 2.75-2 2.75H10z"/><path class="f" d="M14 12l6.5-4.2v8.4z"/>',
    'deshacer': '<path class="f" d="M12.5 8H7.8l2.6-2.6L9 4 4 9l5 5 1.4-1.4L7.8 10h4.7c2.5 0 4.5 2 4.5 4.5S15 19 12.5 19H8v2h4.5c3.6 0 6.5-2.9 6.5-6.5S16.1 8 12.5 8z"/>',
    'rehacer': '<g transform="matrix(-1 0 0 1 24 0)"><path class="f" d="M12.5 8H7.8l2.6-2.6L9 4 4 9l5 5 1.4-1.4L7.8 10h4.7c2.5 0 4.5 2 4.5 4.5S15 19 12.5 19H8v2h4.5c3.6 0 6.5-2.9 6.5-6.5S16.1 8 12.5 8z"/></g>',
    'duplicar': '<rect class="s" x="3.5" y="7.5" width="11" height="7" rx="1.2"/><rect class="f" x="9.5" y="11.5" width="11" height="7" rx="1.2"/>',
    'partir': '<rect class="f" x="2.5" y="8" width="7.8" height="8" rx="1.2"/><rect class="f" x="13.7" y="8" width="7.8" height="8" rx="1.2"/><path class="s" d="M12 3v18"/>',
    'guardar': '<path class="f" d="M5 3.5h11.5L20.5 7.5v13h-15.5zM8 5.5v4.5h8V5.5zm4 7.5a3 3 0 100 6 3 3 0 000-6z" fill-rule="evenodd"/>',
    'exportar': '<path class="s" d="M4 14v5.5h16V14"/><path class="f" d="M12 3.5l5 5h-3.4V15h-3.2V8.5H7z"/>',
    'vista': '<rect class="f" x="3" y="5" width="11" height="3" rx=".6"/><rect class="f" x="3" y="10.5" width="8" height="3" rx=".6"/><rect class="f" x="3" y="16" width="11" height="3" rx=".6"/><path class="s" d="M17.5 4.5v15M21 4.5v15"/><rect class="f" x="15.8" y="13" width="3.4" height="2.4" rx=".5"/><rect class="f" x="19.3" y="7" width="3.4" height="2.4" rx=".5"/>',
    'zoom': '<circle class="s" cx="10.5" cy="10.5" r="5.5"/><path class="s" d="M14.5 14.5l5.5 5.5"/><path class="s2" d="M8 10.5h5M10.5 8v5"/>',
    'carpeta': '',   # el disco eclipsado, aparte
    'audio': '<path class="s" d="M3 12h1.5M6 9v6M9 6v12M12 8.5v7M15 4v16M18 9.5v5M21 12h-1"/>',
    'midi': '<rect class="s" x="3" y="5" width="18" height="14" rx="1.5"/><path class="s" d="M8 5v14M12 5v14M16 5v14"/><rect class="f" x="6.4" y="5" width="3.2" height="8" rx=".4"/><rect class="f" x="14.4" y="5" width="3.2" height="8" rx=".4"/>',
    'drumaux': '<rect class="f" x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect class="s" x="13" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect class="s" x="3.5" y="13" width="7.5" height="7.5" rx="1.5"/><rect class="f" x="13" y="13" width="7.5" height="7.5" rx="1.5"/>',
    'grupo': '<rect class="f" x="7" y="4" width="13" height="3.2" rx=".6"/><rect class="f" x="7" y="10.4" width="13" height="3.2" rx=".6"/><rect class="f" x="7" y="16.8" width="13" height="3.2" rx=".6"/><path class="s" d="M5 4.5H3.5v15H5"/>',
    'retorno': '<path class="s" d="M19 5v6.5a3 3 0 01-3 3H6"/><path class="f" d="M4 14.5l5-4.2v8.4z"/>',
    'puntero': '<path class="f" d="M6 3l12.5 10.2-5.6.6 3.3 6.6-2.6 1.3-3.3-6.6L6 19z"/>',
    'area': '<rect class="d" x="3.5" y="5.5" width="17" height="13" rx="1"/><rect class="f" x="7" y="9" width="10" height="6" rx=".8" opacity=".55"/>',
    'cuchilla': '<path class="f" d="M14.5 2.5l6.5 6.5-11 11-3.5-3.5L13 9.9 11.1 8z"/><path class="s" d="M4 20l3-3"/>',
    'goma': '<path class="f" d="M14 3.5l6.5 6.5-8.5 8.5H7.5L3.5 14.5z"/><path class="s" d="M9 20.5h11.5"/>',
    'silenciar': '<path class="f" d="M3.5 9h4l5-4.5v15l-5-4.5h-4z"/><path class="s" d="M15.5 9l5 6M20.5 9l-5 6"/>',
    'automatizacion': '<path class="s" d="M3 17.5l5-6 4 3 5-8 4 4"/><circle class="f" cx="8" cy="11.5" r="1.9"/><circle class="f" cx="12" cy="14.5" r="1.9"/><circle class="f" cx="17" cy="6.5" r="1.9"/>',
    'detalle': '<rect class="s" x="3" y="4" width="18" height="16" rx="1.5"/><rect class="f" x="3" y="13.5" width="18" height="6.5" rx="1"/>',
    'navegador': '<rect class="s" x="3" y="4" width="18" height="16" rx="1.5"/><rect class="f" x="3" y="4" width="6.5" height="16" rx="1"/>',
    'guia': '<path class="f" d="M4 5.5c2.8-.9 5.4-.6 7.2.8v13.2c-1.8-1.3-4.4-1.6-7.2-.8zM20 5.5c-2.8-.9-5.4-.6-7.2.8v13.2c1.8-1.3 4.4-1.6 7.2-.8z"/>',
    # una tecla de borrar: el pentágono de ⌫ con la cruz recortada en el color del fondo
    'borrar': '<path class="f" d="M8.2 5h11.3A1.5 1.5 0 0121 6.5v11a1.5 1.5 0 01-1.5 1.5H8.2L2.5 12z"/><path d="M11.3 9.2l5.6 5.6M16.9 9.2l-5.6 5.6" fill="none" stroke="#16191C" stroke-width="2.3" stroke-linecap="round"/>',
    # los escalones del carril de transposición, con el más y el menos de lo que suben y bajan
    'transposicion': '<path class="s" d="M2.5 19.5h5v-5h5v-5h5v-5h4"/><path class="s2" d="M5.5 3.5v5M3 6h5M15.5 18.5h5.5"/>',
    'atras': '<path class="f" d="M10 5L3 12l7 7v-4.5h5a4 4 0 000-8h-1v3h1a1 1 0 010 2h-5V5z" transform="translate(1 0)"/>',
}

# Códigos de tecla: [macOS kVK, Qt::Key, Windows VK]
K = {
    'Space': (49, 0x20, 32), 'F9': (101, 0x01000038, 120), 'Home': (115, 0x01000010, 36),
    'Left': (123, 0x01000012, 37), 'Right': (124, 0x01000014, 39), 'Tab': (48, 0x01000001, 9),
    'F1': (122, 0x01000030, 112), 'F3': (99, 0x01000032, 114), 'F4': (118, 0x01000033, 115),
    'A': (0, 65, 65), 'B': (11, 66, 66), 'D': (2, 68, 68), 'E': (14, 69, 69), 'F': (3, 70, 70),
    'G': (5, 71, 71), 'L': (37, 76, 76), 'M': (46, 77, 77), 'R': (15, 82, 82), 'S': (1, 83, 83),
    'V': (9, 86, 86), 'Z': (6, 90, 90), 'T': (17, 84, 84),
    'Backspace': (51, 0x01000003, 8),
}

# (clave de archivo, rótulo en la tecla, glifo, color, tecla, modificadores, pista del atajo, nombre largo)
PAGINA_1 = [
    ('play-stop', 'PLAY / STOP', 'play', 'amber', 'Space', '', 'ESPACIO', 'Reproducir / parar'),
    ('grabar', 'GRABAR', 'rec', 'red', 'F9', '', 'F9', 'Grabar'),
    ('inicio', 'INICIO', 'inicio', 'amber', 'Home', '', 'INICIO', 'Ir al principio'),
    ('bucle-seleccion', 'BUCLE SEL.', 'bucle', 'amber', 'L', 'o', '⌥L', 'Bucle = selección'),
    ('marcador-anterior', 'MARCA ANT.', 'marca_ant', 'amber', 'Left', 'o', '⌥←', 'Marcador anterior'),
    ('marcador-siguiente', 'MARCA SIG.', 'marca_sig', 'amber', 'Right', 'o', '⌥→', 'Marcador siguiente'),
    ('deshacer', 'DESHACER', 'deshacer', 'cyan', 'Z', 'c', '⌘Z', 'Deshacer'),
    ('rehacer', 'REHACER', 'rehacer', 'cyan', 'Z', 'cs', '⇧⌘Z', 'Rehacer'),
    ('duplicar', 'DUPLICAR', 'duplicar', 'cyan', 'D', 'c', '⌘D', 'Duplicar'),
    ('partir', 'PARTIR', 'partir', 'cyan', 'E', 'c', '⌘E', 'Partir en el cabezal'),
    ('guardar', 'GUARDAR', 'guardar', 'verde', 'S', 'c', '⌘S', 'Guardar'),
    ('exportar', 'EXPORTAR', 'exportar', 'verde', 'E', 'o', '⌥E', 'Exportar'),
    ('arreglo-mezclador', 'ARR. / MIX', 'vista', 'ana', 'Tab', '', 'TAB', 'Cambiar de vista'),
    ('ajustar-zoom', 'AJUSTAR', 'zoom', 'ana', 'F', '', 'F', 'Ajustar el zoom'),
]
PAGINA_2 = [
    ('nueva-audio', 'AUDIO', 'audio', 'inst', 'A', 'o', '⌥A', 'Nueva pista de audio'),
    ('nueva-midi', 'MIDI', 'midi', 'cyan', 'M', 'o', '⌥M', 'Nueva pista MIDI'),
    ('nueva-drum-aux', 'DRUM AUX', 'drumaux', 'drum', 'D', 'o', '⌥D', 'Nueva pista Drum Aux'),
    ('nuevo-grupo', 'GRUPO', 'grupo', 'mod', 'G', 'o', '⌥G', 'Nuevo grupo'),
    ('nuevo-retorno', 'RETORNO', 'retorno', 'ana', 'R', 'o', '⌥R', 'Nuevo retorno'),
    ('puntero', 'PUNTERO', 'puntero', 'acid', 'V', '', 'V', 'Herramienta Puntero'),
    ('seleccion-area', 'ÁREA', 'area', 'acid', 'S', '', 'S', 'Selección por área'),
    ('cuchilla', 'CUCHILLA', 'cuchilla', 'acid', 'B', '', 'B', 'Cuchilla'),
    ('goma', 'GOMA', 'goma', 'acid', 'E', '', 'E', 'Goma'),
    ('silenciar', 'SILENCIAR', 'silenciar', 'acid', 'M', '', 'M', 'Herramienta Silenciar'),
    ('automatizacion', 'AUTOMAT.', 'automatizacion', 'midi', 'A', '', 'A', 'Ver u ocultar la automatización'),
    ('panel-detalle', 'DETALLE', 'detalle', 'ana', 'F4', '', 'F4', 'Plegar o desplegar el detalle'),
    ('navegador', 'NAVEGADOR', 'navegador', 'ana', 'F3', '', 'F3', 'Plegar o desplegar el navegador'),
    ('guia', 'GUÍA', 'guia', 'midi', 'F1', '', 'F1', 'Abrir la guía'),
]

# Teclas sueltas: van al pack de iconos pero no al perfil, que tiene las dos páginas llenas.
EXTRAS = [
    ('borrar', 'BORRAR', 'borrar', 'red', 'Backspace', '', '⌫', 'Borrar (clips, notas, rango o la pista elegida)'),
    ('nueva-transposicion', 'TRANSP.', 'transposicion', 'verde', 'T', 'o', '⌥T', 'Nueva pista de transposición'),
    ('grabar-automatizacion', 'GRAB. AUTOM.', 'rec_auto', 'red', 'F9', 's', '⇧F9', 'Grabar automatización'),
]
