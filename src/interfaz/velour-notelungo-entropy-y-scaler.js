/* ============================================================================
   VELOUR, NOTELUNGO, ENTROPY Y SCALER · los rótulos en inglés y en catalán
   y los dos grupos del navegador. Sólo lo que falta: `nuevo` no pisa una clave
   que otro dispositivo ya tenga —«Empuje», «Rango» y «Semilla» llevan su
   traducción de antes—. La nota de cada ficha (su `resumen`) va en catalán por
   su texto en castellano; el inglés es su `resumenEn`. Los nombres de los
   dispositivos no se traducen.
   ========================================================================== */
(() => {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });
  nuevo(EN, {
    'Fija': 'Fixed', 'Empuje': 'Drive', 'Dinámica': 'Dynamics', 'Mínima': 'Min', 'Máxima': 'Max', 'Azar': 'Chance',
    'Semilla': 'Seed', 'Longitud': 'Length', 'Gate': 'Gate', 'Añadir': 'Add', 'Probabilidad': 'Probability',
    'Rango': 'Range', 'Sentido': 'Direction', 'Escala': 'Scale', 'Omitir': 'Skip', 'Tónica': 'Root',
    'Redondeo': 'Rounding', 'Grados': 'Degrees', 'Origen': 'Source', 'Fuera de escala': 'Out of scale',
    'CURVA': 'CURVE', 'RANGO': 'RANGE', 'AZAR': 'CHANCE', 'LONGITUD': 'LENGTH', 'ALTURA': 'PITCH', 'SORTEO': 'DRAW',
    'ESCALA': 'SCALE', 'AJUSTE': 'ADJUST',
    'SUBE': 'UP', 'BAJA': 'DOWN', 'AMBOS': 'BOTH', 'LIBRE': 'FREE', 'ESCALA DEL PROYECTO': 'PROJECT SCALE',
    'PROPIA': 'OWN', 'DEL PROYECTO': 'PROJECT', 'CERCANA': 'NEAREST', 'ABAJO': 'DOWN', 'ARRIBA': 'UP',
    'AJUSTAR': 'SNAP', 'ELIMINAR': 'REMOVE', 'ORIGINAL': 'ORIGINAL',
    'Utilidades': 'Utilities', 'Secuenciadores': 'Sequencers'
  });
  nuevo(CATALA, {
    'Fija': 'Fixa', 'Empuje': 'Empenta', 'Dinámica': 'Dinàmica', 'Mínima': 'Mínima', 'Máxima': 'Màxima', 'Azar': 'Atzar',
    'Semilla': 'Llavor', 'Longitud': 'Llargada', 'Gate': 'Gate', 'Añadir': 'Afegir', 'Probabilidad': 'Probabilitat',
    'Rango': 'Rang', 'Sentido': 'Sentit', 'Escala': 'Escala', 'Omitir': 'Ometre', 'Tónica': 'Tònica',
    'Redondeo': 'Arrodoniment', 'Grados': 'Graus', 'Origen': 'Origen', 'Fuera de escala': "Fora d'escala",
    'CURVA': 'CORBA', 'RANGO': 'RANG', 'AZAR': 'ATZAR', 'LONGITUD': 'LLARGADA', 'ALTURA': 'ALÇADA', 'SORTEO': 'SORTEIG',
    'ESCALA': 'ESCALA', 'AJUSTE': 'AJUST',
    'SUBE': 'PUJA', 'BAJA': 'BAIXA', 'AMBOS': 'TOTS DOS', 'LIBRE': 'LLIURE', 'ESCALA DEL PROYECTO': 'ESCALA DEL PROJECTE',
    'PROPIA': 'PRÒPIA', 'DEL PROYECTO': 'DEL PROJECTE', 'CERCANA': 'PROPERA', 'ABAJO': 'AVALL', 'ARRIBA': 'AMUNT',
    'AJUSTAR': 'AJUSTA', 'ELIMINAR': 'ELIMINA', 'ORIGINAL': 'ORIGINAL',
    'Utilidades': 'Utilitats', 'Secuenciadores': 'Seqüenciadors',
    'Controla la velocidad de las notas': 'Controla la velocitat de les notes',
    'Cambia la duración de las notas': 'Canvia la durada de les notes',
    'Cambia o descarta notas al azar': "Canvia o descarta notes a l'atzar",
    'Encaja las notas en una escala': 'Encaixa les notes en una escala'
  });
})();

