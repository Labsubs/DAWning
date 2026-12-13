#pragma once
#include <Constants.h>
#include <engine/ParamScales.h>
inline static float getPitch(float index) { return 440.f * std::exp(mult * index); }
