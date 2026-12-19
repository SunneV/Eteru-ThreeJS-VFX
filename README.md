<h1 align="center">
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/media/eteru-on-dark.svg">
      <img src="docs/media/eteru-on-light.svg" width="360" alt="Eteru ThreeJS VFX">
    </picture>
  </a>
</h1>

<p align="center">
  <strong>Build spells, test their impact and direct a duel in Three.js.</strong><br>
  4,812 presets · 7 surface reactions · 33 attack variants · 2 choreographed duels · WebGL 2
</p>

<p align="center">
  <a href="https://github.com/sponsors/SunneV"><img src="https://img.shields.io/badge/Sponsor-SunneV-DB4D84?style=flat&amp;logo=githubsponsors&amp;logoColor=FF82B4&amp;labelColor=202B38" alt="Sponsor SunneV on GitHub"></a>
  <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX/stargazers"><img src="https://img.shields.io/github/stars/SunneV/Eteru-ThreeJS-VFX?style=flat&amp;label=Stars&amp;logo=github&amp;logoColor=white&amp;labelColor=202B38&amp;color=E2AB4C" alt="GitHub stars · View stargazers"></a>
  <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX/forks"><img src="https://img.shields.io/github/forks/SunneV/Eteru-ThreeJS-VFX?style=flat&amp;label=Forks&amp;labelColor=202B38&amp;color=4479AA" alt="GitHub forks"></a>
  <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest"><img src="https://img.shields.io/github/v/release/SunneV/Eteru-ThreeJS-VFX?label=Release&amp;labelColor=202B38&amp;color=21776F" alt="Latest release"></a>
  <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX/releases"><img src="https://img.shields.io/github/downloads/SunneV/Eteru-ThreeJS-VFX/total?label=Downloads&amp;labelColor=202B38&amp;color=6356A4" alt="Total downloads of release assets"></a>
</p>

<p align="center">
  <a href="https://sunnev.github.io/Eteru-ThreeJS-VFX/"><strong>Open the studio</strong></a> ·
  <a href="#reactive-mist">Reactive mist</a> ·
  <a href="#whats-new">What’s new</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#effect-highlights">Effect highlights</a> ·
  <a href="#export">Export</a> ·
  <a href="#scenes">Scenes</a>
</p>

## Reactive mist

| Fireball vs. Hex Dome | Arrow through mist |
| :---: | :---: |
| [<img src="docs/media/combat-mist.webp" alt="A fireball breaks a hexagonal dome and pushes mist out in a ring" width="100%">](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true) | [<img src="docs/media/arrow-mist.webp" alt="An ice arrow parts the mist at flight height, then a weaker wave reaches the ground" width="100%">](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=130&mistGust=100&mistGlow=75) |
| **[Break the dome](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true)** · [Keep it intact](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=12&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true) | **[Follow the arrow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=130&mistGust=100&mistGlow=75)** · [Lower the mist](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=40&mistGust=100&mistGlow=75) |

Watch the dome push mist to its rim. When it breaks, fog rolls back in. In the second clip, the camera moves closer and playback slows down during flight. Follow the two ridges on either side of the arrow, then watch the ground underneath. Lower the mist to let the same shot pass above it.

Open **Combat → Attack → Mist settings**. Turn **Mist** off and on to compare the same frame. Try these three experiments with the camera fixed.

| Try | What to watch |
| --- | --- |
| [Crossbow burst](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=crossbow&variant=burst&camera=side&count=1&enemies=1&motion=dash&seed=308&skin=fire&mist=true) | Lower **Height** to 40%, then restore it to 100%. The bolts skim over the low bank and leave tracks in the taller one. |
| [Three sword cuts](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=slash&variant=chain&motion=dash&power=normal&count=3&enemies=1&defenses=shatter&aim=focus&impact=launch&force=140&skin=eclipse&seed=179&mist=true) | Raise **Gust strength**. Follow the dash, the shield break and the final upward strike. |
| [Moon Spiral](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=wave&variant=spiral&motion=blink&power=heavy&count=1&wave=rift&enemies=1&skin=lunar&defenses=fracture&seed=302&mist=true) | Turn **Impact glow** down to zero. Adjust **Density** to see how the front folds around the defender. |

