# Changelog

All notable changes to DAWning are listed here. Versions follow `MAJOR.MINOR` (with a `.PATCH` for smaller releases); before 1.0, a minor version can change anything.

## [0.9.5] — 2026-12-26

### DUSKing, a mastering suite next to DAWning

**Window ▸ DUSKing** opens a second program with its own window and audio engine, to turn finished songs into an album.

- **The album**: songs in order, with their gaps, trims, fades and crossfades, joined sample by sample and saved as a `.dusking`. Double-clicking one opens DUSKing in the native apps.
- **Effects and automation** on each song, on the master, or only on what you monitor. In the native apps, also your AU, VST3 and CLAP plugins. **Mono**, **Dim**, **No effects** and **Match level** change only what you hear.
- **Meters**: eight views of the spectrum (curve, octaves, thirds, notes, FFT, segments, waterfall and spectrogram), stereo, level on five scales, true peak, and loudness for each song and for the album against a target. They can go in their own window, and a reference song can play through them.
- **Round trip with DAWning**: a song can be a DAWning project (File ▸ Export ▸ Send to DUSKing…). Save a new mix and the album says so; one click brings it up to date and keeps its order, trims, level and effects.
- **Publish…** writes the separate songs, the album in one file with its CUE, or both, in WAV, AIFF, FLAC or MP3, with titles, ISRC, UPC and cover inside, dither, level to a target, and a report you can print.
- Softube's On-Screen Display, Console 1 and Console 1 Fader follow whichever window has the focus, and the new TouchDAWn (1.5) has a DUSKing tab for the iPad and the iPhone.

### Instruments and devices

- **Morty**, a new synth: the Oberheim Matrix-6 and Matrix-1000 with the engine of Matrix 6000, twelve voices, unison, MPE, the ten-slot matrix, a hundred factory sounds, and `.syx` sounds and banks in and out.
- **Spektra** is now DUSKing's analyser, with its eight views; **VScope** has its vectorscope, and OSCope and LoudIX have larger screens. EQFour, EQLin, EQDyn, EQRes and Stripe can draw the spectrum in twelfths of an octave.
- **A click on a device in the mixer opens its window**: the plugin's own, or a floating panel for DAWning's devices. Long interfaces open in two rows.
- **CZ-Top**: with RING, line 1 keeps sounding, as in the chip. The nine PeakDrums kits and 29 other factory sounds have their volume corrected. Files with several sounds for Bishop, Obi, Borg and CZ-Top show their menu again.
- **Delay**: with feedback, the echoes land in their place with any buffer size.

### Arrangement, Launcher and recording

- **Fades and crossfades with four curves** (equal power, linear, S and exponential), drawn on the clip with both waveforms in view. Right-click a crossfade to change its curve, hear it or remove it.
- **Tempo detection listens to the beats** with a neural network, Beat This!, on your computer: from 75 to 88 % right on 167 songs of the GTZAN collection. The model is downloaded once, with the first audio; without it, the previous method answers.
- **Group tracks and Drum Aux tracks record into Launcher slots**, and what is recorded in a group lands on the grid whatever latency its tracks have. Old takes are corrected when the project is opened.
- **M and S** at the foot of every Launcher column.

### Ableton Live

- **Export**: DAWning's instruments and effects leave as Live's own devices with their settings (Surgeon as Operator, Raids as Analog or Wavetable, Elemental as Collision or Tension, Trashpler as Simpler, Drammar as a Drum Rack…). Instruments Live has nothing to play with are recorded note by note into a Sampler, or hit by hit into a Drum Rack.
- **Import**: many more devices with an equivalent (Echo, Beat Repeat, Chorus-Ensemble, Phaser-Flanger, Auto Pan, Shifter, Roar, Amp, Hybrid Reverb, Resonators, Impulse, Tension, Meld…), and sets with Live 12 note expression no longer stop the import.
- Reinstall *Ableton for Mac*, *Linux* or *Windows* from DAWning to get version 1.18 of the helper.

### Engine

- **Large projects at 64 and 128 samples**: groups and returns are spread over several threads and the master is computed ahead, simple nodes read without copying (around 20 % less work with 120 tracks), and a deleted track no longer holds the master back.
- **The audio device is watched**: if it disappears, the engine reopens by itself when it can, and a block that arrives late fades instead of clicking. Closing the engine with a stuck thread no longer makes macOS stop it.
- **Mac**: reopening the engine no longer plays at double speed when the device changes its sample rate late.
- **Look-ahead** has three Mixing settings, 100, 200 and 300 ms; buses add in 64 bits; and the scheduler keeps a longer queue if the page stalls.

### Interface

