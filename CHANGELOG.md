# Changelog

All notable changes to **Eteru-ThreeJS-VFX** are documented in this file.

## [2026.12.5] - 2026-12-18 (`vfx-100k` & Studio Pro Architecture)

### Added
- **Component Document Runtime (`eteru-vfx/1`)**: full support for `effect`, `composition`, and deterministic `scene` schedules (`src/core/compose.js`, `src/core/scene.js`, `src/core/ballistics.js`), typed `inputs`/`anchors`/`events`/`actions` interfaces on packs, integrity barriers (`protect` vs `break`), `timeWarp`, and additive `postFx`.
- **34 Native VFX Blocks (`src/blocks/`)**: split light metadata (`src/blocks/index.js`) and WebGL runtime builders (`src/blocks/runtime.js`) covering combat slashes, beams/clashes, hex/water barriers, elements, ground fractures, atmospheric cues, plus **6 prismatic blocks** (`blk-aurora-weave`, `blk-orbital-helix`, `blk-astral-bloom`, `blk-crystal-vein`, `blk-solar-lensing`, `blk-rune-shell`) inspired by MIT-licensed TsubuNova.
- **Deterministic Scene Fields & Colliders**: `wind`, `gravity`, `vortex`, `attractor`, `curl`, `floorBounce`, and `sphereCollider`.
- **Procedural 18-Bone IK Actors & Stages (`src/actors/`, `src/stage/`)**: 4 styles, 9 weapons, 14 `MotionClips`, 13 live sockets, `dungeon-hall` (destructible pillars, floor cracks, chandelier drop) and `training-arena`, demonstrated in `examples/*.scene.json` & `examples/*.composition.json`.
- **Studio Pro UI & Local Live Sync**: Node Graph (`N`), Multi-Track NLE Sequencer (`T`), Live Debugger & 3D Gizmos (`D` + Seek Determinism checker), Quick Actor dropdown, Scenes & Demos menu, `#doc=` share hashes, and `?live=1` SSE (`/__eteru_vfx/live`) with animated **"AI Cooking..."** pill + 3D summoning rune/ember VFX (`src/engine/cookingVfx.js`).
- **100k/1M Scalability Pipeline**: on-demand pack & block lazy loaders (`src/loaders.js`), 256-bucket sharded catalog index (`scripts/index.mjs`), IndexedDB thumbnail cache (`src/ui/thumbs.js`), ESM code splitting (`scripts/build.mjs`), taxonomy facets & virtualized Library, procedural grammar generator + perceptual OKLab uniqueness filter (`scripts/generate/`), and **MCP v2** (`11` tools incl. `vfx_capabilities` and `vfx_storyboard_render`).

### Changed & Fixed
- Split core shader chunks (`src/core/glsl/`), material factory (`fxMaterial`), geometry primitives, and RNG (`0` layer violations, `base64Bytes: 0`, `idLiterals: 0`).
- Fixed camera quaternion and backdrop visibility restoration in `src/engine/scene.js` when switching out of director-shot scenes.
- Fixed NaN wind propagation on non-legacy compositions/scenes and non-mutating visibility check in `checkSeekDeterminism`.

## [2026.12.4] - 2026-12-18

- Reworked all 100 Relic Vault effects (#2701–2800). Each has a named action track, a continuous camera move, local lighting and a gallery frame.
- Added sculpted chains, faceted settings, folded ribbons, articulated weapons, layered petals, ground shadows and impact trails. The scales and chalices now transfer coins and light along moving paths.
- Aligned contacts with the action track, revisited the 11 looping effects and linked the simplified Canvas preview to the same poses.
- Added a [visual index](docs/RELIC_VAULT.md) and four animated examples.

## [2026.12.3] - 2026-12-18

- Rebuilt Heart of the Tide as a continuous shot. Two koi pull ribbons out of a whirlpool, wrap a pearl and dive. The returning wave feeds the same whirlpool in repeat mode.
- Added eight Water Impacts (#4805–4812), bringing the library to 4,812 effects.
- Added editable phase dividers, undo, reset, a theme-aware Seed field and project persistence. Preview timing carries over to the Three.js module and baked exports.
- Updated relics, collisions, meteor strikes, swords and projectile trails. Added contact shadows, settling fragments and turbulent pressure fronts.

## [2026.12.2] - 2026-12-17

### Fixed
- **Bevy 0.20** exports now pair `Bevy/effect.wesl` with a matching Rust example. This fixes the shader import failure at runtime in both the Bevy and all-engine ZIPs.
- The standalone preview compiles the render pipeline synchronously to keep the start of short effects visible.

### Added
- A separate **Bevy 0.18 · WGSL (legacy)** option keeps the earlier shader format available.
- The workspace shows the release number next to SunneV. Exports stay free of interface labels.
- The README and exported ZIP include setup instructions for the chosen Bevy version.

## [2026.12.1] - 2026-12-17

Initial public release of **Eteru-ThreeJS-VFX** (Three.js r180 / WebGL 2).

### Added
- **4,804 deterministic procedural 3D VFX presets** across **59** categories, **14** elemental schools (`Earth`, `Water`, `Ice`, `Nature`, `Fire`, `Blood`, `Poison`, `Air`, `Shadow`, `Metal`, `Lightning`, `Light`, `Cosmos`, `Arcane`), and **18** themed collections (`3,276` grouped cards).
- **5-pillar English Effect Library** (`Browse`, `Collections`, `Combat & Defense`, `Magic & Space`, `Elements & World`) with instant `#ID` lookup, element/scale/contact filters, thematic shelves, and before-and-after 3D stills.
- **Interactive multi-track timeline** (`Effect`, `Camera`, `Contact`) with backward/forward frame scrubbing, A–B range looping, cadence control (`Native`, stepped fps, `Auto`), and camera storyboards.
- **6 render styles**: `Cinematic`, `Natural`, `Stylized`, `Ink & Glow`, `Cartoon · Smooth`, and `Cartoon · Stepped` (15 fps stepped look with independent smooth camera).
- **Export & integration suite**:
  - Three.js ESM modules (`.mjs`) with `createEffect()` and deterministic `.update(time, windX, windZ)`.
  - JavaScript catalog index export (`Eteru-ThreeJS-VFX-effects.js`) using English keys (`name`, `type`, `description`, `playback`, `durationSeconds`).
  - Engine shader baking (`.zip`) for **Bevy** (`.wgsl`), **Godot 4** (`.gdshader`), **Unity URP** (`.shader`), and **Unreal Engine** (`.hlsl`).
  - Animated GIF, WebM recording, PNG still, transparent PNG (`-alpha.png`), 4×4 sprite sheet, portable JSON project (`eteru-threejs-vfx-v1`), and offline source archive builder (`npm run build`).
- **Quick-start launchers** (`run.bat` and `run.sh`), a local HTTP server (`scripts/serve.mjs`) and automated tests covering geometry across all 4,804 presets, UI interactions, GIF encoding, JS export and licenses.
- **Full-window generator** with draggable settings and effect panels, compact playback and expandable tracks (`T`).
- **Creator links** with a single SunneV signature and X, YouTube and GitHub icons in the preview and **About & Shortcuts** (`?`).
- **Documentation & Showcase**: [README.md](README.md), [docs/SHOWCASE.md](docs/SHOWCASE.md) (3×3 spell GIF gallery, side-by-side 6-style comparisons, stage lighting tests, timeline progression, and full UI tour), and [docs/EXTENDING.md](docs/EXTENDING.md).
