# Choreography & Scene Catalog Architecture (`scenes/`)

**Eteru-ThreeJS-VFX** keeps full multi-actor choreographies strictly separated from the 4,812 standalone presets in the **Effect Library**:

- **Effect Library (`Library`, `K`)** — individual modular VFX building blocks, layered compositions, and grouped packs (`Graph` / `List` views).
- **Choreography & Scene Catalog (`Scenes`, `Shift+S`)** — multi-actor, socket-driven real-time scenes (`scenes/*.scene.json`) with animated humanoid/creature rigs, procedural stages, wind/gravity fields, NLE timelines, post-FX, and camera rails.

---

## Directory & Registry Contract

Every published choreography consists of two files:

1. **Scene Document**: `scenes/<slug>.scene.json` (`format: "eteru-vfx/1"`, `level: "scene"`)
2. **Catalog Manifest Entry**: registered in [`src/catalog/scenes.js`](../src/catalog/scenes.js) under `SCENES` (assigning `categoryKey` from `SCENE_CATEGORIES`, `stage`, `actors`, `chapters`, `flagshipPacks`, and `tags`).

During `npm run build` (`scripts/build.mjs` + `scripts/assets.mjs`) and dev serving (`scripts/serve.mjs`), `scenes/` is published cleanly alongside `examples/`.

---

## Recommended Choreography Recipe (High-Quality VFX + Massive Scale)

### 1. Stage Scale (`hallScale` & `meadow-aqueduct`)
- **Moonlit Cathedral**: Use `stage.preset = "dungeon-hall"` with `"mood": "moonlit"` and `"hallScale": 2.5` so fighters have a colossal cathedral nave (~`72m × 24.5m × 23.5m`), stained-glass apse rose tracery, volumetric silver-blue light shafts, destructible columns, falling iron chandelier, and 40 ceiling shatter boulders.
- **Sunset Meadow & Ruined Aqueduct**: Use `stage.preset = "meadow-aqueduct"` (`scenes/meadow-aqueduct-duel.scene.json`, 62.4s) with snowy alpine ridges, 4-phase Color Script (`skyShiftAt`, `scorchAt`, `fullBlastAt`, `cloudPartAt`, `ashAt`), 2-stage 7-arch demolition, falling `parkour_boulder`, floating gravity-anomaly boulders, and an unobstructed `stage.flower` finale outcrop.

### 2. Layer Flagship Presets (`use: "key:..."`) with Socket-Bound Blocks (`blk-*`)
Rather than relying solely on thin standalone emitters:
- Attach **flagship catalog compositions** (`bastion:sovereign-mirror`, `aureole:golden-firmament`, `electric:vertical-lightning`, `electric:summit-thunderstorm`, `electric:sky-strike`, `kiln:cinder-sphere`, `kiln:noon-eclipse`, `current:heart-of-the-tide`, `judgment:meridian-halo`, `judgment:second-sun`, `judgment:judgment-from-heaven`, `fracture:firmament-cleaver`, `rift:spatial-rift-andromeda`, `classic:abyssal-black-hole`, `conflux:rime-channel`, `conflux:clash-of-tides`) via `use: "key:<pack>:<slug>"` with `"anchor": "<actor>.<socket>"` and clean `scale`.
- Bridge moving targets (`staff_orb -> front_guard`, `staff_orb -> staff_orb`, `stage.pillar_7`) using real-time socket-tracked `blk-beam-tube`, `blk-beam-clash`, `blk-arc-lightning`, `blk-motion-trail`, and `blk-homing-ribbons`.
- Notice: only pass declared interface inputs inside `with` (or header overrides `palette`, `duration`, `loop`, `seed`). Inspect valid keys via `node -e "import './src/kinds.js'; ..."`.

### 3. Zero-Lag Shader & Buffer Prewarming
When opening a `level: "scene"` document via `openDocument` / `?scene=<slug>`, the engine (`src/engine/scene.js` -> `stage.prewarm`) automatically:
1. Samples 8 key timestamps across the full duration to populate instanced buffers and uniform transforms.
2. Temporarily unhides all scene actors and pool lights, compiles every WebGL2 shader program (`renderer.compile` with shadow map pass), and executes 2 warm draw passes across both `impactInk: 1` and normal post-FX targets.
3. Restores initial visibility at `t = 0.0` before playback begins, eliminating first-run shader compile stutters.

### 4. Built-in Showcase Choreographies
- **`archmage-gothic-duel`** (`44.0s`, 32 shots, 13 acts) — Ivory Archmage vs Nocturne Witch inside the 2.5× Moonlit Gothic Cathedral (`6ij3gCop92D5RIL0.mp4`).
- **`meadow-aqueduct-duel`** (`62.4s`, 27 shots covering 29 beats, 12 acts) — Ivory Archmage vs Dusk Archmage across the Sunset Meadow & Ruined Aqueduct (`Aw_oCuXGMLYwnisp.mp4`), culminating in `blk-cloud-parting-blast` and `blk-butterfly-flower`.

---

## Adding a New Choreography

1. Save `scenes/<new-slug>.scene.json` (`format: "eteru-vfx/1"`, `level: "scene"`).
2. Add its entry to `SCENES` in `src/catalog/scenes.js` picking one of `SCENE_CATEGORIES`:
   - `anime-duels` · `boss-encounters` · `spell-showcases` · `combat-combos` · `environmental`
3. Validate schema & determinism before testing visually:
   ```powershell
   node -e "import {readFileSync} from 'node:fs'; import './src/loaders.js'; import {loadAllRuntimes} from './src/loaders.js'; await loadAllRuntimes(); import {validate} from './src/core/document/validate.js'; const d=JSON.parse(readFileSync('scenes/<new-slug>.scene.json','utf8')); console.log(validate(d));"
   ```
4. Test in-browser at `http://127.0.0.1:8080/?scene=<new-slug>` (or `Shift+S` → Scenes Catalog).
