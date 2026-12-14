# Security

DAWning runs in your browser and, with DAWning (Mac), as a desktop app with a native audio engine, plugin hosting and a few small servers that listen only on this computer (127.0.0.1): the page server, the MCP server for AI agents, and the optional Loop Kreaitor and Ableton helpers. TouchDAWn pairs a tablet through a small signalling function on Netlify.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Use GitHub's private reporting instead:

**[Report a vulnerability](https://github.com/Labsubs/DAWning/security/advisories/new)** (Security ▸ Report a vulnerability)

It helps to include:

- which part is affected (`dawning.html` in a browser, DAWning (Chrome), DAWning (Mac), the MCP server, TouchDAWn, a helper) and its version;
- what an attacker needs (open a project or a file they sent, visit a web page, be on the same network…) and what they get;
- the steps or a minimal file that shows it.

DAWning is a personal project. Reports are read and answered as soon as possible, usually within a week; there is no bug bounty. Once a fix is published, the report can be made public with credit to you, if you want.

## Supported versions

Only the **latest release** and the current `main` get security fixes.

## What is in scope

- Opening a project, preset, sample library, MIDI file or recipe from someone else must not run code, read or write files outside what you chose, or reach the native side of DAWning (Mac).
- A web page you visit must not be able to drive DAWning, its MCP server or its helpers.
- The MCP server must not act on the computer beyond what DAWning and you allow (paths, confirmations).
- TouchDAWn pairing must not let another device in without your approval.

Third-party plugins (VST3, AU, CLAP) run with your user's permissions: what a plugin itself does is outside DAWning's control.
