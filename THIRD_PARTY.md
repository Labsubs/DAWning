# Third-party code, data and acknowledgements

DAWning is written from scratch, but not out of nothing. This page is the English text of **Reference guide ▸ Credits and acknowledgements** inside the app. It says who, and above all **exactly what was used from each**, because embedding someone's code is not the same as reading their paper or listening to their box.

DAWning as a whole is distributed under the **GNU GPL, version 3** ([LICENSE](LICENSE)), as required by the GPL-3.0 code it carries (among others, the Erica Synths LXR engine, which is GPL-3.0 only). The third-party code inside, under MIT, BSD, Apache-2.0, LGPL, GPL-2.0-or-later or CC0 licences, is compatible with it. The licence notice of each embedded component is kept next to its code in `dawning.html`, and the source of every binary embedded in it is in [`_fuentes/`](_fuentes).

## Licence summary

| Component | Licence | Where |
|---|---|---|
| Mutable Instruments firmware (Braids data, Peaks, Elements, Clouds, Beads, Rings/Plaits fx, stmlib) | MIT | inside dawning.html; `_fuentes/dmc-wasm`, `_fuentes/elements-wasm`, `_fuentes/waves.bin` |
| Dead Man's Catch (Tim Churches) | MIT | inside, `_fuentes/dmc-wasm` |
| Erica Synths LXR engine | GPL-3.0-only, with the additional terms in `_fuentes/lxr-wasm/NOTICE-LXR.md` | inside, `_fuentes/lxr-wasm` |
| ZynAddSubFX PADsynth | GPL-2.0-or-later | ported, Padsoniq |
| setBfree | GPL-2.0-or-later | inside, `_fuentes/borg-wasm` |
| OB-Xf (Surge Synth Team), sst-basic-blocks | GPL-3.0-or-later | inside, `_fuentes/obi-wasm` |
| SIMDe, sst-cpputils | MIT | inside, `_fuentes/obi-wasm` |
| OB-Xf factory patches | CC0 | inside |
| CRT-4, LCD-4, IND-1, AMB-1, Felucca | GPL-3.0 | inside, `_fuentes/retrochips-wasm` |
| reSID combined waveforms | GPL-2.0-or-later (used under GPL-3.0) | inside |
| msfa (Google) | Apache-2.0 | inside, `_fuentes/bishop-wasm` |
| Dexed | GPL-3.0-or-later | inside, `_fuentes/bishop-wasm` |
| MAME uPD933 (Devin Acker) | BSD-3-Clause | ported, CZ-Top |
| Melodee (Kerem Kilic) | GPL-3.0 | ported, CZ-Top and Retrochips |
| Wavelet Synthesizer (Pierre Arnaud Guyot) | GPL-3.0-or-later | ported, Oktowallet |
| PyWavelets coefficients | MIT | inside |
| @audio/filter | MIT | ported |
| Ensemble Oscillator (4ms) | BSD-2-Clause | ported, FourMS |
| CHOMPI firmware (CHOMPI Club), DaisySP (Electrosmith) | MIT | ported, Chompler and Modulor |
| Open303 (Robin Schmidt) | MIT | ported, 3O3 |
| Noob CompressorLab | MIT or Apache-2.0 | ported, Compress, Stripe, RetrAmp |
| WetCompressor, Airwindows | MIT | ported pieces |
| Vital / vitOTT | GPL-3.0 | ported, OTTer |
| Calf Studio Gear | LGPL-2.1-or-later | ported, Deess and Transit |
| LAME / lamejs | LGPL-3.0 | inside, `_fuentes/lamejs` |
| Pure Data, libpd, cyclone | BSD-3-Clause | inside, `_fuentes/pd-wasm` |
| ELSE | WTFPL | inside, `_fuentes/pd-wasm` |
| Basic Pitch model (Spotify) | Apache-2.0 | inside |
| SwiftF0 model | MIT | inside |
| demucs-web (timcsy) | MIT | ported pieces; the HTDemucs model is downloaded on use |
| superduper-dsp | MIT | ported, EQRes |
| elektron-firmware-tool | MIT | ported decompressor |
| Jester Dyne cabinet IRs | CC0 | inside, `_fuentes/vamp` |
| HTDemucs, DrumSep, ONNX Runtime Web, Stable Audio 3, tokenizers.js | various (see below) | **downloaded when used**, not inside |
| DawVert, Ableton Link, aalink, Underfit, MLX, uv | various (see below) | installed by optional helpers, not inside |

Factory content that comes from other people (the Erica Synths LXR-02 kits, the Casio CZ factory tones as collected by Melodee, the Dexed and SynprezFM banks, the setBfree registrations) is listed below with its source.

---

DAWning is written from scratch, but not out of nothing. Some people published their code, their design or their circuit so that others could use it, and some machines taught how things are done. This page says who, and above all **exactly what was used from each**, because embedding someone's code is not the same as reading their paper or listening to their box.

## 1 · Code and data that live inside dawning.html

**Émilie Gillet — Mutable Instruments**, MIT licence. It is the largest debt of this kind DAWning has.

- **The 256 waves and 20 wavetables of Braids** live inside `dawning.html`, embedded from `braids/data/waves.bin`. They are **her data, as they are**: the WTBL model in Raids sounds like Braids because it is the material of Braids. And when the original ships data, the data ARE the model — reimplementing the algorithm and inventing the material keeps the half that matters least.

- **The interval table** for Braids' chord modes, also from the original: it is what tunes the three voices of Raids' **x3** models.

- **Peaks' firmware**, and this one not rewritten but **compiled**: its C++ turned into WebAssembly and embedded in the file, with its licence notice beside it. It is what sounds in **PeakDrums**' eight Peaks models, which sound like Peaks because they are Peaks, and in **PeakMod**'s nineteen modulators.

- **Peaks' FM Drum** (`drums/fm_drum.cc`), also **rewritten** in floating point: it is the oscillator of **FMDrums**' six machines —the pitch falling with its envelope at half the position of the amplitude one, the 20 ms pitch blip, the output fed back into the pitch, the `tanh(5x)` saturation and the envelope curves from its tables—.

- **The Rings reverb**, on the Plaits effects engine, and the stmlib limiter: they live inside the CHOMPI's TAPE firmware and Chompler brings them ported along with it, with their licence notice next to them.

- **The Clouds and Beads reverbs** (`clouds/dsp/fx/reverb.h`, `beads/dsp/fx/reverb.h` and their engine, `fx_engine.h`), and the limiter Beads puts in front: they are **CloudVerb**'s, ported from their code with their licence notice next to them and checked against it compiled —with the same settings they give the same samples—. The pre-delay, the modulation as a control, FREEZE, WIDTH and the conversion to each module's rate are DAWning's.

- **The Elements firmware** (`elements/dsp/`, with what it uses from `stmlib`), **compiled** to WebAssembly and embedded in the file with its licence notice beside it: its exciters, its resonators, OMINOUS, the reverb and its tables. It is what sounds in **Elemental** and **Modalic**, checked against the same code compiled on the computer —with one voice and the same settings they give the same samples—. The voices, the matrix, the note from a MIDI track and the conversion to the project rate are DAWning's.

- **Pure Data** (Miller Puckette and others, BSD-3-Clause), **libpd** (BSD-3-Clause), **cyclone** (Czaja, Kraan, Porres, Kwan, Barber and others, BSD-3-Clause) and **ELSE** (Alexandre Torres Porres and others, WTFPL), **compiled** to WebAssembly and embedded in the file with their licence notices next to them: they are what runs inside **PdFX**, with the abstractions of all three. PdFX's factory patches wrap their objects and say whose they are.

- **Raids** and **Mars** are **JavaScript reimplementations**, not ports of the C++: the models were rewritten from the behaviour of the original with PolyBLEP antialiasing. For Mars, `dsp/modulator.cc` was followed closely — the ×6 oversampling with a polyphase FIR, the pre- and post-gain law of the saturating amplifiers, the travel of the algorithm knob — and the bipolar folding table was reconstructed from `resources/timbre.raw`.

The names follow the house habit of bending the original rather than appropriating it: Braids → **Raids**, Warps → **Mars**, Gristleizer → **Gristleler**. They are not Mutable Instruments' machines and do not claim to be.

**Tim Churches — Dead Man's Catch**, MIT licence. The alternative Peaks firmware that binary comes from: PeakDrums' two **Randomised** models —Randomised BD and Randomised SD— are his, as are, in **PeakMod**, the Dual Attack, Repeating Attack, Looping Envelope and Randomised AD envelopes, the FM and wave-shape LFOs, the PLO, the Turing Machine, the Mod Sequencer and the Bytebeats, and the compiled version is his, with two touches noted beside the code —the hi-hat filter's second pass, which his version left commented out, and Bytebeats' divisions by zero, which in WebAssembly stop the audio—. It is the same binary **BouncingGrooves**, the house's other application, uses.

