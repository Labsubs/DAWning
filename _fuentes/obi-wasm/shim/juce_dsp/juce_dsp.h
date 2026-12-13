#pragma once
#include <juce_core/juce_core.h>
namespace juce { namespace dsp { struct FastMathApproximations {
  template <typename F> static F sin(F x) noexcept {
    auto x2 = x * x;
    auto num = -x * (-(F)11511339840 + x2 * ((F)1640635920 + x2 * (-(F)52785432 + x2 * (F)479249)));
    auto den = (F)11511339840 + x2 * ((F)277920720 + x2 * ((F)3177720 + x2 * (F)18361));
    return num / den;
  }
}; } }
