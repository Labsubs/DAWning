/* ============================================================================
   PADSONIQ · los sonidos de fábrica
   109, hechos para Padsoniq, cada uno con su categoría y el nivel que lo deja
   a −20 LUFS en la frase de prueba de su categoría con el pico por debajo de
   −1 dBFS (`_fuentes/padsoniq/nivelar.mjs`). Cada uno sólo dice lo que
   cambia del sonido de partida (padsDefecto): lo demás, fuera.
   [nombre, nombre en inglés, categoría, parámetros]
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { padsFabRegistrar, plHay, plNormal, plUnicos, plEscanear, plRecibir, plNuevoDev, plRanuras });
Object.defineProperties(globalThis, { PADS_FAB: { get: () => PADS_FAB, enumerable: true, configurable: true }, PADS_FAB_CA: { get: () => PADS_FAB_CA, enumerable: true, configurable: true }, PL: { get: () => PL, enumerable: true, configurable: true }, PL_VIVO: { get: () => PL_VIVO, enumerable: true, configurable: true }, PL_FORMATOS: { get: () => PL_FORMATOS, enumerable: true, configurable: true }, PL_RANURAS: { get: () => PL_RANURAS, enumerable: true, configurable: true }, plRanIds: { get: () => plRanIds, enumerable: true, configurable: true }, plRanIndice: { get: () => plRanIndice, enumerable: true, configurable: true } });
const PADS_FAB = [
  ["Pad de cristal","Glass pad","Pads",{"bw":560,"arm":24,"bri":0.2,"aa":1.2,"ad":2,"as":0.9,"ar":2.5,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":-0.3}],
  ["Nube cálida","Warm cloud","Pads",{"bw":620,"bri":-0.4,"ft":1,"fc":2200,"fq":0.15,"fk":0.6,"aa":1.5,"ad":2,"as":1,"ar":3,"gan":-0.1}],
  ["Amanecer","Sunrise","Pads",{"bw":600,"ft":1,"fc":600,"fq":0.2,"fe":0.45,"fa":4,"fd":6,"fs":0.7,"fr":3,"aa":2.5,"ad":3,"as":1,"ar":3.5,"gan":4}],
  ["Terciopelo","Velvet","Pads",{"bw":580,"fo":3,"arm":48,"bri":0.3,"aa":0.9,"ad":2,"as":0.95,"ar":2.5,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-1.1}],
  ["Pad hueco","Hollow pad","Pads",{"bw":590,"par":0,"bri":0.1,"aa":0.8,"ad":2,"as":0.9,"ar":2.2,"gan":-1.6}],
  ["Seda","Silk","Pads",{"bw":540,"fo":3,"arm":32,"aa":1.4,"ad":2,"as":1,"ar":3,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":0.8}],
  ["Pad ancho","Wide pad","Pads",{"bw":680,"bws":0,"bri":0.1,"aa":1,"ad":2,"as":1,"ar":3,"gan":-2.2}],
  ["Pad de los ochenta","Eighties pad","Pads",{"bw":520,"fo":4,"pw":0.3,"ft":1,"fc":3500,"fq":0.25,"fe":0.2,"aa":0.6,"ad":1.5,"as":0.85,"ar":1.8,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"gan":-1.4}],
  ["Pad que respira","Breathing pad","Pads",{"bw":600,"ft":1,"fc":1200,"fq":0.2,"fk":0.5,"aa":1.5,"ad":2,"as":1,"ar":3,"l2s":0,"l2r":0.15,"m4s":1,"m4d":4,"m4a":0.45,"gan":-0.5}],
  ["Calma","Calm","Pads",{"bw":500,"fo":0,"arm":1,"md":0,"pb":60,"aa":2,"ad":2,"as":1,"ar":4,"gan":1.1}],
  ["Pad de fondo","Background pad","Pads",{"bw":640,"bri":-0.6,"ft":1,"fc":1500,"fq":0.05,"aa":2,"ad":3,"as":1,"ar":4,"gan":1.8}],
  ["Aurora","Aurora","Pads",{"bw":700,"bws":5,"arm":40,"bri":0.3,"aa":2.5,"ad":3,"as":1,"ar":4,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"ft":1,"fc":5000,"fq":0.3,"gan":2.1}],
  ["Pad de órgano","Organ pad","Pads",{"fo":5,"bw":560,"aa":0.5,"ad":1,"as":1,"ar":1.5,"gan":-3}],
  ["Pad cuadrado","Square pad","Pads",{"fo":2,"bw":590,"ft":1,"fc":2500,"fq":0.2,"aa":0.7,"ad":1.5,"as":0.9,"ar":2,"gan":-1.1}],
  ["Pad de doble exponencial","Double-exp pad","Pads",{"pt":2,"pb":70,"bw":620,"aa":1.2,"ad":2,"as":1,"ar":2.5,"gan":-1.4}],
  ["Pad con escalones","Stepped pad","Pads",{"pt":1,"pb":60,"bw":640,"aa":1,"ad":2,"as":1,"ar":2.5,"ft":1,"fc":4000,"fq":0.1,"gan":-1.3}],
  ["Barrido lento","Slow sweep","Pads",{"bw":620,"ft":1,"fc":300,"fq":0.45,"fe":0.6,"fa":6,"fd":8,"fs":0.6,"fr":4,"aa":3,"ad":4,"as":1,"ar":4,"gan":5.5}],
  ["Pad que abre la rueda","Wheel-opened pad","Pads",{"bw":600,"ft":1,"fc":700,"fq":0.3,"m1a":0.8,"aa":1,"ad":2,"as":1,"ar":2.5,"gan":0}],
  ["Pad oscuro","Dark pad","Pads",{"bw":600,"bri":-0.9,"arm":16,"aa":1.5,"ad":2,"as":1,"ar":3,"gan":-0.2}],
  ["Pad brillante","Bright pad","Pads",{"bw":560,"bri":0.6,"arm":64,"ft":1,"fc":9000,"fq":0.1,"aa":0.8,"ad":2,"as":0.9,"ar":2.5,"gan":-1}],
  ["Pad de quintas","Fifths pad","Pads",{"fo":5,"bw":600,"trn":0,"l3s":0,"l3r":0.05,"m2s":2,"m2d":3,"m2a":0.3,"aa":1.5,"ad":2,"as":1,"ar":3,"gan":-0.4}],
  ["Pad estirado","Stretched pad","Pads",{"bw":580,"ht":1,"h1":60,"h2":40,"aa":1.2,"ad":2,"as":1,"ar":3,"gan":-1.3}],
  ["Pad con pulso","Pulsing pad","Pads",{"bw":600,"aa":1,"ad":2,"as":1,"ar":2.5,"l1s":0,"l1r":0.5,"l1sy":1,"l1dv":3,"m3s":0,"m3d":2,"m3a":-0.4,"gan":-2.8}],
  ["Pad de invierno","Winter pad","Pads",{"bw":660,"fo":3,"bri":0.4,"par":0.3,"aa":2,"ad":3,"as":1,"ar":4,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":2.9}],
  ["Cuerdas de cámara","Chamber strings","Cuerdas",{"bw":560,"bws":0,"ft":1,"fc":5000,"fq":0.05,"fk":0.4,"aa":0.35,"ad":1.5,"as":0.9,"ar":1.2,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-2}],
  ["Sección de cuerdas","String section","Cuerdas",{"bw":610,"ft":1,"fc":4500,"fq":0.1,"fk":0.4,"aa":0.5,"ad":1.5,"as":0.95,"ar":1.5,"gan":-2}],
  ["Cuerdas lejanas","Distant strings","Cuerdas",{"bw":650,"bri":-0.3,"ft":1,"fc":2500,"fq":0.05,"aa":1.2,"ad":2,"as":1,"ar":2.5,"gan":-0.6}],
  ["Violas","Violas","Cuerdas",{"bw":580,"bri":-0.2,"ft":1,"fc":3000,"fq":0.15,"fk":0.5,"aa":0.4,"ad":1.5,"as":0.9,"ar":1.3,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-1.7}],
  ["Violonchelos","Cellos","Cuerdas",{"bw":570,"bri":-0.3,"trn":-12,"ft":1,"fc":2200,"fq":0.15,"fk":0.5,"aa":0.3,"ad":1.5,"as":0.9,"ar":1.2,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-0.9}],
  ["Cuerdas de sinte","Synth strings","Cuerdas",{"bw":600,"ft":1,"fc":3500,"fq":0.25,"fe":0.25,"fa":0.6,"fd":2,"fs":0.4,"aa":0.4,"ad":1.5,"as":0.9,"ar":1.5,"gan":-2}],
  ["Cuerdas en trémolo","Tremolo strings","Cuerdas",{"bw":600,"ft":1,"fc":4000,"fq":0.1,"aa":0.2,"ad":1,"as":0.9,"ar":1,"l1s":1,"l1r":7,"m3s":0,"m3d":2,"m3a":-0.45,"gan":-2.2}],
  ["Cuerdas de película","Film strings","Cuerdas",{"bw":630,"arm":48,"ft":1,"fc":5000,"fq":0.05,"fv":0.4,"av":0.8,"aa":0.6,"ad":2,"as":1,"ar":2,"gan":-1.9}],
  ["Cuerdas pizzicato","Pizzicato strings","Cuerdas",{"bw":560,"ft":1,"fc":3000,"fq":0.1,"fe":0.3,"fa":0.001,"fd":0.2,"fs":0,"aa":0.002,"ad":0.35,"as":0,"ar":0.3,"gan":9.9}],
  ["Cuerdas altas","High strings","Cuerdas",{"bw":590,"trn":12,"ft":1,"fc":7000,"fq":0.05,"aa":0.5,"ad":1.5,"as":0.9,"ar":1.6,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-2.1}],
  ["Contrabajos","Double basses","Cuerdas",{"bw":560,"trn":-24,"bri":-0.2,"ft":1,"fc":1500,"fq":0.1,"fk":0.6,"aa":0.25,"ad":1,"as":0.9,"ar":0.9,"gan":0.7}],
  ["Cuerdas quietas","Still strings","Cuerdas",{"bw":450,"ft":1,"fc":4000,"fq":0.05,"aa":0.6,"ad":2,"as":1,"ar":2,"gan":-2.2}],
  ["Coro de aahs","Aah choir","Pads",{"bw":640,"fo":3,"arm":40,"ht":0,"pt":0,"pb":70,"ft":1,"fc":3000,"fq":0.4,"fk":0.3,"aa":0.6,"ad":2,"as":1,"ar":2,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-1.9}],
  ["Coro de oohs","Ooh choir","Pads",{"bw":620,"fo":3,"arm":24,"bri":-0.5,"ft":1,"fc":1200,"fq":0.35,"fk":0.3,"aa":0.7,"ad":2,"as":1,"ar":2,"gan":-1.9}],
  ["Coro de catedral","Cathedral choir","Pads",{"bw":700,"fo":3,"arm":40,"ft":1,"fc":2400,"fq":0.35,"aa":1.2,"ad":3,"as":1,"ar":4,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":1}],
  ["Voces lejanas","Distant voices","Pads",{"bw":720,"fo":3,"arm":30,"bri":-0.3,"ft":1,"fc":1600,"fq":0.5,"fk":0.3,"aa":1.8,"ad":3,"as":1,"ar":4,"gan":0.9}],
  ["Coro de niños","Children's choir","Pads",{"bw":600,"fo":3,"arm":24,"trn":12,"ft":1,"fc":3200,"fq":0.4,"fk":0.3,"aa":0.5,"ad":2,"as":1,"ar":1.8,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-2.4}],
  ["Susurros","Whispers","Texturas",{"bw":900,"md":0,"bri":0.4,"ft":3,"fc":1500,"fq":0.2,"aa":0.8,"ad":2,"as":1,"ar":2,"gan":-4.1}],
  ["Coro sintético","Synthetic choir","Pads",{"bw":580,"fo":4,"pw":0.15,"ft":1,"fc":2000,"fq":0.5,"fk":0.4,"aa":0.5,"ad":1.5,"as":0.9,"ar":1.6,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-2.2}],
  ["Vocal formante","Formant vocal","Pads",{"bw":600,"ft":2,"fc":900,"fq":0.55,"fk":0.2,"aa":0.4,"ad":2,"as":1,"ar":1.6,"l2s":0,"l2r":0.2,"m4s":1,"m4d":4,"m4a":0.3,"gan":4.8}],
  ["Piano eléctrico etéreo","Ethereal electric piano","Teclas",{"bw":420,"fo":0,"arm":1,"md":0,"ft":1,"fc":5000,"fq":0.05,"aa":0.003,"ad":2.5,"as":0.2,"ar":1.2,"l1s":1,"l1r":4.5,"m3s":0,"m3d":2,"m3a":-0.25,"gan":5.7}],
  ["Teclas de vidrio","Glass keys","Teclas",{"bw":450,"arm":16,"bri":0.3,"aa":0.003,"ad":1.8,"as":0.15,"ar":1.5,"gan":5.3}],
  ["Celesta suave","Soft celesta","Teclas",{"bw":380,"fo":3,"arm":12,"trn":12,"aa":0.002,"ad":1.2,"as":0,"ar":1,"gan":7}],
  ["Piano de juguete en la niebla","Toy piano in fog","Teclas",{"bw":520,"fo":2,"arm":16,"ft":1,"fc":2500,"fq":0.1,"fe":0.4,"fa":0.001,"fd":0.6,"fs":0.2,"aa":0.002,"ad":1,"as":0.3,"ar":1.5,"gan":7.8}],
  ["Órgano soplado","Breathy organ","Órganos",{"fo":5,"bw":480,"aa":0.08,"ad":1,"as":1,"ar":0.5,"gan":-3.8}],
  ["Órgano de iglesia lejano","Distant church organ","Órganos",{"fo":5,"bw":560,"bri":0.2,"aa":0.2,"ad":1,"as":1,"ar":2,"gan":-3.8}],
  ["Armonio","Harmonium","Órganos",{"fo":4,"pw":0.2,"bw":460,"ft":1,"fc":3000,"fq":0.1,"aa":0.12,"ad":1,"as":1,"ar":0.4,"gan":-2.9}],
  ["Órgano de flautas","Flute organ","Órganos",{"fo":0,"arm":1,"md":1,"aa":0.05,"ad":1,"as":1,"ar":0.6,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"gan":-2.6}],
  ["Clavinet difuso","Blurred clav","Teclas",{"fo":4,"pw":0.1,"bw":500,"ft":1,"fc":1800,"fq":0.4,"fe":0.5,"fa":0.001,"fd":0.4,"fs":0.1,"aa":0.002,"ad":0.6,"as":0.4,"ar":0.3,"gan":8.2}],
  ["Campanas de cristal","Crystal bells","Campanas",{"ht":1,"h1":120,"h2":10,"bw":420,"arm":16,"aa":0.002,"ad":3,"as":0,"ar":3,"gan":6}],
  ["Campana de templo","Temple bell","Campanas",{"ht":3,"h1":110,"h2":90,"bw":380,"arm":24,"trn":-12,"aa":0.003,"ad":5,"as":0,"ar":5,"gan":6.4}],
  ["Gamelán","Gamelan","Campanas",{"ht":5,"h1":140,"h2":120,"bw":400,"arm":12,"aa":0.002,"ad":2.5,"as":0,"ar":2.5,"gan":6.1}],
  ["Carillón","Carillon","Campanas",{"ht":6,"h1":90,"h2":100,"bw":360,"arm":20,"aa":0.002,"ad":4,"as":0,"ar":4,"gan":5}],
  ["Vibráfono de niebla","Fog vibraphone","Campanas",{"fo":0,"arm":1,"md":0,"bw":450,"aa":0.002,"ad":3,"as":0,"ar":2.5,"l1s":1,"l1r":4.5,"m3s":0,"m3d":2,"m3a":-0.25,"gan":6.8}],
  ["Campanillas","Chimes","Campanas",{"ht":1,"h1":170,"h2":20,"bw":350,"arm":10,"trn":12,"aa":0.001,"ad":2,"as":0,"ar":2,"gan":6.3}],
  ["Cuenco tibetano","Singing bowl","Campanas",{"ht":4,"h1":130,"h2":60,"bw":300,"arm":8,"aa":0.05,"ad":8,"as":0.2,"ar":6,"gan":3.4}],
  ["Marimba de aire","Air marimba","Campanas",{"fo":3,"arm":6,"bw":480,"aa":0.002,"ad":0.8,"as":0,"ar":0.8,"gan":11.4}],
  ["Campanas desplazadas","Shifted bells","Campanas",{"ht":7,"h1":140,"bw":420,"arm":20,"aa":0.002,"ad":3,"as":0,"ar":3,"gan":6.5}],
  ["Glockenspiel suave","Soft glockenspiel","Campanas",{"ht":2,"h1":60,"h2":10,"bw":330,"arm":8,"trn":24,"aa":0.001,"ad":1.6,"as":0,"ar":1.6,"gan":6}],
  ["Metales de sinte","Synth brass","Metales",{"bw":520,"bri":0.2,"ft":1,"fc":800,"fq":0.25,"fe":0.5,"fa":0.08,"fd":0.6,"fs":0.4,"fv":0.3,"aa":0.05,"ad":1,"as":0.9,"ar":0.5,"gan":-2.4}],
  ["Trompas lejanas","Distant horns","Metales",{"bw":560,"bri":-0.3,"ft":1,"fc":900,"fq":0.15,"fe":0.3,"fa":0.3,"fd":1,"fs":0.6,"aa":0.25,"ad":1.5,"as":0.9,"ar":1,"gan":-1.7}],
  ["Metales suaves","Soft brass","Metales",{"bw":540,"ft":1,"fc":1200,"fq":0.1,"fe":0.35,"fa":0.2,"fd":1.2,"fs":0.5,"aa":0.15,"ad":1.2,"as":0.9,"ar":0.8,"gan":-1.7}],
  ["Fanfarria de cristal","Glass fanfare","Metales",{"bw":500,"bri":0.4,"ft":1,"fc":1500,"fq":0.3,"fe":0.45,"fa":0.03,"fd":0.5,"fs":0.3,"fv":0.4,"aa":0.02,"ad":0.8,"as":0.8,"ar":0.6,"gan":-2.7}],
  ["Bajo de pad","Pad bass","Bajos",{"bw":480,"bri":-0.4,"trn":-12,"ft":1,"fc":700,"fq":0.2,"fk":0.3,"aa":0.01,"ad":1,"as":0.9,"ar":0.4,"gan":8.9}],
  ["Sub con aire","Airy sub","Bajos",{"fo":0,"arm":1,"md":0,"bw":420,"trn":-12,"aa":0.005,"ad":1,"as":1,"ar":0.3,"gan":9.4}],
  ["Bajo de cuerda ancho","Wide string bass","Bajos",{"bw":520,"trn":-12,"ft":1,"fc":500,"fq":0.3,"fe":0.4,"fa":0.003,"fd":0.4,"fs":0.2,"aa":0.003,"ad":0.8,"as":0.7,"ar":0.3,"gan":9.2}],
  ["Bajo de órgano","Organ bass","Bajos",{"fo":5,"bw":400,"trn":-12,"ft":1,"fc":900,"fq":0.1,"aa":0.01,"ad":1,"as":1,"ar":0.25,"gan":5.9}],
  ["Bajo de drone","Drone bass","Bajos",{"bw":560,"bri":-0.6,"trn":-12,"ft":1,"fc":400,"fq":0.35,"fk":0.5,"aa":0.2,"ad":2,"as":1,"ar":1.2,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"gan":9.9}],
  ["Flauta de viento","Wind flute","Leads",{"fo":3,"arm":6,"bw":520,"aa":0.08,"ad":1,"as":0.9,"ar":0.4,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"por":0.06,"gan":3.7}],
  ["Lead de coro","Choir lead","Leads",{"fo":3,"arm":30,"bw":560,"ft":1,"fc":2500,"fq":0.45,"aa":0.05,"ad":1,"as":0.9,"ar":0.5,"l1s":0,"l1r":5.2,"m3s":0,"m3d":1,"m3a":0.0035,"por":0.08,"gan":3.6}],
  ["Lead ancho","Wide lead","Leads",{"bw":540,"ft":1,"fc":4000,"fq":0.3,"fe":0.2,"fa":0.01,"fd":0.5,"fs":0.6,"aa":0.01,"ad":1,"as":0.9,"ar":0.3,"por":0.04,"gan":2.8}],
  ["Pluck de nube","Cloud pluck","Plucks",{"bw":560,"ft":1,"fc":500,"fq":0.3,"fe":0.55,"fa":0.001,"fd":0.35,"fs":0,"aa":0.002,"ad":0.7,"as":0.2,"ar":0.8,"gan":10.9}],
  ["Pluck de cristal","Glass pluck","Plucks",{"bw":440,"bri":0.4,"ft":1,"fc":1500,"fq":0.2,"fe":0.45,"fa":0.001,"fd":0.25,"fs":0,"aa":0.001,"ad":0.5,"as":0,"ar":0.6,"gan":12.4}],
  ["Arpa difusa","Blurred harp","Plucks",{"fo":3,"arm":20,"bw":500,"aa":0.002,"ad":1.5,"as":0,"ar":1.5,"gan":8}],
  ["Stab de pad","Pad stab","Stabs",{"bw":600,"ft":1,"fc":1200,"fq":0.3,"fe":0.5,"fa":0.001,"fd":0.3,"fs":0.2,"aa":0.003,"ad":0.4,"as":0.5,"ar":0.3,"gan":8.9}],
  ["Viento","Wind","Texturas",{"md":2,"bw":900,"arm":64,"bri":-0.3,"ft":2,"fc":800,"fq":0.6,"aa":1.5,"ad":2,"as":1,"ar":3,"l2s":0,"l2r":0.11,"m4s":1,"m4d":4,"m4a":0.6,"gan":15.9}],
  ["Mar","Sea","Texturas",{"md":2,"bw":950,"arm":64,"ft":1,"fc":1200,"fq":0.2,"aa":2,"ad":3,"as":1,"ar":4,"l2s":0,"l2r":0.08,"m4s":1,"m4d":4,"m4a":0.7,"m5s":1,"m5d":2,"m5a":0.4,"gan":-1.1}],
  ["Ruido con color","Coloured noise","Texturas",{"bw":950,"bws":1,"aa":1,"ad":2,"as":1,"ar":2,"gan":-2.1}],
  ["Hielo","Ice","Texturas",{"bw":650,"ht":1,"h1":80,"h2":30,"bri":0.6,"trn":12,"aa":2,"ad":3,"as":1,"ar":3,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":-0.3}],
  ["Polvo de estrellas","Stardust","Texturas",{"bw":760,"bws":6,"arm":64,"bri":0.5,"ft":3,"fc":2000,"fq":0.2,"aa":1.5,"ad":2,"as":1,"ar":3,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":-0.5}],
  ["Lluvia de armónicos","Harmonic rain","Texturas",{"bw":600,"pm":60,"pb":90,"arm":48,"aa":1,"ad":2,"as":1,"ar":3,"gan":-1.8}],
  ["Agua oscura","Dark water","Texturas",{"md":2,"bw":850,"bri":-0.8,"ft":1,"fc":600,"fq":0.5,"aa":2,"ad":3,"as":1,"ar":4,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"gan":1.4}],
  ["Arena","Sand","Texturas",{"bw":880,"pt":1,"pb":40,"ft":2,"fc":3000,"fq":0.3,"aa":1,"ad":2,"as":1,"ar":2,"gan":0.8}],
  ["Chispas","Sparks","Texturas",{"bw":700,"ht":6,"h1":160,"h2":150,"bri":0.5,"aa":0.5,"ad":2,"as":0.6,"ar":2,"gan":-1.5}],
  ["Neblina","Mist","Texturas",{"bw":800,"bri":-0.5,"arm":24,"aa":3,"ad":4,"as":1,"ar":5,"gan":5.1}],
  ["Drone de quintas","Fifths drone","Drones",{"fo":5,"bw":620,"trn":-12,"aa":3,"ad":4,"as":1,"ar":5,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":7}],
  ["Drone oscuro","Dark drone","Drones",{"bw":650,"bri":-0.8,"trn":-12,"ft":1,"fc":500,"fq":0.3,"aa":3,"ad":4,"as":1,"ar":5,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"gan":5.9}],
  ["Drone de catedral","Cathedral drone","Drones",{"fo":5,"bw":700,"arm":40,"aa":4,"ad":4,"as":1,"ar":6,"gan":6.9}],
  ["Zumbido","Hum","Drones",{"bw":560,"fo":4,"pw":0.08,"trn":-24,"ft":1,"fc":900,"fq":0.25,"aa":2,"ad":3,"as":1,"ar":4,"gan":2.8}],
  ["Drone que gira","Turning drone","Drones",{"bw":680,"aa":3,"ad":4,"as":1,"ar":5,"l3s":0,"l3r":0.2,"m2s":2,"m2d":3,"m2a":0.8,"l2s":0,"l2r":0.07,"m4s":1,"m4d":4,"m4a":0.35,"ft":1,"fc":1500,"fq":0.4,"gan":6.8}],
  ["Drone inarmónico","Inharmonic drone","Drones",{"bw":620,"ht":4,"h1":120,"h2":80,"trn":-12,"aa":3,"ad":4,"as":1,"ar":5,"gan":5.4}],
  ["Drone de cristal","Glass drone","Drones",{"bw":560,"bri":0.4,"ht":1,"h1":50,"h2":60,"aa":3,"ad":4,"as":1,"ar":5,"l3s":0,"l3r":0.09,"m2s":2,"m2d":3,"m2a":0.45,"gan":4.1}],
  ["Órgano infinito","Endless organ","Drones",{"fo":5,"bw":590,"aa":2,"ad":4,"as":1,"ar":6,"gan":0.9}],
  ["Perfil dividido","Divided profile","Experimentales",{"at":2,"am":2,"a1":60,"a2":40,"bw":640,"aa":1,"ad":2,"as":1,"ar":2,"gan":-1.9}],
  ["Media campana","Half bell","Experimentales",{"oh":1,"bw":680,"aa":1,"ad":2,"as":1,"ar":2,"gan":-1.6}],
  ["Peine","Comb","Experimentales",{"pm":127,"pb":100,"bw":700,"aa":1,"ad":2,"as":1,"ar":2,"gan":-1.9}],
  ["Espectro ondulado","Rippled spectrum","Experimentales",{"mp":90,"mf":70,"bw":660,"aa":1,"ad":2,"as":1,"ar":2,"gan":-2}],
  ["Metal estirado","Stretched metal","Experimentales",{"ht":1,"h1":220,"h2":0,"bw":480,"aa":0.01,"ad":3,"as":0.3,"ar":2,"gan":3.6}],
  ["Encogido","Shrunk","Experimentales",{"ht":2,"h1":200,"h2":10,"bw":520,"aa":0.5,"ad":2,"as":1,"ar":2,"gan":-2.7}],
  ["Semitonos rotos","Broken semitones","Experimentales",{"ht":5,"h1":255,"h2":200,"bw":580,"aa":0.5,"ad":2,"as":1,"ar":2,"gan":-3}],
  ["Línea a línea","Line by line","Experimentales",{"md":1,"arm":64,"ht":3,"h1":150,"h2":120,"aa":0.3,"ad":2,"as":1,"ar":2,"gan":-3.3}],
  ["Rampa","Ramp","Experimentales",{"md":2,"arm":12,"bw":500,"aa":0.5,"ad":2,"as":1,"ar":2,"gan":-2.7}],
  ["Tono que cae","Falling pitch","Experimentales",{"bw":640,"aa":0.5,"ad":4,"as":0.8,"ar":3,"l3s":2,"l3r":0.1,"m2s":2,"m2d":1,"m2a":-0.08,"gan":-1.6}],
  ["Azar por nota","Per-note random","Experimentales",{"bw":600,"ft":1,"fc":1500,"fq":0.4,"aa":0.4,"ad":2,"as":1,"ar":2,"m2s":5,"m2d":4,"m2a":0.5,"m5s":5,"m5d":3,"m5a":0.8,"gan":-1.1}],
  ["Tabla corta","Short table","Experimentales",{"tam":0,"bw":700,"aa":0.5,"ad":2,"as":1,"ar":2,"gan":-2.9}]
];
const PADS_FAB_CA = {"Pad de cristal":"Pad de vidre","Nube cálida":"Núvol càlid","Amanecer":"Alba","Terciopelo":"Vellut","Pad hueco":"Pad buit","Seda":"Seda","Pad ancho":"Pad ample","Pad de los ochenta":"Pad dels vuitanta","Pad que respira":"Pad que respira","Calma":"Calma","Pad de fondo":"Pad de fons","Aurora":"Aurora","Pad de órgano":"Pad d'orgue","Pad cuadrado":"Pad quadrat","Pad de doble exponencial":"Pad de doble exponencial","Pad con escalones":"Pad amb graons","Barrido lento":"Escombrada lenta","Pad que abre la rueda":"Pad que obre la roda","Pad oscuro":"Pad fosc","Pad brillante":"Pad brillant","Pad de quintas":"Pad de quintes","Pad estirado":"Pad estirat","Pad con pulso":"Pad amb pols","Pad de invierno":"Pad d'hivern","Cuerdas de cámara":"Cordes de cambra","Sección de cuerdas":"Secció de cordes","Cuerdas lejanas":"Cordes llunyanes","Violas":"Violes","Violonchelos":"Violoncels","Cuerdas de sinte":"Cordes de sinte","Cuerdas en trémolo":"Cordes en trèmolo","Cuerdas de película":"Cordes de pel·lícula","Cuerdas pizzicato":"Cordes pizzicato","Cuerdas altas":"Cordes altes","Contrabajos":"Contrabaixos","Cuerdas quietas":"Cordes quietes","Coro de aahs":"Cor d'aahs","Coro de oohs":"Cor d'oohs","Coro de catedral":"Cor de catedral","Voces lejanas":"Veus llunyanes","Coro de niños":"Cor d'infants","Susurros":"Xiuxiueigs","Coro sintético":"Cor sintètic","Vocal formante":"Vocal formant","Piano eléctrico etéreo":"Piano elèctric eteri","Teclas de vidrio":"Tecles de vidre","Celesta suave":"Celesta suau","Piano de juguete en la niebla":"Piano de joguina a la boira","Órgano soplado":"Orgue bufat","Órgano de iglesia lejano":"Orgue d'església llunyà","Armonio":"Harmònium","Órgano de flautas":"Orgue de flautes","Clavinet difuso":"Clavinet difús","Campanas de cristal":"Campanes de vidre","Campana de templo":"Campana de temple","Gamelán":"Gamelan","Carillón":"Carilló","Vibráfono de niebla":"Vibràfon de boira","Campanillas":"Campanetes","Cuenco tibetano":"Bol tibetà","Marimba de aire":"Marimba d'aire","Campanas desplazadas":"Campanes desplaçades","Glockenspiel suave":"Glockenspiel suau","Metales de sinte":"Metalls de sinte","Trompas lejanas":"Trompes llunyanes","Metales suaves":"Metalls suaus","Fanfarria de cristal":"Fanfàrria de vidre","Bajo de pad":"Baix de pad","Sub con aire":"Sub amb aire","Bajo de cuerda ancho":"Baix de corda ample","Bajo de órgano":"Baix d'orgue","Bajo de drone":"Baix de drone","Flauta de viento":"Flauta de vent","Lead de coro":"Lead de cor","Lead ancho":"Lead ample","Pluck de nube":"Pluck de núvol","Pluck de cristal":"Pluck de vidre","Arpa difusa":"Arpa difusa","Stab de pad":"Stab de pad","Viento":"Vent","Mar":"Mar","Ruido con color":"Soroll amb color","Hielo":"Gel","Polvo de estrellas":"Pols d'estels","Lluvia de armónicos":"Pluja d'harmònics","Agua oscura":"Aigua fosca","Arena":"Sorra","Chispas":"Espurnes","Neblina":"Boira","Drone de quintas":"Drone de quintes","Drone oscuro":"Drone fosc","Drone de catedral":"Drone de catedral","Zumbido":"Brunzit","Drone que gira":"Drone que gira","Drone inarmónico":"Drone inharmònic","Drone de cristal":"Drone de vidre","Órgano infinito":"Orgue infinit","Perfil dividido":"Perfil dividit","Media campana":"Mitja campana","Peine":"Pinta","Espectro ondulado":"Espectre ondulat","Metal estirado":"Metall estirat","Encogido":"Encongit","Semitonos rotos":"Semitons trencats","Línea a línea":"Línia a línia","Rampa":"Rampa","Tono que cae":"To que cau","Azar por nota":"Atzar per nota","Tabla corta":"Taula curta"};
function padsFabRegistrar() {
  if (typeof PRESETS_FAB === 'undefined' || PRESETS_FAB.padsoniq) return;
  const D = padsDefecto();
  PRESETS_FAB.padsoniq = PADS_FAB.map(([n, en, cat, p0]) => {
    const p = {};
    for (const k in p0) if (D[k] === undefined || +p0[k] !== +D[k]) p[k] = p0[k];
    if (typeof PRESETS_CA_N !== 'undefined' && !PRESETS_CA_N[n]) PRESETS_CA_N[n] = PADS_FAB_CA[n] || n;
    return [n, en, cat, p, 'Sonido de Padsoniq', 'Padsoniq sound'];
  });
}
if (typeof PRESETS_CA_D !== 'undefined') Object.assign(PRESETS_CA_D, { 'Sonido de Padsoniq': 'So de Padsoniq' });
try { padsFabRegistrar(); } catch (e) { console.warn('Padsoniq: los sonidos de fábrica', e); }

/* ============================ PLUGINS (DAWning para Mac) ============================ */
/* Fase 5 (`claude/mac-fase5.md`). La lista la da el escáner del motor
   (`{o:'plugins'}`: motor.js con escaner.js, que abre cada paquete en un
   ayudante de vida corta y guarda lo leído en su caché), y se guarda aquí
   en el navegador para no esperar al motor al arrancar. Un plugin entra
   como el dispositivo `plugin` con su formato, ruta, id, nombre y
   fabricante. Lo de cada momento de cada uno (cargando, listo, su ventana,
   por qué no carga) vive en `PL_VIVO`, por el id del dispositivo. */
