# Extending Eteru VFX

Edit `.ts` and `.mts` sources. Use `.js` and `.mjs` in import specifiers so the emitted browser and Node modules resolve to the published URLs. Run `npm run watch` during development and `npm run typecheck` before committing. See [TypeScript development](DEVELOPMENT.md).

**Eteru VFX** keeps published effect IDs in [ids.lock.json](../ids.lock.json). Append new presets and packs so existing IDs and saved projects remain stable.

## Document Model (`eteru-vfx/1`)

Every preset, composition and scene maps to a canonical `eteru-vfx/1` document. The [TypeScript document model](../src/core/document/index.ts) runs independently of Three.js and the DOM. The [public API](../src/api/index.ts) exposes these document levels.

- **Effect** (`level: 'effect'`): `{ format: 'eteru-vfx/1', level: 'effect', name, taxonomy, palette, duration, loop, seed, inputs, anchors, render: { kind, params } }`.
- **Composition** (`level: 'composition'`): `{ ..., layers: [{ as, use | effect | composition, at, speed, anchor, with, transform, mod }] }`.
- **Scene** (`level: 'scene'`): `{ ..., actors, links, outcome, camera }`.

**Data-driven rule:** Never branch on preset IDs (`id === 621`, `has(410, 411)`) in renderers, catalog helpers, or event scripts. If a preset needs distinct behaviour, declare a named parameter in the kind's `params` schema with a default that preserves existing presets and set that parameter in the preset's own data.

## Adding Custom Presets (`src/catalog/custom.ts`)

For quick variations built on top of existing renderers (custom colors, durations, projectile patterns, or extra layers):

1. Open [examples/preset.ts](../examples/preset.ts) for a complete working reference (both `customEffects(builtins)` record format and canonical `eteru-vfx/1` composition form).
2. Export `customEffects(builtins)` from `src/catalog/custom.ts`, deriving IDs starting at `builtins.length + 1` and cloning a template record without per-ID behaviour branches.
3. Provide pure English `short`, `name`, `element` (one of the 14 canonical elements), `scaleTag` (`'small' | 'medium' | 'epic'`), valid 3-color `#rrggbb` arrays, and only parameters declared in that kind's schema (`api.schema('<kind>')`).

## Kinds and Packs (Light vs Runtime Split)

A **kind** is a renderer family (`vault`, `flame`, `volley`): records name it in `kind`, layer lists name it in `mods`. A **pack** is a shelf of the library: a category, its records and the kinds it brings. One kind may be filled by several packs (Combinations adds volley records), one pack may bring several kinds (the classic pack brings 46).

Each kind and pack is split into two descriptors in [src/core/registry.ts](../src/core/registry.ts):

1. **Light descriptor (`defineKind`, `definePack`)** — registered once by [src/kinds.ts](../src/kinds.ts) from `src/effects/index.ts` and `src/packs/index.ts`. Holds only pure metadata: `kind`, `params`, `interface`, `defaults`, `normalize`, `duration`, `period`, `marks`, `phases`, `loopMarks`, `cueStarts`, `score`, `contacts`, `controls`, `search`. Importing the catalog, `src/core/document/`, or `src/api/` loads only light descriptors (no Three.js, no renderers).
2. **Runtime descriptor (`defineRuntime`, `definePackRuntime`)** — registered once by [src/runtime.ts](../src/runtime.ts) from `src/effects/runtime.ts` and `src/packs/runtime.ts`. Holds Three.js `render`, `basic`/`detailed`/`upgrade`, `camera`, `look`, `flat`, `covers`, `pick`, `wetLens`, `loopRestart`, `windClock`, and pack `layers`/`fallback`.

Central code asks the registry (`kindOf`, `paramsOf`, `interfaceOf`, `runtimeOf`, `cameraOf`, `lookOf`, `searchOf`, `controlsOf`, `scoreOf`, `packOf`) and never compares kind names; the ratchet keeps `kindCentral` at 0. `kindFields`, `runtimeFields`, `packFields`, and `packRuntimeFields` in [src/core/registry.ts](../src/core/registry.ts) validate every field at definition time, so typos fail immediately.

