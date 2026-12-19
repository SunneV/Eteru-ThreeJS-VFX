<h1 align="center">
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/media/eteru-on-dark.svg">
      <img src="docs/media/eteru-on-light.svg" width="360" alt="Eteru ThreeJS VFX">
    </picture>
  </a>
</h1>

<p align="center">
  <strong>Design an effect. Put it on a weapon. Direct the duel.</strong><br>
  A Three.js studio for procedural effects and combat choreography in a WebGL 2 browser.
</p>

<p align="center">
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/"><strong>Open the live demo</strong></a> ·
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=attacks">Attack catalog</a> ·
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=scenes">Scene gallery</a> ·
  <a href="#run-locally">Offline setup</a> ·
  <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/tag/v2026.12.7">v2026.12.7</a> ·
  <a href="LICENSE">Apache 2.0</a>
</p>

| [▶ Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) | [▶ Meadow Aqueduct Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) |
| :---: | :---: |
| ![Gold and blue beams collide in the cathedral and throw sparks across the nave](docs/media/duel-clash.gif) | ![Ivory opens her eyes, dodges a staff at point-blank range and counters behind a hexagonal shield](docs/media/duel-counter.gif) |
| **44 seconds** · 13 acts · 32 shots<br>[Jump to the beam clash](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&t=40.49) | **62.4 seconds** · 12 acts · 34 shots<br>[Jump to the counter](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=32) |

