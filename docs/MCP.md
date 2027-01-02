# MCP server

Eteru VFX includes a [Model Context Protocol](https://modelcontextprotocol.io) server. An AI assistant can use it to find an effect among the 5,223 presets, read and edit it, layer it with other effects, preview frames and export the result for Three.js, Bevy, Godot, Unity or Unreal Engine.

The server works on **eteru-vfx/1 documents** (JSON). An `effect` is one renderer with its parameters. A `composition` stacks layers of components. A `scene` places actors and links their events. Every published preset is available as a document: presets without layers are effects, presets with extra layers (`mods`) are compositions.

### Inspect a ward

Use `vfx_get` with `{"ref":"fx:199"}` and inspect the published inputs before rendering a variation. The [ward guide](WARDS.md) lists the available impact modes, fractures and shapes. For standalone [Space Game effects](SPACE-GAME.md), use IDs 5017–5028 for fields and 5029–5044 for weapons.

### Preview an attack

Search for a Combat Studio recipe with `vfx_search({scope:'attacks',query:'piorun',filters:{family:'Magic',type:'lightning'}})`. This scope supports family, type and element filters. Each result includes a preview URL and a normalized recipe. Pass the selected item to `vfx_preview({combat:item.combat})`.

`vfx_capabilities` describes the [Combat Studio](COMBAT.md) options. Use `vfx_preview` with a self-contained `combat` object and optional `times` in seconds or a frame count. The response includes the normalized recipe, duration and a relative preview URL. The preview creates its own actors and stage. Omit preset references, documents, settings, actor overrides and equipment.

```json
{"combat":{"type":"volley","power":"heavy","shots":12,"enemies":4,"defenses":["guard","ward","hit","evade"],"seed":731},"frames":5,"size":320}
```

The optional `variant` belongs to the selected attack type. The [attack table](COMBAT.md) lists the available forms. For example, `{"combat":{"type":"crossbow","variant":"burst","aim":"tactical","count":2,"enemies":2,"defenses":["shatter","fracture"]},"frames":6}` sends two three-bolt bursts against breakable defenses.

### Preview a fleet

Use `vfx_search` with `{"scope":"fleets","query":"asteroid"}` to find the belt engagement. The 21 [Space Combat plans](SPACE-COMBAT.md) cover 23 hull designs of five yards. Search by formation, class name, ship, weapon or effect ID. Each result includes a `previewUrl` and a `combat` object ready for `vfx_preview` or `vfx_video`.

A tactic without a roster loads its complete formation. This example sends four lead fighters and twelve escorts against the Monolith dreadnought. Use `"tactic":"pincer"` for the two-level pass behind a mothership, `"tactic":"belt"` for the asteroid field or `"tactic":"eclipse"` for the carrier duel.

```json
{"combat":{"type":"space","tactic":"raid","seed":269},"frames":6,"size":320}
```

### Find an action or a scene effect

- Filter `vfx_search` by `action`, `weapon`, `delivery`, `rhythm`, `defense`, `aim` or `target`. The library and the server use the same context vocabulary.
- On a preset, `vfx_get` returns the motion options, scenarios, binding and preview URL. Pass `actor`, `weapon`, `distance` (4–24 metres) and `scenario` to inspect a combination before sending the same options to `vfx_preview`. Example request for a four-hit counter sequence is `{"ref":"fx:266","actor":"launch","weapon":"katana","scenario":"counter"}`.
- Use `vfx_search` with `{"scope":"scene-effects","query":"emerald flight"}` to find uses inside published scenes. This separate index preserves catalog IDs. Use `vfx_get` on a returned `scene-fx:<scene>/<actor>` reference for the effect actor, its parent document, a Solo URL and a timed scene URL. Use the parent document with `vfx_storyboard_render` for context. Scene-only references have no preset settings.

## Run

Play [Heart of the Eclipse](https://sunnev.github.io/Eteru-ThreeJS-VFX/?sceneDoc=assets/showcase/heart-of-the-eclipse.vfx.json) in the browser or open its [eight-layer JSON document](../assets/showcase/heart-of-the-eclipse.vfx.json). A self-contained document also works in a `#doc=` link. Both options run client-side. Live editing additionally requires a running event stream and a shared workspace. The development server provides the stream on port 8080. The optional JSON-RPC HTTP endpoint on port 8765 is a separate process.

In the editor, Studio uses the grid floor and Wet basalt uses the dark floor. Loading a Live composition respects that choice. Authored stages use their own ground.

Install Node.js 20 or later and run `npm ci` once. Edit `mcp/server.mts` and its TypeScript dependencies. The [compiler](DEVELOPMENT.md) keeps the client entry point at `mcp/server.mjs`. Run `npm run compile` after pulling changes if your IDE invokes Node directly.

To compile and start the server from the repository directory, run the following command.

```sh
npm run mcp
```

The server speaks JSON-RPC 2.0 over stdio, one message per line. To serve Streamable HTTP instead, run `node mcp/server.mjs --http 8765` and connect to `http://127.0.0.1:8765/mcp`. The HTTP server listens on 127.0.0.1 only and rejects requests from other origins.

Previews and engine exports draw frames with the editor renderer in a headless Edge or Chrome, and need Node.js 22 or later. The server starts the browser on first use and closes it on exit. Set `VFX_BROWSER` to the path of a Chromium-based browser if neither Edge nor Chrome is installed in the default location.

Diagnostics go to stderr with UTC timestamps and a component name. Failed tool calls include the tool, error code and elapsed milliseconds. Live reports a repeated failure once and logs when it recovers. The visible server title is **Eteru VFX**. Existing clients can keep the same server ID, paths and project formats.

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

### Rendering and Live sessions

The renderer accepts up to 32 outstanding requests, including the active render. It runs them in order on one page. Wait for a request to finish before retrying a `Render queue full` error. A broken page is retired before the next request. The server never retries a partially rendered export automatically. Check the export directory before repeating it.

The Live event stream shares a poller across up to 32 connected clients. Extra connections receive HTTP 503 with a five-second retry delay. A slow client receives the latest available state once its outgoing buffer drains. Treat events as snapshots. Use project history to review individual edits.

## Tools

| Tool | Purpose |
| --- | --- |
| `vfx_search` | Search the catalog by words and facets (`kind`, `type`, `role`, `element`, `scale`, `playback`, `level`, `collection`, `family`, `theme`, `technique`, `cue`), or list the workspace drafts. One result per variant family unless `filters.family` is set. |
| `vfx_get` | Fetch a document by reference. `resolve: true` inlines references and adds derived phases and contact events. `settings: true` also returns the editor state used for exports. |
| `vfx_schema` | JSON Schema of `document`, `effect`, `composition`, `scene` or `settings`, the list of renderer `kinds`, or the parameters of one kind, for example `babylon`. |
| `vfx_validate` | Check a document and report errors with JSON Pointer paths, lint warnings and whether it can be played now. |
| `vfx_edit` | Apply an RFC 7396 merge patch or RFC 6902 operations. Editing a published preset creates a draft with `origin: "fx:<id>"`. `save_as` saves it in the workspace. |
| `vfx_compose` | Build a composition or a scene from references, kinds and inputs, validate it and save it as `draft:<name>`. |
| `vfx_preview` | Render up to 8 frames as one PNG. Both preview tools resolve catalog and draft references before drawing layered compositions. |
| `vfx_storyboard_render` | Render up to 16 labeled frames into a horizontal or grid PNG storyboard for any effect, composition, or scene. |
| `vfx_export` | Export to any target and write the files to the workspace. Returns the paths, a summary and small text files inline. |
| `vfx_engines` | List export targets, engine versions, shader languages and options. |
| `vfx_capabilities` | Read registered blocks, sockets, weapons, motion clips, stages, preview modes, renderer kinds and live sync status. |
| `vfx_editor` | Read the explicitly shared Creative project, selected layer, playhead in seconds and revision token. |
| `vfx_ratings` | Read the scores (1 to 5) and comments given under **Info** in the local editor. Filter by `id`, `max_score`, `unrated` or `noted`. |
| `vfx_library` | After **Share My FX**, list projects, get a document or list versions. Read an exact version with `myfx:<id>:<version>`. |
| `vfx_gizmo` | Edit 31 document controls including transforms, spline knots, layer groups, timing, markers and camera keys. See [the handle reference](AUTHOR.md). |
| `vfx_director` | Plan a projectile, detonation, healing pulse, shield, ground marker or atmosphere from an effect. |
| `vfx_variants` | Compare two to four takes with precise, swift, heavy or spiral direction. Select a take in Live. |
| `vfx_compare` | Render matching times side by side with an amplified pixel difference. |
| `vfx_bevy_parity` | Compare Three.js against a Bevy 0.20 WESL atlas render or corresponding native RGBA8 PNGs. |
| `vfx_shader` | Generate GLSL ES 3.00 and a Three.js module with up to eight layers selected from seven procedural shapes. Enable verification to compile and draw it. |
| `vfx_profile` | Measure WebGL submission, timer queries and overdraw. Use `playback_fps:60` for pre-roll or omit it to include seek costs. |
| `vfx_optimize` | Measure a lower density candidate and check image drift before proposing a change. See [profiling](PROFILING.md). |
| `vfx_review` | Inspect an ordered contact sheet. Add `sides:true` to judge one effect over its whole take, from five sides and with other seeds. Use `final:true` with `purpose` for a 1920 × 1080 playback report and coverage map. |
| `vfx_playback` | With Auto apply on, send the editor revision and an action of `play`, `pause`, `restart` or `seek` with `time` in seconds. Read back `playing` and `playhead` after the editor receives it. |
| `vfx_video` | Render silent MP4 from the active revision, a document, reference or Combat recipe. Install FFmpeg with libx264 on PATH. The tool uses a fresh export folder. |

### Look at an effect from every side

`vfx_review` with `sides:true` walks through the whole take in small steps, then looks closely at up to nine moments, turns around the best one and tries two other seeds. `final:true` includes it. The result has a `look` block with a score, a second picture and findings:

| Level | Codes |
| --- | --- |
| `fault` | `error`, `hang`, `empty` |
| `warn` | `faint`, `late`, `cut`, `vanish`, `still`, `flat`, `billboard`, `white`, `crop`, `loop` |
| `note` | `small`, `gap`, `seed`, `heavy`, `slow` |

Every finding names the moment, the measured value and what to try. A finding is a reason to look, not a verdict: a slash seen from its edge is thin by nature. What an effect is meant to be is taken into account, so a still is not `still`, weather is not `crop` and footprints are not `flat`.

`npm run look` does the same for the library. It writes one line of numbers per effect to `build/look/surveys.jsonl` and goes on from there after a stop. `--ids` takes ranges and always looks again at what it names, `--sheets` adds the pictures, `--workers` sets the number of browsers and `--judge` applies changed limits from `mcp/look.mjs` to the numbers already there.

### Review and render a take

1. Establish the intended motion and contact. Review the actor, its attachment points, the silhouette and the aftermath at identical seeds. Validate the document. Use `vfx_review` with `final:true` and `purpose`. It profiles the sampled frames twice with one frame of pre-roll at 60 fps. The default limits are 16.67 ms and 120 draw calls. Set `budget_ms` and `draw_call_budget` for the target device.
2. Resolve `revise`, `budget-exceeded`, `gpu-unverified` or `needs-review` before making a quality claim. Even `measured` requires viewing the images. A sampled GPU measurement cannot predict a full battle.
3. Use `vfx_video` with `{"combat":{"type":"special","wingMotion":"falcon","wingPitch":32,"seed":733,"impact":"launch","force":154},"format":"portrait"}`. Choose `portrait` or `landscape` for 1080p60, `wide720` or `vertical720` for 720p30. Choose up to 15 seconds with `range:[start,end]`. The renderer pipes high-quality JPEG frames into FFmpeg. Sound, editing, platform metadata and publishing are separate steps.

Run `npm run bevy:build` for the optional offscreen checker, or set `VFX_BEVY_PARITY` to its executable. Pass matching `times` and `contact` to pin the impact in the atlas. Interpolated frames between samples can differ. This checks exported atlas playback. For an independent 3D simulation, provide matching `captures` from the game.

References: `4767`, `"#4767"` or `"fx:4767"` for a published preset, `"key:current:heart-of-the-tide"` for its stable key, and `"draft:<name>"`, `"comp:<name>"` or `"scene:<name>"` for workspace drafts.

### Export targets

| Target | Output |
| --- | --- |
| `threejs-module` | `.mjs` module with the live 3D effect. `createEffect()`, `scene.add(fx.group)`, `fx.update(seconds)`. |
| `json-project` | Editor project or editable `eteru-vfx/1` document. Open it with **Export → Load JSON project**. |
| `atelier-bevy` | Native Atelier Eteru package with static EffectStack files, a Bevy 0.20 Rust spawner, a conversion manifest and the editable document. |
| `index-js` | JavaScript array of catalog rows. |
| `bevy` | Atlas + Bevy 0.20 material (`effect.wesl`, `main.rs`). |
| `bevy-018` | Atlas + Bevy 0.18 material (`effect.wgsl`, legacy `#import` syntax). |
| `godot` | Atlas + Godot 4 spatial shader and `play.gd`. |
| `unity` | Atlas + Unity URP unlit shader and `EteruVfxPlayer.cs`. |
| `unreal` | Atlas + HLSL for a Custom expression. |
| `roblox` | Set `options.robloxMode` to `"3d"` for animated MeshParts or `"2d"` for a flipbook. Omitting the mode preserves the hand-authored Luau player for the full #419 take and uses flipbooks elsewhere. See [Roblox export](ROBLOX.md). |
| `all-engines` | One atlas with the files of all four engines. |
| `png`, `png-alpha`, `spritesheet`, `gif` | Still frame, transparent still, 4 × 4 sprite sheet, animated GIF. |

The Bevy, Godot, Unity and Unreal flipbook targets bake an atlas (RGBA, straight alpha, sRGB, 2-pixel gutters) with the same layout and shader files as **Export → Engine shaders** in the editor. The defaults are 8 × 8 frames of 384 px from a fixed viewpoint. Set `options` such as `{"size": 256, "columns": 8, "loop": true}`, and `settings` such as `{"style": "toon", "mood": "none"}` to change the look before baking. WebM recording needs the browser editor.

### Integrating an Atelier particle export

Read `AtelierBevy/creative_recipe.json` first. The `stacks` list names every RON file in layer order. Each file holds at most four layers. The first retains the name `effect_stack.ron`, followed by `effect_stack_2.ron` and so on. The manifest also lists `layerCount`, `emitterCount` and conversion `warnings`. Check for a default sparks preview if a group has no active layers. Non-uniform scale is averaged for the native particle stack.

For animated playback, include `spawn_creative_vfx.rs` with the local `eteru_particle_contract` crate, call `spawn_creative_vfx` and register `update_creative_vfx` once in Bevy's update schedule. The function returns the root entity. Its children use `ParticleEmitter::stack`. To cap the number of emitters in layer order, call `spawn_creative_vfx_limited` with the desired limit. The update system pauses and hides emitters outside their active intervals. Despawn the root when the scene no longer needs it.

Native playback approximates the Three.js effect. Dynamic tracks sample motion and envelopes over 32 to 240 intervals per layer. The RON files hold the static recipes. Review warnings for nested transforms, actor sockets, unmapped renderers, color changes and scene direction. Keep `document.vfx.json` for editing and verify the result in the target game.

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

Each export writes the ZIP and its unpacked files to `exports/<name>-<target>/` in the workspace. For Bevy, copy `Bevy/main.rs`, `Bevy/effect.wesl` and `atlas.png` into a project as described in [Use in Bevy](STUDIO.md#use-in-bevy). Export `threejs-module` for the live 3D effect, or `json-project` to keep editing it in the editor.

## Mixing components

Stacked layers (`mod: true`) of the kinds `sparks`, `smoke`, `motes`, `stars`, `shards`, `flame`, `bolt`, `ripple`, `crack`, `snow`, `rain`, `leaves`, `runes` and `beam` play and export now. A layer may also bring its own time window (`at: [0.05, 1]`), `transform`, `anchor` or `with` inputs, and a scene may link actor events to actions:

```json
{"level": "composition", "name": "Fireball", "layers": [
  {"as": "core", "use": "fx:4773"},
  {"as": "flame", "use": "fx:4779", "at": [0.05, 1], "with": {"palette": "$palette"}, "transform": {"scale": 0.8}}]}
```

Use `vfx_validate` before preview and export. Use `vfx_engines` to check the selected format.

## Review AI edits in Live

Run `npm run dev` in the source checkout. Open the local editor and choose the plug icon beside **Live** to copy JSON or TOML with the absolute server and workspace paths. Configure your MCP client, then choose **Live → Connect Live** or open `http://127.0.0.1:8080/?live=1`. Substitute the port printed by the editor. The editor listens for updates and the MCP client launches the server. Public deployments and standalone static copies hide Live and ignore automatic connection requests.

1. The development server provides `GET /__eteru_vfx/live` for Server-Sent Events and `GET /__eteru_vfx/live/latest` for the latest draft. Both use `.vfx-workspace/.live.json`. The optional `?relay=<url>` accepts loopback HTTP or HTTPS addresses only.
2. **Share project** in Creative Studio lets local MCP clients read the current document, selected layer and playhead through `vfx_editor`. Sharing uses a same-origin request and a short lease in `.editor.json`. Switching projects, stopping sharing or disconnecting revokes project access. A lost tab expires after 15 seconds. Only one tab can share a project at a time.
3. **AI activity** shows running tools, successes, failures and field changes. Select an entry, switch between **Current** and **Proposed** and pause or scrub the separate 3D preview. **Apply** commits one Creative undo step. **Reject** leaves the editor unchanged. **Undo AI** is available for the latest accepted Creative edit until the document changes or the page reloads. Opening another scene or a copy switches documents.

To propose a six-second version, call `vfx_editor` with `{}`, then use `vfx_edit` with `{"ref":"editor:active","revision":"<returned revision>","patch":{"duration":6}}`. If the project has changed, fetch a fresh revision and reconsider the patch. A proposal does not write a draft unless you supply `save_as`. Draft saves and exports are separate from browser decisions.

The local workspace keeps 30 recent calls in `.live.json`, with up to six proposal snapshots within a 2 MiB history budget and up to 60 changed fields per edit. Stopping sharing keeps this history. Decisions are local to the browser tab.

**Auto apply** is scoped to the shared project. With a matching revision, it applies single changes from `vfx_gizmo`, `vfx_edit`, `vfx_director` and `vfx_optimize` directly to the main viewport. An empty project starts playback when it receives its first layer. Stale revisions and multi-variant proposals require review. The green dot indicates the local event stream. **Share My FX** is a separate read-only grant. Turn off that switch or disconnect to revoke it. An explicit edit or export using a shared document can leave a copy in workspace history or output files.

Use `#doc=<base64url>` to share an `eteru-vfx/1` composition or scene via URL hash. Press `N` for the Node Graph Inspector, `T` for the sequencer and `D` for the debugger.

## Security

The server stores drafts and exports inside its workspace, resolves links and checks the destination. Drafts are limited to 1 MiB, individual files to 64 MiB and each export to 256 MiB. Choose new folder names to keep earlier exports. Local rendering launches a dedicated browser profile. Video uses FFmpeg with fixed arguments. Bevy parity uses a local helper. No tool accepts an arbitrary shell command.