## Redrawing One Preset (Authored Forms)

A form redraws a single preset and keeps its ID, name, palette, duration and contacts. It is a module of its own, loaded only when a preset needs it.

The published preset stays version 1 and is what opens by default. A redraw is version 2, and a correction of it replaces that form. When the owner prefers a redraw, it takes the place of the original: it moves from the list of version 2 to `successors` in [src/catalog/authored.ts](../src/catalog/authored.ts) (a classic row may take `form=<name>` instead), its moment of contact goes into `landings` of [src/core/forms.ts](../src/core/forms.ts), its description is written anew in every language, and what served the old look alone goes. The preset then has one version. The editor shows **V1** and **V2** under the tool tabs, links choose with `&v=2`, and [src/catalog/versions.ts](../src/catalog/versions.ts) turns settings from one version into another. In the local editor **Info** gives every version a score from 1 to 5 and a comment. The dev server keeps them in `.vfx-workspace/ratings.json`, and the MCP tool `vfx_ratings` reads them.

1. Write `src/effects/forms/<name>.ts`. The default export is `(group, recipe) => update(time, windX, windZ)`. The named export `plan(seed)` returns everything the seed decides, structure first: counts, layout, shapes, paths.
2. Build it from the parts in [src/core/formKit/](../src/core/formKit/index.ts): `surface` (bent sheets, tubes, shells), `bodies` (rigid copies), `volume` (marched fire, smoke, mist), `motes` (loose matter) and `mark` (drawings on the ground). The parts own normals, soft depth, copies and draw order. The look stays in the form. Feathered wings are built by `pinions`: the form gives the pairs, the arm, the rows of feathers and `skin`, the paint of one feather, and gets the flight, the birth, the shed feathers, the blow and the dust with it. Wings of one sheet, as a moth or a butterfly has them, add `hang:flaps(hinges)`: then every wing is a body of its own that claps and glides. `mothBuild(seed)` draws their rims and patterns, and `flutters` sends small moths off them.
3. Describe the seed in [src/core/forms.ts](../src/core/forms.ts): `count:[5,9]` for a range, `layout:3` for versions, `path:true` for a free change. The editor shows it under the seed field and the API returns it as `seedDecides`.
4. Export the form in `src/effects/formRuntime.ts` and name its preset IDs in [src/catalog/authored.ts](../src/catalog/authored.ts), in the list of the version (a preset that has no original to keep takes `form=<name>` in its row). A form that only adds to the original also goes into `accents` and sets `accent=true` on its function: the original then draws as before.

`tests/forms.test.mts` checks every form: the seed description must be true over 400 seeds, level of detail 2 keeps less than 40 % of the vertices, at most seven draws, and equal seeds give equal takes. Read contact times through `contacts(recipe)` so sound and camera stay in step.

### Let the scene answer

A form can tell the stage what it does to the place around it. Set both on its group in every update, from the time of the take alone, so a seek gives the same picture:

- `group.userData.light = {position, intensity, distance}` moves the lamp of the scene. With a long `distance` it also reaches the trees and the peaks, like the light of a sun.
- `group.userData.picture = {hush, shaft, contact, blur}` changes the film pass: `hush` darkens the place and leaves what shines, `shaft` lets light stand in the dust, `contact` shakes the lens. The normal view ignores it.

[birdPicture.ts](../src/core/formKit/birdPicture.ts) does both. For a blow with a ball of fire, black smoke, flying rock and a crater use `groundBlow` from the form kit, for flames that tear off and end as soot `tornFire` from the form kit.

A creature is one mass. [flesh.ts](../src/core/geometry/flesh.ts) melts capsules, balls and blades into one closed skin and gives every point its bones, and [hide.ts](../src/core/matter/hide.ts) paints scales, pores and wet light on it. The [storm dragon](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5065&view=cinema&repeat=1&seed=5065) uses this technique. In the [dragon renderer](../src/packs/dragons/runtime.ts), `acting.ts` defines each action and `flight.ts` bakes its bone transforms into a texture.

## Creating a New Effect Pack (`src/packs/<pack>/`)

