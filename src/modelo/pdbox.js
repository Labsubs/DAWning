/* ============================================================================
   PDBOX · PURE DATA DENTRO (libpd en WebAssembly)
   ----------------------------------------------------------------------------
   Un Pd de verdad por dispositivo: Pd vanilla 0.56 con libpd, la biblioteca
   ELSE y cyclone, compilados a WebAssembly (wasm32-wasi con zig cc) por
   _fuentes/pd-wasm/build.py. PD_PAQ_B64 es gzip(u32 tamaño | dwpd.wasm |
   JSON de las abstracciones) en base64, generado por _fuentes/pd-wasm/paquete.py;
   no se toca a mano. Se descomprime y se compila UNA vez, en el hilo principal
   y sin bloquear (`pdPaquete`); cada PdFX recibe el módulo compilado y, el
   primero de cada contexto, las abstracciones (ver el procesador, PDBOX en el
   worklet).
   Las licencias de lo que va dentro (todas compatibles con la GPL-3.0):
   · Pure Data — Copyright (c) 1997-2026 Miller Puckette y otros. BSD-3-Clause.
   · libpd — Copyright (c) Peter Brinkmann, Dan Wilcox y otros. BSD-3-Clause.
   · cyclone — Copyright (c) 2003-2026 Krzysztof Czaja, Fred Jan Kraan,
     Alexandre Porres, Derek Kwan, Matt Barber y otros. BSD-3-Clause.
   · ELSE — Alexandre Torres Porres y otros. WTFPL v2 (salvo los objetos que
     dicen otra cosa; los que no se compilan aquí: pdlink, play.file~, sfinfo,
     sfload, streamin~, streamout~, beat~, y los de las subcarpetas).
   BSD-3-Clause, para Pd, libpd y cyclone: «Redistribution and use in source
   and binary forms, with or without modification, are permitted provided that
   the following conditions are met: 1. Redistributions of source code must
   retain the above copyright notice, this list of conditions and the
   following disclaimer. 2. Redistributions in binary form must reproduce the
   above copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided with the
   distribution. 3. Neither the name of the copyright holder nor the names of
   its contributors may be used to endorse or promote products derived from
   this software without specific prior written permission. THIS SOFTWARE IS
   PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS
   OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
   WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
   DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
   LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
   CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
   SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
   INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
   CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
   ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
   POSSIBILITY OF SUCH DAMAGE.»
   WTFPL v2, para ELSE: «DO WHAT THE FUCK YOU WANT TO PUBLIC LICENSE. TERMS
   AND CONDITIONS FOR COPYING, DISTRIBUTION AND MODIFICATION 0. You just DO
   WHAT THE FUCK YOU WANT TO.»
   ========================================================================== */
