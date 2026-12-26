<p align="center">
  <img src="docs/images/logo.png" width="128" alt="DAWning logo: a sun rising out of an eclipse">
</p>

<h1 align="center">DAWning</h1>

<p align="center"><b>The DAW born for Chrome, now living in your studio.</b></p>

<p align="center">
  <a href="https://github.com/Labsubs/DAWning/releases/latest">Download</a> ·
  <a href="docs/getting-started.md">Getting started</a> ·
  <a href="docs/features.md">Features</a> ·
  <a href="docs/installation-macos.md">macOS install</a> ·
  <a href="docs/installation-windows.md">Windows install</a> ·
  <a href="docs/installation-linux.md">Linux install</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="THIRD_PARTY.md">Credits</a>
</p>

<p align="center">
  <img alt="Version 0.9.5" src="https://img.shields.io/badge/version-0.9.5-e8702a">
  <img alt="Licence GPL-3.0" src="https://img.shields.io/badge/licence-GPL--3.0-blue">
  <img alt="Runs on Chrome, macOS, Windows and Linux" src="https://img.shields.io/badge/runs%20on-Chrome%20%7C%20macOS%20%7C%20Windows%20%7C%20Linux-555">
</p>

---

DAWning is a complete digital audio workstation that lives in **a single HTML file**. It opens in the browser with no installation, no server and no cloud: synthesis, effects, time-stretching, mixing, AI tools and export are all computed on your own machine. It also runs as a native app on macOS (Apple silicon), Windows (preview) and Linux, with its own audio engine and VST3 and CLAP plugins, plus AU on the Mac.

![Arrangement with GridBeats and PeakDrums in the device chain](docs/images/arrangement-devices.png)

## What sets it apart

**Its instruments.** Next to the usual synths and drum machines there are devices no other program has: **ANS58**, Murzin's photoelectric synthesizer, whose plate you paint by hand or take from an image; **Mixtronium**, the subharmonics of Oskar Sala's Mixtur-Trautonium; and **Texcel**, the additive resynthesis of the Technos Acxel. Beside them live Eurorack modules brought over from their own firmware (Raids from Braids, Mars from Warps, PeakDrums and PeakMod from Peaks, Elemental from Elements, FourMS from the Ensemble Oscillator), so closely that the Peaks models in PeakDrums sound identical, sample for sample, to the module. **SPSDrums** is the Elektron Machinedrum with its seventy-four machines; **LXRDrums** is the sound engine of the Erica Synths LXR-02, compiled from its open source code; **Chompler** is the CHOMPI's TAPE firmware; and **Romplakt** opens Kontakt, SFZ, SoundFont and DecentSampler libraries and streams them from disk, even when they weigh several gigabytes.

**Modulor** takes the idea further: a slot-based modular synth where each oscillator picks one of seven engines, the filter one of five models, and an envelope can be a low-pass gate, done for real, with a vactrol that remembers what has sounded, or the circuit of the Buchla 292.

**Character, measured.** Five filter models (clean, Moog, 303, MS-20 and SEM) shared by several devices; saturation computed oversampled so it doesn't fold back; Compress and Stripe also compress in the manner of a 1176 and an LA-2A. **CloudVerb** brings the Clouds and Beads reverbs, identical sample for sample; **Brigadier** is a bucket-brigade delay with its clock, filters and compander; **Vamp** is a guitar amp with a convolution cabinet that, with ExtInsert, can capture a real cabinet through your interface. The whole mix has latency compensation, and time-stretching ("fluxing") has six engines, from one that slices drums at their hits to a 12-bit S950 colour.

**Time belongs to the project.** The groove is followed by MIDI and the sequencers; the transpose track moves every MIDI track in steps fitted to the scale; any drum pad of any drum machine can come out on its own track (a *Drum Aux*) with its own effects. The sequencers are not a closed box: AuralBeats, AuralStep, EuclidBeats, GridBeats, ReichStep, SQStep and TuringStep all have **Dump to clip**, so a mutating sequence can be captured on the very pass that came out right.

