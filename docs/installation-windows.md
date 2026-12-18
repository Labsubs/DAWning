# Installing on Windows

> **Preview.** The Windows port is new (December 2026). It is built and tested automatically on every change on GitHub's Windows machines (x86-64), including the engine with WASAPI and ASIO on a virtual sound card, VST3 and CLAP plugins, the installer and the separate programs. It has not yet been tried by many people on real PCs. Reports are welcome in [Issues](https://github.com/Labsubs/DAWning/issues).

DAWning runs on Windows in two ways. Both run the same DAWning, with the same interface, devices and `.dawning` projects.

| Way | Requirements | What it has |
|---|---|---|
| **DAWning (Windows)** | Windows 10 or 11, x86-64 | Its own audio engine with small buffers and all the cores, through WASAPI or through your interface's ASIO driver, and VST3 and CLAP plugins with their own windows. Double-clicking a `.dawning` or `.dawnpack` file opens it. |
| **`dawning.html`** | Chrome, Edge or Brave | The whole DAW in one file, with the browser's audio engine. |

AU plugins exist only on the Mac, and ARA is not available on Windows yet.

## DAWning (Windows)

1. Download `DAWning-<version>-windows-x64-Setup.exe` from the [Releases](https://github.com/Labsubs/DAWning/releases) page.
2. Open it. The installer is not signed, so Windows SmartScreen may warn you: click **More info ▸ Run anyway**.
3. It installs for your user only, without asking for administrator rights, in `%LOCALAPPDATA%\Programs\DAWning`, with an entry in the Start menu (and on the desktop, if you tick it).

To update, run the new installer over the old one. Your projects, presets and settings stay as they are. To uninstall, use **Settings ▸ Apps**.

### Audio

In the audio settings, pick your interface. With an ASIO driver (most audio interfaces have one) you get the lowest latency; WASAPI works with any sound card.

### Loop Kreaitor, Kit Kreaitor and Ableton

They run as small separate programs. DAWning offers to download their installer when you first open them: it is a PowerShell script that you run with the line DAWning shows you. Loop Kreaitor and Kit Kreaitor run Stable Audio 3 on the CPU.

### Pure Data

**EDIT** on a Pd device opens Pd's own editor. It needs [Pd vanilla](https://puredata.info/downloads/pure-data) installed (0.54 or later).

## dawning.html

Download `dawning.html` and open it in Chrome, Edge or Brave. Shortcuts that use ⌘ on the Mac use Ctrl on Windows, and ⌥ is Alt.

## Building from source

With Git for Windows (bash), Rust (MSVC), Node.js and NSIS: `INSTALADOR=1 bash _windows/hacer.sh` builds the app and `DAWning-Setup-x64.exe`. The workflow in `.github/workflows/windows.yml` shows every step.
