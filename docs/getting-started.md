# Getting started

## 1. Pick a version

| You have | Use |
|---|---|
| Any computer with Chrome (or Edge, Brave, Arc) | `dawning.html` |
| A Mac with Apple silicon | `DAWning-0.9.4.1-macOS.dmg` → **DAWning (Mac)**, the native app |
| An Intel Mac, or DAWning (Mac) gives you trouble | **DAWning (Chrome)**, in the `.dmg` or in `DAWning-0.9.4.1-Chrome-macOS.zip` |
| Linux on x86-64 or ARM64 | The `.AppImage` or the `.deb` → **DAWning (Linux)**, the native app ([Installing on Linux](installation-linux.md)) |
| Windows 10 or 11 on x86-64 (preview) | `DAWning-0.9.4.1-windows-x64-Setup.exe` → **DAWning (Windows)** ([Installing on Windows](installation-windows.md)) |

They are all the same DAWning: same interface, same devices, same `.dawning` projects. What changes is the audio engine.

- **In Chrome**, audio goes through the browser: more latency, two input channels at most unless the local helper is running, and no VST3/AU/CLAP plugins.
- **DAWning (Mac)** has its own engine: small buffers, all cores, every input and output of your interface, and plugins.

Download them from the [Releases](https://github.com/Labsubs/DAWning/releases) page. For the Mac apps, see [Installing on macOS](installation-macos.md).

## 2. Open it

**`dawning.html`**: double-click it if Chrome is your default browser, or drag it onto a Chrome window. Opened straight from disk it works fully for composing, editing, mixing and exporting. To record and to choose your audio interface, the browser has to grant the microphone permission: DAWning shows a banner with a **Grant permission** button.

**The Mac apps**: open them from Applications. On first start DAWning offers to create its folder in `Music/DAWning`, where recordings, presets and templates live.

The interface follows your system language the first time (English, Spanish or Catalan). Change it in **Appearance**.

## 3. Make a sound

1. In the **browser** on the left, open **Synths** and drag, for instance, **Modulor** or **Bassic** onto the `MIDI 1` track.
2. Choose the **pencil** tool and draw a clip on that track, then draw some notes in the **MIDI editor** below.
3. Press **Space** to play.
4. Open **Drum machines**, drag **BasicBeat** onto a new MIDI track and add an **EuclidBeats** from **MIDI devices**: it plays a rhythm with no clips at all.
5. Drop effects from **Audio effects** after the instrument in the **Devices** tab, or onto a channel in the **Mixer**.

## 4. Save

- **File ▸ Save project only…** writes a `.dawning` file (the arrangement, devices and settings), and **Save to folder…** keeps the project with its audio in a folder.
- **File ▸ Save package…** writes a `.dawnpack`, which carries the audio inside, to move a project to another computer.
- DAWning keeps automatic copies, and the **Log** remembers every step of the project, even across sessions.

## 5. Learn the rest

Open **Reference guide** in the menu bar. It has an article for every device and feature, with the meaning of every control; hovering a control shows its note, and the guide is searchable.

A few places to start:

- *What DAWning is*: the tour.
- *Keyboard shortcuts*.
- *The Launcher*, *The mixer*, *Exporting*.
- *Control from an agent (MCP)*, also covered in [mcp.md](mcp.md).

## Troubleshooting

- **No sound**: check the output in **Inputs and outputs** (Audio menu), and that the browser tab is not muted.
- **Clicks and dropouts in Chrome**: raise the buffer in the audio settings, or use DAWning (Mac).
- **AI tools are slow**: they run much faster with WebGPU; the first use downloads the model.
- **In DAWning (Mac)**: *Help ▸ Open the log*. Logs live in `~/Library/Logs/DAWning/`. Please attach them to bug reports.