**Erica Synths — LXR**, GPL-3.0 licence (version 3 only), with the additional terms of its `NOTICE.md`. **LXRDrums** is the sound engine of the **LXR-02** firmware —its voices, oscillators, filters, envelopes, LFOs, velocity modulation, effects bus and the translation of each parameter—, **compiled** from its code to WebAssembly and put inside the file, with its licence notice beside it; its factory kit and its table of modulation destinations are the box's. It is a **modified version** —without the sequencer, the menu, the card or the USB, and with the block mixer copied into its wrapper so each voice can go out on its own— and it is **not an Erica Synths product** nor approved by them: «Erica Synths», «LXR» and «LXR-02» are their trademarks. The source code of that binary and how it is built are in the `_fuentes/lxr-wasm` folder of DAWning's repository. Its presets are the kits Erica Synths gives out on the LXR-02 page: the factory ones on its card and those of its Sound Packs 1 and 2, made by **HRTL**.

Because it carries that code, **the whole of DAWning is distributed under the GPL-3.0**: whoever receives it may use, study, change and share it, and is entitled to its source code, which is the file itself and the folders of its repository, with the licence text in `LICENSE`. The third-party code inside —under MIT, BSD, Apache 2.0 or CC0 licences— is compatible with it.

**Nasca Octavian Paul and the ZynAddSubFX authors** — ZynAddSubFX, GPL-2.0 or later. **Padsoniq** is Nasca Octavian Paul's **PADsynth** algorithm, ported to JavaScript from ZynAddSubFX's `PADnoteParameters.cpp` and `PADnote.cpp`: each harmonic's profile, the bandwidth that grows with frequency, harmonic positions, the spectrum with its random phases and one IFFT per table, the tables per octave, and the way they are played (the nearest table, a random starting point, cubic interpolation and the right channel half a table ahead). The starting harmonics, the IFFT, the voices, filter, envelopes, matrix, factory sounds and sleeping are DAWning's.

**Fredrik Kilander, Robin Gareus, Ken Restivo and Will Panther** — setBfree, GPL-2.0 or later. The engine of **Borg** is setBfree's, **compiled** to WebAssembly and embedded in the file with its licence notice beside it (its source, in `_fuentes/borg-wasm/`): the tonewheels with their crosstalk, the manuals and their drawbars, percussion, the scanner vibrato and chorus, the preamp with its overdrive, the reverb and the rotary speaker, untouched except for two speaker calculations that give the same result bit for bit. The 37 setBfree **registrations** are the ones in its program file, by its authors; the other 92, the panel, .pgm handling, the matrix, registration levelling and sleeping are DAWning's.

**Vadim Filatov and the OB-Xd and OB-Xf authors** (Surge Synth Team), GPL-3.0 or later. The engine of **Obi** is OB-Xf's, **compiled** to WebAssembly and embedded in the file with its licence notice beside it (its source, in `_fuentes/obi-wasm/`): the voices, oscillators, filters, envelopes and LFOs, untouched. The **factory patches** are the ones OB-Xf ships, public domain (CC0), by their authors: Aleksey Zhehanov, Saif Sameer, Black Sided Sun, Ocean Swift, Jacky Ligon, 0.5°, Fedir Tkachov, Artur Rembe, Vincent Zauhar, Pebblestream, John Valentine, Den Rize and EvilDragon. OB-Xd bank reading follows its importer's arithmetic. It is built with **SIMDe** (Evan Nemerson and others, MIT) and with Surge Synth Team's **sst-basic-blocks** (GPL-3.0) and **sst-cpputils** (MIT). The panel, .fxp handling, per-note expression, patch levelling and sleeping are DAWning's.

**devrvega — CRT-4**, GPL-3.0 licence. The engine of **Retrochips** is CRT-4’s, **compiled** to WebAssembly and embedded in the file with its licence notice beside it (its source, in `_fuentes/retrochips-wasm/`): the nine consoles’ engines, their sounds and kits, the frame driver, their effects and their output, and the sample bank, which its program synthesizes with no recording at all. CRT-4 is built on LCD-4, IND-1 and **AMB-1**, by **Charles Vestal**, and on **Felucca**, by **Leo Kuroshita** (Hügelton Instruments), all GPL-3.0. The **SID’s combined waveforms** are the ones **Dag Lem** sampled from a real 6581 and 8580 for **reSID** (GPL-2.0 or later, used under GPL-3.0), as **Melodee**, by **Kerem Kilic**, packs them. The consoles’ and chips’ names belong to their owners and only say what is imitated. Note allocation, the panel, the presets and their levels and sleeping are DAWning’s.

**Google — msfa** (Raph Levien and others), Apache-2.0 licence, and **Pascal Gauthier — Dexed**, GPL-3.0 or later. The engine of **Bishop** is Dexed's, **compiled** to WebAssembly and embedded in the file with its licence notice beside it (its source, in `_fuentes/bishop-wasm/`): msfa's operators, envelopes, scaling, LFO and pitch envelope, and Dexed's MARK I and OPL engines and output filter; voice allocation and mono mode follow its processor. The **factory voices** are the banks Dexed ships: its own and the 32 **SynprezFM** banks. The panel, the algorithm drawing, .syx reading and writing, per-note expression, voice levelling and sleeping are DAWning's.

**Leo Kuroshita / Hügelton Instruments — Felucca**, GPL-3.0 (version 3 only). **Chorail** is a port of that firmware's **VOICE** engine (`eng_formant.c`), rewritten in floating point: the glottal source with its open quotient and tilt, the breath that follows the open glottis, the cascade of Klatt resonators, F1 following the fundamental up high, the presence and the per-octave gain, and the vowel bandwidths. VOICE in turn follows the design of **klattsch** by **Tony Gies** (MIT licence), a formant speech synthesizer for the browser, from which no code was copied. The vowel formants are the means of **Hillenbrand et al.** (JASA, 1995) for men, women and children, and the source follows **Klatt** (1980) and **Klatt and Klatt** (1990). The choir (several singers per note, each with its own tuning, vibrato, drift, vowel, entry and place in the stereo field), polyphony, the closed mouth, the voice types, per-note expression, the vowel drawing, the presets and sleeping are DAWning's.

**Devin Acker — MAME's uPD933**, BSD-3-Clause licence, and **Kerem Kilic — Melodee**, GPL-3.0 licence. The engine of **CZ-Top** is Melodee's, ported to JavaScript: the phase distortion, the windows, ring and noise modulation and the eight-step envelopes come from its `cz_native.c`, which is the model of the Casio CZ uPD933 chip Devin Acker wrote for MAME, and the panel —how the 144 bytes of a tone are read and written— comes from its `cz_panel.h`. The full BSD licence notice is in the engine's header. The factory tones are the 64 of the **Casio CZ-1** (Casio, 1986) as Melodee gathers them, those of the **CZ-230S** that alphacharlie turned into .syx (`CZ-Presets`) and eight CZ-101 tones by **and-kal** (`Casio_CZ101-SysExes`, public domain under the Unlicense).

**Pierre Arnaud GUYOT — Wavelet Synthesizer** (beta 0.7.1), GPL-3.0 or later, with the wavelet coefficients computed with **PyWavelets** (MIT licence). The engine of **Oktowallet** is his, as it is: the wavelet transform of the cycle, the subtractive and additive engines, the scale filter, the position window, sparsity, source phase, the morph between wavelets, the envelopes, both LFOs, the sub oscillator, portamento, the triple chorus, the delay, the reverb and the limiter; it was checked to sound the same sample by sample. Its **presets** are the 150 of that version plus the 103 that were in beta 0.4. The panel, the drawing, the step-by-step table building, per-note expression, preset levelling and sleeping are DAWning's.

**Dmitry Iv. — `@audio/filter`**, MIT licence. The house's four analogue filter models —**MOOG**, **303**, **MS-20** and **SEM**, the ones you pick in **Filtr**, **Modulor**, **Raids**, **Trashpler** and **FourMS**— come from there: they are his writing of the zero-delay-feedback topologies, ported into this file so that they filter per voice and per sample instead of per block.

With changes on the original, all measured. The loop estimate carries a **(1 − G)** factor that the transistor ladder was missing —the same library's diode ladder does carry it—, and without it the effective feedback GROWS with the cutoff: measured, the ladder with resonance at 70 % gives a −0.8 dB peak with the cutoff at 500 Hz, +2.1 at 2 kHz and **+92.4 at 6 kHz**. The **MS-20** is a **Korg 35** written here from Zavalishin, with the feedback adding through a band pass, as in the machine: the library's two-pole ladder subtracted the feedback and never went above a +0.5 dB peak. And in the **303** and the **SEM** the saturation of the stages is counted per unit of time and not per sample: as it came, it lowered their level —the 303 sounded 10 dB below the MOOG— and flattened the SEM's peak.

