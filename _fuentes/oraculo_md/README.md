# md_oracle — headless Machinedrum reference renderer

A command-line "oracle" that boots the **real Elektron Machinedrum SPS-1UW OS 1.63
firmware** inside the Gearmulator MD/MM fork (cycle-scheduled ColdFire + two DSP56303
emulation, DSP JIT) and renders one drum hit of any machine to a WAV file.

License: GPL-3.0 (it links Gearmulator). It is a separate tool. Nothing here is meant to be
copied into DAWning or any other non-GPL code. Use its *output* (WAV files and JSON) as
reference data.

The ROM is **not** included. You supply your own 8 MiB image. The tool checks it against
Gearmulator's fingerprint for `elektron_sps1-1uw_os1.63.bin`
(SHA-1 `a872a2f3527063673d6ea6d3080c4c62ef0cadc1`) and refuses any other image.

## Build

Requirements: Linux x86-64, CMake ≥ 3.16, GCC/Clang with C++17.

```sh
# sources (already present on this machine)
#   /home/claude/joelanders/gearmulator-md-mm   (release/md-mm-alpha, 8cea052)
#     source/dsp56300 -> dsp56300-md-mm @1378c43 (+ asmjit submodule @3577608)
#     source/mc68k    -> mc68k-md-mm    @ace95b3
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release   # -O2, no JUCE, no other synths
cmake --build build -j2 --target md_oracle
```

`CMakeLists.txt` adds only the libraries it needs from the Gearmulator tree: asmjit,
dsp56kBase, dsp56kEmu, baseLib, libresample, synthLib, mc68k, hardwareLib and mdLib. Pass
`-DGEARMULATOR_DIR=...` to point at another checkout. Pass `-DDSP56K_FORCE_INTERPRETER=ON`
to disable the DSP JIT. The JIT works in this container, so the interpreter is not used.

## Usage

```sh
md_oracle --rom ROM --list [--json]
md_oracle --rom ROM --machine TRX-BD [--p1..--p8 0..127] [track params] \
          [--vel 0..127] [--len 2] [--out hit.wav] [--sr 44100] [--mono] [--json]
md_oracle --rom ROM --batch jobs.txt        # one job per line, one JSON line per job on stdout
md_oracle --rom ROM --info                  # keymap, routing, CC map (verified against firmware)
md_oracle --rom ROM --dump-kits             # the 64 stored kits as raw SysEx (0x52), one line each
```

* `--machine` accepts the firmware name with or without the dash (`TRX-BD`, `trxbd`), or the
  numeric machine id.
* Track params (0..127): `--amd --amf --eqf --eqg --flf --flw --flq --srr --dst --vol --pan
  --del --rev --lfs --lfd --lfm`. The aliases `--fltf/--fltw/--fltq/--dist/--lfos/--lfod/--lfom`
  also work, and `--lev` sets the per-track LEVEL.
* Machine params you do not give stay at the values the firmware loads with the machine.
* `--preroll N` sets how many samples are captured before the trigger (default 2048).
  stderr reports `trigger_sample` (where the note-on was handed to the emulated MIDI port)
  and `onset_sample` (first |x| > 1e-4).
* `--json` prints a machine-readable result with every parameter value used.
* `--cache FILE` or `$MD_ORACLE_CACHE` sets the UW factory-flash cache. The default is
  `md-uw-1.63-factory.cache` next to the binary (see "First run").
* `--verbose` prints boot and kit diagnostics.
* `--note N` overrides the trigger note (default: the keymap note for track 1, which is 36).
* `--sysex HEX` (diagnostic) sends a raw SysEx message after the machine is assigned.
* `--no-verify` skips the kit-dump readback check.

`gen_ref.py --rom ROM [--jobs 2]` regenerates `ref/`.
`gen_rom.py` generates `ref_rom/` (the ROM-01…32 machines, in batches `a`…`h`).
`--dump-kits` asks for every kit slot with KIT REQUEST (0x53) and prints the
reply; on a freshly booted image these are the factory kits of the UW set, which
is how the layout of the factory kit records in the OS image was confirmed.

## How it drives the machine

All of this goes through the firmware's own interfaces. Nothing pokes the DSP directly.

1. **Boot.** The tool boots `md::Hardware` and waits for the firmware's MIDI receiver
   (`isFirmwareMidiReady`, about 2.3 s emulated). MIDI-ready is far too early: the OS then
   shows the splash, prepares the UW flash and loads samples. The tool waits until the LCD
   shows the main screen (about 12 s emulated, 20 s wall), then settles for 0.5 s.