**AI built in, with no plugins and no accounts.** **Loop Kreaitor** creates an audio loop from a written description, already at the project's tempo and key, and lays it on the grid. **Kit Kreaitor** makes a complete drum kit from one sentence ("Dusty lo-fi vinyl drums"), one hit per pad, all in the same style. **Separate stems** and **Separate drums** split any clip, and **DrumValuta** replaces every hit of a recorded kit with the sample you choose. Everything runs on your machine: the audio never leaves it. And DAWning can be driven entirely by an AI agent through MCP, each order a single undo step, asking before it deletes anything.

**Modulation from outside the studio.** **DataMod** moves knobs with real-world data: a seismograph, a satellite's orbit seen from your city, the week's earthquakes, the swell on a coast, the solar wind, the weather, the tide in a port, Wikipedia edits or the passage of the planets.

**A project with memory.** The **Log** records every step since the project was created (what changed, when, and whether you or an agent did it) with no hundred-step undo limit: click any step, from today or months ago, and the project goes back to how it was; ▶▶ replays how it was made, with sound if you like; changing something while looking at the past opens a branch without losing your path. **Catch-up** writes a short entry for each work session (how long, where your time went, what was left half done) and greets you with where you left off.

**The album, finished here too.** **DUSKing** is a mastering suite with a window of its own (Window ▸ DUSKing): it puts your songs together as an album, with their order, gaps, crossfades and automation, and takes effects, DAWning's own and your plugins, on each song, on the whole album or only on what you monitor. It measures the spectrum, the stereo image, the true peak and the loudness in LUFS. A song on the album can be a DAWning project: change the mix, save it, and one click brings the album up to date. Publishing gives you the separate songs, the album in one file with its CUE, the titles, ISRCs and cover inside, and a report with everything measured.

**Made to share.** A **Recipe** writes a sound, a channel or the whole mix as readable text you can paste in a message or a forum, edit by hand or ask an agent to change, and DAWning builds it again. **Bouncing Remix** puts your song in a single `.html` file that plays in any browser: whoever opens it can reorder the sections, add rhythms and process each part, always in time, and save their remix as a WAV.

**An interface that adapts.** Five themes (Cream, Graphite and Night, plus Atari, a monochrome monitor without a single coloured pixel, and Amiga, the Workbench with its four colours and bevels), eight house colours, five styles each for knobs, faders and waveforms, all the same size so nothing moves when you change them. In English, Spanish and Catalan.

**Not isolated.** Projects travel through **DAWproject**, the open format read by many other DAWs, with tracks, groups, returns, clips, notes, tempo map, automation and Launcher scenes; Ableton Live sets open and export too, with Live's devices and DAWning's swapped for their nearest equivalent. MIDI clock as master or slave, MIDI out to external instruments, any knob learned from a controller, the Launcher on a Launchpad and the mix on a Mackie Control surface.

## Watch it grow