The two duels were inspired by [this clip from @Yandii01](https://x.com/Yandii01/status/2133815234880213404) and [this clip from @HoshiiiNooooo](https://x.com/HoshiiiNooooo/status/2134020667087667472).

## Explore the three workspaces

Start with [a single effect](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1), [a three-hit sword combo](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=slash&variant=chain&motion=dash&power=normal&count=3&enemies=1&defenses=shatter&aim=focus&impact=launch&force=140&skin=eclipse&seed=179) or [a full duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel). Each link opens directly in the browser.

| Workspace | Try this first |
| --- | --- |
| [**VFX**](docs/SHOWCASE.md) | Browse 4,812 presets grouped into 3,284 cards. Open **Heart of the Tide** (`#4767`) and scrub to the moment the two koi dive. |
| [**Combat**](docs/COMBAT.md) | Open **Fight plans → The Third Cut**. The first strike cracks the shield, the second breaks it and the third launches the target. Try **Last Stand** to send 20 projectiles against a dome that can take 12 hits. |
| [**Scenes**](docs/SCENES.md) | Open **Library → Meadow Aqueduct Duel**. Expand the acts or scrub to **32 s**. Press **C** to watch the counter from the side, then switch back to the cinematic camera. |

Use the tabs at the top left to switch workspaces. **Library** (`K`) and **Random** (`L`) follow the active tab. The Eteru mascot brings you back to the workspace picker.

<img src="docs/media/eteru-santa-presenter.png" align="left" width="110" alt="Eteru's mascot in a Santa hat pointing at the GIF controls">

### Save a fight as a GIF

Choose **Export → Animated GIF** in **Combat**, **Scenes** or **VFX**. To capture a short loop, pause, place the playhead at the start and press **I** (A). Move to the end and press **O** (B). Open **Export**, check the A–B range under **Animated GIF**, then choose the width and frame rate. Check the duration and click **Export GIF**.

Try [**5.85–6.52 s** in the meadow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=5.85) to see individual shield tiles light up. The GIF uses the active camera and leaves out the editor controls. Longer clips may lower the frame rate to fit the capture limit.

<br clear="left">

## Effect highlights

Click a preset name to open it in the live demo. Adjust motion, lighting and camera, then [export](#export) the result as a Three.js effect, shader atlas or video.

| [Judgment from Heaven](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4561&repeat=1) · `#4561` | [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1) · `#4767` | [Cinder Sphere](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4773&repeat=1) · `#4773` |
| :---: | :---: | :---: |
| ![A golden lance fractures the ground](docs/media/spell-4561-judgment-from-heaven.gif) | ![Two koi pull a pearl from a whirlpool and dive with it, sending a wave back into the spiral](docs/media/spell-4767-heart-of-the-tide.gif) | ![Sparks fly from a molten sphere](docs/media/spell-4773-cinder-sphere.gif) |

## Relic Vault

All **100 relics** have a 3D preview and a timeline with named phases. Search for an ID from **#2701** to **#2800**, or filter the still gallery by **Relic Vault** to open a preset at the pictured moment.

| [Crown of the Oath](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2701&view=cinema&scene=night&repeat=1) | [Dawn Chalice](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2711&view=cinema&scene=night&repeat=1) | [Comet Edge](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2742&view=cinema&scene=night&repeat=1) | [Wings of Return](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2797&view=cinema&scene=night&repeat=1) |
| :---: | :---: | :---: | :---: |
| ![Crown of the Oath](docs/media/spell-2701-crown-of-the-oath.gif) | ![Dawn Chalice](docs/media/spell-2711-dawn-chalice.gif) | ![Comet Edge](docs/media/spell-2742-comet-edge.gif) | ![Wings of Return](docs/media/spell-2797-wings-of-return.gif) |

[Browse all 100 relics](docs/RELIC_VAULT.md) · [Try the opening of the vault door](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2731&view=cinema&scene=night&repeat=1) · [Watch the scales tip](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2761&view=cinema&scene=night&repeat=1)

## Generate an effect

### Surface reactions

Open **Just VFX → Library → Surface reactions** or append `?library=vfx&group=responses`
to the local URL. Select a card, open **Parameters** and click **Try in Combat**.
The [reaction guide](docs/REACTIONS.md) covers each interaction, the Compact
budget and reproducible test cases.

### Find a visual action

Open **Just VFX → Library (K) → Filters → Visual action** to browse curated examples
across different packs. Try **Conduct electricity** for links, wet surfaces and
branching ground strikes, or **Freeze & crystallize** for ice spreading over a
surface. Search also understands terms such as `przewodzenie`, `rozpad` and
`zamarzanie`. Each family still has one home. To open an exact variant, enter its
`#ID` regardless of the current filters.
Append `?library=vfx&visual=conduct` to the local address to open this selection directly.

Under **Summons & portals**, the dedicated subgroups for rituals, curses,
grimoires, celestial wings, shadows and mythic summons keep the original
portal and weapon shortcuts intact.

The library groups **4,812 playable presets** into **3,284 cards** across **60 categories** and **18 themed collections**. A card can hold several variations. Search by ID to open a specific one.

1. Open [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1) or search for `#4767` in **Library** (`K`). Press `L` to pick a random effect instead.
2. Watch the koi lift two streams from the whirlpool. At **4.48 s** their wakes cross. By **6.36 s** they wrap around a pearl. It strikes at **7.29 s** and the water rebounds at **7.85 s**, swirling back into the opening shot.
3. Choose **Style → Compare 6 styles** to see the same frame in Cinematic, Natural, Stylized, Ink & Glow and both Cartoon modes.
4. Open **Tracks** (`T`) and drag a divider in the **Effect** row. The neighboring phases trade time while the full duration stays fixed. Camera cues, contact markers and exports follow the edit. Use the arrow keys on a divider for 0.01 s steps or hold Shift for 0.1 s. Click **Reset** next to the row to restore the original timing.
5. Press `I` and `O` to mark a range, then `P` to loop it. Save a JSON project to keep your seed and timing.

![Heart of the Tide at 4.48 seconds with the Wind panel and the Effects list floating over the scene](docs/media/ui-editor.png)

Drag a panel by its header to move it. Double-click the header to reset its position. The scene keeps its framing when you open or close panels. Press `H` to hide the controls, `C` to switch camera modes or `?` for all shortcuts.

### Water Impacts

Open **Tune → Composition** on **Heart of the Tide** to switch between fourteen water sequences. Use **New variation** or type a **Seed** to change the direction and shape of the flow.

| [Broadside · #4806](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4806&repeat=1) | [Heart of the Asteroid · #4601](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4601&repeat=1) |
| :---: | :---: |
| ![A wave breaks sideways across the pool](docs/media/spell-4806-broadside.gif) | ![A tumbling meteor throws rock and dust out of its crater](docs/media/spell-4601-heart-of-the-asteroid.gif) |

Try **Undertow Well** (`#4805`) for a collapsing pool, **Fault Spring** (`#4807`) for three vents, or **Manta Current** (`#4811`) for a wing-shaped wake. [See the eight new water sequences](docs/SHOWCASE.md#water-impacts).

<details>
<summary>Explore the library, render styles and playback tracks</summary>

### Effect library

Search by name, theme or ID. Filter by element, scale, playback type or contact event.

![Effect library showing grouped presets and their previews](docs/media/ui-library.png)

### Style comparison

Compare the same instant across six styles. Cartoon Stepped samples the effect at 15 fps while the camera can move smoothly.

![Heart of the Tide in all six render styles](docs/media/ui-style-compare.png)

### Playback tracks

Try **Conductor chain** (`#4792`) at **1.74 s**. Change the voltage, arc thickness or branch count in **Tune**, then step through the jumps with `,` and `.`.

![Conductor chain with parameters and the Effect, Camera and Contact tracks](docs/media/ui-tracks.png)

</details>

<details>
<summary>Open a preset with URL parameters</summary>

Append a query to the server URL to start with a particular effect, camera and environment.

```text
https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1
```

| Parameter | Values |
| --- | --- |
| `fx` | Preset ID from `1` through `4812`. Include it when using the options below. |
| `seed` | Whole number from `0` to `4294967295` for repeatable variations. |
| `view` | `cinema`, `normal` |
| `scene` | `day`, `dusk`, `night`, `slate`, `studio`, `none` |
| `style` | `cinematic`, `natural`, `stylized`, `ink`, `cartoon`, `toon` |
| `mode` | For reactive barriers, choose `still`, `powered`, `raise`, `impact` or `break`. |
| `repeat` | Set to `1` to loop playback. |

</details>

## Export

**Export** opens the formats for the current workspace. In **VFX** the four groups are **Animation**, **Images**, **Game engines** and **Project**. An arrow opens settings. A download icon saves the file directly. **Back** returns to the last format.

In **Combat** and **Scenes**, use **Animated GIF** for a [clip](#save-a-fight-as-a-gif) or **PNG still** for the current frame. **Combat → Export → Copy attack link** shares the recipe, seed and style. **Scenes → Export → Document JSON** saves the active source document. Reopen it from **VFX → Export → Load JSON project**.

| Goal | Format |
| --- | --- |
| Run a live 3D effect in a Three.js scene | **Three.js module** (`.mjs`) |
| Play a baked effect in another engine | **Engine shaders** ZIP with an RGBA atlas and shaders for Bevy, Godot 4, Unity URP or Unreal Engine |
| Share an animation | **Animated GIF** for a full cycle or an A–B range, or **WebM** for a full cycle in supported browsers |
| Capture a still or a sequence of frames | **PNG**, **Transparent PNG** or a **4×4 sprite sheet** with 16 frames |
| Reopen the same preset, layers and settings | **JSON project**. Restore it with **Export → Load JSON project**. |
| Keep a copy of the generator source | **Full generator ZIP** |

For a searchable list of preset names, types and descriptions, open **JS** (`J`). You can include IDs, playback modes and durations in the exported JavaScript array.

## Use in Bevy

Open [Conductor chain](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4792&view=normal&scene=night) and choose **Export → Engine shaders → Bevy 0.20 · WESL**. Choose a grid and tile size, then click **Export ZIP**. **All four engines** includes the same Bevy 0.20 files.

To try the effect in a new Rust project, run the following commands with Cargo installed.

```sh
cargo new eteru_vfx_demo
cd eteru_vfx_demo
cargo add bevy@0.20
mkdir assets
```

Copy the files from the extracted ZIP into the new project.

| ZIP file | Project path |
| --- | --- |
| `Bevy/main.rs` | `src/main.rs` |
| `Bevy/effect.wesl` | `assets/effect.wesl` |
| `atlas.png` | `assets/atlas.png` |

Run `cargo run` and press **Space** to replay. The material plays a transparent flipbook on a plane. The camera, lighting and motion are baked into the atlas. To change the effect, reopen `project.json` in the generator and export it again.

For **Bevy 0.20+**, keep the `.wesl` extension so Bevy resolves shader imports. The example was tested on **0.20.1**. For **0.18** projects, select **Bevy 0.18 · WGSL (legacy)** and follow the included `Bevy/README.md`. This variant was tested on **0.18.1**.

## Use in Three.js

Export a **Three.js module** and rename the downloaded file to `effect.mjs`. The module imports `three` from your application. The generator uses Three.js r187 (`three@0.187.0`).

In an existing scene, pass the elapsed time in seconds to `effect.update()`. The same timestamp reproduces the same pose, so you can also drive the effect from a playback slider.

```js
import { createEffect } from './effect.mjs'

const effect = createEffect()
scene.add(effect.group)

const start = performance.now()
renderer.setAnimationLoop(() => {
  const seconds = (performance.now() - start) / 1000
  effect.update(seconds)
  renderer.render(scene, camera)
})
```

Call `effect.dispose()` when you remove the effect. To override the wind for a frame, pass its horizontal components as an array, as in `effect.update(seconds, [windX, windZ])`.

## Studio tools and scene documents

Open [Heart of the Eclipse](https://sunnev.github.io/Eteru-ThreeJS-VFX/?sceneDoc=assets/showcase/heart-of-the-eclipse.vfx.json) and press **N** to inspect its eight layers. See the [node graph guide](docs/NODE_GRAPH.md), [scene recipes](docs/SCENE_RECIPES.md) and [block reference](docs/BLOCKS.md) to build your own composition.

- **Component architecture (`eteru-vfx/1`)**: three composable document levels (**effect**, **composition**, **scene**) with typed `inputs`, `anchors`, `events`, and `actions`, deterministic `compileScene()` / `instantiateScene()`, outcome integrity rules (`protect` vs `break`), `timeWarp`, and additive `postFx`.
- **Native VFX Blocks (`src/blocks/`)**: reusable modular building blocks (`blk-ribbon-slash`, `blk-crescent-wave`, `blk-beam-tube`, `blk-beam-clash`, `blk-hex-barrier`, `blk-water-barrier`, `blk-runic-ring`, `blk-fracture-debris`, `blk-vortex-singularity`, plus 6 prismatic blocks in `src/blocks/prismatic.js`: `blk-aurora-weave`, `blk-orbital-helix`, `blk-astral-bloom`, `blk-crystal-vein`, `blk-solar-lensing`, `blk-rune-shell` adapted under MIT principles from TsubuNova).
- **Actors and stages** use timed gestures, sampled sockets and a shared weapon grip. See [the scene guide](docs/SCENES.md) for the cathedral, aqueduct and isolated effect playback.
- **Just VFX** opens the library with eight usage groups and 39 subgroups. Select a preset and use **Context** to inspect equipment, motion, distance and opponent controls.
- [**Combat Studio**](docs/COMBAT.md) has eleven editable fight plans and 33 variants across nine attack types. Choose the attack, targets, impact and visual treatment. The shared color wheel supports four to six channels. The timeline shows movement, charge, strikes, projectiles and contacts. **NLE** adds per-opponent tracks.
- [**Scenes**](docs/SCENES.md) plays complete choreographies. Filter the gallery by theme, expand an act list to jump to a cue, or switch styles during playback. **Node graph** (N) shows source, effect and target for each shot. Switch between cinematic and side cameras with C.
- **Local Live Sync** connects [the local editor](http://127.0.0.1:8080/?live=1) to the MCP server. The browser reloads the scene when an assistant calls `vfx_compose` or `vfx_edit`. The static demo does not run the local MCP server.

## Use with an AI assistant

The repository includes an [MCP server](docs/MCP.md) (11 `vfx_*` tools including `vfx_capabilities` and `vfx_storyboard_render`) for AI assistants. It can search presets, inspect capabilities, compose multi-actor scenes, edit `eteru-vfx/1` documents, preview storyboards and export to Three.js, Bevy 0.20, Godot, Unity or Unreal Engine. Run it with `npm run mcp`, or add it to your client:

```json
{"mcpServers": {"eteru-vfx": {"command": "node", "args": ["/path/to/Eteru-ThreeJS-VFX/mcp/server.mjs"]}}}
```

Drafts and exports are written to `.vfx-workspace/` in the repository. Previews and engine exports use a headless Edge or Chrome.

## Run locally

**Offline download** · Download the file ending in `-offline.zip` from the [latest release](https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest) and extract the entire folder. With Node.js 20+ or Python 3 installed, double-click `run.bat` on Windows or run `sh run.sh` on macOS or Linux. The launcher serves the bundled app on your machine. Keep the terminal open while you use the editor.

**From source** · Install Node.js 20 or later and run these commands from the repository directory.

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal, usually [http://127.0.0.1:8080](http://127.0.0.1:8080). The generator runs directly from source. You can also start the server with `run.bat --web` on Windows or `sh run.sh --web` on Linux and macOS.

## Build and extend

| Command | Result |
| --- | --- |
| `npm test` | Checks preset geometry, timing, controls, blocks, actors, stages, generator, Studio Pro UI, exports, license files and the architecture ratchet. |
| `npm run golden:check` | Proves that all 4,812 presets keep their geometry, transforms, materials and uniforms (about 30 s). |
| `npm run build` | Creates split ESM bundles in `dist/` (sharded 100k catalog index + lazy chunks) and an offline source/server ZIP in `build/`. |
| `node scripts/generate/index.js --count 200` | Runs procedural VFX grammar generation with OKLab + spatial uniqueness calibration and budget gates into an output folder. |
| `npm run release` | Runs the test suite and builds the website and offline ZIP. |

The [Pages workflow](.github/workflows/pages.yml) runs `npm run release` on pushes to `main` and deploys the contents of `dist/` after the tests pass.

To add a preset or renderer, see the [extension guide](docs/EXTENDING.md), [preset example](examples/preset.js) and [effect pack example](examples/pack.js).

---

**SunneV** · [GitHub](https://github.com/SunneV) · [X](https://x.com/_SunneV_) · [YouTube](https://www.youtube.com/@SunneV)

[Changelog](CHANGELOG.md) · [License](LICENSE) · [Notices](NOTICE) · [Third-party credits](THIRD_PARTY.md)