2. **Discovery.** The tool asks for GLOBAL status and a global dump over SysEx. From these it
   reads the MIDI base channel (1), the note→track keymap (track 1 = note 36) and the output
   routing (all tracks → main).
3. **Tables.** The OS unpacks its machine table into main RAM. The table has 86-byte records:
   id, 5-char name, eight 4-char parameter names, eight default values. A second table holds
   the 16 track-parameter names and the NEW KIT defaults. `--list` reads both tables straight
   from emulated RAM, so no names are guessed.
4. **Master FX.** At startup the tool sets the master EQ to the NEW KIT values (all bands
   flat, GAIN 127) with SysEx 0x5F, and the Dynamix MIX to 0 with SysEx 0x60. It then sets
   LFO depth to 0 on all 16 tracks.
5. **Per render:**
   - The tool chokes track 1. Assigning a new machine does *not* stop a voice that is still
     ringing, so the tool retriggers the track as GND-SN with DEC 0 and VOL 0, parks it on
     `GND--`, and waits for digital silence. This keeps long tails out of the next file.
     The JSON field `preroll_peak` confirms it: 0 or 1 LSB.
   - The target machine is assigned with **SysEx ASSIGN MACHINE**
     (`F0 00 20 3C 02 00 5B <track> <id&7F> <uw> F7`).
   - The tool reads back the kit to confirm the model and to record the defaults the
     machine loaded with.
   - The tool sends the 8 machine params and the neutral track params as **CCs** on the
     base channel. It uses Gearmulator's `md::automation` CC map: track 1 params = CC 16..39,
     LEVEL = CC 8.
   - The tool reads back the kit again and fails if any value differs.
   - The tool captures `preroll` samples, sends **note-on 36** with `--vel`, and captures
     the rest.
6. **Capture.** Audio is the native 44.1 kHz codec output of the **main A/B pair**.
   Outputs C–F are silent with the global routing as it ships. `--sr` other than 44100 runs
   libresample (high-quality mode) on the result.

A note on SysEx: **KIT REQUEST (0x53) returns the stored kit, not the edit buffer.** To read
back the live state, the tool sends **SAVE KIT (0x59)** to the current slot first. This
writes only to emulated patch RAM, never to disk or the ROM.

## Neutral track settings (the defaults when you don't override)

| flag | value | meaning |
|---|---|---|
| `--amd` | 0 | AM depth off |
| `--amf` | 0 | (irrelevant with AMD 0) |
| `--eqf` | 64 | (irrelevant with EQG 64) |
| `--eqg` | 64 | EQ gain 0 dB |
| `--flf` | 0 | filter base 0 = HP fully open |
| `--flw` | 127 | filter width 127 = LP fully open |
| `--flq` | 0 | no resonance |
| `--srr` | 0 | no sample-rate reduction |
| `--dst` | 0 | no distortion |
| `--vol` | 127 | firmware NEW KIT default |
| `--pan` | 64 | centre |
| `--del` | 0 | no Rhythm Echo send |
| `--rev` | 0 | no Gate Box send |
| `--lfs` | 64 | (irrelevant with LFOD 0) |
| `--lfd` | 0 | LFO depth 0 (also forced to 0 on every other track) |
| `--lfm` | 0 | (irrelevant with LFOD 0) |
| `--lev` | 100 | track LEVEL, firmware NEW KIT default |

These match the firmware's NEW KIT values (`--list` prints those) except that the filter is
spelled out explicitly. Master EQ is flat with GAIN 127 and Dynamix MIX is 0.

## Measured behaviour worth knowing

* **Output level.** TRX-BD at its defaults with VOL 127, LEV 100 and velocity 127 peaks at
  about −8 dBFS. None of the reference renders clips (see `peak` in `index.json`).
* **VOL and LEVEL are quadratic.** Gain ∝ (value/127)². LEV 127 vs LEV 100 measured ×1.6129,
  which equals (127/100)². VOL 64 vs VOL 127 measured ×0.2540, which equals (64/127)².
* **Pan is equal-power.** At centre both channels are identical (L==R bit-exact). Hard pan
  gives √2 (+3 dB) on one side and silence on the other.