- **Relief** also on mixer strips and track headers; the mixer loses the peak figure and gains a longer fader.
- **A control changed with the mouse gives the keyboard back**, so Space and the shortcuts work at once.
- The mixer and Launcher windows move from View to the new **Window** menu.
- A MIDI track with no instrument or effects is no longer a channel on TouchDAWn, Console 1 Fader or Mackie Control.
- **A notice in browsers that cannot run DAWning** (Safari, Firefox or an old one) says what is missing.

## [0.9.4.1] — 2026-12-20

### Ableton Live import

- **Live's devices come in as their DAWning equivalent**: EQ Eight, Compressor, Glue Compressor, Limiter, Gate, Utility, Saturator, Overdrive, Auto Filter, Filter Delay, Delay, Reverb and Channel EQ arrive with similar settings. A Drum Rack becomes Drammar (one pad per chain, with its sample, note, level, pan, tuning, envelope, filter and choke group), Simpler and Sampler become Trashpler. Live's synths are approximated: Operator as Surgeon, Analog, Drift and Wavetable as Raids, and Collision as Elemental (physical modelling, with its mallet, noise and resonator). Modulation and internal effects do not come across, and the import report says what did not match.
- **Large sets**: the import shows its progress in %, and audio no longer travels inside the `.dawproject` (a 6 GB set took ten minutes and broke the file); each audio file is read from disk in 4 MB pieces. Samples from Live's packs are found inside the pack on this computer.
- Markers land in their place (DawVert put them a quarter of the way in), a marker at 0 no longer breaks export to Live, decimal values in a set no longer stop the import, and a track with automation but no clips no longer breaks export to Live.

### Engine and audio

- **One change rebuilds its own track**: changing a track's output, grouping, VCAs, who drives a sidechain, moving tracks, and undo and redo no longer rebuild the whole graph. In a 200-track project a change sends 2 to 361 new nodes instead of about 7,000, and the first sidechain on a track no longer makes everything sound wrong.
- The scheduler costs less while playing, and with the native engine each audio file is sent to the engine once instead of copied to every reader.
- **Freezing a long track** (an hour of audio) no longer runs the page out of memory: large audio goes to the engine in pieces, and a batch that fails is sent order by order, so the engine never keeps half a change.
- **Device buffers up to 4096 samples**, where the audio device allows it; sizes the device cannot reach are shown as such.
- **Plugins that miss their deadline** are reported while playing (in mac.log, with the plugins that miss most) and turn the CPU meter red. With buffers of 512 or more a plugin gets three periods of headroom. The CPU meter on the Mac shows the delivering thread, the busiest worker thread and all of DAWning's CPU including plugins, and the split between threads now counts what each plugin costs.

### Interface

- **Relief**: knobs, faders and sliders have more depth in every design, with light from above (Atari and Amiga stay flat), also in TouchDAWn and on the Push display.
- **Push mixer**: without the repeated mode label, so faders and meters are taller and the Pan and Sends knobs a little larger; the Master moves to the top row when there is room.

## [0.9.4] — 2026-12-19

### New

- **AAF import and export**, to move sessions to and from Pro Tools, Media Composer, Premiere, Resolve and other programs that read AAF. File ▸ Import AAF… opens a session with its tracks, clips and markers; you can also drop a `.aaf` (with its audio files, or a folder that holds both) on the arrangement. File ▸ Export ▸ Export AAF… writes the arrangement with the audio inside: instrument tracks, and clips the other program could not play the same (stretched, transposed or with the sampler colour), are rendered first. AAF works in time, not beats, so an imported session opens at 120 BPM; MIDI notes do not fit in AAF, and the dialog offers to save them as `.mid`. Checked against the 65 test sessions of LibAAF and with pyaaf2; not yet tried in Pro Tools itself.

### Large projects

Tested with a 200-track, one-hour project (121 tracks playing at once), on a Mac at 48 kHz with 128-sample buffers.

- **Undo and the Log** keep one snapshot per track and share the tracks that did not change: 100 undo steps went from 3.6 GB to 0.55 GB, and the Log no longer costs memory of its own.
- **Engine**: exact shortcuts for a Delay at 0, a Gain at 1 (it passes the sound on without copying it), meters and silence, and parameters that do not move are no longer recomputed each block, bit-for-bit the same output. The look-ahead of the native engine no longer drops below four large blocks (15 blocks at 48 kHz with 128-sample buffers), which is what kept a big project from playing cleanly.
- **Drawing**: selecting a track, a channel or a clip only changes what is highlighted, instead of drawing every track again; switching between Arrangement, Mixer and Launcher draws only what you see, and zooming draws once per frame. With 200 tracks none of these stops the sound any more.
- **No glitch on the first play**: the first play of a big project used to stutter for a second while every track got going. Now, when you open a project, as soon as the engine is idle DAWning plays a fraction of a second from the playhead with its output muted, sending nothing to MIDI devices and without moving the interface, and stops. Pressing play earlier cuts it short and you hear your play at once.