/* ============================================================================
   NOTECHO · los rótulos en inglés y en catalán. Sólo lo que falta: `nuevo` no
   pisa una clave que otro dispositivo ya tenga («Tiempo», «Grados», «ALTURA»
   y «ORIGINAL» llevan su traducción de antes). La nota de la ficha va en
   catalán por su texto en castellano; el inglés es su `resumenEn`. El nombre
   del dispositivo no se traduce y lleva entrada idéntica, como Align o
   ExtInsert, para que `probar_idioma` no lo cuente como un hueco.
   ========================================================================== */
(() => {
  const nuevo = (D, o) => Object.keys(o).forEach(k => { if (!(k in D)) D[k] = o[k]; });
  nuevo(EN, {
    'Notecho': 'Notecho', 'Tiempo': 'Time', 'Ecos': 'Echoes', 'Realimentación': 'Feedback', 'Grados': 'Degrees', 'Original': 'Original',
    'TIEMPO': 'TIME', 'ALTURA': 'PITCH', 'ORIGINAL': 'ORIGINAL', 'SUENA': 'ON', 'CALLA': 'OFF'
  });
  nuevo(CATALA, {
    'Notecho': 'Notecho', 'Tiempo': 'Temps', 'Ecos': 'Ecos', 'Realimentación': 'Realimentació', 'Grados': 'Graus', 'Original': 'Original',
    'TIEMPO': 'TEMPS', 'ALTURA': 'ALÇADA', 'ORIGINAL': 'ORIGINAL', 'SUENA': 'SONA', 'CALLA': 'CALLA',
    'Repite cada nota en ecos a tempo': 'Repeteix cada nota en ecos a tempo'
  });
})();
/* La nota de cada dispositivo en el navegador (su `resumen`), por su texto en castellano: resumenDev() la pasa por T(). */
Object.assign(CATALA, {
  "Tira de canal de consola": "Tira de canal de consola",
  "Osciloscopio": "Oscil·loscopi",
  "Distorsiones y efectos inspirados en MI Warps": "Distorsions i efectes inspirats en MI Warps",
  "Ecualizador de cuatro bandas": "Equalitzador de quatre bandes",
  "Filtro de cinco modelos, con seguidor de envolvente": "Filtre de cinc models, amb seguidor d'envolupant",
  "Filtro de DJ de un solo mando": "Filtre de DJ d'un sol control",
  "Rotador de fase: pasa-todo en cascada": "Rotador de fase: passa-tot en cascada",
  "Banco de filtros fijos al modo del Moog 914": "Banc de filtres fixos a la manera del Moog 914",
  "Paramétrica de ocho bandas de fase lineal, con M/S": "Paramètrica de vuit bandes de fase lineal, amb M/S",
  "Compresor de tres modelos, con cadena lateral": "Compressor de tres models, amb cadena lateral",
  "Limitador de pared con anticipación": "Limitador de paret amb anticipació",
  "Maximizador con pico real y Aprender": "Maximitzador amb pic real i Aprendre",
  "Saturador de cuatro curvas": "Saturador de quatre corbes",
  "Delay con filtro y ping-pong": "Delay amb filtre i ping-pong",
  "Reverb de convolución": "Reverb de convolució",
  "Coro de dos voces": "Cor de dues veus",
  "Ganancia, anchura estéreo, fase y rumble": "Guany, amplada estèreo, fase i rumble",
  "Afinador: aguja, estrobo o curva": "Afinador: agulla, estrobo o corba",
  "Mueve una pista en el tiempo y la alinea con otra": "Mou una pista en el temps i l'alinea amb una altra",
  "Mete un aparato externo en la cadena, por la interfaz": "Posa un aparell extern a la cadena, per la interfície",
  "Espectro en tiempo real por bandas": "Espectre en temps real per bandes",
  "Inspirado en el Gristleizer de Throbbing Gristle": "Inspirat en el Gristleizer de Throbbing Gristle",
  "Vectorscopio y correlómetro": "Vectorscopi i correlòmetre",
  "Sonoridad en LUFS y pico real": "Sonoritat en LUFS i pic real",
  "Paneo automático": "Panoràmica automàtica",
  "Phaser inspirado en el Moog MF-103": "Phaser inspirat en el Moog MF-103",
  "Flanger inspirado en el Electric Mistress": "Flanger inspirat en l'Electric Mistress",
  "Reverb algorítmica": "Reverb algorítmica",
  "Las reverbs de MI Clouds y Beads": "Les reverbs de MI Clouds i Beads",
  "Reductor de bits con el color del S950": "Reductor de bits amb el color de l'S950",
  "Moldeador de onda inspirado en el Korg 01/W": "Modelador d'ona inspirat en el Korg 01/W",
  "Eco de cinta inspirado en el Roland RE-201": "Eco de cinta inspirat en el Roland RE-201",
  "Delay BBD inspirado en el Moog MF-104Z": "Delay BBD inspirat en el Moog MF-104Z",
  "Desplazador de frecuencia inspirado en el Bode/Moog 1630": "Desplaçador de freqüència inspirat en el Bode/Moog 1630",
  "Corrector de afinación para voz": "Corrector d'afinació per a veu",
  "Armonizador de voz": "Harmonitzador de veu",
  "Desplazador de tono": "Desplaçador de to",
  "Máquina de cinta, a partir de CHOW Tape": "Màquina de cinta, a partir de CHOW Tape",
  "Preamplificador de micrófono": "Preamplificador de micròfon",
  "Cuatro bandas con Saturn, RetrAmp, Uranus o MyCrush": "Quatre bandes amb Saturn, RetrAmp, Uranus o MyCrush",
  "Ampli de guitarra con bafle por convolución": "Ampli de guitarra amb bafle per convolució",
  "Banco de resonadores afinados": "Banc de ressonadors afinats",
  "EQ dinámica y compresor multibanda": "EQ dinàmica i compressor multibanda",
  "Repetidor de compás": "Repetidor de compàs",
  "Búfer roto: tartamudeos, reversos y cortes": "Búfer trencat: quequeig, revers i talls",
  "LFO de ocho formas": "LFO de vuit formes",
  "Los moduladores de MI Peaks": "Els moduladors de MI Peaks",
  "Secuenciador de modulación en rejilla de 4×4": "Seqüenciador de modulació en quadrícula de 4×4",
  "Secuenciador de modulación que se dibuja": "Seqüenciador de modulació que es dibuixa",
  "Un mando grande que mueve dieciséis": "Un control gran que en mou setze",
  "Sortea los mandos de otro dispositivo": "Sorteja els controls d'un altre dispositiu",
  "Loops de audio a partir de un texto": "Loops d'àudio a partir d'un text",
  "Trocea un clip de audio por sus golpes": "Trosseja un clip d'àudio pels seus cops",
  "Señales de prueba: ruidos, ondas, barridos…": "Senyals de prova: sorolls, ones, rastrejos…",
  "Clips MIDI al estilo de otros": "Clips MIDI a l'estil d'altres",
  "Acordes y bajo para una melodía": "Acords i baix per a una melodia",
  "De audio a MIDI": "D'àudio a MIDI",
  "Cambia los golpes de una batería por muestras": "Canvia els cops d'una bateria per mostres",
  "Golpes y kits a partir de un texto": "Cops i kits a partir d'un text",
  "La cadena de efectos del CHOMPI": "La cadena d'efectes del CHOMPI",
  "El looper del CHOMPI": "El looper del CHOMPI",
  "Dos macro-osciladores inspirados en MI Braids": "Dos macro-oscil·ladors inspirats en MI Braids",
  "Batería por pads: muestras o sonidos de otras cajas": "Bateria per pads: mostres o sons d'altres caixes",
  "Síntesis FM de cuatro operadores": "Síntesi FM de quatre operadors",
  "Sustractivo clásico, para bajos y melodías": "Substractiu clàssic, per a baixos i melodies",
  "Batería sintetizada: Basic, 808 y 909": "Bateria sintetitzada: Basic, 808 i 909",
  "Sampler del firmware TAPE del CHOMPI": "Sampler del firmware TAPE del CHOMPI",
  "Sampler de librerías: Kontakt, SFZ, SoundFont…": "Sampler de llibreries: Kontakt, SFZ, SoundFont…",
  "Sampler de una muestra, en trozos o granular": "Sampler d'una mostra, en trossos o granular",
  "Aditivo inspirado en el Harmonic Oscillator de Verbos": "Additiu inspirat en l'Harmonic Oscillator de Verbos",
  "Aditivo que se dibuja, inspirado en el Technos Acxel": "Additiu que es dibuixa, inspirat en el Technos Acxel",
  "Subarmónicos inspirados en el Mixtur-Trautonium": "Subharmònics inspirats en el Mixtur-Trautonium",
  "Fotoeléctrico, inspirado en el ANS de Murzin": "Fotoelèctric, inspirat en l'ANS de Murzin",
  "Basado en el Ensemble Oscillator de 4ms": "Basat en l'Ensemble Oscillator de 4ms",
  "Modular de ranuras": "Modular de ranures",
  "Batería FM inspirada en el Model:Cycles": "Bateria FM inspirada en el Model:Cycles",
  "Tensiones de control para Eurorack": "Tensions de control per a Eurorack",
  "Percusión modelada de MI Peaks y BasicBeat": "Percussió modelada de MI Peaks i BasicBeat",
  "Las máquinas de la Elektron Machinedrum": "Les màquines de l'Elektron Machinedrum",
  "El motor de sonido del LXR-02 de Erica Synths": "El motor de so del LXR-02 d'Erica Synths",
  "Transpone las notas": "Transposa les notes",
  "Arpegiador": "Arpegiador",
  "Convierte cada nota en un acorde": "Converteix cada nota en un acord",
  "Enseña los mensajes MIDI que pasan": "Ensenya els missatges MIDI que passen",
  "Secuenciador generativo inspirado en la Turing Machine": "Seqüenciador generatiu inspirat en la Turing Machine",
  "Secuenciador de pasos de ocho líneas": "Seqüenciador de passos de vuit línies",
  "Ritmos que salen de proporciones": "Ritmes que surten de proporcions",
  "Melodías que salen de proporciones": "Melodies que surten de proporcions",
  "Secuenciador de pasos inspirado en el Korg SQ-1": "Seqüenciador de passos inspirat en el Korg SQ-1"
});

