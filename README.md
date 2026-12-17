# Eteru-ThreeJS-VFX

**3000+ procedural effects for Three.js** · WebGL 2 · [Apache 2.0](LICENSE)

## [▶ Launch live demo](https://sunnev.github.io/Eteru-ThreeJS-VFX/)

Open the generator in a WebGL 2 browser. No installation or sign-in required. You can also [download the offline version](https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest) or [browse the full gallery](docs/SHOWCASE.md).

Click a preset name below to try it in the live demo. Adjust the motion, lighting and camera, then export the result as a Three.js effect, a shader atlas or a video.

| [Judgment from Heaven](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4561&repeat=1) · `#4561` | [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&repeat=1) · `#4767` | [Cinder Sphere](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4773&repeat=1) · `#4773` |
| :---: | :---: | :---: |
| ![A golden lance strikes the ground](docs/media/spell-4561-judgment-from-heaven.gif) | ![Two waves form a spinning arch](docs/media/spell-4767-heart-of-the-tide.gif) | ![Sparks fly from a molten sphere](docs/media/spell-4773-cinder-sphere.gif) |

## Generate an effect

The library groups **4,804 playable presets** into **3,276 cards** across **59 categories** and **18 themed collections**. A card can hold several variations. Search by ID to open a specific one.

1. Open [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1) or search for `#4767` in **Library** (`K`). Press `L` to pick a random effect instead.
2. Drag the playback slider to **3.72 s**, where the two waves meet. Open **Wind** to change the gusts or **Tune** to adjust the scale and motion.
3. Choose **Style → Compare 6 styles** to see the same frame in Cinematic, Natural, Stylized, Ink & Glow and both Cartoon modes.
4. Open **Tracks** (`T`) to inspect effect phases, camera shots and contacts. Mark the start and end of a range with `I` and `O`, then press `P` to loop it.

![Heart of the Tide at 3.72 seconds with the Wind panel and the Effects list floating over the scene](docs/media/ui-editor.png)

Drag a panel by its header to move it. Double-click the header to reset its position. The scene keeps its framing when you open or close panels. Press `H` to hide the controls, `C` to switch camera modes or `?` for all shortcuts.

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
| `fx` | Preset ID from `1` through `4804`. Include it when using the options below. |
| `view` | `cinema`, `normal` |
| `scene` | `day`, `dusk`, `night`, `slate`, `studio`, `none` |
| `style` | `cinematic`, `natural`, `stylized`, `ink`, `cartoon`, `toon` |
| `mode` | For reactive barriers, choose `still`, `powered`, `raise`, `impact` or `break`. |
| `repeat` | Set to `1` to loop playback. |

</details>

## Export

Open **Export** and choose a format for your project.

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

Export a **Three.js module** and rename the downloaded file to `effect.mjs`. The module imports `three` from your application. The generator uses Three.js r180 (`three@0.180.0`).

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

## Run locally

**Offline download** · Get the standalone HTML file from the [latest release](https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest) and open it directly in a WebGL 2 browser. It includes the generator, presets and export tools.

**From source** · Install Node.js 20 or later and run these commands from the repository directory.

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal, usually [http://127.0.0.1:8080](http://127.0.0.1:8080). The generator runs directly from source. You can also start the server with `run.bat --web` on Windows or `sh run.sh --web` on Linux and macOS.

## Build and extend

| Command | Result |
| --- | --- |
| `npm test` | Checks preset geometry, timing, controls, exports and license files. |
| `npm run build` | Creates the standalone generator in `dist/index.html` and a source ZIP in `build/`. |
| `npm run release` | Runs the tests and builds both files. |

The [Pages workflow](.github/workflows/pages.yml) runs `npm run release` on pushes to `main` and deploys the contents of `dist/` after the tests pass.

To add a preset or renderer, see the [extension guide](docs/EXTENDING.md), [preset example](examples/preset.js) and [effect pack example](examples/pack.js).

---

**SunneV** · [GitHub](https://github.com/SunneV) · [X](https://x.com/_SunneV_) · [YouTube](https://www.youtube.com/@SunneV)

[Changelog](CHANGELOG.md) · [License](LICENSE) · [Notices](NOTICE) · [Third-party credits](THIRD_PARTY.md)