## [0.9.3] — 2026-12-18

### New

- **DAWning for Linux**: DAWning (Linux), with its own audio engine through JACK or PipeWire (no JACK install needed with PipeWire), MIDI through ALSA and VST3 and CLAP plugins in their own X11 windows, as an AppImage and a `.deb` for x86-64 and ARM64; and DAWning (Chrome) for Linux. Loop Kreaitor and Kit Kreaitor run on the CPU (Stable Audio 3 with LiteRT), Ableton import and export and Link work too, EDIT in Pd opens Pd's own editor (puredata-gui), and there are Stream Deck pages for StreamController. [Installing on Linux](docs/installation-linux.md).
- **DAWning for Windows** (first preview): an installer for the native app, with its own engine through WASAPI or ASIO, VST3 and CLAP plugins, Loop Kreaitor, Kit Kreaitor, Ableton and Link with PowerShell installers, and EDIT in Pd with Pd vanilla. Shortcuts show Ctrl and Alt outside the Mac. [Installing on Windows](docs/installation-windows.md).
- File ▸ Version knows which system and package you use, and offers the right download.

### Engine

- **32-sample buffers at 96 kHz**: less fixed cost per node and block, what you play runs two blocks ahead with very small buffers, no allocations in the graph or in six devices per block (HarmOSC, Mixtronium, Raids, FM Drums, Surgeon, Elemental), messages to the page are sent together after the block, and the audio thread no longer times every node with small buffers.
- No stumble when you start playing a track while the song plays: the engine stops computing large batches of other tracks just before a track switches to the low-latency path.
- The native engine has a platform layer (Core Audio, JACK, WASAPI, ASIO and a silent device for tests), built and tested on every push for Windows and Linux.

## [0.9.2] — 2026-12-17

### New

