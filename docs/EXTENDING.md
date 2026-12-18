# Extending Eteru-ThreeJS-VFX

**Eteru-ThreeJS-VFX** is structured so custom presets and standalone effect packs can be added without modifying built-in effect IDs (`1..4812`), existing project files or central code (engine, camera, catalog, editor).

## Adding Custom Presets (`src/catalog/custom.js`)

For quick variations built on top of existing renderers (custom colors, durations, projectile patterns, or extra layers):

1. Open [examples/preset.js](../examples/preset.js) for a complete working reference.
2. Export `customEffects(builtins)` from `src/catalog/custom.js`, deriving IDs starting at `builtins.length + 1`.
3. Provide pure English `short`, `name`, `element` (one of the 14 canonical elements), `scaleTag` (`'small' | 'medium' | 'epic'`), and valid 3-color `#rrggbb` arrays.

## Kinds and Packs

A **kind** is a renderer family (`vault`, `flame`, `volley`): records name it in `kind`, layer lists name it in `mods`. A **pack** is a shelf of the library: a category, its records and the kinds it brings. One kind may be filled by several packs (Combinations adds volley records), one pack may bring several kinds (the classic pack brings 46).

Each kind and pack declares everything about itself in one descriptor (`defineKind`, `definePack` in [src/core/registry.js](../src/core/registry.js)). Central code asks the registry (`kindOf`, `cameraOf`, `lookOf`, `searchOf`, `controlsOf`, `scoreOf`, `packOf`) and never compares kind names; the ratchet keeps `kindCentral` at 0. `kindFields` and `packFields` in the registry list every field with its signature; an unknown field fails at definition time.

[src/kinds.js](../src/kinds.js) is the composition root: it registers the families of `src/effects/index.js` (classic, collections) and the plain list of `src/packs/index.js`.

## Creating a New Effect Pack (`src/packs/<pack>/`)

1. Copy [examples/pack.js](../examples/pack.js) into `src/packs/fireweed/index.js`. It exports:
   - `fireweedCatalog()` — the preset records, IDs from the next free ID (`4813` after the built-in release), `cat` set to the category key (see below).
   - `fireweed(group, recipe)` — fills the Three.js `group` and returns a pure deterministic update `(time, windX, windZ) => void`.
2. Write the descriptor `src/packs/fireweed/pack.js`:
   ```js
   import {defineKind,definePack} from '../../core/registry.js'
   import {fireweed,fireweedCatalog} from './index.js'

   export default definePack({key:'fireweed',label:'Fireweed',catalog:fireweedCatalog,
     kinds:[defineKind({kind:'fireweed',render:fireweed,
       phases:[[0,'Charge'],[.18,'Build-up'],[.43,'Release'],[.77,'Dissipation']],
       controls:{measure:'field'},search:{tags:'seeds wind dusk',families:['elements']},
       camera:{rig:'particles'},look:{glow:2}})]})
   ```
3. Append the pack to `src/packs/index.js` (`import fireweed from './fireweed/pack.js'` and the list entry). Append only: the order fixes the legacy category numbers of saved projects.
4. Lock the new IDs: `node scripts/ids.mjs --append` adds them to `ids.lock.json` with the key `<pack>:<slug>`.
5. Run the gates below.

### Categories

Categories are string keys. A pack fills one category, keyed by the slug of its label (`'Fireweed'` → `fireweed`), or several with `categories:[{key, label}]`. Records write the key (`cat:'fireweed'`); `collection.js` maps it once to the numeric legacy index that saved projects and filters carry (`categoryKeys`, `categoryKeyOf`, `legacyCategory`). Tables keyed by category (pictures in `src/ui/categoryArt.js`) use the key, never the position.

### What a Kind Declares