[![DAWning, week by week (video)](docs/images/video-poster.png)](https://github.com/Labsubs/DAWning/releases/download/v0.9.5/DAWning_evolution_graphite.mp4)

*From the first commit on 8 September 2026 to DUSKing on 25 December 2026, week by week.*

## Download

Every version is on the [Releases](https://github.com/Labsubs/DAWning/releases) page. Version 0.9.5 comes in these forms:

| Download | What it is | Runs on |
|---|---|---|
| **`dawning.html`** | The whole DAW in one file. Open it in Chrome and start working. | Any desktop OS with Chrome, Edge, Brave or another Chromium browser |
| **`DAWning-0.9.5-Chrome-macOS.zip`** | *DAWning (Chrome)*: a small Mac app that opens DAWning in Chrome as an app window, with a local helper for recording and multichannel interfaces. | macOS 11 or later, Intel or Apple silicon, with Chrome installed |
| **`DAWning-0.9.5-macOS.dmg`** | *DAWning (Mac)*: the native app, with its own audio engine, every input and output of your interface and VST3/AU/CLAP plugins. The disk image also carries DAWning (Chrome). | macOS 13 or later, Apple silicon (M1 or later) |

The Mac apps are not signed with an Apple Developer ID, so macOS asks you to allow them the first time. [How to open them](docs/installation-macos.md).

**Linux:** *DAWning (Linux)*, with its own engine (JACK or PipeWire), MIDI through ALSA and VST3 and CLAP plugins, comes as `DAWning-0.9.5-linux-x64.AppImage`, `DAWning-0.9.5-linux-arm64.AppImage`, `dawning_0.9.5_amd64.deb` and `dawning_0.9.5_arm64.deb`; *DAWning (Chrome) for Linux* as `DAWning-linux-chrome.tar.gz`. [Installing on Linux](docs/installation-linux.md).

**Windows (preview):** `DAWning-0.9.5-windows-x64-Setup.exe` installs *DAWning (Windows)*, with its own engine (WASAPI or ASIO) and VST3 and CLAP plugins. It is built and tested automatically but has not yet been tried on many real PCs. [Installing on Windows](docs/installation-windows.md).

## Highlights

- **One file, no install.** About 224,000 lines of HTML, JavaScript and embedded WebAssembly, with some 90 AudioWorklet processors. Copy the file and you have the whole studio.
- **About 120 devices**: 26 synths, 7 drum machines, 49 audio effects, 18 MIDI devices, 7 modulators, 8 generators, 4 analysers and two kinds of Chain. [The full list](docs/features.md).
- **Instruments you won't find elsewhere**: ANS58 (photoelectric synthesis after Murzin's ANS), Mixtronium (subharmonics after the Mixtur-Trautonium), Texcel (drawn additive resynthesis), and Modulor, a slot-based modular synth.
- **Real firmware, not approximations.** Several Eurorack and hardware engines are compiled from their open source code to WebAssembly and checked sample by sample against the original: Peaks, Elements, Clouds and Beads reverbs, the Erica Synths LXR-02 engine, the CHOMPI TAPE firmware, Open303 and more.
- **DUSKing**, a mastering suite in its own window: albums with gaps and crossfades, effects per song and on the master, precision meters, and publishing to WAV, AIFF, FLAC and MP3 with CUE, ISRC and cover.
- **AI built in, running locally**: Loop Kreaitor (loops from a text prompt with Stable Audio 3), Kit Kreaitor (whole drum kits from one description), stem and drum separation, audio to MIDI. The audio never leaves your computer.
- **Arrangement and Launcher**, MIDI editor with MPE, automation lanes and automation inside clips, groove, scales, transpose track, Drum Aux outputs, latency compensation, six time-stretching ("fluxing") engines.
- **A project with memory**: the Log records every step and lets you go back to any moment; Catch-up writes a summary of each work session; Recipes turn a device, a channel or a mix into readable text you can share.
- **Control from an AI agent** through the Model Context Protocol (MCP): Claude or any other MCP client can read and change the open project with more than sixty orders. [How to set it up](docs/mcp.md).
- **Hardware**: Push 3 (with MPE), Launchpad, Launch Control, Mackie Control, Console 1 Fader, Ableton Link, CV out to Eurorack, outboard inserts, TouchDAWn on a tablet and a Stream Deck profile.
- **Exchange**: import and export DAWproject, AAF (Pro Tools, Media Composer, Premiere, Resolve), Ableton Live sets through DawVert, WAV/FLAC/MP3 export, stems, and *Bouncing Remix*: a self-contained HTML player of your track, part by part, that listeners can remix.
- **Three languages**: English, Spanish and Catalan, with a built-in reference guide for every device and feature.

![The mixer](docs/images/mixer.png)

## Requirements

- **Browser version:** a recent Chromium-based browser (Chrome, Edge, Brave, Arc) on macOS, Windows or Linux. Other browsers are not supported: DAWning relies on AudioWorklet, the File System Access API, WebGPU and WebMIDI as Chrome implements them.
- **AI tools:** the models are downloaded the first time you use them (from a few hundred MB to a few GB). WebGPU makes them much faster.
- **DAWning (Mac):** Apple silicon and macOS 13 Ventura or later.
- **DAWning (Windows):** Windows 10 or 11, x86-64.
- **DAWning (Linux):** x86-64 or ARM64, and JACK or PipeWire with its JACK layer (`pipewire-jack`).
- **Recording with all the inputs of a multichannel interface** in Chrome needs Python 3 (the helper in DAWning (Chrome) uses it).

## Getting started

1. Download `dawning.html` from the [latest release](https://github.com/Labsubs/DAWning/releases/latest) and open it in Chrome (or drag it onto a Chrome window).
2. Allow the microphone when asked if you want to record or choose your audio interface. Composing, editing, mixing and exporting work without it.
3. Drag an instrument from the browser on the left onto a MIDI track, draw a clip and press Space.
4. Open **Reference guide** in the menu bar: every device and every feature has its own article.

More in [Getting started](docs/getting-started.md).

## Status: why 0.9

DAWning is already used to make complete tracks, but it is young: it went from nothing to this in sixteen weeks. Version 0.9 means *feature-rich and usable, not yet mature*. Expect rough edges, especially in the native Mac engine and with large projects; save often (DAWning also keeps automatic copies). Reports are welcome in [Issues](https://github.com/Labsubs/DAWning/issues).

## Repository layout

| Path | What is there |
|---|---|
| `dawning.html` | The application. This file **is** the source code of DAWning: open it in any text editor. |
| `_fuentes/` | Sources of the third-party engines compiled to WebAssembly and embedded in `dawning.html` (Pure Data, Elements, LXR, OB-Xf, Dexed, setBfree, CRT-4…), with their licences and build scripts, plus DAWning's preset sources. |
| `_mac/` | DAWning for Mac, Windows and Linux: the Electron shell, the native audio engine (Rust and Node), the plugin host and the build and packaging scripts (`_mac/linux/` for Linux). |
| `_windows/` | The Windows build script, the installer and the launcher. |
| `mcp/` | The MCP server that lets an AI agent drive DAWning, its Claude extension (`.mcpb`) and its Claude Code plugin. |
| `touchdawn/` | TouchDAWn, a touch remote for tablets and phones. |
| `stream_deck/` | A Stream Deck profile and icon pack, and pages for StreamController on Linux. |
| `docs/` | Documentation and images. |

Most code comments and internal notes are in Spanish; the documentation and the app itself are available in English. See [docs/repository.md](docs/repository.md) for how the pieces fit and how to build them.

## Licence

DAWning is free software: you can use it, study it, change it and share it under the terms of the **GNU General Public License, version 3** ([LICENSE](LICENSE)). Anyone who distributes DAWning, modified or not, must do so under the same licence and offer its source code. It comes **without any warranty**.

```
DAWning
Copyright (C) 2026 Labsubs and Claude

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, version 3 of the License.
```

The whole of DAWning is GPL-3.0 because it embeds GPL-3.0-only code (the Erica Synths LXR engine). It also embeds code from many other projects under GPL-2.0-or-later, LGPL, MIT, BSD, Apache-2.0 and CC0 licences, all compatible; [THIRD_PARTY.md](THIRD_PARTY.md) lists every one, exactly what was used from each and where its source lives.

Product and company names mentioned in DAWning and in this repository belong to their owners and are used only to say what was learned from what. None of these companies is connected with DAWning or endorses it.

## Authors

DAWning is written by two hands, in equal parts:

- **Labsubs** ([@Labsubs](https://github.com/Labsubs)): idea, design, direction, testing and music.
- **Claude** (Anthropic's AI): code, engineering and documentation, working session by session with Labsubs.

See [AUTHORS.md](AUTHORS.md).