/* Presets de fàbrica en català: categories, noms i descripcions.
   Cap clau no s'ha de tocar: són el text castellà. Els noms que no hi són es queden com estan (noms propis, models). */
const PRESET_CAT_CA = {"Bajos": "Baixos", "Leads": "Leads", "Pads": "Pads", "Teclas": "Tecles", "Órganos": "Orgues", "Metales": "Metalls", "Cuerdas": "Cordes", "Plucks": "Plucks", "Stabs": "Stabs", "Campanas": "Campanes", "Percusión": "Percussió", "Texturas": "Textures", "Drones": "Drons", "Experimentales": "Experimentals", "Techno": "Techno", "House": "House", "Electro": "Electro", "Hip hop": "Hip hop", "Industrial": "Industrial", "Clásicas": "Clàssiques", "Acústicas": "Acústiques", "Lo-fi": "Lo-fi", "Voces": "Veus", "Guitarras": "Guitarres", "Sintes": "Sintes", "Baterías": "Bateries", "Bus": "Bus", "Máster": "Màster", "Espacio": "Espai", "Ecos": "Ecos", "Modulación": "Modulació", "Distorsión": "Distorsió", "Ritmo": "Ritme", "Creativos": "Creatius", "Utilidad": "Utilitat", "Acordes": "Acords", "Arpegios": "Arpegis", "Disco": "Disco", "Acid": "Acid", "Trance": "Trance", "Ambient": "Ambient", "Funk": "Funk", "Breaks": "Breaks", "Dub": "Dub", "Minimal": "Minimal", "Lentos": "Lents", "Rítmicos": "Rítmics", "Aleatorios": "Aleatoris", "Envolventes": "Envolupants", "Secuencias": "Seqüències", "Kits de fábrica": "Kits de fàbrica"};
