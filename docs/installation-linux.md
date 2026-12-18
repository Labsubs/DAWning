# Installing on Linux

DAWning runs on Linux in three ways. They all run the same DAWning, with the same interface, devices and `.dawning` projects. The difference is the audio engine and what you install.

| Way | Requirements | What it has |
|---|---|---|
| **DAWning (Linux)**, recommended | x86-64 or ARM64, a desktop with X11 or Wayland, JACK or PipeWire | Its own audio engine with small buffers and all the cores, every input and output of your interface through JACK, MIDI through ALSA, VST3 and CLAP plugins with their own windows. Double-clicking a `.dawning` or `.dawnpack` file opens it. |
| **DAWning (Chrome) for Linux** | Chrome, Chromium, Edge or Brave (Flatpak versions work too), Python 3 | All of DAWning with the browser's audio engine, in an app window |
| **`dawning.html`** | Chrome, Chromium, Edge or Brave | The whole DAW in one file. Open it in the browser. |

Firefox is not supported, because DAWning needs the File System Access API to save into folders.

> **Status.** The Linux port is new (December 2026). It is built and tested automatically on Ubuntu 24.04 for x86-64 and ARM64, including the packages, the engine with JACK, MIDI, plugins and the separate programs. It has not yet been tried by many people on real hardware. Reports are welcome in [Issues](https://github.com/Labsubs/DAWning/issues).

## Downloads

The Linux files will be on the [Releases](https://github.com/Labsubs/DAWning/releases) page from the first release that includes them:

| File | What it is |
|---|---|
| `DAWning-<version>-linux-x64.AppImage`, `DAWning-<version>-linux-arm64.AppImage` | DAWning (Linux) in one file. It runs on most distributions and needs no installation. |
| `dawning_<version>_amd64.deb`, `dawning_<version>_arm64.deb` | DAWning (Linux) for Debian, Ubuntu, Linux Mint, Pop!_OS and other Debian-based systems. It adds a menu entry and the file types. |
| `DAWning-linux-chrome.tar.gz` | DAWning (Chrome) for Linux |

Until then, you can build DAWning (Linux) yourself (see [Building from source](#building-from-source)).

## DAWning (Linux)

### The .deb

```bash
sudo apt install ./dawning_<version>_amd64.deb
```

Use `apt` rather than `dpkg -i`, so that the dependencies get installed too. DAWning goes to `/opt/DAWning`. Run it with `dawning` or from the applications menu, under Sound & Video. `.dawning` and `.dawnpack` files open in it.

The package also recommends some others, which `apt` installs by default:
- `pipewire-jack` or `jackd2`, for sound;
- `zenity` or `kdialog`, for the file dialogs of the Ableton bridge;
- `python3`;
- `puredata-gui`, to edit PdFX and PdMIDI patches.

To uninstall it: `sudo apt remove dawning`.

### The AppImage

```bash
chmod +x DAWning-<version>-linux-x64.AppImage
./DAWning-<version>-linux-x64.AppImage
```

If it doesn't open, your system may be missing FUSE 2. On Ubuntu 22.04 that is `sudo apt install libfuse2`, and on Ubuntu 24.04 it is `sudo apt install libfuse2t64`. You can also run it without FUSE: `./DAWning-….AppImage --appimage-extract-and-run`.

### Sound: JACK and PipeWire

DAWning (Linux) plays through JACK. It finds JACK when it starts, so without it the app still opens, but the engine reports that there is no audio device.

- **PipeWire**: this is the default on Ubuntu 22.10 and later, Fedora, Debian 12 and others. Install its JACK layer with `sudo apt install pipewire-jack` (on Fedora, `pipewire-jack-audio-connection-kit`). You don't need `pw-jack`, because DAWning finds PipeWire's JACK library by itself when PipeWire is running. To turn that off, start DAWning with `DAWNING_SIN_PWJACK=1`.
- **JACK**: start `jackd` (or QjackCtl) before DAWning. DAWning uses the JACK server's sample rate and buffer size.

To lower latency under PipeWire, set the quantum, for example `pw-metadata -n settings 0 clock.force-quantum 128`. Your user also needs permission for real-time priority. Most audio distributions already give it, through the `audio` or `pipewire` group and `/etc/security/limits.d`.

**MIDI** goes through ALSA. Every MIDI port that `aconnect -l` lists shows up in DAWning.

### Plugins

DAWning (Linux) hosts VST3 and CLAP plugins. It scans the standard folders:

- VST3: `~/.vst3`, `/usr/lib/vst3`, `/usr/local/lib/vst3`
- CLAP: `$CLAP_PATH`, `~/.clap`, `/usr/lib/clap`, `/usr/local/lib/clap`

Plugin windows open under X11. On Wayland they open through XWayland. AU and ARA only exist on the Mac.

### Where things go

- **Projects, recordings and presets**: the `DAWning` folder inside your Music folder. That is the one `xdg-user-dir MUSIC` names, for example `~/Music` or `~/Música`.
- **Logs**: `~/.local/state/DAWning/`, or `$XDG_STATE_HOME/DAWning`. *Help ▸ Open the log* opens it.

## DAWning (Chrome) for Linux

Unpack `DAWning-linux-chrome.tar.gz` and, inside the folder:

```bash
bash instalar.sh      # adds DAWning to the applications menu (no sudo)
./dawning.sh          # or start it directly
```

It serves `dawning.html` from `http://localhost:8080` with a small Python helper and opens it in a Chrome app window. `bash instalar.sh --quitar` removes the menu entry. In Chrome, an audio interface opens with at most two input channels. This is a limit of Chrome on every system, so for more inputs use DAWning (Linux).

## The separate programs

These work as they do on the Mac. DAWning creates each installer for you, and you run it in a terminal. Each one installs into `~/.local/share/DAWning/` and starts with your session through `systemd --user`. Each also carries its own `desinstalar.sh` to remove it.

- **Loop Kreaitor and Kit Kreaitor** (from Loop Kreaitor's engine settings, *Install*). It runs Stable Audio 3 on the CPU with LiteRT. Loop Kreaitor and Kit Kreaitor also work in the browser without it. Training your own styles is only available on the Mac.
- **Ableton bridge** (*File ▸ Connect ▸ Ableton for Linux…*). It converts Ableton Live sets through DawVert and syncs tempo with Ableton Link. Live itself doesn't run on Linux, but the sets travel both ways. Its file dialogs use zenity or kdialog.
- **Pure Data editor**. *EDIT* in PdFX and PdMIDI opens Pd's own interface: `sudo apt install puredata-gui`, or install Pd vanilla from [puredata.info](https://puredata.info).

## Controllers

- **Stream Deck**: Elgato's software doesn't exist for Linux. `stream_deck/StreamController/` has the same keys as the Mac profile, with Ctrl, Alt and Shift, for [StreamController](https://flathub.org/apps/com.core447.StreamController):
  1. Install it with `flatpak install flathub com.core447.StreamController`, and open it once with the Stream Deck plugged in.
  2. In its store, install the **OS** and **Deck** plugins.
  3. Close StreamController and run `bash instalar.sh` in that folder.
  4. Open StreamController again and choose the **DAWning** page.

  The keys send shortcuts to the window in front, so DAWning has to be the window in front. To remove the pages, run `bash instalar.sh --quitar`.
- **TouchDAWn** works over Wi-Fi as on the Mac. For its network MIDI mode, install [rtpmidid](https://github.com/davidmoreno/rtpmidid).
- **Push 3, Launchpad, Launch Control, Mackie Control, Console 1 Fader**: through ALSA MIDI, as on the other systems.

## Building from source

Requirements: Rust (`cargo`), `curl` and `unzip`. For the plugin host, you also need `cmake`, `g++`, `perl` and `git`. For the packages, you need `desktop-file-utils`. DAWning loads JACK and ALSA when it starts, so building doesn't need their development headers. On Ubuntu:

```bash
sudo apt install build-essential cmake perl git curl unzip desktop-file-utils
bash _mac/linux/hacer.sh                    # builds ./DAWning-linux-<arch>, a self-contained folder
PAQUETES=dist bash _mac/linux/hacer.sh      # also builds the AppImage and the .deb in dist/
```

`hacer.sh` downloads Electron 45.3.2 to `~/.cache/dawning`. It then builds the native engine (`_mac/addon`) and the plugin host (`_mac/ayudante`), and copies in `dawning.html`. `SIN_PLUGINS=1` skips the plugin host. The `.github/workflows/linux.yml` workflow runs the same build and its tests on x86-64 and ARM64.
