/* ============================================================================
   LXRDRUMS · EL MOTOR · el motor de sonido del LXR-02, compilado
   Copyright (C) 2012-2026 Erica Synths — el motor, de
   github.com/erica-synths/lxr-desktop-app (commit a43cd4f).
   Copyright (C) 2026 Labsubs — su envoltorio para DAWning.
   SPDX-License-Identifier: GPL-3.0-only, con los permisos y las condiciones
   adicionales del NOTICE.md del LXR (sección 7 de la GPL). El texto de la
   licencia está en LICENSE, en la raíz del repositorio de DAWning.
   ES UNA VERSIÓN MODIFICADA, y no es el firmware oficial de Erica Synths ni
   está aprobada por Erica Synths: «Erica Synths», «LXR» y «LXR-02» son marcas
   suyas. El código fuente correspondiente —el envoltorio, los sustitutos de
   las cabeceras del microcontrolador y cómo se compila— está en
   `_fuentes/lxr-wasm/`, con su LEEME.
   Qué es: las voces del aparato —tres tambores, la caja, el platillo y el
   charles—, sus osciladores, filtros, envolventes, LFO, la modulación por
   velocidad, el bus de efectos y la traducción de cada parámetro
   (`midiParser_ccHandler`), sin tocar, pasados a WebAssembly. Lo que no está
   —el secuenciador, el menú, la tarjeta y la USB— lo hace DAWning.
   CÓMO SUENA AQUÍ, lo mismo que en el aparato:
     · el motor va SIEMPRE a 44 140 Hz, que es a lo que va el LXR, y por
       bloques de 64 muestras. La salida se convierte a la del contexto con el
       conversor de PeakDrums (`PkdSRC`), que no retrasa;
     · un golpe entra al principio de un bloque, como en el aparato: cae en el
       bloque más cercano, a menos de 0,73 ms de su sitio;
     · los parámetros se le dan como se los da el aparato al cargar un kit
       (`preset_sendDrumsetParametersImmediate`): primero los destinos de
       modulación y luego los demás en `parameterOrder`. Un cambio suelto entra
       al principio del bloque siguiente.
   DRUM AUX: una voz que se lleva una Drum Aux no suena en la mezcla ni entra
   en el bus de efectos (`lxr_aparte`): sale por la salida 1 + voz, con su
   paneo; si iba al efecto, sale seca por el par estéreo.
   PÁNICO: no hay «apagar» en el aparato, así que se funde en 8 ms y se vuelve
   a arrancar el motor con el kit puesto. Eso deja además el generador
   aleatorio y las fases donde empiezan: dos reproducciones desde parado dan
   lo mismo.
   ========================================================================== */