1. Copy [examples/pack.ts](../examples/pack.ts) into `src/packs/fireweed/index.ts`. It exports:
   - `fireweedCatalog()` — the preset records, starting at the first free ID after the last entry in `ids.lock.json`, with `cat` set to the category key (see below) and only parameters declared in `params`.
   - `fireweed(group, recipe)` — fills the Three.js `group` and returns a pure deterministic update `(time, windX, windZ) => void` reading `recipe.<param>` instead of `recipe.id`.
2. Write the **light** descriptor `src/packs/fireweed/pack.ts`:
   ```ts
   import {defineKind,definePack} from '../../core/registry.js'
   import {fireweedCatalog} from './index.js'

   export default definePack({key:'fireweed',label:'Fireweed',catalog:fireweedCatalog,
     kinds:[defineKind({kind:'fireweed',
       phases:[[0,'Charge'],[.18,'Build-up'],[.43,'Release'],[.77,'Dissipation']],
       params:{windDrift:{type:'number',minimum:0,maximum:2,default:1,description:'Wind scatter multiplier.'}},
       interface:{inputs:{windDrift:{type:'number',min:0,max:2,default:1,bind:['render.params.windDrift']}},
         anchors:{origin:[0,0,0]},events:[{at:0.43,type:'blast',power:0.6}],actions:['start','stop','fade']},
       controls:{measure:'field'},search:{tags:'seeds wind dusk',families:['elements']}})]})
   ```
3. Write the **runtime** descriptor `src/packs/fireweed/runtime.ts`:
   ```ts
   import {definePackRuntime,defineRuntime} from '../../core/registry.js'
   import {fireweed} from './index.js'

   export default definePackRuntime({key:'fireweed',
     kinds:[defineRuntime({kind:'fireweed',render:fireweed,camera:{rig:'particles'},look:{glow:2}})]})
   ```
4. Append the pack to `src/packs/index.ts` (`import fireweed from './fireweed/pack.js'` and the list entry) **and** its runtime to `src/packs/runtime.ts` (`import fireweed from './fireweed/runtime.js'` and the list entry). Append only: the order in `src/packs/index.ts` fixes the legacy category numbers of saved projects.
5. Register the lazy loader in [src/loaders.ts](../src/loaders.ts) and its browser bundle in [scripts/assets.mts](../scripts/assets.mts). Use [Refraction](REFRACTION.md) or [Butterflies](BUTTERFLIES.md) to trace a seeded form from its catalogue entry to the runtime.
6. Lock the new IDs. `node scripts/ids.mjs --append` adds them to `ids.lock.json` with the key `<pack>:<slug>`.
7. Run the gates below (`recordKeys` must stay `0`, `validate(toDoc(record))` must pass).

### Categories

Categories are string keys. A pack fills one category, keyed by the slug of its label (`'Fireweed'` → `fireweed`), or several with `categories:[{key, label}]`. Records write the key (`cat:'fireweed'`); `collection.ts` maps it once to the numeric legacy index that saved projects and filters carry (`categoryKeys`, `categoryKeyOf`, `legacyCategory`). Tables keyed by category (pictures in `src/ui/categoryArt.ts`) use the key, never the position.

### What a Kind Declares

**Light descriptor (`defineKind`):**

| Field | Used by | Purpose |
|---|---|---|
| `kind` | registry, documents | renderer name stored in `kind`, `mods`, and `render.kind` |
| `params` | `core/document/schema.ts` | JSON Schema properties `{name: {type, minimum?, maximum?, enum?, default?, description?}}` for `render.params` |
| `interface` | components, scenes | `{inputs, anchors, events, actions}` exposed by this kind |
| `defaults`, `normalize`, `duration`, `period` | catalog | record defaults, clean-up, edited duration, classic emitter period |
| `marks`, `phases`, `loopMarks`, `cueStarts` | timeline | phase marks and named cue onsets |
| `score` | phase score | authored phases (`author`), endings, readings |
| `contacts` | events, sound, camera | timed physical contacts `{at, type, power, span, x, y}` |
| `controls` | editor | rows (`core/controls.ts`), measure labels, rigid, steady, own panel |
| `search` | library | tags, families, series, card group, words |

