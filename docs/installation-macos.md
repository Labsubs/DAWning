# Installing on macOS

There are two Mac apps. Both are the same DAWning (same interface, devices and `.dawning` projects); what changes is the audio engine.

| App | Requirements | What it has |
|---|---|---|
| **DAWning (Mac)**, recommended | Apple silicon (M1 or later), macOS 13 Ventura or later | Its own audio engine with small buffers and all the cores; every input and output of your interface; VST3, AU and CLAP plugins; double-clicking a `.dawning` or `.dawnpack` opens it |
| **DAWning (Chrome)** | Google Chrome (or Chromium, Edge, Brave), macOS 11 or later, Intel or Apple silicon | All of DAWning with the browser's audio engine, in an app window |

`DAWning-0.9.4.1-macOS.dmg` carries both. `DAWning-0.9.4.1-Chrome-macOS.zip` carries only DAWning (Chrome), for Intel Macs. Don't open both apps at the same time.

## Install

1. Open the `.dmg` and drag the app you want (or both) onto the **Applications** folder in the window. For the `.zip`, unzip it and move the app to Applications.
2. Eject the **DAWning** disk.

## The first time you open each one

The apps are not signed with an Apple Developer certificate, so macOS won't open them straight away: it says the app "cannot be verified" or that "Apple could not verify it is free of malware". They are not damaged; every app that doesn't go through Apple gets this warning. To allow it, once per app:

1. Open the app from Applications. When the warning appears, click **OK** or **Done** (not *Move to Trash*).
2. Open **System Settings ▸ Privacy & Security**.
3. Scroll down to **Security**. You will see that *DAWning (Mac)* (or *DAWning (Chrome)*) was blocked. Click **Open Anyway**.
4. Confirm with your password or Touch ID, and click **Open Anyway** in the warning that follows.

From then on it opens with a double click. On macOS 14 or earlier, right-click the app ▸ **Open** ▸ **Open** also works.

If macOS says the app "is damaged and can't be opened", it is usually the download quarantine. In Terminal:

```bash
xattr -dr com.apple.quarantine "/Applications/DAWning (Mac).app"
```

```bash
xattr -dr com.apple.quarantine "/Applications/DAWning (Chrome).app"
```

## Permissions

- **Microphone**: to record the inputs of your audio interface. If you refuse, DAWning works but can't record. Change it in *System Settings ▸ Privacy & Security ▸ Microphone*.
- On first start DAWning offers to create its folder in `Music/DAWning` (recordings, presets, templates).
- To show every input of a multichannel interface, DAWning uses the Mac's Python 3. If macOS offers to install the *command line developer tools*, accept; without them DAWning still works, just without those extra inputs.

## Notes

- DAWning (Mac) is the newest and least tested part of DAWning. If it gives you trouble, DAWning (Chrome) is the fallback.
- The two apps don't share what they store: preferences, recent projects and downloaded AI models in DAWning (Chrome) live in Chrome.
- **Logs**: *Help ▸ Open the log* in DAWning (Mac). Both apps write to `~/Library/Logs/DAWning/`.

## Uninstall

Drag the app from Applications to the Trash. DAWning (Mac)'s settings live in `~/Library/Application Support/DAWning`; your projects in `Music/DAWning`.