| Field | Used by | Purpose |
|---|---|---|
| `render` (or `basic` / `detailed`) | engine | renderer of the kind |
| `defaults`, `normalize`, `duration` | catalog | record defaults, clean-up, edited duration |
| `marks`, `phases`, `loopMarks`, `cueStarts` | timeline | phase marks and named cue onsets |
| `score` | phase score | authored phases (`author`), endings, readings |
| `contacts` | events, sound, camera | timed physical contacts `{at, type, power, span, x, y}` |
| `camera` | director, storyboard, lenses | rig profile, stages, battle or study rails, shots, cuts |
| `look` | scene, film | light, glow, heat, steady and close framing |
| `flat`, `covers`, `pick` | 2D fallback, aiming | 2D drawing, layers it already contains, aim by click |
| `controls` | editor | rows (`core/controls.js`), measure labels, rigid, steady, own panel |
| `search` | library | tags, families, series, card group, words |

A pack may add `search` (reference, collection theme, card `group`, `fresh`, `combined`) and `layers`: shared layers the engine adds on top of every kind (debris transport, volumetric atmosphere).

### Mixing and Reusing Components

- **Layers.** A preset is a main kind plus up to six `mods`: any kind can be layered on any other. `covers` lists layers the 2D plate already draws.
- **Shared layers.** A pack's `layers` run on every preset (`build(node, recipe)` returns a tick or `null`; `supports(state)` gates the editor controls).
- **Data, not code.** Camera rigs are named profiles in `engine/lenses.js` (`camera:{rig:'sea'}`), control rows and measure labels live in `core/controls.js` (`portalRows`, `studyClip`, `measures`), contact helpers in `engine/events/kit.js`. Reuse them by name.
- **Shared code.** Renderer parts used by several packs belong in `src/shared/` (core layer). A pack imports only core and its own folder; an import of another pack counts as a layer violation.

### Stable Identity

`ids.lock.json` is append-only: an ID or a key is never changed, reused or removed, so `?fx=4767`, saved projects and exported lists keep working. Look records up with `byId` (`src/catalog/collection.js`) or `byKey` / `lookup('key:<pack>:<slug>')` (`src/catalog/identity.js`), never by position (`effects[id-1]`).

### Layer Boundaries

`node scripts/layers.mjs --list` checks every static import in `src/`:

| Layer | Folders | Must not import |
|---|---|---|
| root | `kinds.js`, `packs/index.js`, `effects/index.js` | — |
| core | `core`, `engine`, `shared`, `i18n` | ui, export, api, packs, mcp |
| packs | `effects` (one legacy pack), each `packs/<p>` | ui, export, api, catalog, mcp, other packs |
| catalog | `catalog` | ui, export, api, packs, mcp, three |
| export | `export` | ui, api, packs, mcp |
| ui | `ui` | packs, mcp |
| api | `api` | ui, mcp |

### Determinism Rules

Every renderer must support arbitrary timeline scrubbing (seeking backward and forward) and WebGL / headless disposal:

- Compute poses directly from `time` — never accumulate frame-to-frame delta state.
- Within one update, read only values that this update has already set. A step that reads another object's transform must run after the step that sets it.
- Use `recipe.seed`, `recipe.density`, `recipe.lod`, and `recipe.colors` provided by the engine.
- Avoid per-frame GPU allocations inside the returned update callback.

## Verification & Packaging

- Run the full test suite (all presets, UI panels, JS catalog, GIF encoder, license compliance, stable IDs and the architecture ratchet):
  ```sh
  npm test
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
- `node scripts/ratchet.mjs` checks the ratchet in `ratchet.json` (central `kind` checks, preset-ID literals, inline images, copies of GLSL helpers, record keys, layer violations). These numbers may only go down; after removing cases run it with `--lower`.
- `node scripts/ids.mjs` checks the catalog against `ids.lock.json`.
- `node scripts/measure.mjs --label <name> --out <dir>` records catalog import time, test and build times, bundle sizes, GPU program counts and browser start-up and open-preset times, and compares them with `measure-baseline.json` in the same folder.
- Build the standalone HTML bundle (`dist/index.html`) and source release ZIP (`build/`):
  ```sh
  npm run build
  ```
