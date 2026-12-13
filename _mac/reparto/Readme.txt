DAWning for Mac · what's on this disk and how to open it
========================================================

There are two ways to use DAWning on the Mac. Both are the same DAWning
(same interface, same devices, same .dawning projects); what changes is the
audio engine and where it runs.

  DAWning (Mac)      DAWning's own app, with its native audio engine.
                     THE RECOMMENDED ONE if your Mac has Apple Silicon.
  DAWning (Chrome)   A launcher that opens DAWning in Google Chrome, as an
                     app window. For Intel Macs, or if DAWning (Mac) gives
                     you trouble.

You can install one or both. Don't open them at the same time.


INSTALL
  Drag the one you want (or both) onto the «Applications» folder in this
  window. Then you can eject the «DAWning» disk.
  Open them from Applications (or Launchpad, or Spotlight) with a double
  click.


THE FIRST TIME YOU OPEN EACH ONE
  They aren't signed with an Apple developer certificate, so macOS won't
  open them straight away and says the app "cannot be verified" or that
  "Apple could not verify it is free of malware". They aren't damaged: every
  app that doesn't go through Apple gets this warning. To allow it, once per
  app:

  1. Open the app from Applications. The warning appears: click «OK» or
     «Done» (NOT «Move to Trash»).
  2. Open  System Settings ▸ Privacy & Security.
  3. Scroll down to the «Security» section. You'll see that «DAWning (Mac)»
     (or «DAWning (Chrome)») was blocked. Click «Open Anyway».
  4. Confirm with your password or Touch ID, and in the warning that comes
     back click «Open Anyway».

  From then on it opens with a double click, like any other app.

  On macOS 14 or earlier this also works: right-click (or Control-click)
  the app in Applications ▸ Open ▸ Open.

  If the «Open Anyway» button isn't there (it shows for a while after you
  tried to open the app), try opening the app again and look again in
  Privacy & Security.

  If macOS says the app "is damaged and can't be opened": it's usually the
  download. Open Terminal and type (one line per app):

      xattr -dr com.apple.quarantine /Applications/"DAWning (Mac).app"
      xattr -dr com.apple.quarantine /Applications/"DAWning (Chrome).app"

  and open it again.


DAWning (Mac)
  Requirements: a Mac with Apple Silicon (M1 or later) and macOS 13 Ventura
  or later. It won't open on an Intel Mac.
  What it has: its own audio engine, with small buffers and all the cores;
  every input and output of your interface; VST3, AU and CLAP plugins;
  double-clicking a .dawning or .dawnpack opens it here.
  Limitations: it's the newest and least tested. To show every input of a
  multichannel interface it uses the Mac's Python 3: if macOS asks to
  install the "command line developer tools", accept (without them it
  works, just without those inputs). It doesn't see what you saved in
  DAWning (Chrome) —preferences, recents, AI models—: it starts clean.

DAWning (Chrome)
  Requirements: Google Chrome installed (Chromium, Edge or Brave also work),
  and macOS 11 or later. Works on Intel and Apple Silicon Macs.
  What it has: all of DAWning with the browser's audio engine.
  Limitations: audio goes through Chrome (more latency, fewer channels:
  Chrome opens any input with two at most; for all of them it also needs
  the Mac's Python 3, as above); no VST3, AU or CLAP plugins. Without
  Python 3 it opens as a file and can't record or choose the interface,
  and the AI models download every session (it tells you when it opens).
  What it saves lives in Chrome.


PERMISSIONS THEY ASK FOR
  · The microphone: to record the inputs of your audio interface. If you say
    no, DAWning works but can't record. You can change it in System
    Settings ▸ Privacy & Security ▸ Microphone.
  · On first start DAWning offers to create its folder in Music/DAWning
    (recordings, presets, templates).


IF SOMETHING GOES WRONG
  In DAWning (Mac): Help ▸ Open the log. The logs of both live in
  ~/Library/Logs/DAWning/: send them along with what you were doing.


UNINSTALL
  Drag the app from Applications to the Trash. DAWning (Mac)'s settings live
  in ~/Library/Application Support/DAWning; your projects in Music/DAWning.

Thanks for testing it.
