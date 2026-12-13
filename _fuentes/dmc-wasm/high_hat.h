// Copyright 2013 Olivier Gillet, 2015 Tim Churches
//
// Author: Olivier Gillet (ol.gillet@gmail.com)
// Modifications: Tim Churches (tim.churches@gmail.com)
// Modifications may be determined by examining the differences between the last commit
// by Olivier Gillet (pichenettes) and the HEAD commit at
// https://github.com/timchurches/Mutated-Mutables/tree/master/peaks
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
//
// See http://creativecommons.org/licenses/MIT/ for more information.
//
// -----------------------------------------------------------------------------
//
// 808-style HH.

#ifndef PEAKS_DRUMS_HIGH_HAT_H_
#define PEAKS_DRUMS_HIGH_HAT_H_

#include "stmlib/stmlib.h"

#include "peaks/drums/svf.h"
#include "peaks/drums/excitation.h"

#include "peaks/gate_processor.h"

namespace peaks {

class HighHat {
 public:
  HighHat() { }
  ~HighHat() { }

  void Init();
  void Process(const GateFlags* gate_flags, int16_t* out, size_t size);
  void Configure(uint16_t* parameter, ControlMode control_mode) {
    if (control_mode == CONTROL_MODE_HALF) {
      set_frequency(parameter[0]);
      base_frequency_ = parameter[0];
      last_frequency_ = base_frequency_;
      set_decay(parameter[1]);
      base_decay_ = parameter[1];
      last_decay_ = base_decay_;
    } else {
      set_frequency(parameter[0]);
      base_frequency_ = parameter[0];
      last_frequency_ = base_frequency_;
      set_decay(parameter[1]);
      base_decay_ = parameter[1];
      last_decay_ = base_decay_;
      set_frequency_randomness(parameter[2]);
      set_decay_randomness(parameter[3]);
    }
  }

  /* MANDO DE FRECUENCIA ENSANCHADO (añadido de BouncingGrooves).
     El original mapeaba el mando entero en `(105 << 7) - ((32767 - f) >> 6)`,
     o sea 1024 unidades de las 32768 que admite la tabla del filtro: el
     recorrido completo del mando movía el pasa-banda OCHO semitonos, de la nota
     101 a la 109, y por eso parecía que no hacía nada.
     Aquí el mando recorre de la nota 89 a la 115 —veintiséis semitonos, algo más
     de dos octavas—, y 115 es donde `lut_svf_cutoff` se satura: por encima el
     filtro ya no sube. Con las dos pasadas del `Process` restauradas, eso son
     2794 Hz abajo (exactamente donde estaba el mínimo antes) y 12 kHz arriba.
     El extremo grave no se mueve; lo que se gana es todo por arriba, que es lo
     que se pidió. */
  void set_frequency(uint16_t frequency) {
    int32_t f = (89 << 7) + ((static_cast<int32_t>(frequency) * 3330) >> 16);
    if (f > (115 << 7)) f = (115 << 7);
    noise_.set_frequency(f);
  }

  void set_decay(uint16_t decay) {
    uint16_t decay_value = 4065 + (decay >> 11) ;
    if (decay_value > 4095) {
      decay_value = 4095 ;
    }
    vca_envelope_.set_decay(decay_value);
  }

  void set_frequency_randomness(uint16_t frequency_randomness) {
    frequency_randomness_ = frequency_randomness;
  }

  void set_decay_randomness(uint16_t decay_randomness) {
    decay_randomness_ = decay_randomness;
  }

  inline void set_open(bool open) {
    open_ = open;
  }

 private:
  Svf noise_;
  // Svf vca_coloration_;
  Excitation vca_envelope_;

  uint32_t phase_[6];

  uint16_t frequency_randomness_ ;
  uint16_t decay_randomness_ ;
  int32_t randomised_hit_  ;

  uint16_t base_frequency_ ;
  uint16_t last_frequency_ ;
  uint16_t base_decay_ ;
  uint16_t last_decay_ ;

  bool open_ ;

  DISALLOW_COPY_AND_ASSIGN(HighHat);
};

}  // namespace peaks

#endif  // PEAKS_DRUMS_HIGH_HAT_H_