Combat simulates eight layers on the GPU at **60 Hz** in Auto and Ultra, or **30 Hz** in Eco. The upper layers lead the ground by up to 45 ms. A disabled Mist switch means the browser lacks the required floating-point render targets. [How the flow works](docs/COMBAT.md#ground-mist)

## What's new

**v2026.12.9** · Arrows and bolts push mist sideways at flight height, with a delayed wave below. Switching attacks reuses GPU resources and recent previews. [Browse attacks](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=attacks)

| Feature | v2026.12.8 | v2026.12.9 | Change |
| :--- | ---: | ---: | ---: |
| Weapons with a descending arrow wake | 0 | **2** | **↑ 2** |
| Mist demonstrations | 1 | **2** | **↑ 1** |
| Playable presets | 4,812 | **4,812** | — |
| Surface reactions | 7 | **7** | — |
| Attack variants | 33 | **33** | — |

<details>
<summary>v2026.12.8 · Reactive Mist</summary>

| Feature | v2026.12.7 | v2026.12.8 | Change |
| :--- | ---: | ---: | ---: |
| [Surface reactions](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=responses) | 0 | **7** | **↑ 7** |
| [Visual action filters](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&visual=conduct) | 0 | **8** | **↑ 8** |
| Presets tagged by visual action | 0 | **72** | **↑ 72** |
| [GPU mist layers in Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&mist=true) | 0 | **8** | **↑ 8** |
| [Duels with reactive mist](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=5.85) | 0 | **2** | **↑ 2** |
| Playable presets | 4,812 | **4,812** | — |
| Library cards | 3,284 | **3,284** | — |
| Attack variants | 33 | **33** | — |

The seven reactions extend existing presets. Try [Charged Puddle #518](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=518) to see lightning follow the water around dry ground.

</details>

## Run locally

To run the [public demo](https://sunnev.github.io/Eteru-ThreeJS-VFX/) locally, check out `main` and use **Node.js 20+**.

```sh
npm ci
npm run dev
```

Open the address printed by the server, usually [127.0.0.1:8080](http://127.0.0.1:8080). To replay the opening shot locally, use [this recipe](http://127.0.0.1:8080/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true).

**Offline** · Download the `-offline.zip` file from the [latest release](https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest) and extract the entire archive. Open `run.bat` on Windows or run `sh run.sh` on macOS or Linux. The launcher needs Node.js 20+ or Python 3. Keep the terminal open while using the studio.

## Effect highlights

Select a title to open its preset. In **VFX**, press **K** and enter the number to find the same effect locally.

| [Heart of the Tide · #4767](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1) | [Judgment from Heaven · #4561](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4561&repeat=1) | [Cinder Sphere · #4773](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4773&repeat=1) |
| :---: | :---: | :---: |
| <img width="280" src="docs/media/spell-4767-heart-of-the-tide.gif" alt="Two koi spiral around a floating pearl"> | <img width="280" src="docs/media/spell-4561-judgment-from-heaven.gif" alt="A lance of light cracks the ground"> | <img width="280" src="docs/media/spell-4773-cinder-sphere.gif" alt="Sparks peel away from a molten sphere"> |
| Follow the crossing wakes at **4.48 s**. | Scrub through the strike and the spreading cracks. | Follow the embers as they leave the core. |
| **[Summit Thunderstorm · #4785](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4785&repeat=1)** | **[Heart of the Asteroid · #4601](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4601&repeat=1)** | **[Firmament Cleaver · #4721](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4721&repeat=1)** |
| <img width="280" src="docs/media/spell-4785-summit-thunderstorm.gif" alt="Lightning branches over the summit"> | <img width="280" src="docs/media/spell-4601-heart-of-the-asteroid.gif" alt="A tumbling meteor throws dust out of its crater"> | <img width="280" src="docs/media/spell-4721-firmament-cleaver.gif" alt="A blade opens a rift across the sky"> |
| Step through the branching strikes. | Move the waterline across the landing site. | Compare the opening slash with the closing rift. |

[More animated previews](docs/SHOWCASE.md) · [Water impacts](docs/SHOWCASE.md#water-impacts) · [All 100 relics](docs/RELIC_VAULT.md) · [Surface reactions](docs/REACTIONS.md)

### From a preset to a fight

The library groups 4,812 presets into 3,284 cards across 60 categories. Use **Filters → Visual action** to [find electrical effects](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&visual=conduct) or search in English or Polish. An exact ID such as `#518` works across filters.

Seven existing presets now react to the surface they hit. Open [Surface reactions](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=responses), pick a card and choose **Parameters → Try in Combat**. Keep the seed fixed and change one condition at a time.

| Effect | Experiment |
| --- | --- |
| [Charged Puddle · #518](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=518) | Change the wet path from **Strip** to **Split**. A gap stops the secondary current. |
| [Frozen Wave · #476](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=476) | Move the freezing point across the crest. Break a barrier to release the frost. |
| [Perfect Parry · #317](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=317) | Switch between steel and glass and inspect the mark left by the blade. |

### Retime a spell

1. Open [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1). At **6.36 s** the koi surround the pearl. It strikes at **7.29 s**.
2. Press **T** and drag the divider before **Cavity** in the Effect track. The adjacent phases share the same total duration. Camera cues and contact markers follow the edit.
3. Press **I** and **O** to set the start and end of the shot, then **P** to loop it. Save a JSON project to keep the new timing.

<details>
<summary>Preview the editor, style comparison and timing tracks</summary>

![Heart of the Tide with floating controls and the Effects list](docs/media/ui-editor.png)

Drag a panel by its header. Double-click the header to reset its position. Press **H** to hide the controls, **C** to change the camera and **?** for shortcuts.

![The same moment rendered in six styles](docs/media/ui-style-compare.png)

Open **Style → Compare 6 styles**. Cartoon Stepped samples the effect at 15 fps while the camera can move smoothly.

![Conductor chain with Effect, Camera and Contact tracks](docs/media/ui-tracks.png)

Open [Conductor chain](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4792&view=normal&scene=night) at **1.74 s**. Step through its jumps with `,` and `.`. Arrow keys on a divider move it by 0.01 s. Hold Shift for 0.1 s.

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

The menu follows the active workspace. An arrow opens settings, a download icon saves immediately and **Back** returns to the last format.

| Workspace | Save or share |
| --- | --- |
| **All three** | **Animated GIF** captures a full take or a marked range. **PNG still** saves the current frame. Both use the selected camera and omit editor controls. |
| **Combat** | **Copy attack link** keeps the recipe, seed, style and mist controls. |
| **VFX** | **Three.js module** runs the effect in 3D. **Engine shaders** packages an RGBA atlas and shaders for Bevy, Godot 4, Unity URP or Unreal Engine. |
| **VFX** | **WebM recording** saves a full cycle in supported browsers. **Transparent PNG** isolates the effect. **Sprite sheet** saves 16 frames in a 4 × 4 grid. |
| **VFX** | **JSON project** preserves editable settings. **Full generator ZIP** includes the editor and source. **JS** (`J`) exports a searchable preset list. |
| **Scenes** | **Document JSON** preserves the choreography and the Mist switch. Reopen it with **VFX → Export → Load JSON project**. |

### Save a fight as a GIF

Pause at the first frame and press **I**. Move to the final frame and press **O**. Choose **Export → Animated GIF**, check the A–B duration, select a width and frame rate, then click **Export GIF**. Long captures may use fewer frames per second to fit the frame budget.

## Use in Three.js

Export a preset as a **Three.js module** and save it as `effect.mjs`. It imports `three` from your app. The studio uses `three@0.187.0`.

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

## Use in Bevy

Choose **VFX → Export → Engine shaders → Bevy 0.20 · WESL**. Select a grid and tile size, then click **Export ZIP**. The material plays a transparent flipbook on a plane with the camera, lighting and motion baked into the atlas.

<details>
<summary>Set up a Bevy project</summary>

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

Run `cargo run` and press **Space** to replay. Keep the `.wesl` extension for shader imports. The package also offers **Bevy 0.18 · WGSL (legacy)** with its own `Bevy/README.md`. Reopen `project.json` in the studio to edit and bake the effect again.

</details>

## Build and extend

| Command | What it checks or produces |
| --- | --- |
| `npm test` | Tests for rendering, timing, controls, documents and exports |
| `npm run measure:scenes` | First and repeat loads, program counts and document requests in Edge or Chrome |
| `npm run golden:check` | Preset geometry, transforms, materials and uniforms against reference data |
| `npm run build` | Split browser bundles in `dist/` and an offline ZIP in `build/` |
| `npm run release` | Tests followed by the website and offline build |

Start with the [extension guide](docs/EXTENDING.md), [preset example](examples/preset.js) or [effect pack example](examples/pack.js). The [Pages workflow](.github/workflows/pages.yml) publishes `dist/` after a successful release build on `main`.

<details>
<summary>Composition tools and local MCP setup</summary>

Open [Heart of the Eclipse](https://sunnev.github.io/Eteru-ThreeJS-VFX/?sceneDoc=assets/showcase/heart-of-the-eclipse.vfx.json) and press **N** to inspect its eight layers. The `eteru-vfx/1` document format describes a single effect, a composition of layers or a scene with actors, events and shots.

The [MCP server](docs/MCP.md) searches presets, edits documents, renders storyboards and exports effects. Run `npm run mcp` or configure your client with the absolute path to the server.

```json
{"mcpServers":{"eteru-vfx":{"command":"node","args":["/path/to/Eteru-ThreeJS-VFX/mcp/server.mjs"]}}}
```

Open [local live sync](http://127.0.0.1:8080/?live=1) to see edits from `vfx_compose` and `vfx_edit`. The server writes to `.vfx-workspace/`. Preview and engine export need Edge or Chrome.

[Node graph](docs/NODE_GRAPH.md) · [Block reference](docs/BLOCKS.md) · [Scene recipes](docs/SCENE_RECIPES.md)

</details>

<details>
<summary>GitHub star history and sponsorship</summary>

[View everyone who starred the project](https://github.com/SunneV/Eteru-ThreeJS-VFX/stargazers) or open the chart to explore growth by date.

<a href="https://www.star-history.com/?repos=SunneV%2FEteru-ThreeJS-VFX&amp;type=date&amp;legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=SunneV/Eteru-ThreeJS-VFX&amp;type=date&amp;theme=dark&amp;legend=top-left">
    <img src="https://api.star-history.com/chart?repos=SunneV/Eteru-ThreeJS-VFX&amp;type=date&amp;legend=top-left" alt="GitHub stars over time for Eteru ThreeJS VFX" width="800">
  </picture>
</a>

[Sponsor SunneV on GitHub](https://github.com/sponsors/SunneV) to support new effects, combat tools and example scenes.

<a href="https://github.com/sponsors/SunneV"><img src="https://img.shields.io/github/sponsors/SunneV?logo=githubsponsors&amp;label=Sponsors&amp;logoColor=FF82B4&amp;labelColor=202B38&amp;color=DB4D84" alt="GitHub Sponsors supporting SunneV"></a>

</details>

## Scenes

[Open the scene gallery](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=scenes) and expand an act to start at a specific shot. Press **C** to switch between the directed camera and a side view. The **Mist** button toggles a low bank that follows movement, incoming spells and impacts. Each shot samples the action at the playhead, so you can jump straight to a late cut.

| [Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) | [Meadow Aqueduct Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) |
| :---: | :---: |
| ![Gold and blue beams collide in the cathedral nave](docs/media/duel-clash.gif) | ![Ivory dodges a staff and counters behind a hexagonal shield](docs/media/duel-counter.gif) |
| **44 seconds** · 13 acts · 32 shots | **62.4 seconds** · 12 acts · 34 shots |
| [Shield volley · 6.60 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&t=6.6) · [Beam clash · 40.49 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&t=40.49) | [Mist and impact · 5.85 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=5.85) · [Counter · 32 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=32) |

Try looping **5.85–6.52 s** in the meadow. Follow the bolts into the hexagonal panels, then watch the mist curl back toward the caster. [Scene guide](docs/SCENES.md)

The duels draw inspiration from clips by [@Yandii01](https://x.com/Yandii01/status/2133815234880213404) and [@HoshiiiNooooo](https://x.com/HoshiiiNooooo/status/2134020667087667472).

---

**SunneV** · [GitHub](https://github.com/SunneV) · [X](https://x.com/_SunneV_) · [YouTube](https://www.youtube.com/@SunneV)

[Changelog](CHANGELOG.md) · [License](LICENSE) · [Notices](NOTICE) · [Third-party credits](THIRD_PARTY.md)
