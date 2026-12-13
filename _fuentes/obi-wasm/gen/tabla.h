// Generado por gen/tabla.py: índice de parámetro de Obi → manejador del motor (orden de los .fxp).
static void obiFijar(SynthEngine &s, int i, float v) {
  switch (i) {
  case 0: s.processVolume(v); break; // Volume
  case 1: s.processTranspose(v); break; // Transpose
  case 2: s.processTune(v); break; // Tune
  case 3: s.processPolyphony(v); break; // Polyphony
  case 4: s.processHQMode(v); break; // HQMode
  case 5: s.processUnisonVoices(v); break; // UnisonVoices
  case 6: s.processPortamento(v); break; // Portamento
  case 7: s.processUnison(v); break; // Unison
  case 8: s.processUnisonDetune(v); break; // UnisonDetune
  case 9: s.processEnvLegatoMode(v); break; // EnvLegatoMode
  case 10: s.processNotePriority(v); break; // NotePriority
  case 11: s.processVoiceReassign(v); break; // VoiceReassign
  case 12: s.processOsc1Pitch(v); break; // Osc1Pitch
  case 13: s.processOsc2Detune(v); break; // Osc2Detune
  case 14: s.processOsc2Pitch(v); break; // Osc2Pitch
  case 15: s.processOsc2Keytrack(v); break; // Osc2Keytrack
  case 16: s.processOsc1Saw(v); break; // Osc1SawWave
  case 17: s.processOsc1Pulse(v); break; // Osc1PulseWave
  case 18: s.processOsc2Saw(v); break; // Osc2SawWave
  case 19: s.processOsc2Pulse(v); break; // Osc2PulseWave
  case 20: s.processOscPW(v); break; // OscPW
  case 21: s.processOsc2PWOffset(v); break; // Osc2PWOffset
  case 22: s.processEnvToPitchAmount(v); break; // EnvToPitchAmount
  case 23: s.processPitchBothOscs(v); break; // EnvToPitchBothOscs
  case 24: s.processEnvToPitchInvert(v); break; // EnvToPitchInvert
  case 25: s.processEnvToPWAmount(v); break; // EnvToPWAmount
  case 26: s.processEnvToPWBothOscs(v); break; // EnvToPWBothOscs
  case 27: s.processEnvToPWInvert(v); break; // EnvToPWInvert
  case 28: s.processCrossmod(v); break; // OscCrossmod
  case 29: s.processOscSync(v); break; // OscSync
  case 30: s.processOscBrightness(v); break; // OscBrightness
  case 31: s.processOsc1Volume(v); break; // Osc1Mix
  case 32: s.processOsc2Volume(v); break; // Osc2Mix
  case 33: s.processRingModVolume(v); break; // RingModMix
  case 34: s.processNoiseVolume(v); break; // NoiseMix
  case 35: s.processNoiseColor(v); break; // NoiseColor
  case 36: s.processBendUpRange(v); break; // PitchBendUp
  case 37: s.processBendDownRange(v); break; // PitchBendDown
  case 38: s.processBendOsc2Only(v); break; // BendOsc2Only
  case 39: s.processVibratoLFOWave(v); break; // VibratoWave
  case 40: s.processVibratoLFORate(v); break; // VibratoRate
  case 41: s.processFilterCutoff(v); break; // FilterCutoff
  case 42: s.processFilterResonance(v); break; // FilterResonance
  case 43: s.processFilterEnvAmount(v); break; // FilterEnvAmount
  case 44: s.processFilterKeyTrack(v); break; // FilterKeyFollow
  case 45: s.processFilterMode(v); break; // FilterMode
  case 46: s.processFilter2PoleBPBlend(v); break; // Filter2PoleBPBlend
  case 47: s.processFilter2PolePush(v); break; // Filter2PolePush
  case 48: s.processFilter4PoleMode(v); break; // Filter4PoleMode
  case 49: s.processFilter4PoleXpander(v); break; // Filter4PoleXpander
  case 50: s.processFilterXpanderMode(v); break; // FilterXpanderMode
  case 51: s.processLFO1Sync(v); break; // LFO1TempoSync
  case 52: s.processLFO1Rate(v); break; // LFO1Rate
  case 53: s.processLFO1ModAmount1(v); break; // LFO1ModAmount1
  case 54: s.processLFO1ModAmount2(v); break; // LFO1ModAmount2
  case 55: s.processLFO1Wave1(v); break; // LFO1Wave1
  case 56: s.processLFO1Wave2(v); break; // LFO1Wave2
  case 57: s.processLFO1Wave3(v); break; // LFO1Wave3
  case 58: s.processLFO1PW(v); break; // LFO1PW
  case 59: s.processLFO1ToOsc1Pitch(v); break; // LFO1ToOsc1Pitch
  case 60: s.processLFO1ToOsc2Pitch(v); break; // LFO1ToOsc2Pitch
  case 61: s.processLFO1ToFilterCutoff(v); break; // LFO1ToFilterCutoff
  case 62: s.processLFO1ToOsc1PW(v); break; // LFO1ToOsc1PW
  case 63: s.processLFO1ToOsc2PW(v); break; // LFO1ToOsc2PW
  case 64: s.processLFO1ToVolume(v); break; // LFO1ToVolume
  case 65: s.processLFO2Sync(v); break; // LFO2TempoSync
  case 66: s.processLFO2Rate(v); break; // LFO2Rate
  case 67: s.processLFO2ModAmount1(v); break; // LFO2ModAmount1
  case 68: s.processLFO2ModAmount2(v); break; // LFO2ModAmount2
  case 69: s.processLFO2Wave1(v); break; // LFO2Wave1
  case 70: s.processLFO2Wave2(v); break; // LFO2Wave2
  case 71: s.processLFO2Wave3(v); break; // LFO2Wave3
  case 72: s.processLFO2PW(v); break; // LFO2PW
  case 73: s.processLFO2ToOsc1Pitch(v); break; // LFO2ToOsc1Pitch
  case 74: s.processLFO2ToOsc2Pitch(v); break; // LFO2ToOsc2Pitch
  case 75: s.processLFO2ToFilterCutoff(v); break; // LFO2ToFilterCutoff
  case 76: s.processLFO2ToOsc1PW(v); break; // LFO2ToOsc1PW
  case 77: s.processLFO2ToOsc2PW(v); break; // LFO2ToOsc2PW
  case 78: s.processLFO2ToVolume(v); break; // LFO2ToVolume
  case 79: s.processFilterEnvAttack(v); break; // FilterEnvAttack
  case 80: s.processFilterEnvDecay(v); break; // FilterEnvDecay
  case 81: s.processFilterEnvSustain(v); break; // FilterEnvSustain
  case 82: s.processFilterEnvRelease(v); break; // FilterEnvRelease
  case 83: s.processFilterEnvAttackCurve(v); break; // FilterEnvAttackCurve
  case 84: s.processVelToFilterEnv(v); break; // VelToFilterEnv
  case 85: s.processFilterEnvInvert(v); break; // FilterEnvInvert
  case 86: s.processAmpEnvAttack(v); break; // AmpEnvAttack
  case 87: s.processAmpEnvDecay(v); break; // AmpEnvDecay
  case 88: s.processAmpEnvSustain(v); break; // AmpEnvSustain
  case 89: s.processAmpEnvRelease(v); break; // AmpEnvRelease
  case 90: s.processAmpEnvAttackCurve(v); break; // AmpEnvAttackCurve
  case 91: s.processVelToAmpEnv(v); break; // VelToAmpEnv
  case 92: s.processPortamentoSlop(v); break; // PortamentoSlop
  case 93: s.processFilterSlop(v); break; // FilterSlop
  case 94: s.processEnvelopeSlop(v); break; // EnvelopeSlop
  case 95: s.processLevelSlop(v); break; // LevelSlop
  case 96: s.processPan(v, 1); break; // PanVoice1
  case 97: s.processPan(v, 2); break; // PanVoice2
  case 98: s.processPan(v, 3); break; // PanVoice3
  case 99: s.processPan(v, 4); break; // PanVoice4
  case 100: s.processPan(v, 5); break; // PanVoice5
  case 101: s.processPan(v, 6); break; // PanVoice6
  case 102: s.processPan(v, 7); break; // PanVoice7
  case 103: s.processPan(v, 8); break; // PanVoice8
  default: break;
  }
}
static const int OBI_NP = 104;
