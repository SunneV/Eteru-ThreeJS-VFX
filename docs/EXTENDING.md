# Extending Eteru-ThreeJS-VFX

**Eteru-ThreeJS-VFX** is structured so custom presets and standalone effect packs can be added without modifying built-in effect IDs (`1..4812`) or existing project files.

## Adding Custom Presets (`src/catalog/custom.js`)

For quick variations built on top of existing renderers (custom colors, durations, projectile patterns, or extra layers):

1. Open [examples/preset.js](../examples/preset.js) for a complete working reference.
2. Export `customEffects(builtins)` from `src/catalog/custom.js`, deriving IDs starting at `builtins.length + 1`.
3. Provide pure English `short`, `name`, `element` (one of the 14 canonical elements), `scaleTag` (`'small' | 'medium' | 'epic'`), and valid 3-color `#rrggbb` arrays.

## Creating a New Effect Pack (`src/packs/`)

To add a brand-new procedural Three.js renderer with multiple variants:

1. Copy [examples/pack.js](../examples/pack.js) into `src/packs/<your-pack>/index.js`.
2. Export:
   - `<pack>Catalog()` — returns an array of preset records with contiguous `id` values starting from `4813` (or the next free ID) and category index `60+`.
   - `<pack>(group, recipe)` — populates the Three.js `group` and returns a pure deterministic update function `(time, windX, windZ) => void`.
3. Register the pack in `src/packs/index.js`:
   ```js
   import {fireweed, fireweedCatalog} from './fireweed/index.js'
   packs.push({kind: 'fireweed', label: 'Fireweed', catalog: fireweedCatalog, render: fireweed})
   ```

### Determinism Rules

Every renderer must support arbitrary timeline scrubbing (seeking backward and forward) and WebGL / headless disposal:

- Compute poses directly from `time` — never accumulate frame-to-frame delta state.
- Within one update, read only values that this update has already set. A step that reads another object's transform must run after the step that sets it.
- Use `recipe.seed`, `recipe.density`, `recipe.lod`, and `recipe.colors` provided by the engine.
- Avoid per-frame GPU allocations inside the returned update callback.

## Verification & Packaging

- Run the full test suite (all presets, UI panels, JS catalog, GIF encoder, license compliance and the architecture ratchet):
  ```sh
  npm test
  ```
- Prove that every existing preset still produces the same geometry, transforms, materials and uniforms. `golden:check` builds all presets in four looks at LOD 0 and 2, samples five times, and seeks backwards to check determinism (about 30 s on 12 cores). A failure lists the presets. `--explain <id>` prints the differing objects and fields against the commit that recorded the goldens (or `--ref <git-ref>`):
  ```sh
  npm run golden:check
  node scripts/golden.mjs --explain 4767
  ```
  `npm run golden:update` records new presets and refuses changed ones. Overwrite changed goldens (`--update --accept`) only for an intended, described change of the look.
- Shader-only changes do not show in the goldens (they are reported as warnings). Compare rendered pixels of a fixed sample (featured cards, first and last preset of every kind, 40 fixed IDs; cinematic and toon) in headless Edge or Chrome:
  ```sh
  node scripts/pixels.mjs --baseline <before-dir>
  node scripts/pixels.mjs --baseline <after-dir> --sample <before-dir>
  node scripts/pixels.mjs --compare <before-dir> <after-dir>
  ```
- `node scripts/ratchet.mjs` checks the ratchet in `ratchet.json` (central `kind` checks, preset-ID literals, inline images, copies of GLSL helpers, record keys). These numbers may only go down; after removing cases run it with `--lower`.
- `node scripts/measure.mjs --label <name> --out <dir>` records catalog import time, test and build times, bundle sizes, GPU program counts and browser start-up and open-preset times, and compares them with `measure-baseline.json` in the same folder.
- Build the standalone HTML bundle (`dist/index.html`) and source release ZIP (`build/`):
  ```sh
  npm run build
  ```
