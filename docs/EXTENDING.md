# Extending Eteru-ThreeJS-VFX

**Eteru-ThreeJS-VFX** is structured so custom presets and standalone effect packs can be added without modifying built-in effect IDs (`1..4804`) or existing project files.

## Adding Custom Presets (`src/catalog/custom.js`)

For quick variations built on top of existing renderers (custom colors, durations, projectile patterns, or extra layers):

1. Open [examples/preset.js](../examples/preset.js) for a complete working reference.
2. Export `customEffects(builtins)` from `src/catalog/custom.js`, deriving IDs starting at `builtins.length + 1`.
3. Provide pure English `short`, `name`, `element` (one of the 14 canonical elements), `scaleTag` (`'small' | 'medium' | 'epic'`), and valid 3-color `#rrggbb` arrays.

## Creating a New Effect Pack (`src/packs/`)

To add a brand-new procedural Three.js renderer with multiple variants:

1. Copy [examples/pack.js](../examples/pack.js) into `src/packs/<your-pack>/index.js`.
2. Export:
   - `<pack>Catalog()` — returns an array of preset records with contiguous `id` values starting from `4805` (or the next free ID) and category index `59+`.
   - `<pack>(group, recipe)` — populates the Three.js `group` and returns a pure deterministic update function `(time, windX, windZ) => void`.
3. Register the pack in `src/packs/index.js`:
   ```js
   import {fireweed, fireweedCatalog} from './fireweed/index.js'
   packs.push({kind: 'fireweed', label: 'Fireweed', catalog: fireweedCatalog, render: fireweed})
   ```

### Determinism Rules

Every renderer must support arbitrary timeline scrubbing (seeking backward and forward) and WebGL / headless disposal:

- Compute poses directly from `time` — never accumulate frame-to-frame delta state.
- Use `recipe.seed`, `recipe.density`, `recipe.lod`, and `recipe.colors` provided by the engine.
- Avoid per-frame GPU allocations inside the returned update callback.

## Verification & Packaging

- Run the full test suite (all presets, UI panels, JS catalog, GIF encoder, and license compliance):
  ```sh
  npm test
  ```
- Build the standalone HTML bundle (`dist/index.html`) and source release ZIP (`build/`):
  ```sh
  npm run build
  ```
