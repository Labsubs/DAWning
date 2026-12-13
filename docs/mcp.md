# Control from an AI agent (MCP)

DAWning can be driven by an AI agent: Claude or any other program that speaks the [Model Context Protocol](https://modelcontextprotocol.io). The agent reads the open project and changes it with the same operations you do by hand. You can ask it to "make a bass track with Raids and write four bars in C minor", "put a compressor on the drums triggered by the kick" or "what is on the master?".

```
MCP client  ──stdio (JSON-RPC)──▶  mcp/servidor.mjs  ──WebSocket 127.0.0.1:9911──▶  DAWning
```

Each order the agent gives is a single undo step, and anything that deletes, records or writes to disk asks you first inside DAWning. The Log marks which steps were made by the agent.

## What you need

- **An MCP client that can start a local (stdio) server**: the Claude app, Claude Code, the ChatGPT desktop app, Gemini CLI, Cursor, VS Code, LM Studio and others. Clients that only connect to remote servers over the internet will not work: the server runs on your computer, next to DAWning.
- **A model that handles tools well.** There are more than sixty orders; a large model uses them well, a small local one often picks the wrong order or arguments.
- **Node 18 or later** (not needed with the Claude app extension). The server has no dependencies: no `npm install`.
- In DAWning, **File ▸ Control from an agent…**, with the bridge switched on. The first time it asks whether to allow the connection. DAWning also carries the server inside: *Install the server* in that window saves it wherever you choose.

## Setting it up

**Any client.** Register a local MCP server with the command `node`, the full path of `servidor.mjs` as its argument and, optionally, the folders it may read and write in `DAWNING_MCP_RAICES` (separated by `:` on macOS and Linux, `;` on Windows; by default, the DAWning folder and Music):

```json
{
  "mcpServers": {
    "dawning": {
      "command": "node",
      "args": ["/path/to/mcp/servidor.mjs"],
      "env": { "DAWNING_MCP_RAICES": "/path/to/a/folder" }
    }
  }
}
```

If the client can't find `node`, give its full path (`which node` on macOS and Linux, `where node` on Windows). Then quit the client completely and open it again. Register it only once per client.

**The Claude app.** Double-click `mcp/dawning.mcpb`. The extension carries the server and needs no Node; the allowed folders are chosen in its settings.

**Claude Code.** Use the plugin in `mcp/plugin`, which brings the server and its instructions together:

```bash
claude plugin marketplace add /path/to/mcp/plugin
```

```bash
claude plugin install dawning@dawning
```

Or, without the plugin:

```bash
claude mcp add dawning -- node /path/to/mcp/servidor.mjs
```

## What the agent can do

Read the project state, create and edit tracks, clips and notes, insert devices and set their parameters in the panel's units (Hz, dB, option names), write automation, mix, set sends and sidechains, use the Launcher and scenes, import audio, record, analyse loudness and spectrum, generate with the AI devices, separate stems, save, export, and read the reference guide. `mcp/skill/SKILL.md` is a guide for agents on how to work with DAWning.

The full article, with every order, is in the app: **Reference guide ▸ Control from an agent (MCP)**.
