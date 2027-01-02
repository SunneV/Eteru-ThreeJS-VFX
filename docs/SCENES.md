# Choreography & Scene Catalog Architecture (`scenes/`)

Use the three workspaces to pick an effect, try an action or inspect a complete shot. The catalog groups 5,223 standalone presets into families. Scene effects are indexed separately by their actual use in a scene.

The top-left tabs switch between **VFX**, **Combat** and **Scenes**. The logo returns to the workspace picker. **Library** (K) opens the active workspace's catalog and **Random** (L) picks another entry. In Scenes, the six style buttons change the look at the current playhead. Press **C** to switch between the directed shot and the side view. In [Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons), the side view follows both creatures through the air without cuts. Click the side or film button to resume tracking after orbiting.

**Free camera** starts at the current view, even on a paused frame. Click **WASD** or press **V**. Pressing **W** also starts flying forward. Hold **W/A/S/D** to move, use **Q/E** to descend or climb and hold **Shift** to move faster. Drag with either mouse button to look around and use the wheel to move along the line of sight. **Space** pauses or resumes the action. **Esc** returns to the previous camera. Flying does not change the saved shot or its recording.

**Mist** toggles a low bank of ground fog on staged scenes with floating-point render targets. It is cool in the cathedral and warm in the meadow. The renderer samples wind, moving actors, active spell paths, shields and ground bursts at the current time. Up to 16 simultaneous wakes feed a single GPU density map. Depth and 3D noise use the same volume pass as Combat. A seek can evaluate the selected shot directly. Solo effect previews hide the mist. Exported scene JSON preserves the switch in `stage.params.mist` (default `true`).

Open the [scene gallery](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=scenes) to search by character, spell, stage or act. Category, theme and saved filters combine. Only populated categories appear. The gallery's Random button respects those filters. Click a thumbnail to play, or expand the act count and choose a timestamp. Each card also links to its effects, graph and timeline. Set `themes` on a scene catalog entry to expose new filters.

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
- **Cathedral**: Use `stage.preset = "cathedral"` (`scenes/archmage-gothic-duel.scene.json`, 52 s) for a nave with stained glass, vaults and candles that breaks for good. `fallingColumns`, `brokenGlass`, `chandelierDropAt` and `ceilingShatterAt` set what falls and when. The floor sinks under every ground hit of the scene.
- **Moonlit hall**: Use `stage.preset = "dungeon-hall"` with `"mood": "moonlit"` and `"hallScale": 2.5` so fighters have a colossal cathedral nave (~`72m × 24.5m × 23.5m`), stained-glass apse rose tracery, volumetric silver-blue light shafts, destructible columns, falling iron chandelier, and 40 ceiling shatter boulders.
- **Sunset Meadow & Ruined Aqueduct**: Use `stage.preset = "meadow-aqueduct"` (`scenes/meadow-aqueduct-duel.scene.json`, 62.4s) with snowy alpine ridges, 4-phase Color Script (`skyShiftAt`, `scorchAt`, `fullBlastAt`, `cloudPartAt`, `ashAt`), 2-stage 7-arch demolition, falling `parkour_boulder`, floating gravity-anomaly boulders, and an unobstructed `stage.flower` finale outcrop.
- **Still water**: Use `stage.preset = "still-water"` with a mood of `night`, `dusk` or `day`. The highland clearing lies under shallow water that mirrors everything over it. Ground hits of the scene send rings out, and `rings: [[x, z, seconds, power]]` adds your own. `calm` goes from a breeze (0) to a mirror (1). `depth` is the water over the clearing in metres (0.62), and 1.5 covers the rocks. `petals: [[x, z, seconds, size]]` lets a petal land at a place and a second, up to 128 of them in three `petalColours` (deep, full, edge). The scene is drawn a second time from below, at `share` of the picture's size (0.62).

