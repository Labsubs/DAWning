# Contributing to DAWning

Thanks for your interest. DAWning is a personal project that is still moving fast, so the most useful contributions right now are **bug reports and feedback**.

## Reporting a bug

Open an [issue](https://github.com/Labsubs/DAWning/issues) with:

- which version you used: `dawning.html` in a browser (which one and which version), DAWning (Chrome) or DAWning (Mac), and your OS;
- what you did, what you expected and what happened;
- if you can, the project (`.dawning` or `.dawnpack`) or a short screen recording;
- in DAWning (Mac), the logs from `~/Library/Logs/DAWning/` (*Help ▸ Open the log*).

Sound problems are easier to fix with a short exported WAV of what you hear.

## Suggesting a feature

Open an issue describing what you want to do musically, not only the control you would add. DAWning names its features and devices in its own way; please describe a feature by what it does rather than by the program it reminds you of.

## Code

`dawning.html` is a single file of around 180,000 lines, built from the parts in `src/` and `datos/` (see [docs/repository.md](docs/repository.md)). Before sending a pull request:

- **Edit the parts, not `dawning.html`.** Find the part with `grep -rn "BANNER" src/ datos/`, change it, run `bash montar.sh`, test with the rebuilt `dawning.html` and commit both the part and `dawning.html`. `bash montar.sh --comprobar HEAD` tells you whether they match.
- **Find your way by banner, not by line number.** Each block starts with a comment such as `==== MEZCLADOR ====`.
- **Mind the part's exports.** If a part is wrapped in `(() => { … })();`, a new name that other parts use must be added to its `Object.assign(globalThis, …)` or `Object.defineProperties(globalThis, …)` line at the top.
- **Keep changes surgical.** Small, focused pull requests that touch one feature are much easier to review than reformatting or large rewrites.
- **Every user-facing string has three languages.** Spanish is written in the code; add the English and Catalan entries to the `EN` and `CATALA` dictionaries, and update the reference guide article if behaviour changes.
- **Audio code must not allocate in the audio thread** and must behave the same when rendering offline (export) as when playing.
- **Third-party code** must have a licence compatible with GPL-3.0. Keep its notice next to the code and add it to [THIRD_PARTY.md](THIRD_PARTY.md) and to the in-app credits.
- Code comments are in Spanish in most of the file. Comments in English are welcome.

By contributing you agree that your contribution is licensed under the GPL-3.0, like the rest of DAWning.

## Conduct

Be kind and constructive. Harassment of any kind is not tolerated.
