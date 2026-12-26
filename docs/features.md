# Features

A tour of what DAWning 0.9 does. Every device and feature has its own article, in much more detail, inside the app: **Reference guide** in the menu bar.

![The reference guide](images/reference-guide.png)

## The studio

- **Arrangement** with audio and MIDI tracks, group tracks, returns, a transpose track and markers with a tempo map.
- **Launcher**: clip slots and scenes, follow actions, quantised launching, recording into slots and overdub.
- **Mixer** with inserts, PRE and POST sends, returns, groups, VCA-style links, Drum Aux outputs (any drum pad on its own track) and full latency compensation.
- **Device chains**: MIDI devices, then the instrument, then audio effects, reorderable, with A/B compare, presets and parallel **Chains** that split by bands, mid/side or transient and body.
- **MIDI editor**: piano roll and drum mode, step input and spray, note operators, quantise and humanise, scale folding, MIDI transformers, velocity, CC and pitch-bend lanes, and per-note expression (MPE).
- **Audio editor** with six time-stretching ("fluxing") engines, including one that slices drums at their hits, one that varies pitch with tempo like a turntable and a 12-bit sampler colour; flux markers, comping, strip silence, and fades and crossfades with four curves, drawn on the clip.
- **Automation** lanes on any control, automation inside clips, and automation recording.
- **Groove** applied project-wide, scales and "scale only" mode, and a project clock in bars, time or SMPTE.
- **Freeze and flatten**, **Capture MIDI**, track delay, and project and channel templates.
- **Recording** from every input of your interface, with take recording and the native recorder in DAWning (Mac).
- **Export** to WAV, FLAC and MP3, stems, MIDI, DAWproject, **AAF** (Pro Tools, Media Composer, Premiere, Resolve), Ableton Live sets (through DawVert, with DAWning's instruments and effects as their nearest Live devices) and **Bouncing Remix**, an HTML player of your track part by part that anyone can remix in a browser.
- **Five themes** (Cream, Graphite, Night, Atari and Amiga), eight house colours, five styles each for knobs, faders and waveforms, and the interface in English, Spanish or Catalan.

## A project with memory

- **Log**: every step since the project was created, with who did it (you or an agent) and when. Go back to any moment, replay how the track was made, and branch from the past without losing the present.
- **Catch-up**: a short written summary of each work session, with a note to yourself for next time and a play button for the stretch you worked on most.
- **Recipes**: a device, a channel or the whole mix as readable text that DAWning can rebuild exactly.
- Automatic copies, recent projects, and `.dawnpack` packages that carry the audio along with the project.

## DUSKing, the mastering suite

**Window ▸ DUSKing** opens a second program next to DAWning, with its own window and audio engine.

- **The album**: songs from audio files or DAWning projects, with their order, gaps, crossfades, fades, trims and level, saved as a `.dusking`.
- **Effects** on each song, on the master or only on what you monitor: DAWning's own and, in the native apps, your plugins. Automation for each song and for the master.
- **Meters**: eight views of the spectrum, stereo and correlation, level on five scales (Peak/RMS, K-20, K-14, K-12 and EBU R128), true peak and loudness against a target, and reference songs. **Mono**, **Dim**, **No effects** and **Match level** change only what you hear.
- **Round trip**: a song that is a DAWning project knows when its mix has changed and refreshes with one click, keeping everything done on the album.
- **Publish** the separate songs, the album in one file with its CUE, or both, in WAV, AIFF, FLAC or MP3, with ISRC, UPC and cover inside, and a report.
- On the iPad and iPhone, the DUSKing tab of TouchDAWn shows the album, its timeline and the meters.

## Synths

| Device | What it is |
|---|---|
| ANS58 | Photoelectric synthesis inspired by Murzin's ANS: a plate you paint or load from an image |
| Bassic | Classic subtractive, for basses and leads |
| Bishop | Six-operator FM; reads `.syx` voices |
| Borg | Tonewheel organ with rotary speaker; reads `.pgm` |
| Chompler | Sampler from the CHOMPI's TAPE firmware, with its effects chain and looper |
| Chorail | Formant voice and choir |
| CVoltura | Control voltages for Eurorack through a DC-coupled interface |
| CZ-Top | Casio CZ phase distortion; reads `.syx` tones |
| Elemental | Physical modelling from the Mutable Instruments Elements firmware |
| FourMS | Based on the 4ms Ensemble Oscillator |
| Granulizer | Four granular voices on a table of collisions |
| HarmOSC | Additive synthesis inspired by the Verbos Harmonic Oscillator, with a vactrol low-pass gate |
| Mixtronium | Subharmonics inspired by the Mixtur-Trautonium |
| Modulor | Slot-based modular synth: seven oscillator engines, five filter models, low-pass gates |
| Morty | The Oberheim Matrix-6 and Matrix-1000, with the Matrix 6000 engine; reads and writes `.syx` |
| Obi | Two-oscillator analogue polysynth; reads `.fxp` |
| Oktowallet | Wavelet synthesis: eleven bands, subtractive and additive |
| Padsoniq | Pads and textures from widened harmonics |
| Raids | Two macro-oscillators inspired by Mutable Instruments Braids |
| Retrochips | Nine console sound chips, from the 2600 to the N64 |
| Romplakt | Library sampler: Kontakt (unencrypted), SFZ, SoundFont and DecentSampler, streamed from disk |
| Surgeon | Four-operator FM |
| Texcel | Drawn additive resynthesis inspired by the Technos Acxel |
| Trashpler | Single-sample sampler, sliced or granular |
| 3O3 | The Open303 TB-303 engine, with its sequencer |
| Plugin | Any installed VST3, AU or CLAP instrument (DAWning for Mac) |

**Instrument Chain** plays several instruments at once, split by key or velocity zones.

## Drum machines

| Device | What it is |
|---|---|
| BasicBeat | Synthesised drums: Basic, 808-style and 909-style kits |
| Drammar | 47 pads on the General MIDI map: samples, or sounds from the other drum machines |
| FMDrums | Eight FM parts with fixed-topology machines on the Peaks FM Drum oscillator |
| LXRDrums | The sound engine of the Erica Synths LXR-02, compiled from its open source code |
| PeakDrums | Modelled percussion from Mutable Instruments Peaks and BasicBeat |
| SPSDrums | The machines of the Elektron Machinedrum (the ROM samples come from your own ROM) |

## Audio effects

| Group | Devices |
|---|---|
| Dynamics | Compress (three models with sidechain), Limitor, Maxim, OTTer, Deess, Transit, EQDyn |
| EQ and filters | EQFour, EQLin (linear phase, M/S), EQRes (resonance suppressor), Filtr (five filter models), Shavr (DJ filter), Bandito (fixed filter bank), RotEQ (phase rotator) |
| Distortion and colour | Saturn, RetrAmp (four microphone preamps), TapeLab (tape machine), Vamp (guitar amp and convolution cabinet), Jupiter (four-band multi-distortion), Uranus (waveshaper), MyCrush (bitcrusher), Gristleler, Mars |
| Pitch and modulation | aTuna (vocal pitch correction), Gospelia (harmoniser), VariPitch, Fluxova (frequency shifter), Chorus, AutoPan, Desphas (phaser), Flangelico (flanger) |
| Delay and loops | Dalai, Dublay (tape echo), Brigadier (bucket-brigade delay), BeatFlux (beat repeat), Glitcheler, Chompwand, Chomploop |
| Reverb and resonance | Revival (algorithmic), CloudVerb (Clouds and Beads reverbs), Revolution (convolution), Modalic (Elements resonator), Resonix (tuned resonators) |
| Utilities | Stripe (console channel strip), Util, Tuning, Align, ExtInsert (outboard gear through the interface), PdFX (a Pure Data patch as an effect), Plugin (VST3/AU/CLAP in DAWning for Mac) |

**Analysers**: Spektra (spectrum, in eight views), OSCope (oscilloscope), VScope (vectorscope and correlation), LoudIX (LUFS and true peak).

## MIDI devices

- **Utilities**: Chordie, Entropy, MIDI Scout, NoteLungo, Notecho, PdMIDI, Pitchie, Scaler, Velour.
- **Sequencers**: ARPeg, AuralBeats, AuralStep, EuclidBeats, GridBeats, SQStep, ReichStep, TBStep, TuringStep. Every sequencer can **Dump to clip** what it is playing.

## Modulators

LeFou (LFO), ModMax and Stepper (modulation sequencers), PeakMod (the Peaks modulators), KnobiOne (one knob, sixteen destinations), **DataMod** (real-world data: seismographs, satellites, earthquakes, swell, solar wind, weather, tides, Wikipedia edits, planets) and Randomer.

## Generators and AI

| Device | What it does |
|---|---|
| Loop Kreaitor | An audio loop from a sentence, at the project's tempo and key (Stable Audio 3, in the browser or with Loop Kreaitor for Mac) |
| Kit Kreaitor | A hit or a whole drum kit from one description |
| AutoMid | Audio to MIDI: notes (Basic Pitch), voice (SwiftF0) or drum parts |
| DrumValuta | Replaces the hits of a recorded drum part with samples |
| Markov | New MIDI clips in the style of others |
| HarmoClip | Chords and bass for a melody |
| Ripper | Slices an audio clip at its hits onto a MIDI track |
| TonGen | Test signals: noises, waves, impulses and sweeps |

Plus **Separate stems** (drums, bass, vocals, other) and **Separate drums** (kick, snare, cymbals, toms) on any audio clip. All models run on your computer.

## Hardware and other programs

- Push 3 (with MPE), Launchpad, Launch Control, Mackie Control, Console 1 and Console 1 Fader, MIDI learn for any control.
- Ableton Link and MIDI clock, CV to Eurorack, outboard inserts with latency measurement.
- Elektron Overbridge devices and multichannel interfaces in DAWning (Mac).
- [Control from an AI agent](mcp.md) through MCP.
- TouchDAWn on a tablet or phone, and a Stream Deck profile.