### 2. Layer Flagship Presets (`use: "key:..."`) with Socket-Bound Blocks (`blk-*`)
Use both kinds of source in a scene.
- Attach **flagship catalog compositions** (`bastion:sovereign-mirror`, `aureole:golden-firmament`, `electric:vertical-lightning`, `electric:summit-thunderstorm`, `electric:sky-strike`, `kiln:cinder-sphere`, `kiln:noon-eclipse`, `current:heart-of-the-tide`, `judgment:meridian-halo`, `judgment:second-sun`, `judgment:judgment-from-heaven`, `fracture:firmament-cleaver`, `rift:spatial-rift-andromeda`, `classic:abyssal-black-hole`, `conflux:rime-channel`, `conflux:clash-of-tides`) via `use: "key:<pack>:<slug>"` with `"anchor": "<actor>.<socket>"` and clean `scale`.
- Bridge moving targets (`staff_orb -> front_guard`, `staff_orb -> staff_orb`, `stage.pillar_7`) using real-time socket-tracked `blk-beam-tube`, `blk-beam-clash`, `blk-arc-lightning`, `blk-motion-trail`, and `blk-homing-ribbons`.
- Notice: only pass declared interface inputs inside `with` (or header overrides `palette`, `duration`, `loop`, `seed`). Inspect valid keys via `node -e "import './src/kinds.js'; ..."`.

### 3. Loading and playback

A scene link or gallery skips the initial VFX draw. Opening a scene pauses the clock from the document request through the first frame. The loader shows the selected still and four stages of work. The bar counts stages, whose durations depend on the scene and GPU.

The renderer and timeline share one compiled schedule. The renderer sets up the requested cue and six light slots, then prepares materials for the entire timeline. [Shader preparation](../src/engine/sceneWarmup.js) uses the active film target when available, a temporary 48 × 27 target for other film passes, or a single pixel for direct canvas rendering. Matching the playback target avoids a second set of shader programs. The renderer restores visibility, culling and its previous target when preparation finishes or is cancelled.

Run `npm run measure:scenes` with Edge or Chrome installed to measure the first two catalog links. Pass a slug to measure one scene in a fresh profile, for example `npm run measure:scenes -- meadow-aqueduct-duel`. The report shows time from navigation through a GPU readback, live WebGL programs and scene document requests. The first pass starts with a new browser profile. The median uses the next three passes in that profile. Scenes in the same run may share driver caches.

#### Timing, camera offsets and staff casts

A rig's pose curves use the actual key spacing and stop at holds and direction changes. Joint interpolation uses [monotone cubic segments](../src/actors/poseCurve.js). Spatial paths retain their Catmull–Rom arcs. The solver measures travel against the scene duration even when path resampling is off.

Set `rampSeconds` on a `timeWarp` window to ease the change in playback rate on both sides of each boundary. The adjacent windows share the larger requested radius, capped at half of each window. Simulation time at every boundary and the overall duration stay fixed. Omitting the option preserves the linear clock. Use `schedule.displayToSim(seconds)` to sample poses and `schedule.rateAt(seconds)` for the instantaneous rate.

A shot with `eyeAnchor` defaults to an actor-local offset. Set `eyeSpace` to `world` to track the socket while keeping the camera offset independent of the character's rotation. A gap in the shot list keeps the preceding shot active.

For a long flight in one shot, give the eye a `path` and the look an `aimPath`, each with up to 64 places at even steps of the shot. They take the place of `eye` and `aim`. `viewWidth` lists how many degrees across have to stay in the picture. A narrow screen then gets a wider lens, and a wide one keeps `fov`:

```json
{"at": [0.2, 0.8], "ease": "linear", "path": [[0, 5, 14], [-6, 9, 2], [0, 12, -10]], "aimPath": [[0, 5, -9], [-14, 9, -12], [0, 12, -34]], "fov": 50, "viewWidth": [30, 44]}
```

Give an effect a speed ramp with `retime`, a list of pairs `[part of its window, second of the effect]`. The speed changes smoothly between the pairs. Two pairs at one part cut to another second, and a pair that repeats a second holds it. Wind, lamps and flakes of an effect that knows `beyond` go on while its story waits. `retime` takes the place of `speed`.

Write `"camera": "<actor>"` in a shot to let an effect film itself. The shot then follows the camera that the effect has on its own, with its answers to the hits and its wider lens on a narrow screen. Such a shot needs no `eye` and `aim`. Effects with a camera path of their own can do this, for example Living Wonders, Archmage Duel and the volleys. In front of any other effect the camera stands still. `christmas-eve` uses both.