**Runtime descriptor (`defineRuntime`):**

| Field | Used by | Purpose |
|---|---|---|
| `kind` | registry | matches the light descriptor's `kind` |
| `render` (or `basic` / `detailed` / `upgrade`) | engine | Three.js renderer of the kind |
| `wetLens`, `loopRestart`, `windClock` | engine | wet lens flag, loop restart mode, gust clock |
| `camera` | director, storyboard, lenses | rig profile, stages, battle or study rails, shots, cuts |
| `look` | scene, film | light, glow, heat, steady and close framing |
| `flat`, `covers`, `pick` | 2D fallback, aiming | 2D drawing, layers it already contains, aim by click |

A light pack (`definePack`) may add `search` and `categories`; a runtime pack (`definePackRuntime`) may add `layers` (shared layers added on top of every kind) and `fallback`.

### Mixing and Reusing Components

- **Layers.** A legacy preset is a main kind plus up to six `mods`: any mod kind can be layered on any other (`covers` lists layers the 2D plate already draws). Canonical `eteru-vfx/1` compositions also support nested components with `at`, `speed`, `anchor`, `transform`, and `with` input bindings.
- **Shared layers.** A runtime pack's `layers` run on every preset (`build(node, recipe)` returns a tick or `null`; `supports(state)` gates the editor controls).
- **Data, not code.** Camera rigs are named profiles in `engine/lenses.ts` (`camera:{rig:'sea'}`), control rows and measure labels live in `core/controls.ts` (`portalRows`, `studyClip`, `measures`), contact helpers in `engine/events/kit.ts`. Reuse them by name.
- **Shared code.** Renderer parts used by several packs belong in `src/shared/` (core layer). A pack imports only core and its own folder; an import of another pack counts as a layer violation.

### Stable Identity

`ids.lock.json` is append-only: an ID or a key is never changed, reused or removed, so [`?fx=4767`](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1&seed=4767), saved projects and exported lists keep working. Look records up via `src/catalog/identity.ts` (`byId`, `keyOf`, `idOf`, `byKey`, `lookup('key:<pack>:<slug>')`) or the `src/api/catalog.ts` facade, never by position (`effects[id-1]`) or duplicated key generation.

### Layer Boundaries

`node scripts/layers.mjs --list` checks every static import in `src/`:

| Layer | Folders | Must not import |
|---|---|---|
| root | `kinds.ts`, `loaders.ts`, `runtime.ts`, `packs/index.ts`, `packs/runtime.ts`, `effects/index.ts`, `effects/runtime.ts`, `blocks/index.ts`, `blocks/runtime.ts` | — |
| core | `core` (incl. `core/document`), `engine`, `shared`, `i18n` | ui, export, api, packs, mcp, blocks, actors, stage |
| blocks | `blocks` | ui, export, api, packs, catalog, mcp |
| actors | `actors` | ui, export, api, packs, catalog, mcp |
| stage | `stage` | ui, export, api, packs, catalog, mcp |
| packs | `effects` (one legacy pack), each `packs/<p>` | ui, export, api, catalog, mcp, other packs |
| catalog | `catalog` | ui, export, api, packs, mcp, three |
| export | `export` | ui, api, packs, mcp |
| ui | `ui` | packs, mcp |
| api | `api` | ui, mcp |

### Native Blocks (`src/blocks/`)

New modular VFX features belong in `defineBlock(...)` (`src/core/blocks.ts`) with light metadata in `src/blocks/catalog.ts` and WebGL builders using `fxMaterial(...)` in `src/blocks/*.ts`. See [docs/BLOCKS.md](BLOCKS.md) for all 34 built-in blocks and procedural generator hooks in `scripts/generate/`.

### Resource ownership

`instantiateBlock` keeps the public root stable as the camera moves. Automatic `setDistance` changes retain at most one previous LOD. Explicit `setLOD` releases that spare instance immediately. A block can therefore have two live instances. Store mutable buffers on the instance and keep shared textures alive until their last owner releases them. Use the block's `dispose` callback for resources outside its render tree. The wrapper disposes attached children and releases its parked instance.