const PL = { lista: null, errores: [], escaneando: null, fin: null };
const PL_VIVO = new Map();
try { const x = JSON.parse(localStorage.getItem('dawningPlugins') || 'null'); if (x && x.v === 2 && Array.isArray(x.l)) { PL.lista = x.l; PL.errores = x.errores || []; } } catch (e) { globalThis.calla?.(e) }
/* ¿Hay plugins aquí? Sólo en DAWning para Mac. */
function plHay() { return !!(window.dawningNativo && typeof window.dawningNativo.abrirMotor === 'function'); }
/* Los formatos, en el orden en que salen en el navegador. */
const PL_FORMATOS = ['AU', 'VST3', 'CLAP'];
/* Todos, uno por formato y plugin; los AU suelen llamarse «Fabricante:
   Nombre» y se parten. */
function plNormal(l) {
  const r = [];
  for (const x0 of l || []) {
    if (!x0 || !x0.n) continue;
    const x = Object.assign({}, x0);
    if (x.f === 'AU' && x.n.indexOf(': ') > 0) { const i = x.n.indexOf(': '); if (!x.v) x.v = x.n.slice(0, i); x.n = x.n.slice(i + 2); }
    r.push(x);
  }
  return r;
}
/* Uno por plugin: el VST3 antes que el CLAP y que el AU (el que valdrá
   también en Windows). Para contar plugins, no formatos. */
