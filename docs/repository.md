# How the repository fits together

## The application is one file

`dawning.html` **is** DAWning: HTML, CSS, JavaScript, the AudioWorklet processors and the WebAssembly engines (as base64) all live in it. There is no build step for the web version: edit the file, reload the page.

The file is organised in blocks, each opened by a banner comment such as `==== MEZCLADOR ====` (mixer). Search for banners rather than line numbers; the file is around 180,000 lines and changes every day. The main blocks are:

1. The design layer and styles.
2. The AudioWorklet code (one script with every processor).
3. The device definitions (instruments, effects, MIDI devices, modulators, generators).
4. The project model, the engine, the scheduler and undo.
5. The interface: arrangement, Launcher, mixer, editors, browser, panels.
6. Text: English and Catalan dictionaries and the reference guide in three languages.

Code comments are in Spanish.

## `_fuentes/`: third-party engines

Each `*-wasm` folder holds the sources (or the script that fetches them at a fixed commit), DAWning's wrapper and the build script for one WebAssembly engine embedded in `dawning.html`, with its licence notice. The C and C++ engines are rebuilt with [Emscripten](https://emscripten.org) and DAWning's own Rust modules with `cargo` for `wasm32-unknown-unknown`; each folder's `build.sh` or `hacer.sh` explains what it produces and how it is embedded.

| Folder | Engine | Used by |
|---|---|---|
| `bishop-wasm` | Dexed / msfa | Bishop |
| `borg-wasm` | setBfree | Borg |
| `dmc-wasm` | Peaks / Dead Man's Catch | PeakDrums, PeakMod |
| `elements-wasm` | Mutable Instruments Elements | Elemental, Modalic |
| `conv-wasm`, `jup-wasm`, `marps-wasm`, `sg-wasm`, `tpl-wasm` | DAWning's own DSP, in Rust, for speed | convolution in the native engine, Jupiter, Mars and Raids, Surgeon, TapeLab |
| `lxr-wasm` | Erica Synths LXR-02 engine | LXRDrums |
| `obi-wasm` | OB-Xf | Obi |
| `pd-wasm` | Pure Data, libpd, cyclone, ELSE | PdFX, PdMIDI |
| `retrochips-wasm` | CRT-4 | Retrochips |
| `lamejs` | LAME in JavaScript | MP3 export |
| `cztop`, `oktowallet`, `padsoniq`, `spsdrums` | ports to JavaScript and their reference tools | CZ-Top, Oktowallet, Padsoniq, SPSDrums |
| `oraculo_md` | a separate GPL-3.0 reference renderer for SPSDrums (needs your own Machinedrum ROM, not included) | testing only |
| `vamp` | the CC0 cabinet impulse responses | Vamp |
| `presets` | the sources of DAWning's factory presets | all devices |

## `_mac/`: DAWning for Mac

- `app/`: the Electron shell (`main.js`, `preload.js`).
- `motor/`: the native engine in Node (graph, threads, recorder, native MIDI).
- `addon/`: the Core Audio addon in Rust (`motor1.node`).
- `ayudante/`: the plugin host for VST3, AU and CLAP (Rust, with a patched [rack](https://crates.io/crates/rack) and ARA 2 support).
- `hacer.sh` builds *DAWning (Mac).app*; `plugins.sh` builds the addon and the plugin host; `repartir.sh` builds the `.dmg`.
- `reparto/`: the `.dmg` window, readmes and the post-commit hook that rebuilds it.
- `util/`: small diagnostic tools.

`_motor/c/` holds the patches to `rack` that the plugin host is built with, and `_motor/fase0_c.sh` fetches CMake if your system has none.

Building needs macOS on Apple silicon, Rust (`cargo`) and CMake; the scripts download Electron 45.3.2 and, for ARA, Celemony's ARA SDK 2.3.0 (Apache-2.0). They are written for the author's machine and expect the repository at `~/Documents/Dawning Files`; adapting the paths is welcome as a contribution.

## `DAWning.app/` and `_parches/app/`

`DAWning.app` is the Chrome launcher (*DAWning (Chrome)* in the releases): a shell script that starts a small local Python server (`servidor.py`, with `entradas.py` for multichannel inputs) and opens `dawning.html` in a Chrome app window. `_parches/app/` holds the master copies of those two Python files, which the Mac build scripts copy in.

## `mcp/`

The MCP server (`servidor.mjs`, no dependencies), the Claude app extension (`dawning.mcpb`, rebuilt with `empaquetar.mjs`), the Claude Code plugin (`plugin/`), a skill for agents (`skill/SKILL.md`) and `alta.mjs`, which registers the server in the Claude app. See [mcp.md](mcp.md).

## `touchdawn/` and `stream_deck/`

TouchDAWn is a web app for a tablet or phone that controls DAWning over the local network. `stream_deck/` has a Stream Deck profile and icon pack.

## What is not here

The development history before 0.8, the test suite (`_pruebas/`), the patch scripts that wrote most of `dawning.html` (`_parches/`) and the native-engine benchmarks (`_motor/`) stay in the author's private working repository: they are large and carry recordings and third-party material that can't be redistributed.