* **Velocity is linear.** Peak ∝ vel/127 (vel 100 → 0.787, vel 64 → 0.503, vel 32 → 0.251).
  vel 1 gives about −52 dBFS rather than silence. Velocity 0 is a note-off, so the tool sends
  velocity 1 instead. There is no separate accent: MIDI note velocity is the only dynamic
  control on a single hit.
* **Trigger latency jitters.** The note travels through the emulated 31.25 kbaud MIDI UART,
  the ColdFire OS and the DSP. Across the reference set, onset (first |x| > 1e-4) is a median
  of 232 samples after `trigger_sample` (5–95 % range: 152–331; total range: 136–544,
  depending on the machine's attack). The same job varies by a few tens of samples from run
  to run because of the firmware's sequencer and scheduler phase.
* **Determinism.** The same job rendered twice gives the same waveform once you align the
  onsets (max difference about 2e-4, a 24-bit DSP noise level). It is *not* sample-identical
  in absolute position. To compare, align on `onset_sample` or by cross-correlation.
* **Machine defaults** are whatever the firmware loads on ASSIGN MACHINE. The tool compares
  them with the firmware table and prints a note on stderr if they differ. One machine
  differs: **TRX-S2**. ASSIGN MACHINE loads it with all eight params at 0, which gives a
  almost silent hit (about −100 dBFS after a clean choke; an earlier run without the
  choke step showed −41 dBFS, which was bleed from the previous render). The firmware table lists P1–P4 as 64/32/32/96. The
  reference set therefore also contains `TRX-S2_tabledefault.wav` rendered with the table
  values, and `index.json` marks the discrepancy. Its sweeps hold the other params at the
  *loaded* values (0), as the spec asks, so most TRX-S2 sweep files are near-silent.
  Use `--p1 64 --p2 32 --p3 32 --p4 96` (table defaults; about −20 dBFS) as the base when
  sweeping it yourself.
* **Sample rate.** The Machinedrum codec path runs at exactly 44.1 kHz. `--sr 48000` is a
  resample of that output, not a different machine clock.
* **First run.** A factory-fresh SPS-1UW first initialises its UW sample flash ("PREPARING
  FLASH"). The tool does this once (about 30 s) and caches the result as a sparse diff
  against your ROM (`md-uw-1.63-factory.cache`, about 2.2 MB). The cache is derived from
  your ROM, so treat it like the ROM.
* **Edit buffer vs stored kit.** All edits go to kit slot 1 in emulated RAM only. Each
  process starts again from the factory image.
* **Speed.** About 0.65–0.7× realtime on one core of this container (2 vCPU, JIT on). That
  is about 3 s wall for a 2 s hit, plus about 20 s per process for booting. Batch mode boots
  once.
* **Empty slots.** Machines with fewer than 8 parameters have empty name slots (e.g. TRX-RS
  P4–P8). The reference set does not sweep those slots.

## MIDI map (from `--info`)

* Keymap (global dump, factory): tracks 1–16 = notes 36 38 40 41 43 45 47 48 50 52 53 55
  57 59 60 62. Notes 64–89 (white keys) carry keymap codes 16–31. Those notes do *not*
  trigger track 1; their meaning was not investigated. All other notes are 255
  (unassigned).
* CCs (channel = base + ⌊track/4⌋, base = ch 1). Track lane = track mod 4, with bases
  16/40/72/96: P1–P8 = base+0..7, AMD..SRR = base+8..15, DIST..LFOM = base+16..23.
  LEVEL = CC 8+lane, MUTE = CC 12+lane (≥64 mutes). The firmware read back the parameter
  CCs correctly on tracks 1/4/5/11/16; mute was verified by audio.

## Other sets

`gen_sets.py --rom ROM --set track|e12|all` renders `ref_track/` (track-parameter sweeps
on GND-NS noise and GND-SN sine, plus the PTCH and DEC laws) and `ref_e12/` (every E12
machine at its defaults and at PTCH 0/64/127, 4 s each). Each set has its own `index.json`.

## Files

* `src/md_oracle.cpp` — the tool
* `CMakeLists.txt` — build (Gearmulator subdirectories only)
* `gen_ref.py` — reference-set generator
* `ref/` — reference WAVs plus `index.json`, and the batch files/logs that made them
  (`_render_job*.txt/.log`). 846 WAVs: 25 machines × (default + 5 values × each named
  param), plus `TRX-S2_tabledefault.wav`. Stereo float32 at 44.1 kHz, 2 s, velocity 127,
  trigger at sample 2048.
