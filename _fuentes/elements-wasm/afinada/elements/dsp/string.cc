// Copyright 2015 Emilie Gillet.
//
// Author: Emilie Gillet (emilie.o.gillet@gmail.com)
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
// Resonator.
//
// -----------------------------------------------------------------------------
//
// (DAWning, 6-dic-2026) LA CUERDA AFINADA. Copia de elements/dsp/string.cc
// (eurorack f4cfa76) con dos cambios, para que la nota de la cuerda sea la
// que se toca (Lord Labsubs: «Corrige […] las cuerdas de Elemental»). En el
// original, la vuelta del bucle no medía exactamente un periodo:
//   · El retardo que se lee descontaba el del filtro de amortiguación con
//     lut_svf_shift, que es la fase del filtro analógico; el del bucle es el
//     de su transformada bilineal (de unas centésimas arriba en agudos).
//   · No descontaba el adelanto del bloqueador de continua que se mezcla con
//     la GEOMETRÍA por debajo de 0,24 (el puente curvo; 15 centésimas arriba
//     en La1), ni la fase del pasatodo de la GEOMETRÍA por encima de 0,26 (la
//     rigidez: más de dos semitonos arriba a 0,5).
//   · Y el puente curvo acorta la cuerda de media al tocarla (la FM de
//     curved_bridge_ no tiene media cero): más agudo cuanto más fuerte.
// Ahora (Afinar, abajo) el retardo se calcula por bloque para que la fase de
// todo el bucle a la frecuencia de la nota sea justo una vuelta: el filtro
// por su respuesta bilineal (con el mismo tan que usa el filtro), el
// bloqueador de continua y el pasatodo por las suyas, el FIR por su muestra
// de siempre. Y a la FM del puente se le quita su media (bridge_mean_, un
// paso bajo de cuatro periodos): el zumbido sigue, la nota no se va. La
// rigidez sigue estirando los armónicos de arriba; el fundamental, en su
// sitio. Para que pueda caer en su sitio, el pasatodo de la rigidez lee con
// retardo fraccionario (interpolación lineal) en lugar de truncarlo a entero.
// Lo demás, sin tocar.

#include "elements/dsp/string.h"

#include <cmath>

#include "stmlib/dsp/dsp.h"
#include "stmlib/dsp/parameter_interpolator.h"
#include "stmlib/dsp/units.h"
#include "stmlib/utils/random.h"

#include "elements/dsp/dsp.h"
#include "elements/resources.h"