**Matthias Puech and Dan Green — 4ms Company**, two-clause BSD licence. **FourMS** —the instrument, and Modulor's FourMS engine, which is the same code— is a **port** of the **Ensemble Oscillator** firmware: its oscillator pairs crossfading between notes, the thirty scales, the phase twisting, the three wave benders with their tables, the cross modulation, the level balance and normalisation, and the curves of its controls, moved from fixed point to floating point. The copyright notice and the licence text are copied next to the code, in the worklet’s FOURMS banner, as the licence requires.

**CHOMPI Club**, MIT licence. Modulor's **Wave** engine is a **port** of the CHOMPI's WAVE firmware, which CHOMPI Club released as open source when it stopped making it: its wavetable oscillator —linear interpolation with no band limiting, the 960-sample crossfade on a change of frame or table and the rule that does not restart it before halfway— and its **seven factory tables**, which live inside `dawning.html` at 16 bits. The copyright notice and the licence text are copied next to the code, in the worklet's WAVE banner. The CHOMPI name and marks are not covered by the licence: WAVE is the firmware's name, and none of this is a CHOMPI Club product.

**Chompler** is the same device's **TAPE** firmware, ported from its code: the voice —variable-speed reading, voice stealing, the loop and retrigger fades—, its factory sample, the whole effects chain with the WAND and the looper's tape, checked against the original code compiled; the looper running on the bar is DAWning's own. **Chompwand** and **Chomploop** are that chain and that looper as audio effects. Its copyright notice and the licence live in the worklet's CHOMPLER banner. It is not a CHOMPI Club product either: it is based on their open firmware.

**Electrosmith**, MIT licence. Chompler's envelope is the `Adsr` from their **DaisySP** library, and the DJ filter and the 16-bit delay line derive from the DSP Electrosmith wrote for the CHOMPI.

**Robin Schmidt**, MIT licence. **3O3**'s engine is **Open303**, his TB-303 emulation, **ported** from its code: the oscillator with its tables, the TeeBee filter, the envelopes, the accent, the slide and the decimation, checked against the compiled original —with the same notes and the same knobs, the difference stays below −185 dB—. The sequencer of 3O3 and **TBStep** is DAWning's own, with the steps of Open303's `AcidPattern`. The copyright notice and the licence are in the worklet's 3O3 banner. TB-303 is a Roland trademark: none of this is a Roland product.

**Ely Erin Fox — Noob CompressorLab** and its crate **noob-electrical-components**, MIT or Apache-2.0 licence, at your choice. The **FET** and **OPTICAL** models of **Compress** and the **Stripe** are **ports** of that code, moved from Rust to JavaScript. From the FET, the feedback loop —the diode bias derived from the ratio, the threshold ladder, the ratio buttons and ALL with its offset and the supply sag— and the FET law with its distortion, from `src/dsp/fet/compressor.rs` and the crate's variable resistor. From the OPTICAL, the whole circuit: the divider with the photoresistor, the feedback, the sidechain valve, the electroluminescent panel and the T4 cell with its free and trapped carriers, from `src/dsp/opto/model.rs` and the crate's photocell. And, for **RetrAmp**’s preamps —which are also those of the **Stripe**’s INPUT—, the **VALVE**: the 610’s two-triode chain with its two voices, the gain switch law —which removes feedback from the first valve—, each triode’s curve and its constants, from `src/dsp/pre/stage.rs` and the crate’s triode; and the **transformer** all four preamps carry, from its core in the crate and the machinery around it in `stage.rs`.

With changes, all measured against the machines' published figures and explained next to the code: in the FET, the capacitor charge solved implicitly, the detector's inter-sample peak, the diodes' knee and the calibration; in the OPTICAL, the cell's generation —which was what kept the ratio short—, its attack, the share of input that LIMIT feeds in —back to the schematic's— and no valve or transformers: with the reduction at zero, the signal comes out untouched And in the VALVE, the first valve with a curve whose antiderivative has a closed form, ×4 oversampling, a coupling capacitor between the two valves and an input transformer that saturates too.

**Ronald Klarenbeek — WetCompressor**, MIT licence. Three pieces of the FET, from `source/fetcore.h`: the release memory —its two paths, changed so that an isolated hit does not release like a sustained passage—, the soft bound on the channel swing —with another curve, differentiable at zero— and the warning that the loop in discrete time has a pole that needs watching.

**Chris Johnson — Airwindows**, MIT licence. From his **Channel9** —`plugins/LinuxVST/src/Channel9/Channel9Proc.cpp`— come two pieces of **RetrAmp**’s preamps: the **dielectric**, a coupling stage whose coefficient moves with the signal, in CLASS A and DISCRETE; and the **resonant ultrasonic filter** of its SSL voice, in CONSOLE. With other numbers, measured: his gave the 1073 a second harmonic at −33 dB with 50 Hz at +20 dBu, and AMS publishes 0.07 %, −63 dB. His slew clipping and his saturation curve were not used.

**Matt Tytel — Vital**, GPL-3.0 licence, and **Yegor Suslin — vitOTT**, GPL-3.0. Vital's three-band upward and downward compressor, which vitOTT offers as a standalone effect, is the heart of **OTTer**: its envelopes, its per-band times and ratios and its default thresholds and gains, read from `src/synthesis/effects/compressor.cpp`. The gain is computed with logarithms instead of powers, which gives the same result for less work; the crossovers, the draggable display and per-band DEPTH, UP, DOWN and MIX are DAWning's.

