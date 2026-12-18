# MCP server

Eteru-ThreeJS-VFX includes a [Model Context Protocol](https://modelcontextprotocol.io) server. An AI assistant can use it to find an effect among the 4812 presets, read and edit it, layer it with other effects, preview frames and export the result for Three.js, Bevy, Godot, Unity or Unreal Engine.

The server works on **eteru-vfx/1 documents** (JSON). An `effect` is one renderer with its parameters. A `composition` stacks layers of components. A `scene` places actors and links their events. Every published preset is available as a document: presets without layers are effects, presets with extra layers (`mods`) are compositions.

### Preview an attack

Search for a Combat Studio recipe with `vfx_search({scope:'attacks',query:'piorun',filters:{family:'Magic',type:'lightning'}})`. This scope supports family, type and element filters. Each result includes a preview URL and a normalized recipe. Pass the selected item to `vfx_preview({combat:item.combat})`.

`vfx_capabilities` describes the [Combat Studio](COMBAT.md) options. Use `vfx_preview` with a self-contained `combat` object and optional `times` in seconds or a frame count. The response includes the normalized recipe, duration and a relative preview URL. The preview creates its own actors and stage. Omit preset references, documents, settings, actor overrides and equipment.

```json
{"combat":{"type":"volley","power":"heavy","shots":12,"enemies":4,"defenses":["guard","ward","hit","evade"],"seed":731},"frames":5,"size":320}
```

The optional `variant` belongs to the selected attack type. The [attack table](COMBAT.md) lists the available forms. For example, `{"combat":{"type":"crossbow","variant":"burst","aim":"tactical","count":2,"enemies":2,"defenses":["shatter","fracture"]},"frames":6}` sends two three-bolt bursts against breakable defenses.

### Find an action or a scene effect

- Filter `vfx_search` by `action`, `weapon`, `delivery`, `rhythm`, `defense`, `aim` or `target`. The library and the server use the same context vocabulary.
- On a preset, `vfx_get` returns the motion options, scenarios, binding and preview URL. Pass `actor`, `weapon`, `distance` (4–24 metres) and `scenario` to inspect a combination before sending the same options to `vfx_preview`. Example request for a four-hit counter sequence is `{"ref":"fx:266","actor":"launch","weapon":"katana","scenario":"counter"}`.
- Use `vfx_search` with `{"scope":"scene-effects","query":"emerald flight"}` to find uses inside published scenes. This separate index preserves catalog IDs. Use `vfx_get` on a returned `scene-fx:<scene>/<actor>` reference for the effect actor, its parent document, a Solo URL and a timed scene URL. Use the parent document with `vfx_storyboard_render` for context. Scene-only references have no preset settings.

## Run

The static build includes [Heart of the Eclipse](../assets/showcase/heart-of-the-eclipse.vfx.json). Append `?sceneDoc=assets/showcase/heart-of-the-eclipse.vfx.json` to the editor URL to load the eight-layer composition. A self-contained document also works in a `#doc=` link. Both options run client-side. Live editing additionally requires a running event stream and a shared workspace. The development server provides the stream on port 8080. The optional JSON-RPC HTTP endpoint on port 8765 is a separate process.

In the editor, Studio uses the grid floor and Wet basalt uses the dark floor. Loading a Live composition respects that choice. Authored stages use their own ground.

Install Node.js 20 or later and run `npm ci` once. Then start the server from the repository directory:

```sh
npm run mcp
```

The server speaks JSON-RPC 2.0 over stdio, one message per line. To serve Streamable HTTP instead, run `node mcp/server.mjs --http 8765` and connect to `http://127.0.0.1:8765/mcp`. The HTTP server listens on 127.0.0.1 only and rejects requests from other origins.

Previews and engine exports draw frames with the editor renderer in a headless Edge or Chrome, and need Node.js 22 or later. The server starts the browser on first use and closes it on exit. Set `VFX_BROWSER` to the path of a Chromium-based browser if neither Edge nor Chrome is installed in the default location.

### Client configuration

Most clients accept this configuration. Replace the path with the location of your checkout.

```json
{
  "mcpServers": {
    "eteru-vfx": {
      "command": "node",
      "args": ["/path/to/Eteru-ThreeJS-VFX/mcp/server.mjs"],
      "env": {"VFX_WORKSPACE": "/path/to/Eteru-ThreeJS-VFX/.vfx-workspace"}
    }
  }
}
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VFX_WORKSPACE` | `.vfx-workspace/` in the repository | Drafts (`drafts/`) and exports (`exports/`). The server writes nowhere else. |
| `VFX_BROWSER` | Edge, then Chrome | Chromium executable for previews and baked exports. |
| `VFX_BROWSER_PROFILES` | `.profiles/` in the workspace | Temporary browser profiles, removed when the browser closes. |

## Tools

| Tool | Purpose |
| --- | --- |
| `vfx_search` | Search the catalog by words and facets (`kind`, `type`, `role`, `element`, `scale`, `playback`, `level`, `collection`, `family`, `theme`, `technique`, `cue`), or list the workspace drafts. One result per variant family unless `filters.family` is set. |
| `vfx_get` | Fetch a document by reference. `resolve: true` inlines references and adds derived phases and contact events. `settings: true` also returns the editor state used for exports. |
| `vfx_schema` | JSON Schema of `document`, `effect`, `composition`, `scene` or `settings`, the list of renderer `kinds`, or the parameters of one kind, for example `babylon`. |
| `vfx_validate` | Check a document and report errors with JSON Pointer paths, lint warnings and whether it can be played now. |
| `vfx_edit` | Apply an RFC 7396 merge patch or RFC 6902 operations. Editing a published preset creates a draft with `origin: "fx:<id>"`. `save_as` saves it in the workspace. |
| `vfx_compose` | Build a composition or a scene from references, kinds and inputs, validate it and save it as `draft:<name>`. |
| `vfx_preview` | Render up to 8 frames and return one PNG strip. |
| `vfx_storyboard_render` | Render up to 16 labeled frames into a horizontal or grid PNG storyboard for any effect, composition, or scene. |
| `vfx_export` | Export to any target and write the files to the workspace. Returns the paths, a summary and small text files inline. |
| `vfx_engines` | List export targets, engine versions, shader languages and options. |
| `vfx_capabilities` | Read registered blocks, sockets, weapons, motion clips, stages, preview modes, renderer kinds and live sync status. |

References: `4767`, `"#4767"` or `"fx:4767"` for a published preset, `"key:current:heart-of-the-tide"` for its stable key, and `"draft:<name>"`, `"comp:<name>"` or `"scene:<name>"` for workspace drafts.

### Export targets

| Target | Output |
| --- | --- |
| `threejs-module` | `.mjs` module with the live 3D effect. `createEffect()`, `scene.add(fx.group)`, `fx.update(seconds)`. |
| `json-project` | Editor project (`eteru-threejs-vfx-v1`). Open it with **Export → Load JSON project**. |
| `index-js` | JavaScript array of catalog rows. |
| `bevy` | Atlas + Bevy 0.20 material (`effect.wesl`, `main.rs`). |
| `bevy-018` | Atlas + Bevy 0.18 material (`effect.wgsl`, legacy `#import` syntax). |
| `godot` | Atlas + Godot 4 spatial shader and `play.gd`. |
| `unity` | Atlas + Unity URP unlit shader and `EteruVfxPlayer.cs`. |
| `unreal` | Atlas + HLSL for a Custom expression. |
| `all-engines` | One atlas with the files of all four engines. |
| `png`, `png-alpha`, `spritesheet`, `gif` | Still frame, transparent still, 4 × 4 sprite sheet, animated GIF. |

Engine targets bake a flipbook atlas (RGBA, straight alpha, sRGB, 2-pixel gutters) with the same layout and shader files as **Export → Engine shaders** in the editor. The defaults are 8 × 8 frames of 384 px from a fixed viewpoint. Set `options` such as `{"size": 256, "columns": 8, "loop": true}`, and `settings` such as `{"style": "toon", "mood": "none"}` to change the look before baking. WebM recording needs the browser editor.

## Worked example

Fetch the water study #4767, give it an ember palette, add a spark layer and export it for Bevy and Godot. The calls below are the `arguments` of `tools/call`.

**1. Find and read the effect**

```json
{"name": "vfx_search", "arguments": {"query": "koi whirlpool"}}
{"name": "vfx_get", "arguments": {"ref": 4767}}
```

The document has the header (`name`, `palette`, `duration`, `taxonomy`) and one renderer:

```json
{"format": "eteru-vfx/1", "level": "effect", "id": 4767, "key": "current:heart-of-the-tide",
 "name": "Heart of the Tide", "palette": ["#021a3d", "#008dae", "#ccfcff"], "duration": 10.4,
 "render": {"kind": "current", "params": {"cat": 56, "variant": 0, "size": 1, "energy": 1, "...": "..."}}}
```

**2. Change the palette**

```json
{"name": "vfx_edit", "arguments": {"ref": 4767,
  "patch": {"palette": ["#1b0b3a", "#ff5a1f", "#fff2b0"]}, "save_as": "tide-ember"}}
```

The result is saved as `draft:tide-ember`. It has no `id`, and `origin` is `"fx:4767"`.

**3. Add a spark layer**

```json
{"name": "vfx_compose", "arguments": {"name": "Ember tide with sparks",
  "layers": [{"use": "draft:tide-ember"}, {"kind": "sparks"}]}}
```

`sparks` is a stacked layer kind, so the second layer becomes `{"as": "sparks", "mod": true, ...}`. It shares the clock, space and parameters of the main layer. The draft is saved as `draft:ember-tide-with-sparks`, and the result reports `"instantiable": true`.

**4. Preview and export**

```json
{"name": "vfx_preview", "arguments": {"ref": "draft:ember-tide-with-sparks", "frames": 4}}
{"name": "vfx_export", "arguments": {"ref": "draft:ember-tide-with-sparks", "target": "bevy"}}
{"name": "vfx_export", "arguments": {"ref": "draft:ember-tide-with-sparks", "target": "godot",
  "options": {"size": 256, "columns": 8}}}
```

Each export writes the ZIP and its unpacked files to `exports/<name>-<target>/` in the workspace. For Bevy, copy `Bevy/main.rs`, `Bevy/effect.wesl` and `atlas.png` into a project as described in [Use in Bevy](../README.md#use-in-bevy). Export `threejs-module` for the live 3D effect, or `json-project` to keep editing it in the editor.

## Mixing components

Stacked layers (`mod: true`) of the kinds `sparks`, `smoke`, `motes`, `stars`, `shards`, `flame`, `bolt`, `ripple`, `crack`, `snow`, `rain`, `leaves`, `runes` and `beam` play and export now. A layer may also bring its own time window (`at: [0.05, 1]`), `transform`, `anchor` or `with` inputs, and a scene may link actor events to actions:

```json
{"level": "composition", "name": "Fireball", "layers": [
  {"as": "core", "use": "fx:4773"},
  {"as": "flame", "use": "fx:4779", "at": [0.05, 1], "with": {"palette": "$palette"}, "transform": {"scale": 0.8}}]}
```

Such documents validate, resolve and save now. Playback and export of free compositions and scenes arrive with the composition runtime. Until then, those tools return an error that says so.

## Live Sync & "AI Cooking..." workflow

Start the editor server (`npm run dev`) and open `http://127.0.0.1:8080/?live=1` (or click the **Live** pill in the Studio Pro toolbar).

1. **SSE Stream & Latest Endpoint**: The dev server serves `GET /__eteru_vfx/live` (Server-Sent Events emitting `live` / `cooking` / `ready` / `error`) and `GET /__eteru_vfx/live/latest` backed by `.vfx-workspace/.live.json`. Custom relays are supported via `?relay=<url>`.
2. **AI Cooking...**: While an MCP client invokes `vfx_compose`, `vfx_edit`, `vfx_preview`, `vfx_storyboard_render`, `vfx_validate`, or `vfx_export`, `.live.json` transitions to `state: "cooking"`. The Studio UI expands the amber/gold **"AI Cooking..."** pill with a rotating magic sigil and activates the 3D runic summoning rings and swirling ember motes in the viewport.
3. **Instant Hot-Reload**: When `vfx_compose` or `vfx_edit` finishes saving a draft, `.live.json` transitions to `state: "ready"` with the document payload. The Studio UI immediately calls `openDocument(doc)` with zero page reload, flashes **"AI Ready"**, and triggers the 3D golden reveal flare.
4. **URL Sharing & Studio Pro Inspectors**: Use `#doc=<base64url>` to share any `eteru-vfx/1` composition or scene via URL hash, `N` for the Node Graph Inspector, `T` / **NLE** for the Multi-Track NLE Sequencer, and `D` for the Live Debugger, 3D Gizmos, and Seek Determinism checker.

## Security

The server writes only inside the workspace. Draft and folder names become slugs, and every path is checked after links are resolved. Drafts are limited to 1 MiB, single export files to 64 MiB and one export to 256 MiB. The server runs no shell commands, and its only network traffic is the local page server and the browser on 127.0.0.1.