function plUnicos(l) {
  const norma = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const prio = { VST3: 0, CLAP: 1, AU: 2 }, m = new Map();
  for (const x0 of l || []) {
    if (!x0 || !x0.n) continue;
    const x = Object.assign({}, x0);
    if (x.f === 'AU' && x.n.indexOf(': ') > 0) { const [a, b] = [x.n.slice(0, x.n.indexOf(': ')), x.n.slice(x.n.indexOf(': ') + 2)]; if (!x.v) x.v = a; x.n = b; }
    const k = norma(x.v) + '|' + norma(x.n), y = m.get(k);
    if (!y || (prio[x.f] ?? 9) < (prio[y.f] ?? 9)) m.set(k, x);
  }
  return [...m.values()];
}
/* Buscar los plugins: por el motor que suena o, con el de Chrome, por uno
   que se abre sólo para esto. `forzar` vuelve a abrir todos los paquetes;
   `reintentar`, sólo los que dieron error (no los de otra arquitectura). */
function plEscanear(forzar, reintentar) {
  if (!plHay() || PL.escaneando) return;
  PL.escaneando = { hechos: 0, total: 0 };
  renderBrowser();
  const fin = r => {
    PL.escaneando = null;
    if (r && Array.isArray(r.l)) {
      PL.lista = plNormal(r.l); PL.errores = r.errores || [];
      try { localStorage.setItem('dawningPlugins', JSON.stringify({ v: 2, l: PL.lista, errores: PL.errores, t: Date.now() })); } catch (e) { globalThis.calla?.(e) }
      const n = plUnicos(PL.lista.filter(x => x.t === 'efecto')).length, ni = plUnicos(PL.lista.filter(x => x.t === 'instrumento')).length;
      toast(T('{n} plugins de efecto').replace('{n}', n) + ' · ' + T('{n} de instrumento').replace('{n}', ni) + (PL.errores.length ? ' · ' + T('{n} no se han podido leer').replace('{n}', PL.errores.length) : ''), 5000);
    } else toast(T('No se han podido buscar los plugins') + (r && r.e ? ': ' + r.e : ''), 7000);
    renderBrowser();
  };
  if (typeof ctx !== 'undefined' && ctx && ctx.__nativo) { PL.fin = fin; ctx._enviar({ o: 'plugins', forzar: !!forzar, reintentar: !!reintentar }); return; }
  const N = window.dawningNativo;
  let hecho = false;
  const f = e => {
    if (e.source !== window || !e.data || !e.data.dawningMotor || !e.ports || !e.ports[0]) return;
    removeEventListener('message', f);
    const pt = e.ports[0];
    pt.onmessage = ev => {
      const d = ev.data; if (!d) return;
      if (d.t === 'pluginsProgreso') plProgreso(d);
      else if (d.t === 'plugins') { hecho = true; fin(d); pt.postMessage({ o: 'cerrar' }); }
    };
    pt.postMessage({ o: 'plugins', forzar: !!forzar, reintentar: !!reintentar });
  };
  addEventListener('message', f);
  N.abrirMotor();
  setTimeout(() => { if (!hecho && PL.escaneando) { removeEventListener('message', f); fin(null); } }, 15 * 60000);
}
function plRecibir(m) {
  if (m.t === 'pluginsProgreso') plProgreso(m);
  else if (m.t === 'plugins' && PL.fin) { const f = PL.fin; PL.fin = null; f(m); }
}
function plProgreso(m) {
  PL.escaneando = m;
  const e = document.getElementById('plProg');
  if (e) e.textContent = T('Buscando plugins…') + ' ' + m.hechos + '/' + m.total + (m.actual ? ' · ' + m.actual : '');
}
/* El dispositivo de un plugin del navegador: un efecto o un instrumento. */
function plNuevoDev(pl) {
  const dv = newDevice(pl.t === 'instrumento' ? 'plugininst' : 'plugin');
  Object.assign(dv.params, { f: pl.f || '', r: pl.r || '', u: pl.u || '', pn: pl.n || '', pv: pl.v || '' });
  /* (EJECUTAR COMO) el suyo, elegido en el navegador, o el de Ajustes de audio */
  if ((PL_EJEC_TIPO[plEjecClave(pl)] || AUD.plEjec) === 'propio') dv.params.ais = 1;
  return dv;
}
/* LAS RANURAS (fase 5b): dieciséis mandos de DAWning para parámetros del
   plugin. `dev.ran[i]` = { i: id del parámetro, n: su nombre } o null; el
   valor, en `dev.params['ra' + (i + 1)]`, normalizado. Se llenan con
   APRENDER: el próximo mando que se mueve en la ventana del plugin pasa a la
   primera ranura libre (`plLlega`, `aprende`). */
const PL_RANURAS = 16;          // (los mandos `ra1`…`ra16`, en DEVICES.plugin)
function plRanuras(dev) {
  const r = dev && Array.isArray(dev.ran) ? dev.ran : [];
  const l = [];
  for (let i = 0; i < PL_RANURAS; i++) l.push(r[i] && r[i].i != null ? r[i] : null);
  return l;
}
const plRanIds = dev => plRanuras(dev).map(x => x ? x.i >>> 0 : null);
const plRanIndice = k => /^ra\d+$/.test(k) ? +k.slice(2) - 1 : -1;
/* El panel: el del plugin y, con alguna ranura puesta, sus mandos (con el
   nombre de su parámetro), de dos en dos. */
})(); // ── fin de los nombres propios