An effect that has the stage to itself also decides what happens to the picture: it can darken what is around it, smear and bend it with a blow or draw it in black and white. A scene with a second actor or a figure leaves that to the scene.

[Staff wakes](../src/actors/castWake.js) sample the orb and grip at 60 Hz from 0.4 seconds before a cast to 0.2 seconds after release. The fan follows the speed of the tip. A second arc expands from the launch point. Seeking rebuilds the visible trace from these samples without accumulating previous frames. Run `node --test tests/duel-continuity.test.mjs` to check the full duels, camera motion within shots, seek order and combo transitions.

#### Sound

Set `sound.src` in a scene to a mix as long as the scene, for example `"sound": {"src": "assets/audio/scenes/archmage-gothic-duel.mp3"}`. The scene bar then shows a speaker button. Scenes start with sound on. A direct link may need a click, tap or keypress before the browser allows audio. The mix joins at the current playhead. Press **M** or use the speaker to mute all scenes in this tab until you enable sound again or reload. It follows the playhead, the speed and the pause, and goes into a recorded clip. List the source and the checksum of the file in [source.json](../assets/audio/scenes/source.json).

### 4. Built-in scenes

| Play a scene | Duration | Shots | Chapters | Characters | Effect uses |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) | 52 s | 38 | 14 | 2 | 51 |
| [Meadow Aqueduct Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) | 62.4 s | 34 | 12 | 2 | 35 |
| [Christmas Eve](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=christmas-eve) | 49 s | 12 | 5 | 0 | 15 |
| [Happy New Year](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=new-year) | 67.2 s | 3 | 4 | 0 | 64 |
| [Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons) | 166.4 s | 1 | 13 | 0 | 1 |

[Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons) follows a single instance of [effect #5066](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=cinema&repeat=1&seed=5066) through 13 chapters. The effect animates both mages, the phoenix, the dragon and the gates. The scene [JSON document](../scenes/duel-of-the-summons.scene.json) assigns one shot to that effect. Its [camera track source](../src/packs/dragons/duel/shots.js) controls the cuts within the fight. Select [the opening of the gates at 29.2 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&t=29.2), [the return of the phoenix at 125.6 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&t=125.6) or [the final charge at 151.2 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&t=151.2). Use the speaker button to mute or restore the scene mix.

Use **Side view** or open [the meadow duel from the side at 24 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&view=side&t=24) to see the action outside the cinematic frame. Camera cuts and screen flashes do not drive actor poses or socket history. **N** opens the [shot map](NODE_GRAPH.md).

### 5. Scene effects and their origins

The gallery shows up to 12 cards per page. Search and Random use all matching scenes. The **VFX** button on a card reads only that scene's document. **Library → Scene effects → All scenes** reads the complete catalog in batches of four. Switching tabs or leaving the list cancels the pending requests. Search covers all loaded results, with up to 60 effects per page.

A reference such as `scene-fx:archmage-gothic-duel/nocturne_emerald_flight_aura` identifies one use of a block or preset. Keep `actor.as` stable when changing its parameters. **Solo** loops the actor's window with the other draws hidden. Their rigs, stage anchors, fields and time warp remain available. A light-only effect keeps the stage as its receiving surface. **In scene** restores all layers at the same cue. Search for [emerald effects](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=scene-effects&q=emerald) or [play the flight aura on its own](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&solo=nocturne_emerald_flight_aura).

- Aim a cast with `from` and `to` socket references. The cast planner in `src/core/castPlan.js` starts the wind-up before the event. The hand, staff crystal and charge ring share an axis. A subsequent attack waits for the current gesture to release.
- For a flying crescent, the two sockets are sampled at launch and at the impact beat. Homing ribbons follow live sockets. The `aura` option on `blk-motion-trail` sweeps a tapered shell along the history of `from`. Wider turns and faster motion leave longer wakes.
- `blk-beam-clash` and the `quenchAt` phase of `blk-inferno-plume` use a local smooth-union distance field to compress the two fronts at contact. Water spray, steam and the curling crest use separate geometry.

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