- **About DAWning**, in File ▸ Version (and in the DAWning menu of DAWning (Mac)): the version, the commit and when this copy was built, whether it had uncommitted changes, the program, the engine that is playing (native, several threads or the browser's) and the latest published version, with a Copy button.
- **Lookout is now called Version**: File ▸ Version holds About DAWning…, Look for a new version… and Tell me about new versions on opening.
- **AutoPan: Doppler mode**. With Doppler on, the position becomes a place on a line in front of the listener (Distance, Path, Air): pitch comes from a delay line read at a varying speed, level and brightness from the distance, and the side from the angle. Off, AutoPan sounds bit-for-bit as before. Nine factory presets use it, from Passing Car to two Rotary Speaker ones.
- **Divisions of 2, 4 and 8 bars** for the synced LFO of AutoPan, Desphas, Flangelico and Gristleler, for slow movements. They go at the end of the list, so saved projects and presets keep their values.
- **MIDIBay: eight assignable CCs**, each with a knob for the value and a menu for the number, automatable on the track and in clips, sent with SEND and on play.
- **TouchDAWn**: a new icon, DAWning's moon with a knob in its shadow.

### Fixes

- No glitches on the first play: when loading, instruments are also warmed up with notes and Drum Aux routes, so voices and envelopes are no longer compiled cold the first time (heard at 96 kHz with 64-sample buffers).

### Code

- `montar.sh` writes a build stamp (`datos/generado/sello.js`, commit and time) that About DAWning shows. It is not in git: in a commit it is empty, and the release files are stamped with their commit.

## [0.9.1] — 2026-12-16

### New

- **Lookout**: when DAWning opens, it tells you if a newer version has been published on GitHub, with its notes and a link to download it. File ▸ Lookout checks by hand or turns it off.
- **MIDIBay**: a MIDI track with no instrument can play an outboard synth and choose its bank and program from menus; both can be automated on the track and in clips.
- **The native engine in Chrome, across threads**: in the browser, the Mac engine's graph can run in Web Workers, spreading tracks over several cores.
- The CPU meter shows the busiest audio thread when the engine runs on several threads.

### Engine

- Audio threads with no work sleep, and the low-latency threads no longer spin by default.
- The selected track takes the low-latency path only while you play it, and arming a track no longer puts it there.
- The WebAssembly of the AudioWorklets is compiled whole when the module is created; each audio thread's young generation is 2 MB.
- The main thread rests when nothing moves: stopped, silent and untouched, the drawing loop runs at 5 Hz instead of 60.
- Meter messages from the compressors, limiter, channel strip and dynamic EQ reuse one object instead of allocating.
- Exporting with a plugin that stops answering now stops with a message naming the plugin, instead of waiting on every block.

### Fixes

- The Log keeps renames, loop, tempo and time-signature changes; stems are rendered one by one; rendering no longer touches the live loop; ZIP imports have size limits.

### Security

- A project file can no longer inject markup through a track colour; the bridges from the page to the Mac (Pure Data GUI, plugin paths) check what they receive; the MCP server no longer accepts `Origin: null` without its key.
- A Content-Security-Policy with the hash of each inline script, sent by the local servers; the hardened runtime and Electron fuses in the `.dmg` app; rate limits and a CSP for TouchDAWn; size limits for WebSocket messages and SFZ files.
- Empty `catch` blocks now leave a trace (`callados()` in the console).

### Code

- `dawning.html` is edited in parts (`src/`, `datos/`, `montar.sh`); code shared by the page and the AudioWorklet has a single source; 191 parts keep their own names, and the page's globals went from 5,639 to 3,866.

## [0.8] — 2026-12-13

The first public release. DAWning had been developed privately since 8 September 2026 (more than a thousand commits in fourteen weeks); this release publishes its current state.

### What is in it

- **The whole DAW in one HTML file**: arrangement, Launcher, mixer, MIDI and audio editors, automation, groove, scales, transpose track, markers and tempo map, freeze and flatten, latency compensation.
- **About 120 devices**: 25 synths, 7 drum machines, 49 audio effects, 18 MIDI devices, 7 modulators, 8 generators and 4 analysers, plus parallel Chains and Instrument Chains. See [docs/features.md](docs/features.md).
- **Engines compiled from their original firmware or code** to WebAssembly: Peaks, Elements, the Erica Synths LXR-02, OB-Xf, Dexed, setBfree, CRT-4 and Pure Data.
- **AI on your own machine**: Loop Kreaitor, Kit Kreaitor, AutoMid, DrumValuta, Separate stems and Separate drums.
- **Project memory**: the Log (every step, with branches), Catch-up (a summary per work session) and Recipes (devices, channels and mixes as text).
- **Control from an AI agent** through MCP, with more than sixty orders.
- **DAWning (Mac)** for Apple silicon: a native audio engine with multithreaded processing, multichannel interfaces, VST3/AU/CLAP plugins (with ARA 2), a native recorder and native MIDI.
- **DAWning (Chrome)**: a Mac launcher for Chrome with a local helper for recording and multichannel inputs.
- **Hardware**: Push 3 with MPE, Launchpad, Launch Control, Mackie Control, Console 1 and Console 1 Fader, Ableton Link, MIDI clock, CV out, outboard inserts, TouchDAWn and Stream Deck.
- **Exchange**: DAWproject import and export, Ableton Live sets through DawVert, WAV/FLAC/MP3, stems, MIDI, and the Bouncing Remix HTML player.
- **English, Spanish and Catalan**, with a reference guide covering every device and feature.

### Latest changes before the release

- The bar counter shows bars, hours:minutes:seconds or SMPTE (23.976, 24, 25, 29.97 drop-frame and non-drop, 30 fps).
- Transport and tool boxes redrawn as flat pills; MIDI editor tools at 24 px.
- Bouncing Remix: asks where to save the `.html` before rendering; waveforms of the parts and hits of the rhythms in its cells; changing tempo stretches the parts; a built-in guide.
- Faster export: rendering across threads, quicker conversion, muted tracks skipped, and a working Cancel.
- Recipes, Log, Catch-up and the Bouncing Remix export.

### Known limitations

- DAWning (Mac) runs only on Apple silicon and is not signed with an Apple Developer ID.
- Some devices and features are newer than others and have only been tested on the author's setup: see each article in the reference guide.
- Large projects with a long Log make project files grow; DAWning offers to empty the Log.
- A few messages in the browser version still appear in Spanish when the interface is in English.

### Development timeline before 0.8

- **September 2026**: the first version, the device chain and the first instruments (Raids, HarmOSC, Modulor), Push support, themes, groove and the fluxing engines.
- **October 2026**: generators (Loop Kreaitor, Markov, HarmoClip, DrumValuta), Romplakt, LXRDrums, the MCP server, DawVert and Ableton Live, Console 1, MPE.
- **November 2026**: the Catalan translation, Elemental, Granulizer, Racks and Chains, the MIDI editor's drum mode, and the first phases of the native engine and DAWning (Mac).
- **December 2026**: the native engine with threads and plugins, ARA 2, FLAC and MP3 export, new instruments (Bishop, Obi, Borg, Retrochips, CZ-Top, Oktowallet, Padsoniq, Chorail), Recipes, Log, Catch-up and Bouncing Remix.

[0.8]: https://github.com/Labsubs/DAWning/releases/tag/v0.8