**Calf Studio Gear** —Krzysztof Foltman, Markus Schmidt, Christian Holschuh, Thor Harald Johansen and others—, LGPL-2.1-or-later licence. Its **de-esser** (`src/modules_comp.cpp`, with the gain law of Thor's compressor) is **Deess**: the key with its high-pass and peak, the RMS or peak detector, the laxity and the knee; the SPLIT crossover, which in the original leaves a 7 dB hole at the split, is here a pair of Linkwitz-Riley filters that sum flat. Its **Transient Designer** (`src/audio_fx.cpp`, the `transients` curves) is **Transit**: the three envelopes, the attack and sustain levels and the slope limit; the band, the crossfaded lookahead and the display are DAWning's.

**The LAME project** (Mike Cheng, Mark Taylor and many others) and **Alex Zhukov**, who translated it to JavaScript (lamejs), LGPL-3.0 licence. It is the encoder of **Export** to MP3 and it is inside dawning.html as it is; its source and its licence, in `_fuentes/lamejs/`. FLAC is written by DAWning, from the public specification of the format.

**Simon Rouard, Francisco Massa and Alexandre Défossez — HTDemucs, by Meta**, MIT licence. **Separate stems** uses their model, the hybrid-transformer Demucs v4, with the weights Meta published; the model is not inside dawning.html: it is downloaded. The ONNX export is by **timcsy — demucs-web**, MIT licence, and from its `processor.js` came what goes around the model and does live here: the input spectrum, the iSTFT of the frequency branch and the split into segments. It is run by **ONNX Runtime Web**, by Microsoft, MIT licence, which is downloaded too.

**inagoy — DrumSep**, MIT licence. **Separate drums** uses their model, a Hybrid Demucs —Meta's Demucs v3, by Alexandre Défossez— trained to split a drum kit into kick, snare, cymbals and toms; the model is not inside dawning.html: it is downloaded. The ONNX export is by **splitzo**, MIT licence; what goes around the model is the same as in Separate stems, and on download DAWning changes the type of four tensors so that ONNX Runtime Web can open it.

**Rachel Bittner, Juan José Bosch, David Rubinstein, Gabriel Meseguer-Brocal and Sebastian Ewert — Basic Pitch, by Spotify**, Apache 2.0 licence (Copyright 2022 Spotify AB). **AutoMid** uses their model, `nmp.onnx`, which does live inside dawning.html, as is; from their Python code came what goes around it: the windows, the stitching and the step from activations to notes. It is run by ONNX Runtime Web.

**Lars Nieradzik — SwiftF0**, MIT licence (Copyright (c) 2025-2026 Lars Nieradzik). **AutoMid**’s **VOICE** mode follows the pitch with the SwiftF0 model, `model.onnx`, which lives inside dawning.html as is, with its licence; it is run by ONNX Runtime Web. How the curve and its vibratos are split into notes is our own.

**Stability AI — Stable Audio 3**. **Loop Kreaitor** and **Kit Kreaitor** generate with its models, which are not inside dawning.html: they are downloaded. In the browser, **Stable Audio 3 Small Music** in **lsb**’s ONNX export, with the tokenizer from **Hugging Face**’s **tokenizers.js** (Apache 2.0 licence) and ONNX Runtime Web; in **Loop Kreaitor for Mac**, Stability’s code for MLX, which the installer downloads as it is. The models come under the **Stability AI Community License**, and their text encoder, T5Gemma, under the Gemma terms of use.

**Dadabots — Underfit**, MIT licence. The panel Loop Kreaitor for Mac trains styles with: the installer downloads it as it is and starts it on your computer. Alongside it, the installer sets up Apple’s **MLX** (MIT), Astral’s **uv** (MIT or Apache 2.0) and **websockets** (BSD). None of that is inside dawning.html.

**SatyrDiamond — DawVert**, GPL-3.0 licence. The converter with which **Ableton for Mac** takes Live sets to DAWproject and back. It goes as a separate program: its installer downloads it from GitHub at a fixed commit and applies DAWning’s fixes to it, which travel inside the installer as a diff, under the same GPL-3.0, and stay in its folder next to it. DAWning runs nothing of DawVert: it talks to it over a WebSocket.

**Ableton — Link**, GPL-2.0 or later licence, and **Artem Popov — aalink**, GPL-3.0 or later. Link is Ableton’s technology for syncing tempo, phase and start between applications on the network; aalink brings it to Python. The **Ableton for Mac** installer sets them up, and that program is what speaks Link: nothing of theirs is inside dawning.html.

**elektron-firmware-tool**, MIT licence. The decompressor **SPSDrums** uses to take the samples out of the Machinedrum ROM is a JavaScript port of its `ap_depack()` (`aplib.c`), with its credit next to the code. The ROM is the user’s: there is not a single byte of it in the file.

**Bastian Karschewski — Jester Dyne Productions**, CC0 licence. The twenty-one cabinet impulse responses in **Vamp** are those of his **Jester's Brutal Pack** and **Jester's Emerald Pack**, as he published them: at 48 kHz, in 16 bits and, the Brutal ones, in their first 200 ms, which is where the sound is. CC0 does not ask to name anyone; he is named anyway. **Darwin’s Cat** gathers them in its *Cabinet IR Utility*, where they were downloaded from, with their manual and licence.

**SuperDuperAI — superduper-dsp**, MIT licence. The **ZERO LATENCY** engine of **EQRes** is a port of its `superduper-soothe` effect (`effects/superduper-soothe/`): the bank of cascaded bells, each with a filter that listens to it, and the way of sharing out what the key ducks between bells that overlap, by solving the system of their scales. With three changes, noted beside the code: the listening filter is fourth-order; the coefficients are computed every 32 samples, not every one; and 32 bands between FROM and TO instead of a fixed 24.

EQRes also carries three ideas from three other suppressors, **with none of their code**: from **DyERS**, by Thiagohgl (AGPL-3.0), comparing each frequency with its surroundings without counting the centre; from **Smoove**, by robfosterdotnet and josh-tt, the set of controls —the six-node sensitivity curve with its solo, link, balance and listening to what is removed—; and from **SC Dark**, by Polarity (GPL-3.0), the reference as a pink-noise line, the CURVE.

## 2 · Published designs, implemented from the paper

There is no one's code here: there is a paper, and an implementation of ours made from it. A paper is published for exactly that, and naming whoever wrote it is part of the deal.

- **Jon Dattorro** — *Effect Design Part 1: Reverberator and Other Filters*, JAES 1997. Revival's **PLATE** and **HALL** are his "tank", with its diffusers, its figure-of-eight loop and the seven crossed taps of his Table 2.

- **William Gardner** — *The Virtual Acoustic Room*, MIT 1992. Revival's three rooms — **ROOM S**, **ROOM M** and **ROOM L** — are his three nested-allpass reverberators.

- **John Stautner**, **Miller Puckette** and **Jean-Marc Jot** — feedback delay networks, which are what sits underneath **FDN 8**. And before all of them, **Manfred Schroeder**, who invented the allpass filter that all artificial reverberation lives on.

- **David Griesinger**, whose work at Lexicon is the lineage Dattorro's tank belongs to. Nothing of his is here, but the road goes through him.

- **Julian Parker** and **Stefano D'Angelo** — *A Digital Model of the Buchla Lowpass-Gate*, DAFx 2013. The **292** model of the lowpass gate in **HarmOSC** and **Modulor** is their circuit of the Buchla 292: the two capacitors, each mode's load resistance, the resonance with its diode and the photoresistor's law. The vactrol that drives it is the house one, with its memory.

- **Alain de Cheveigné** and **Hideki Kawahara** — *YIN, a fundamental frequency estimator for speech and music*, JASA 2002. It is how **Texcel**'s resynthesis finds a sample's fundamental before looking for its harmonics, and how **aTuna** and **Gospelia** hear the note being sung.

- **Eric Moulines** and **Francis Charpentier** — *Pitch-synchronous waveform processing techniques for text-to-speech synthesis using diphones*, Speech Communication, 1990. It is the TD-PSOLA with which **aTuna** moves the voice and **Gospelia** draws its own, without moving their formants.

- **ITU-R BS.1770** and **EBU R128** — the loudness standards: the K filter, the integrated measurement's gates, the LRA range and the true peak of **LoudIX**, and the K weighting **Texcel** uses to weigh the harmonics.

- **Roger Linn** — the swing convention DAWning's GROOVE uses is his, the one almost every drum machine inherited: the setting is the percentage of the pair's time taken by the first note.

- **Roy Gwinn**, who published the Gristleizer circuit in *Practical Electronics* in July 1975, and **Chris Carter**, who built it, modified it for Throbbing Gristle and brought to the panel the bias trimmer that was internal in the original. **Gristleler** is a model of that behaviour.

- **Jatin Chowdhury** — *Real-time Physical Modelling for Analog Tape Machines*, DAFx 2019, and with him **David Jiles** and **David Atherton** (*Theory of ferromagnetic hysteresis*, 1984), **Martin Holters** and **Udo Zölzer** (their discretisation, DAFx 2016) and **H. Neal Bertram** (*Theory of Magnetic Recording*). It is **TapeLab**’s tape: Jiles-Atherton hysteresis solved with Runge-Kutta and the playback losses. His plugin, **CHOW Tape**, is GPL-3.0 and **no code from it has been used**: it was the map, and its manual said what the parts the paper does not cover do.

- **David Yeh** and **Julius Smith** — *Discretization of the '59 Fender Bassman tone stack*, DAFx 2006: **Vamp**’s tone stack, with its closed-form coefficients and the bilinear transform. The components of the three models —those of the Bassman 5F6-A, those of the JCM800 2203 and those of a high-gain amp— are checked against the ones in Faust’s *tonestacks* library (GRAME).

- **Chin-Yun Yu** and **György Fazekas** — *Sound Matching an Analogue Levelling Amplifier Using the Newton-Raphson Method*, AES AIMLA 2025. The travel of the OPTICAL model's **Peak Reduction** —0.55 dB per step— is the one they fitted on recordings of an LA-2A, and the model's ratio was checked against their figures. None of their code, licensed MPL, has been used.

- **David Yeh**, **Jonathan Abel** and **Julius Smith** — *Simplified, physically-informed models of distortion and overdrive guitar effects pedals*, DAFx 2007: the curve of the VALVE’s triodes and that of the knee of **RetrAmp**’s other three preamps, and that of **Vamp**’s triodes. **Julian Parker**, **Vadim Zavalishin** and **Efflam Le Bivic** — *Reducing the aliasing of nonlinear waveshaping using continuous-time convolution*, DAFx 2016: the antiderivative that keeps the valves from aliasing. And **Martin Vicanek** — *Matched Second Order Digital Filters*, 2016: the ultrasonic filters of the other three.

- **The formats Romplakt reads**. **SFZ**, from its public specification; **SoundFont 2.04**, from E-mu Systems’ and Creative Labs’ specification; **DecentSampler**, from the documentation of its format, by **David Hilowitz**. Native Instruments’ **Kontakt** and **NCW** sample formats are not published: they were learned by studying **ConvertWithMoss**, by **Jürgen Moßgraber** (LGPL-3 licence), which reads them to convert libraries from one format to another, and NCW also with the notes of **monomadic**’s **ncw** project (MIT and Apache 2.0 licences), whose example samples are used to check that the decoder gives the same audio, sample for sample, as the WAV they came from. Their code was read to understand how the files are made —what each header field says, how sample paths are written, how an NCW block is packed— and Romplakt’s reader is written from scratch: there is not a single line of theirs in dawning.html.

- **Jean Laroche** and **Mark Dolson** — the phase vocoder by peak regions (1999): each peak of the spectrum moves with its whole region. It is **VariPitch**’s **PRECISE** mode, and the phase locking of Flux’s **Phase Vocoder** and **Phase Vocoder Duo**.

- **Axel Röbel** — transient processing in the phase vocoder (2003): resetting the phase where a hit starts so it does not smear. Flux’s **Phase Vocoder Duo** does it on every hit Percussive finds.

- **Carol Krumhansl** and **Edward Kessler** — the key profiles (1982) **HarmoClip** and **Loop Kreaitor** use to decide which key a melody or a loop is in.

- **Paul Kellet** — the filter that turns white noise **PINK** in **TonGen**.

- **DAWproject** — the open interchange format by **Bitwig** and **PreSonus** (MIT licence). Export and import DAWproject are written from its documentation and checked against its schemas; not a line of its code is inside.

- **Novation** — the **Launchpad** programmer’s reference guides: the messages the Launcher uses to light them and read their buttons.

- **Model Context Protocol** — the open specification published by **Anthropic** through which an AI agent talks to a program. The server in the **mcp** folder implements it from its text —JSON-RPC 2.0 over standard input and output— without its official library, and the bridge to the page is a WebSocket written from the IETF’s **RFC 6455**.

**Reilly Spitzfaden** deserves a separate mention. Their **RSAlgorithmicVerb** is what led to these algorithms and where the idea of gathering them into one machine comes from; Revival follows their selection. **None of their code was used**: it is implemented from the papers — from C++ and JUCE to an AudioWorklet there is no port to be had.

## 3 · Machines that served as models

From these there is neither code nor data: there are ears, manuals and, where possible, measurements. They are models of **behaviour**, not emulations verified against the hardware, and each article says what is measured and what is a judgement by ear.

- **S950** — the colour of **MyCrush** and the `s950` fluxing algorithm: sample-and-hold with no filter in front, the six-pole filter that tracks the sample rate and its rule of dividing by 2.5 rather than by 2.

- **Moog MF-103 12-Stage Phaser** — **Desphas**: twelve stages switchable to six, six octaves of sweep and an LFO that reaches audio rate.

- **Electro-Harmonix Deluxe Electric Mistress** — **Flangelico**, with its MATRIX mode, which is what sets it apart from any other flanger.

- **Korg 01/W** (1991) — Modulor's **WAVESHAPER** and **Uranus**, which is that waveshaper as a standalone effect: its idea of using single-cycle waves as transfer functions. The twelve curves here are our own; the 01/W's have never been published.

- **Yevgeny Murzin**'s **ANS** (Moscow, 1958), named after **Alexander Nikolayevich Scriabin** — **ANS58**: the mastic plate you scrape, the 720 tones at 1/72 of an octave and the twenty photocells.

- **Friedrich Trautwein**'s **Trautonium** (1930) and **Oskar Sala**'s **Mixtur-Trautonium** — **Mixtronium**: subharmonics by frequency division, mixtures of four divisors switched by foot, saturating formants and the Schlagwerk. The architecture, from the technical description published by **Doepfer**.

- **Technos Acxel** (Quebec, 1987) — **Texcel**: additive resynthesis, the cells of sine and envelope —32 per voice and 256 in all, its stock configuration's— and the idea of the **Grapher**, the grid of lights the sound is drawn on. The analysis, the scales and the templates are our own.

- **Befaco Noise Plethora** — Modulor's **NPlethora** engine: its thirty programs in three banks, with their names and what their X and Y controls do. The programs are by the **Befaco** team, with firmware by **Jeremy Bernstain**, **Julia Mugica** and **Ivan Paz**. Its code carries share-alike licences and has not been used here: each program was written from its description in the user manual, so NPlethora sounds like the family of each one and not like the module's exact waveform. In Modulor the program sits on Model, X on Timbre and Y on Colour, and the note tunes it.

- **Elektron Model:Cycles** — **FMDrums**, with its CHORD machine, and Modulor's Chord slot: fixed-topology machines with four macros, which is what makes eight parts fit on one panel.

- **Verbos Electronics Harmonic Oscillator** and **Buchla**'s lowpass gates — **HarmOSC**: eight partials on faders and a vactrol LPG with asymmetric memory.

- **Roland TR-808** and **TR-909** and the **LinnDrum** — **BasicBeat**'s modelled kits, generated in code, and the GROOVE's swing machines.

- **Harald Bode** and his frequency shifter, which **Moog** made as the **1630** — **Fluxova**: the two outputs, UP and DOWN, and the control that mixes them.

- **Marbles** by **Mutable Instruments** — the idea of *jitter*, which takes the grid all the way to free time, and of *déjà vu*, which turns randomness into a loop: Glitcheler’s QUANTIZE and DÉJÀ VU.

- **Roland RE-201 Space Echo** — **Dublay**: one tape with three heads at fixed ratios that move together with the motor's speed, feedback that goes through the tape and gets dirtier, and the spring. Here the heads and the spring are separate, instead of the twelve positions of the original selector.

- **Moog moogerfooger MF-104Z** and **MF-104M** — **Brigadier**: the buckets that move at the pace of a clock between two filters and a compander, the SHORT and LONG ranges, feedback that sustains at 8 and the external loop, which here carries a ring modulator in the manner of the **MF-102** or a ladder in the manner of the **MF-101**; from the MF-104M, the time LFO. Written from its manual and its published figures.

- **UREI / Universal Audio 1176** and **Teletronix LA-2A** — the **FET** and **OPTICAL** models of Compress and the Stripe: the FET law, the timings and the ratio buttons of the one, and the optical cell with its memory of the other, measured against what their manuals and the people who have measured them publish.

- **Neve 1073**, **API 312**, **Universal Audio 610** and the **SSL 4000 E** channel — **RetrAmp**’s four preamps, CLASS A, DISCRETE, VALVE and CONSOLE: their levels, their distortion and their response, checked against what AMS Neve, API, Universal Audio and SSL publish and against the measurements of Sound On Sound and Tape Op.

- **Elektron Machinedrum SPS-1 UW** — **SPSDrums**: its machines, each pad’s track and its factory kits. It was tuned by comparing it with the real firmware running in the **Gearmulator** emulator, in **Joe Landers**’ Machinedrum and Monomachine branch (GPL-3.0); the emulator is a separate tool and nothing of it is in dawning.html.

- **Fender Bassman 5F6-A** and **Marshall JCM800 2203** — **Vamp**’s AMERICAN and BRITISH models: how many triodes they have, their tone stack and their power valves. The MODERN is no amp in particular: it is the recipe of high-gain amps.

- **Lexicon 224**, **EMT 140** and the plates and springs of always, which are what Revival's algorithms are talking about.

**Trademarks.** Every product and company name here belongs to its owner and is used only to say **what was learned from what**. None of these companies is connected with DAWning, endorses it, or took part in it. Where something is a model and not a verified emulation, its own article says so.

**And one thing that is not code but is just as appreciated:** the public documentation of the Web Audio API, and the notes of everyone who has bothered to write in the open about why something sounds the way it does. Half a dozen decisions in dawning.html come from there.

## 4 · Links

Where each thing lives, to read it in its own place. They open in another tab.

### Code and data that live inside dawning.html

- **Mutable Instruments** — Braids, Peaks, Warps, Rings, Plaits, Clouds, Beads, Elements and Marbles: [github.com/pichenettes/eurorack](https://github.com/pichenettes/eurorack)

- **stmlib** — Mutable Instruments’ shared library: [github.com/pichenettes/stmlib](https://github.com/pichenettes/stmlib)

- **Dead Man's Catch** — Tim Churches’ Peaks firmware: [github.com/timchurches/Mutated-Mutables](https://github.com/timchurches/Mutated-Mutables)

- **@audio/filter** — the four analogue filters: [github.com/audiojs/filter](https://github.com/audiojs/filter)

- **Ensemble Oscillator** — 4ms’ firmware: [github.com/4ms/enosc](https://github.com/4ms/enosc)

- **CHOMPI** — the TAPE and WAVE firmwares: [github.com/CHOMPI-Club/CHOMPI](https://github.com/CHOMPI-Club/CHOMPI)

- **DaisySP** — by Electrosmith: [github.com/electro-smith/DaisySP](https://github.com/electro-smith/DaisySP)

- **Noob CompressorLab** — and its components crate: [github.com/Noob-Audio-Engineering/noob-compressorlab](https://github.com/Noob-Audio-Engineering/noob-compressorlab) · [github.com/Noob-Audio-Engineering/noob-electrical-components](https://github.com/Noob-Audio-Engineering/noob-electrical-components)

- **WetCompressor** — by Ronald Klarenbeek: [github.com/yonie/WetCompressor](https://github.com/yonie/WetCompressor)

- **Airwindows** — by Chris Johnson: [github.com/airwindows/airwindows](https://github.com/airwindows/airwindows)

- **Basic Pitch** — by Spotify: [github.com/spotify/basic-pitch](https://github.com/spotify/basic-pitch)

- **SwiftF0** — by Lars Nieradzik: [github.com/lars76/swift-f0](https://github.com/lars76/swift-f0)

- **demucs-web** — by timcsy, what goes around the model: [github.com/timcsy/demucs-web](https://github.com/timcsy/demucs-web)

- **elektron-firmware-tool** — the ROM decompressor: [github.com/mischa85/elektron-firmware-tool](https://github.com/mischa85/elektron-firmware-tool)

- **Jester Dyne Productions** — Vamp’s IRs: [jester-dyne-productions.com](https://www.jester-dyne-productions.com) · and **Darwin’s Cat**, which gathers them: [darwinscat.com/sound-utils/cabinet-ir-utility](https://darwinscat.com/sound-utils/cabinet-ir-utility)

- **superduper-dsp** — by SuperDuperAI, the bank in EQRes: [github.com/fortunto2/superduper-dsp](https://github.com/fortunto2/superduper-dsp) · and the three ideas, without their code: **DyERS** [github.com/Thiagohgl/DyERS-dynamic-resonance-suppressor](https://github.com/Thiagohgl/DyERS-dynamic-resonance-suppressor) · **Smoove** [github.com/josh-tt/smooveplugin](https://github.com/josh-tt/smooveplugin) · **SC Dark** [github.com/polarity/plugin.nih.polarity-sc-dark](https://github.com/polarity/plugin.nih.polarity-sc-dark)

- **LXR** — by Erica Synths, the LXRDrums engine: [github.com/erica-synths/lxr-desktop-app](https://github.com/erica-synths/lxr-desktop-app)

- **Open303** — by Robin Schmidt, the 3O3 engine: [github.com/RobinSchmidt/Open303](https://github.com/RobinSchmidt/Open303)

- **Pure Data** — by Miller Puckette and others, what runs inside PdFX: [github.com/pure-data/pure-data](https://github.com/pure-data/pure-data)

- **libpd**: [github.com/libpd/libpd](https://github.com/libpd/libpd)

- **cyclone**: [github.com/porres/pd-cyclone](https://github.com/porres/pd-cyclone)

- **ELSE** — by Alexandre Torres Porres: [github.com/porres/pd-else](https://github.com/porres/pd-else)

- **msfa** — by Google, the Bishop FM engine: [github.com/google/music-synthesizer-for-android](https://github.com/google/music-synthesizer-for-android)

- **Dexed** — by Pascal Gauthier: [github.com/asb2m10/dexed](https://github.com/asb2m10/dexed)

- **Wavelet Synthesizer** — by Pierre Arnaud GUYOT, the engine of Oktowallet: [github.com/PierreArnaudGUYOT/Free-Wavelet-Synthesizer-VST](https://github.com/PierreArnaudGUYOT/Free-Wavelet-Synthesizer-VST) · the copy with its whole history, where it comes from: [github.com/luginf/Free-Wavelet-Synthesizer-VST](https://github.com/luginf/Free-Wavelet-Synthesizer-VST) · the paper, with its DOI: [doi.org/10.5281/zenodo.23431760](https://doi.org/10.5281/zenodo.23431760)

- **PyWavelets** — the wavelet coefficients: [github.com/PyWavelets/pywt](https://github.com/PyWavelets/pywt)

- **Melodee** — by Kerem Kilic: [github.com/keremimo/melodee](https://github.com/keremimo/melodee)

- **MAME (uPD933)** — by Devin Acker and the MAME authors: [github.com/mamedev/mame](https://github.com/mamedev/mame)

- **CZ-Presets** — by alphacharlie, the CZ-230S tones: [github.com/alphacharlie/CZ-Presets](https://github.com/alphacharlie/CZ-Presets)

- **Casio_CZ101-SysExes** — by and-kal: [github.com/and-kal/Casio_CZ101-SysExes](https://github.com/and-kal/Casio_CZ101-SysExes)

- **ZynAddSubFX** — by Nasca Octavian Paul and its authors, Padsoniq's PADsynth algorithm: [github.com/zynaddsubfx/zynaddsubfx](https://github.com/zynaddsubfx/zynaddsubfx)

- **setBfree** — by Fredrik Kilander, Robin Gareus, Ken Restivo and Will Panther, Borg's engine and its registrations: [github.com/pantherb/setBfree](https://github.com/pantherb/setBfree)

- **OB-Xf** — by Surge Synth Team, Obi's engine and its patches: [github.com/surge-synthesizer/OB-Xf](https://github.com/surge-synthesizer/OB-Xf)

- **OB-Xd** — by discoDSP, whose banks Obi reads: [github.com/reales/OB-Xd](https://github.com/reales/OB-Xd)

- **SIMDe** — by Evan Nemerson and others, which Obi is built with: [github.com/simd-everywhere/simde](https://github.com/simd-everywhere/simde)

- **sst-basic-blocks and sst-cpputils** — by Surge Synth Team, which Obi is built with: [github.com/surge-synthesizer/sst-basic-blocks](https://github.com/surge-synthesizer/sst-basic-blocks) · [github.com/surge-synthesizer/sst-cpputils](https://github.com/surge-synthesizer/sst-cpputils)

- **LAME** — the MP3 encoder: [sourceforge.net/projects/lame](https://sourceforge.net/projects/lame/)

- **lamejs** — by Alex Zhukov: [github.com/zhuker/lamejs](https://github.com/zhuker/lamejs)

- **Vital** — by Matt Tytel, the OTTer compressor: [github.com/mtytel/vital](https://github.com/mtytel/vital)

- **vitOTT** — by Yegor Suslin: [github.com/edgjj/vitOTT](https://github.com/edgjj/vitOTT)

- **Calf Studio Gear** — the Deess de-esser and the Transit shaper: [github.com/calf-studio-gear/calf](https://github.com/calf-studio-gear/calf)

- **CRT-4** — by devrvega, the Retrochips engine: [github.com/devrvega/CRT-4](https://github.com/devrvega/CRT-4)

- **AMB-1** — by Charles Vestal, which CRT-4 is built on: [github.com/charlesvestal/fm1-amb](https://github.com/charlesvestal/fm1-amb)

- **Felucca** — by Leo Kuroshita (Hügelton Instruments): [github.com/hugelton/Felucca](https://github.com/hugelton/Felucca)

- **reSID** — by Dag Lem, the Retrochips SID’s combined waveforms: [github.com/libsidplayfp/resid](https://github.com/libsidplayfp/resid)

- **Melodee** — by Kerem Kilic, where they come packed from: [github.com/keremimo/melodee](https://github.com/keremimo/melodee)

- **Felucca** — by Leo Kuroshita / Hügelton Instruments, the VOICE engine behind Chorail: [github.com/hugelton/Felucca](https://github.com/hugelton/Felucca)

- **Orbital elements of the planets** — by E. M. Standish (JPL), “Keplerian Elements for Approximate Positions of the Major Planets”, and the Moon with the short formula of the Astronomical Almanac: DataMod's PLANETS: [ssd.jpl.nasa.gov/planets/approx_pos.html](https://ssd.jpl.nasa.gov/planets/approx_pos.html)

### What is downloaded or installed when used

- **Demucs** — Meta’s model (the original repository, archived, is facebookresearch/demucs): [github.com/adefossez/demucs](https://github.com/adefossez/demucs)

- **demucs-web-onnx** — the model Separate stems downloads: [huggingface.co/timcsy/demucs-web-onnx](https://huggingface.co/timcsy/demucs-web-onnx)

- **DrumSep** — by inagoy: [github.com/inagoy/drumsep](https://github.com/inagoy/drumsep) · and in ONNX, the model Separate drums downloads: [huggingface.co/splitzo/drumsep](https://huggingface.co/splitzo/drumsep)

- **ONNX Runtime** — by Microsoft: [github.com/microsoft/onnxruntime](https://github.com/microsoft/onnxruntime)

- **Stable Audio 3** — by Stability AI, and its models: [github.com/Stability-AI/stable-audio-3](https://github.com/Stability-AI/stable-audio-3) · [huggingface.co/stabilityai/stable-audio-3-optimized](https://huggingface.co/stabilityai/stable-audio-3-optimized)

- **Stable Audio 3 Small Music en ONNX** — by lsb, the one that runs in the browser: [huggingface.co/lsb/stable-audio-3-small-music-onnx](https://huggingface.co/lsb/stable-audio-3-small-music-onnx)

- **tokenizers.js** — by Hugging Face: [github.com/huggingface/tokenizers.js](https://github.com/huggingface/tokenizers.js)

- **Underfit** — by Dadabots: [github.com/dada-bots/underfit](https://github.com/dada-bots/underfit)

- **MLX** — by Apple: [github.com/ml-explore/mlx](https://github.com/ml-explore/mlx)

- **uv** — by Astral: [github.com/astral-sh/uv](https://github.com/astral-sh/uv)

- **DawVert** — by SatyrDiamond: [github.com/SatyrDiamond/DawVert](https://github.com/SatyrDiamond/DawVert)

- **Link** — by Ableton: [github.com/Ableton/link](https://github.com/Ableton/link); **aalink** — by Artem Popov: [github.com/artfwo/aalink](https://github.com/artfwo/aalink)

- **websockets** — for Python: [github.com/python-websockets/websockets](https://github.com/python-websockets/websockets)

- **EarthScope, GEOFON (GFZ) and ORFEUS** — DataMod's seismic stations, open data citing their network (IU, II, GE, NL): [service.earthscope.org](https://service.earthscope.org) · [geofon.gfz.de](https://geofon.gfz.de) · [www.orfeus-eu.org](https://www.orfeus-eu.org)

- **EMSC** — DataMod's earthquakes, CC BY 4.0: [www.seismicportal.eu](https://www.seismicportal.eu)

- **CelesTrak** — DataMod's orbital elements: [celestrak.org](https://celestrak.org)

- **Open-Meteo** — DataMod's swell, CC BY 4.0, free for non-commercial use: [open-meteo.com](https://open-meteo.com)

- **NOAA SWPC** — DataMod's space weather, public domain: [services.swpc.noaa.gov](https://services.swpc.noaa.gov)

- **NOAA Tides and Currents** — DataMod's tides, public domain: [tidesandcurrents.noaa.gov](https://tidesandcurrents.noaa.gov)

- **Wikimedia** — DataMod's edits (the MediaWiki API and EventStreams): [stream.wikimedia.org](https://stream.wikimedia.org) · [www.mediawiki.org/wiki/API:RecentChanges](https://www.mediawiki.org/wiki/API:RecentChanges)

### Read to learn from, without using their code

- **Faust tonestacks** — by GRAME (LGPL-2.1): [github.com/grame-cncm/faustlibraries](https://github.com/grame-cncm/faustlibraries/blob/master/tonestacks.lib)

- **CHOW Tape** — by Jatin Chowdhury (GPL-3.0): [github.com/jatinchowdhury18/AnalogTapeModel](https://github.com/jatinchowdhury18/AnalogTapeModel)

- **RSAlgorithmicVerb** — by Reilly Spitzfaden (GPL-3.0): [github.com/reillypascal/RSAlgorithmicVerb](https://github.com/reillypascal/RSAlgorithmicVerb)

- **Noise Plethora** — by Befaco (CC BY-NC-SA): [github.com/Befaco/Noise_plethora](https://github.com/Befaco/Noise_plethora)

- **ConvertWithMoss** — by Jürgen Moßgraber (LGPL-3.0): [github.com/git-moss/ConvertWithMoss](https://github.com/git-moss/ConvertWithMoss)

- **ncw** — by monomadic: [github.com/monomadic/ncw](https://github.com/monomadic/ncw)

- **4a2a** — by Chin-Yun Yu and György Fazekas (MPL-2.0): [github.com/aim-qmul/4a2a](https://github.com/aim-qmul/4a2a)

- **Gearmulator** — Joe Landers’ Machinedrum branch (GPL-3.0): [github.com/joelanders/gearmulator-md-mm](https://github.com/joelanders/gearmulator-md-mm)

- **klattsch** — by Tony Gies (MIT), the design VOICE follows: [github.com/tgies/klattsch](https://github.com/tgies/klattsch)

### Specifications and formats

- **DAWproject** — by Bitwig: [github.com/bitwig/dawproject](https://github.com/bitwig/dawproject)

- **Model Context Protocol** — the specification: [modelcontextprotocol.io/specification](https://modelcontextprotocol.io/specification)

- **RFC 6455** — the WebSocket protocol: [datatracker.ietf.org/doc/html/rfc6455](https://datatracker.ietf.org/doc/html/rfc6455)

- **SFZ** — the format: [sfzformat.com](https://sfzformat.com/)

- **DecentSampler** — the format guide: [decentsampler-developers-guide.readthedocs.io](https://decentsampler-developers-guide.readthedocs.io/en/latest/)

`
},

'mfx-que-son': { t: 'What a MIDI device is', busca: 'midi device midi effect notes chain before instrument transform generate clip record what is',
h: `

A **MIDI device** does not touch the sound: it touches the **notes**, before they reach the instrument. It transposes, arpeggiates, builds chords, pulls sequences out of nothing. What comes out of it is another list of notes, and that is the one that sounds.

## The eighteen

In the browser they come in two groups: **Utilities**, which change the notes they receive, and **Sequencers**, which put notes in time —they arpeggiate, program or generate rhythms and melodies—.

## Utilities

- **Chordie** — adds up to eight more voices to each note and turns it into a chord.

- **Entropy** — changes the pitch of notes at random, or drops some.

- **MIDI Scout** — changes nothing: it shows what passes through it, for diagnosis.

- **NoteLungo** — changes the length: fixes it to a note value, shortens or lengthens it.

- **Notecho** — repeats every note in tempo-synced echoes that fade and can climb or fall through the scale.

- **PdMIDI** — a Pure Data patch that does with the notes whatever the patch says.

- **Pitchie** — transposes.

- **Scaler** — fits the notes into a scale and moves them by its degrees.

- **Velour** — controls the velocity: fixes it, bends it, compresses it or draws it at random.

## Sequencers

- **ARPeg** — arpeggiator: turns chords into single notes in time.

- **AuralBeats** — a four-voice rhythm sequencer whose voices come out of a ratio; with an irrational one, the pattern never repeats.

- **AuralStep** — a four-voice melody sequencer: one ratio says when each voice plays and another which note, in the project’s key.

- **EuclidBeats** — an eight-part euclidean sequencer, each part with its own drum machine pad, shown as concentric rings.

- **GridBeats** — an eight-row step sequencer, for programming rhythms.

- **SQStep** — a melodic step sequencer, one note per step, in the manner of the Korg SQ1.

- **ReichStep** — an eight-voice phasing sequencer: the same pattern out of phase, as in *Clapping Music*.

- **TBStep** — a step sequencer in the manner of the TB-303, with accent and slide.

- **TuringStep** — a generative sequencer: a sequence that repeats or keeps mutating.

## Its own chain, and only on MIDI tracks

It is the only class of device with a chain **separate** from the audio one, and the only one that exists **only on MIDI tracks**: on an audio track there are no notes to transform, and on a return or the master there are none either. On the **Devices** tab they sit furthest left, ahead of the instrument, which is the order in which they work.

They chain: each one takes the previous one's list of notes and gives back another. An **ARPeg** after a **Chordie** arpeggiates the chord Chordie has just built; the other way round, Chordie would build a chord on every note of the arpeggio. That is two different pieces of music out of the same two devices, which is why they can be reordered like the audio ones. The **switch** in its header skips one without removing it, and `⌫` with it selected deletes it along with its lanes.

## They have no node

A MIDI device **never goes through the audio thread**. The engine hands it a copy of its parameters on every segment it schedules and it answers with notes, and two things follow from that: its controls **automate** like any other device's, and a MIDI device **cannot be a modulator** —with no node there is nowhere to write to another device from—, which is why modulators live in the audio chain and not here.

## The clip is untouched

What they transform is what **sounds**, not what is written: the clip keeps its notes and the MIDI editor shows them as they are. Remove the device and the track is back to what it was. And **recording** from the keyboard writes down what **you** play, not what the device made of it — otherwise recording with an arpeggiator on would leave the arpeggio written into the clip and arpeggiated again on playback.

## What you play, too

The notes that reach the track from a **MIDI keyboard** —or from the Push pads— go through the same chain: an **ARPeg** arpeggiates what you hold down, a **Chordie** builds the chord on every key and a **Pitchie** transposes it. With the transport running, the arpeggio falls on the project grid and follows the groove; stopped, it runs at the project tempo and its first step sounds as soon as you press —a few milliseconds later, just enough to gather the notes of the chord—. The ones that generate and the **MIDI Scout** do not act on what you play: what they generate already plays with the transport, and the Monitor already shows what arrives from the keyboard.

What you play and what the clips play go through the chain separately: with a clip playing and the keyboard at the same time, an arpeggiator makes two arpeggios. When you release a key, the arpeggio may still play the step that fell in the next hundredths of a second, which was already scheduled. **Stop** releases what **Hold** is holding, and starting or stopping the transport with keys held plays the chord again from that moment.

**Velour**, **NoteLungo**, **Entropy** and **Scaler** also act on what you play. With a Length set, **NoteLungo** makes each key sound for that note value even if you keep it held; without one, the note lasts as long as the key does. With a **Notecho**, the echoes of a key keep sounding after you let go of it.

## The ones that generate

Eight need nothing coming in: **AuralBeats**, **AuralStep**, **EuclidBeats**, **SQStep**, **ReichStep**, **TBStep**, **TuringStep** and **GridBeats** **generate** notes on their own and **add** them to whatever comes in, so a track without a single clip sounds. If the project has no clips, **exporting** renders eight bars, so that what they generate can be heard. All eight have **Dump to clip**, which turns what they are playing into an editable MIDI clip.

## And they go out over MIDI too

They sit ahead of the instrument, whichever it is. If the track has no instrument and plays an **external device**, what reaches the cable is the notes **already transformed**: the arpeggio, the chord and the sequence go out just as they would sound inside. It is described under **External MIDI instruments**.` },

'mfx-monitor': { t: 'MIDI Scout', busca: 'midi monitor monitor midi events note on off velocity aftertouch pressure control cc pitch bend diagnostics',
h: `

It modifies nothing: it shows what passes through it. It is the MIDI chain's diagnostic tool — to find out whether the keyboard really sends what you think, on which channel, and with what values.

## What it logs

- **Note on** and **note off**, with the note by name and number and its velocity.

- **Pressure**: channel aftertouch and polyphonic aftertouch, which are two different messages and are told apart here.

- **Control** (CC), with the controller's name when it is one of the well-known ones —modulation, sustain, expression, brightness…—.

- **Pitch bend**, with its 14-bit value centred on zero, from −8192 to +8191.

- **Others**: program change and the rest of the channel and system messages. It ships off. The **MIDI clock** —clock, start, stop, continue and song position— does not arrive here: DAWning's clock picks it up, as described in **The MIDI menu**.

## Where each event comes from

Each line carries its number, the position, the message type, the channel, the note or controller and the value. The last column says the source: **ext** is the external MIDI port, **clip** is the arrangement's notes as they come out of whatever MIDI devices sit *earlier* in the chain, and **key** is the MIDI editor's keyboard. Putting one monitor before and another after an arpeggiator shows exactly what goes in and what comes out.

What arrives through the external port goes to the first **armed** MIDI track or, if none is armed, to the selected one: the monitor has to be on that track to see it. And a message you have **mapped** to a control is kept by that control, so it reaches neither the track nor the monitor.

The arrangement's events are logged with their position in **bar.beat.division**; the ones arriving live, with the playhead's position at that moment. The arrangement's notes are scheduled ahead of time, so the list runs slightly ahead of what you hear.

## The filters are on input

What you switch off is not stored, not merely hidden: switching Control off while you move the modulation wheel leaves the list clean instead of filling it with lines you would then have to search through. The last 300 lines are kept: the counter on the header says how many there are and **CLEAR** empties the list. The **Channel** control lets a single channel through, or all of them on ALL, and **PAUSE** freezes the list: while it is PAUSED nothing is logged.

The MIDI input plays **notes** and understands *all notes off* and *all sound off*, which are the panic key on many controllers. Channel pressure, the pitch wheel and CCs 1 and 11 are used live only by the **Mixtronium**; the other controls move a control only if you map them, as **The MIDI menu** describes. The monitor sees them, and serves to check that your controller is sending them.

Every note sounding live is noted by **input, channel and pitch**: the same key on two channels, or two keyboards playing the same note at once, do not tread on each other, and a second *note on* over a voice that is still alive closes it before opening the new one. None is left sounding until you press Stop.
`,
notas: {
notas: 'Logs note on and note off.',
cc: 'Logs control changes (CC).',
at: 'Logs pressure, both channel and polyphonic.',
bend: 'Logs the pitch wheel.',
otros: 'Logs program change and the rest of the channel and system messages. Off by default. The MIDI clock does not arrive here.',
canal: 'Filters by MIDI channel. On ALL it does not filter.',
pausa: 'Freezes the list without clearing it, so you can read it at leisure. What arrives while PAUSED is not logged.'
} },

'mfx-velour': { t: 'Velour', busca: 'velour velocity dynamics curve compress expand range fixed chance humanize keyboard notes',
h: `

It touches only the **velocity** of the notes —how hard or soft they are played— before they reach the instrument: it fixes it, bends it, compresses or expands it, fits it into a range or adds a little chance. It does not touch when a note starts, how long it lasts or its pitch. With everything in place, the notes pass through as they are.

## What each thing does, in this order

- **Fixed** — above 0, every note comes out at that velocity, however it arrives. At OFF, each note keeps its own.

- **Drive** — a curve. With positive values the middle velocities rise towards the loud end; with negative ones they sink towards the soft end. 1 and 127 stay where they are.

- **Dynamics** — positive compresses: it brings all velocities towards the middle, and at the extreme makes them almost equal. Negative expands: it pushes soft ones away from loud ones.

- **Min** and **Max** — the output range. They do not clip: they rescale the whole input range to fit between the two, so two different velocities stay different. The order does not matter: the lower of the two is the floor.

- **Chance** — how far each note moves up or down, at random; at 100 %, up to about 63 velocity points. The **Seed** decides it together with the note's position, so the same stretch sounds the same every time you play it and what you export is what you hear.

It also acts on what you play on a keyboard. A key's velocity is decided when you press it, so what Velour does is heard from the first note.`,
notas: {
fija: 'A fixed velocity for every note. At OFF each note keeps its own.',
drive: 'The velocity curve: positive raises it towards the loud end, negative towards the soft end. 1 and 127 do not move.',
din: 'Positive compresses velocities towards the middle; negative expands them, pushing soft away from loud.',
piso: 'The softest velocity that can come out. It rescales the whole range, it does not clip it.',
techo: 'The loudest velocity that can come out.',
azar: 'How much each note varies, at random, up or down. At 100 %, up to about 63 points.',
seed: 'Seed of the chance: the same seed always gives the same result.'
} },

'mfx-notelungo': { t: 'NoteLungo', busca: 'notelungo length duration note length gate staccato legato overlap figure long short notes',
h: `

It touches only the **length** of the notes: it fixes it to a note value, shortens or lengthens it in proportion, or adds or takes away time. It does not touch when a note starts, its pitch or its velocity. With everything in place, the notes pass through as they are.

## The three controls, in this order

- **Length** — ORIGINAL leaves the length of each note. With a note value —from 1/32 to a whole note, 1/1— every note lasts that, however it arrives.

- **Gate** — multiplies the above, from 5 to 400 %. At 50 %, each note lasts half as long: staccato.

- **Add** — adds or takes away thirty-seconds of a beat, from −16 to +16 (up to two beats). Positive makes notes overlap the next one, which is how you get a legato; negative shortens them by the same amount whatever their length. It never goes below an audible minimum.

With a keyboard, without a Length the key sounds as long as you hold it down: Gate and Add do not touch it, because nobody knows how long it will last. With a Length set, the key sounds for that note value, whether you let go before or after.`,
notas: {
lon: 'A fixed length for every note, from 1/32 to a whole note. ORIGINAL leaves each one as it is.',
gate: 'Multiplies the length, from 5 to 400 %.',
suma: 'Adds or takes away thirty-seconds of a beat from the length. Positive makes notes overlap.'
} },

'mfx-notecho': { t: 'Notecho', busca: 'notecho note echo repeat repeats delay midi feedback degrees scale dub bounce',
h: `

It repeats every note it receives at a note value of the tempo, like a delay that repeats the **note** instead of the sound: the instrument plays each echo again, with its attack, which is why it can sound at another pitch or go through the next device in the chain.

## The controls

- **Time** — how often an echo sounds, as a note value: from 1/32 to a whole note, with triplets (T) and dotted values (.). It follows the project tempo.

- **Echoes** — how many times the note repeats, from 1 to 16.

- **Feedback** — how much velocity each echo keeps from the one before. At 60 %, a note at 100 gives echoes at 60, 36 and 22; at 100 % they are all equally loud. An echo that drops below 1 no longer sounds, and neither do the ones after it.

- **Degrees** — how many degrees of the **project scale** each echo rises (or falls, when negative) from the one before. With the Chromatic scale a degree is a semitone; with a seven-note scale, 7 is an octave. A note outside the scale keeps its accidental. An echo that would go off the MIDI keyboard does not sound.

- **Original** — ON plays the incoming note and its echoes; OFF, only the echoes, so everything that passes through shifts by one note value.

## How long an echo lasts

As long as the note, up to 95 % of the note value: that way an echo never steps on the next one. With **Degrees** at 0 the echoes land on the same key, and the original note gets that limit too: a whole note with eighth echoes sounds like a long eighth followed by its echoes. The same goes for a keyboard: the key sounds for that note value even if you keep it held. With Degrees other than 0 each echo lands on another key and the original lasts as long as it lasts.

## With the clip, the loop and the keyboard

The echo comes from each note, not from what played before, so what you hear is what gets exported. The echoes of a clip's last notes sound after the clip ends. With a keyboard, the echoes go on after you let go of the key; **Stop** cuts them.

Before an **ARPeg**, the arpeggiator sees the echoes as incoming notes; after it, it repeats each step of the arpeggio. Before **Chordie**, each echo becomes a chord.