namespace elements {
  
using namespace std;
using namespace stmlib;

void String::Init(bool enable_dispersion) {
  enable_dispersion_ = enable_dispersion;
  
  string_.Init();
  stretch_.Init();
  fir_damping_filter_.Init();
  iir_damping_filter_.Init();
  
  set_frequency(220.0f / kSampleRate);
  set_dispersion(0.25f);
  set_brightness(0.5f);
  set_damping(0.3f);
  set_position(0.8f);
  
  delay_ = 1.0f / frequency_;
  clamped_position_ = 0.0f;
  previous_dispersion_ = 0.0f;
  dispersion_noise_ = 0.0f;
  curved_bridge_ = 0.0f;
  bridge_mean_ = 0.0f;
  afinar_period_ = afinar_f_ = afinar_dispersion_ = -1.0f;
  afinar_ = 1.0f;
  afinar_x_ = 0.0;
  previous_damping_compensation_ = 0.0f;
  
  out_sample_[0] = out_sample_[1] = 0.0f;
  aux_sample_[0] = aux_sample_[1] = 0.0f;
  
  dc_blocker_.Init(1.0f - 20.0f / kSampleRate);
}

// (DAWning) Fase (retraso, en radianes) de cada pieza del bucle a la
// pulsación w, y el factor por el que se multiplica el periodo para que la
// vuelta entera sea justo 2·pi. `period` es el periodo de la nota en
// muestras; `iir_f`, el corte del filtro; `dispersion`, la de la cuerda (con
// el pasatodo y el puente sólo si enable_dispersion); `x_prev`, el retardo de
// la última vez (por donde empieza a buscar el del pasatodo).
// En DOBLE precisión y con un número fijo de vueltas: las funciones
// trigonométricas de cada biblioteca pueden diferir en el último bit, y así
// el resultado en float sale igual en WebAssembly y en el oráculo nativo
// (_pruebas/elemental). Sólo se llama cuando cambia algo (ver la caché).
static double FaseHermite(double w, double c1, double s1, double fr) {
  // Las cuatro muestras de ReadHermite, relativas a x0: x−1 = e^(jw),
  // x1 = e^(−jw), x2 = e^(−2jw). c = (x1 − x−1)/2; v = x0 − x1; ww = c + v;
  // a = ww + v + (x2 − x0)/2; b = ww + a; y = ((a·f − b)·f + c)·f + 1.
  const double c2 = 2.0 * c1 * c1 - 1.0, s2 = 2.0 * s1 * c1;
  const double cr = 0.0, ci = -s1;
  const double vr = 1.0 - c1, vi = s1;
  const double wr = cr + vr, wi = ci + vi;
  const double ar = wr + vr + 0.5 * (c2 - 1.0), ai = wi + vi - 0.5 * s2;
  const double br = wr + ar, bi = wi + ai;
  double yr = ar * fr - br, yi = ai * fr - bi;
  yr = yr * fr + cr; yi = yi * fr + ci;
  yr = yr * fr + 1.0; yi = yi * fr;
  return -atan2(yi, yr) - w * fr;   // su retraso, menos el de la fracción
}

static float Afinar(
    bool enable_dispersion,
    double period,
    double iir_f,
    double dispersion,
    double* x_prev) {
  const double pi2 = 2.0 * M_PI;
  const double w = pi2 / period;
  const double cw = cos(w), sw = sin(w);
  // El filtro de amortiguación: Svf paso bajo, Q 0,5, transformada bilineal
  // con el mismo tan que set_f_q<FREQUENCY_ACCURATE> (en float, como él).
  const double g = OnePole::tan<FREQUENCY_ACCURATE>(static_cast<float>(iir_f));
  const double om = sw / (1.0 + cw) / g;   // tan(w/2)
  double lag = atan2(2.0 * om, 1.0 - om * om);
  // El FIR de amortiguación: simétrico, una muestra a cualquier frecuencia.
  lag += w;
  double sp = 0.0, c = 0.0;
  if (enable_dispersion) {
    // El puente curvo: s + a·(HP(s) − s), HP el bloqueador de continua:
    // HP(e^jw) = (1 − e^−jw) / (1 − p·e^−jw).
    const double a = dispersion < 0.0 ? -dispersion : 0.0;
    if (a > 0.0) {
      const double p = 1.0f - 20.0f / kSampleRate;
      const double nr = 1.0 - cw, ni = sw;
      const double dr = 1.0 - p * cw, di = p * sw;
      const double dd = dr * dr + di * di;
      const double hr = (nr * dr + ni * di) / dd, hi = (ni * dr - nr * di) / dd;
      lag -= atan2(a * hi, (1.0 - a) + a * hr);
    }
    // Como en ProcessInternal (en float).
    const float d = static_cast<float>(dispersion);
    sp = d <= 0.0f ? 0.0f : d * (2.0f - d) * 0.475f;
    c = -0.618f * d / (0.15f + fabs(d));
  }
  const double s1 = 1.0 - sp;
  // ¿Tiene sitio el pasatodo con el retardo x? (como en ProcessInternal)
  #define CON_PASATODO(x) (sp > 0.0 && (x) * sp >= 4.0 && (x) * s1 >= 4.0)
  // Lo que queda para la lectura de la cuerda (y el pasatodo). La lectura
  // es de Hermite: su retraso a w no es justo el de su fracción (en las
  // notas más agudas, unas centésimas): se cuenta en una segunda vuelta.
  double rest = pi2 - lag;
  double delay = rest / w;
  for (int vuelta = 0; vuelta < 2; ++vuelta) {
    if (CON_PASATODO(delay)) {
      // El pasatodo de la rigidez, de retardo a = x·sp (x, el retardo total;
      // aquí leído con interpolación lineal: ver el bucle). Su fase a w,
      // exacta: H = (Z − c)/(1 − c·Z), Z = e^(−jw·ai)·((1 − f) + f·e^(−jw)),
      // a = ai + f. Crece con x: Newton desde el de la última vez, sin
      // salirse de su horquilla, y siempre las mismas vueltas.
      double lo = 4.0 / sp, hi = 2.0 * period + 8.0 / s1;
      double x = *x_prev;
      if (!(x > lo && x < hi)) x = delay;
      if (!(x > lo && x < hi)) x = 0.5 * (lo + hi);
      for (int i = 0; i < 8; ++i) {
        const double a = x * sp;
        const int ai = static_cast<int>(a);
        const double fr = a - ai;
        const double lr = (1.0 - fr) + fr * cw, li = -fr * sw;
        const double lz = ai * w - atan2(li, lr);          // el retraso de Z
        const double mz = sqrt(lr * lr + li * li);
        const double zr = mz * cos(lz), zi = -mz * sin(lz);
        // (Z − c)·conj(1 − c·Z), girado e^(j·lz): lo que el pasatodo añade
        const double nr = zr - c, ni = zi, dr = 1.0 - c * zr, di = -c * zi;
        const double hr = nr * dr + ni * di, hi2 = ni * dr - nr * di;
        const double cl = cos(lz), sl = sin(lz);
        const double ph = lz - atan2(hr * sl + hi2 * cl, hr * cl - hi2 * sl);
        const double f = w * x * s1 + ph - rest;
        if (f > 0.0) hi = x; else lo = x;
        const double cs = cos(w * a);
        const double dv = w * s1 + w * sp * (1.0 - c * c) / (1.0 - 2.0 * c * cs + c * c);
        double xn = x - f / dv;
        if (!(xn >= lo && xn <= hi)) xn = 0.5 * (lo + hi);   // (con el borde: al llegar, se queda)
        x = xn;
      }
      if (CON_PASATODO(x)) { delay = x; *x_prev = x; }
    }
    // Por debajo de unos 500 Hz (w < 0,1) lo de Hermite no llega a una
    // centésima de centésima: no se cuenta.
    if (vuelta == 1 || w < 0.1) break;
    const double main = CON_PASATODO(delay) ? delay * s1 : delay;
    rest = pi2 - lag - FaseHermite(w, cw, sw, main - static_cast<int>(main));
    delay = rest / w;
  }
  #undef CON_PASATODO
  if (delay < 4.0) delay = 4.0;
  // `delay` es el retardo total que lee el bucle (lo de después de restar la
  // muestra del FIR); el original lo saca como periodo·factor − 1.
  return static_cast<float>((delay + 1.0) / period);
}

template<bool enable_dispersion>
void String::ProcessInternal(
    const float* in,
    float* out,
    float* aux,
    size_t size) {
  float delay = 1.0f / frequency_;
  CONSTRAIN(delay, 4.0f, kDelayLineSize - 4.0f);
  
  // If there is not enough delay time in the delay line, we play at the
  // lowest possible note and we upsample on the fly with a shitty linear
  // interpolator. We don't care because it's a corner case (f0 < 11.7Hz)
  float src_ratio = delay * frequency_;
  if (src_ratio >= 0.9999f) {
    // When we are above 11.7 Hz, we make sure that the linear interpolator
    // does not get in the way.
    src_phase_ = 1.0f;
    src_ratio = 1.0f;
  }

  float clamped_position = 0.5f - 0.98f * fabs(position_ - 0.5f);
  
  // Linearly interpolate all comb-related CV parameters for each sample.
  ParameterInterpolator delay_modulation(
      &delay_, delay, size);
  ParameterInterpolator position_modulation(
      &clamped_position_, clamped_position, size);
  ParameterInterpolator dispersion_modulation(
      &previous_dispersion_, dispersion_, size);
  
  // For damping/absorption, the interpolation is done in the filter code.
  float lf_damping = damping_ * (2.0f - damping_);
  float rt60 = 0.07f * SemitonesToRatio(lf_damping * 96.0f) * kSampleRate;
  float rt60_base_2_12 = max(-120.0f * delay / src_ratio / rt60, -127.0f);
  float damping_coefficient = SemitonesToRatio(rt60_base_2_12);
  float brightness = brightness_ * brightness_;
  float noise_filter = SemitonesToRatio((brightness_ - 1.0f) * 48.0f);
  float damping_cutoff = min(
      24.0f + damping_ * damping_ * 48.0f + brightness_ * brightness_ * 24.0f,
      84.0f);
  float damping_f = min(frequency_ * SemitonesToRatio(damping_cutoff), 0.499f);
  
  // Crossfade to infinite decay.
  if (damping_ >= 0.95f) {
    float to_infinite = 20.0f * (damping_ - 0.95f);
    damping_coefficient += to_infinite * (1.0f - damping_coefficient);
    brightness += to_infinite * (1.0f - brightness);
    damping_f += to_infinite * (0.4999f - damping_f);
    damping_cutoff += to_infinite * (128.0f - damping_cutoff);
  }
  
  fir_damping_filter_.Configure(damping_coefficient, brightness, size);
  iir_damping_filter_.set_f_q<FREQUENCY_ACCURATE>(damping_f, 0.5f);
  // (DAWning) AFINADA: el factor exacto (Afinar), salvo en el caso raro de
  // las notas por debajo de 11,7 Hz, que van remuestreadas (como antes).
  // La cuenta se rehace cuando algo cambia lo bastante para que se oiga:
  // el periodo una diezmilésima (0,17 centésimas), el corte una milésima o
  // la dispersión una diezmilésima. Con lo de la última vez, la nota cae a
  // menos de una centésima de centésima.
  if (src_ratio >= 0.9999f) {
    if (fabsf(delay - afinar_period_) > 1e-4f * delay
        || fabsf(damping_f - afinar_f_) > 1e-3f * damping_f
        || fabsf(dispersion_ - afinar_dispersion_) > 1e-4f) {
      afinar_period_ = delay; afinar_f_ = damping_f; afinar_dispersion_ = dispersion_;
      afinar_ = Afinar(enable_dispersion, delay, damping_f, dispersion_, &afinar_x_);
    }
  }
  const float compensation = src_ratio >= 0.9999f
      ? afinar_
      : 1.0f - Interpolate(lut_svf_shift, damping_cutoff, 1.0f);
  ParameterInterpolator damping_compensation_modulation(
      &previous_damping_compensation_,
      compensation,
      size);
  // La media de la FM del puente curvo, en cuatro periodos.
  const float bridge_k = 0.25f / delay;
  
  while (size--) {
    src_phase_ += src_ratio;
    if (src_phase_ > 1.0f) {
      src_phase_ -= 1.0f;
      
      float delay = delay_modulation.Next();
      float comb_delay = delay * position_modulation.Next();
    
#ifndef MIC_W
      delay *= damping_compensation_modulation.Next();  // IIR delay.
#endif  // MIC_W
      delay -= 1.0f; // FIR delay.
    
      float s = 0.0f;

      if (enable_dispersion) {
        float noise = 2.0f * Random::GetFloat() - 1.0f;
        noise *= 1.0f / (0.2f + noise_filter);
        dispersion_noise_ += noise_filter * (noise - dispersion_noise_);

        float dispersion = dispersion_modulation.Next();
        float stretch_point = dispersion <= 0.0f
            ? 0.0f
            : dispersion * (2.0f - dispersion) * 0.475f;
        float noise_amount = dispersion > 0.75f
            ? 4.0f * (dispersion - 0.75f)
            : 0.0f;
        float bridge_curving = dispersion < 0.0f
            ? -dispersion
            : 0.0f;
        
        noise_amount = noise_amount * noise_amount * 0.025f;
        float ac_blocking_amount = bridge_curving;

        bridge_curving = bridge_curving * bridge_curving * 0.01f;
        float ap_gain = -0.618f * dispersion / (0.15f + fabs(dispersion));
        
        float delay_fm = 1.0f;
        delay_fm += dispersion_noise_ * noise_amount;
        // (DAWning) sin su media: el puente zumba, la nota no sube.
        bridge_mean_ += bridge_k * (curved_bridge_ - bridge_mean_);
        delay_fm -= (curved_bridge_ - bridge_mean_) * bridge_curving;
        delay *= delay_fm;
        
        float ap_delay = delay * stretch_point;
        float main_delay = delay - ap_delay;
        if (ap_delay >= 4.0f && main_delay >= 4.0f) {
          s = string_.ReadHermite(main_delay);
          // (DAWning) el pasatodo con su retardo fraccionario (interpolación
          // lineal); el original lo truncaba a entero y la nota no podía
          // caer en su sitio (saltos de hasta media centena de centésimas).
          const float ap_read = stretch_.Read(ap_delay);
          const float ap_write = s + ap_gain * ap_read;
          stretch_.Write(ap_write);
          s = -ap_write * ap_gain + ap_read;
        } else {
          s = string_.ReadHermite(delay);
        }
        float s_ac = s;
        dc_blocker_.Process(&s_ac, 1);
        s += ac_blocking_amount * (s_ac - s);
        
        float value = fabs(s) - 0.025f;
        float sign = s > 0.0f ? 1.0f : -1.5f;
        curved_bridge_ = (fabs(value) + value) * sign;
      } else {
        s = string_.ReadHermite(delay);
      }
    
      s += *in;  // When f0 < 11.7 Hz, causes ugly bitcrushing on the input!
      s = fir_damping_filter_.Process(s);
#ifndef MIC_W
      s = iir_damping_filter_.Process<FILTER_MODE_LOW_PASS>(s);
#endif  // MIC_W
      string_.Write(s);

      out_sample_[1] = out_sample_[0];
      aux_sample_[1] = aux_sample_[0];

      out_sample_[0] = s;
      aux_sample_[0] = string_.Read(comb_delay);
    }
    *out++ += Crossfade(out_sample_[1], out_sample_[0], src_phase_);
    *aux++ += Crossfade(aux_sample_[1], aux_sample_[0], src_phase_);
    in++;
  }
}

void String::Process(const float* in, float* out, float* aux, size_t size) {
  if (enable_dispersion_) {
    ProcessInternal<true>(in, out, aux, size);
  } else {
    ProcessInternal<false>(in, out, aux, size);
  }
}

}  // namespace elements