`fxMaterial` copies the uniform dictionary and retains the individual value cells. Share a cell only when both passes must see the same updates. Use `bindDrawUniforms` before the first compile for dimensions that belong to a draw call. Declare the names in GLSL. The source cache tracks up to 1,536 shader pairs and gives recompiled entries fresh keys. The lifetime of a material belongs to its owner independently of this cache.

The editor and headless renderer both call `setupSceneProviders` from `src/sceneProviders.ts`. Register actor, action and stage providers there to keep preview and export in sync.

### Determinism Rules

Every renderer must support arbitrary timeline scrubbing (seeking backward and forward) and WebGL / headless disposal:

- Compute poses directly from `time` — never accumulate frame-to-frame delta state.
- Within one update, read only values that this update has already set. A step that reads another object's transform must run after the step that sets it.
- Use `recipe.seed`, `recipe.density`, `recipe.lod`, `recipe.colors`, and declared `recipe.<param>` values provided by the engine — never `recipe.id`.
- Avoid per-frame GPU allocations inside the returned update callback.

## Verification & Packaging

- Run the full test suite (all presets, `eteru-vfx/1` round-trips and schema validation, UI panels, JS catalog, GIF encoder, license compliance, stable IDs and the architecture ratchet):
  ```sh
  npm test
  ```
- Set `VFX_BROWSER_TESTS=1` to include the WebGL, Live and Canvas2D checks. Use a private workspace for each concurrent suite. For example in PowerShell, run the following from the package directory.
  ```powershell
  $env:VFX_WORKSPACE = Join-Path $env:TEMP ("eteru-tests-" + [guid]::NewGuid())
  $env:VFX_BROWSER_TESTS = '1'
  node --test --test-concurrency=2 tests/*.test.mjs
  ```
- Prove that every existing preset still produces the same geometry, transforms, materials and uniforms. `golden:check` builds all presets in four looks at LOD 0 and 2, samples five times, and seeks backwards to check determinism (about 30 s on 12 cores). A failure lists the presets. `--explain <id>` prints the differing objects and fields against the commit that recorded the goldens (or `--ref <git-ref>`):
  ```sh
  npm run golden:check
  node scripts/golden.mjs --explain 4767
  ```
  `npm run golden:update` records new presets and refuses changed ones. Overwrite changed goldens (`--update --accept`) only for an intended, described change of the look.
- Shader-only changes do not show in the goldens (they are reported as warnings). Compare rendered pixels of a fixed sample (featured cards, first and last preset of every kind, 40 fixed IDs; cinematic and toon) in headless Edge or Chrome, in the normal view or with `--view cinema`:
  ```sh
  node scripts/pixels.mjs --baseline <before-dir>
  node scripts/pixels.mjs --baseline <after-dir> --sample <before-dir>
  node scripts/pixels.mjs --compare <before-dir> <after-dir>
  ```
  Add `--exact` to the comparison for a strict RGBA check. This mode requires equal sample sets, the same browser, renderer and view, no reported page errors and identical channel values. The default retains the original RGB thresholds. Inspect `changedPixels`, `changedChannels`, `maxAlpha` and `exactMatch` in `compare.json` in either mode. A contact sheet highlights differences in any channel.
- `npm run look -- --ids <new ids> --sheets` looks at new presets over the whole take, from five sides and with other seeds. Read `build/look/report.json` and the pictures in `build/look/sheets`. See [the MCP guide](MCP.md#look-at-an-effect-from-every-side) for the findings.
- `node scripts/ratchet.mjs` checks the ratchet in `ratchet.json` (central `kind` checks, preset-ID literals, inline images, copies of GLSL helpers, record keys outside the declared schema, layer violations). These numbers may only go down; after removing cases run it with `--lower`.
- `node scripts/ids.mjs` checks the catalog against `ids.lock.json`.
- `node scripts/measure.mjs --label <name> --out <dir>` records catalog import time, test and build times, bundle sizes, GPU program counts and browser start-up and open-preset times, and compares them with `measure-baseline.json` in the same folder.
- Build the standalone HTML bundle (`dist/index.html`) and source release ZIP (`build/`):
  ```sh
  npm run build
  ```
