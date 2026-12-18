# Native VFX Blocks (`src/blocks/`)

Step 8 + Duel v2 + Meadow Aqueduct introduce **40 reusable, deterministic, modular native VFX blocks** (`blk-*`) built on `defineBlock` in [src/core/blocks.js](../src/core/blocks.js) and registered as the `blocks` pack. Every block is a pure function of `(t, ctx)` supporting arbitrary backward/forward timeline seeking, 4 LOD levels (`0..3`), `palette` retinting, `seed` determinism, live `ctx.anchors` sampling, environmental `ctx.fields`, dynamic `ctx.emitLight`, `ctx.emitPost`, and full WebGL `dispose()` cleanup.

## Architecture & Lazy Split

- **[src/blocks/catalog.js](../src/blocks/catalog.js)** — Pure JS metadata for all 40 blocks (`BLOCK_CATALOG`, `BLOCK_IDS`, `BLOCK_BY_ID`): taxonomy facets (`type`, `role`, `archetype`, `element`, `scale`, `playback`), `params` JSON Schemas, `anchors`, `events`, `actions`, and per-LOD `budgets`. Zero Three.js or shader imports.
- **[src/blocks/index.js](../src/blocks/index.js)** — Light registration entry (`registerBlockLight(BLOCK_CATALOG)`). Importing `src/blocks/index.js` registers all 40 kinds with `src/core/registry.js` (so `schema()`, `validate()`, and catalog queries work) without loading any Three.js geometry/shader builders.
- **[src/blocks/runtime.js](../src/blocks/runtime.js)** — Heavy runtime entry. Imports `./index.js` and the 9 grouped implementation modules (`combat.js`, `beams.js`, `barriers.js`, `elements.js`, `ground.js`, `atmosphere.js`, `prismatic.js`, `duel.js`, `cinematic.js`) and calls `registerBlockRuntime(allBlocks())`.
- **[src/blocks/shared.js](../src/blocks/shared.js)** — Shared deterministic helpers (`timeState`, `createTracker`, `resolvePoint`, `createDynamicRibbon`, `writeRibbonPoints`, `createShardBase`, `makeBlockMaterial`) using `ctx.material` (`fxMaterial`) and `ctx.geo` (`core/geometry/`).

### Layer & Ratchet Guarantees

- Every shader uses `ctx.material(...)` (`fxMaterial`) with named GLSL chunks from `src/core/glsl/index.js` (`sat`, `tau`, `hash21_a`, `noise2d`, `fbm3`, `styleHelpers`).
- Zero `new ShaderMaterial`, zero duplicated GLSL `hash()`/`sat()`, zero duplicated LCG constants, zero `kind === '...'` checks, and zero imports from `packs/`, `ui/`, `catalog/`, `export/`, `api/`, or `mcp/`.

## Block Context (`ctx`) Contract

Each `build(ctx, params)` receives a normalized context from `createBlockContext` (`src/core/blocks.js`) and returns `{ update(t, extra), dispose() }`:

- `ctx.lod` (`0..3`) & `ctx.lodFactor` (`[1, 0.7, 0.42, 0.2]`): scales segment counts and instanced particle counts.
- `ctx.palette`: 3 retinted sRGB hex colors `[shadow, mid, highlight]`.
- `ctx.rng` / `ctx.jumpRng(n)` / `ctx.seed`: deterministic LCG streams (`src/core/rng.js`).
- `ctx.anchors.sample(ref, tSample)` / `ctx.anchors.get(ref)`: sampled by `blk-ribbon-slash`, `blk-motion-trail`, `blk-beam-tube`, and `blk-arc-lightning` across `[tRef - trailSpan, tRef]` so ribbons hug moving weapon/rig sockets deterministically.
- `ctx.fields(pos)`: returns `{ wind, gravity, vortex }` queried by `blk-spark-burst`, `blk-ember-stream`, and `blk-fracture-debris`.
- `ctx.emitLight({ color, position, intensity, distance })`: called by `blk-impact-flash`, `blk-beam-tube`, `blk-beam-clash`, `blk-arc-lightning`, `blk-charge-orb`, `blk-crater-burst`, `blk-vortex-singularity`, and `blk-light-pulse`.
- `ctx.emitPost({ whiteout, bloomSpike, exposureBoost })`: called by `blk-beam-clash`, `blk-vortex-singularity`, and `blk-post-cue`.

## Catalog of 40 Blocks

### Combat ([src/blocks/combat.js](../src/blocks/combat.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-ribbon-slash` | `slash` / `attack` | `once` | Dynamic 3D blade ribbon sampling `from`/`to` anchors over `trailSpan` with standalone swing fallback and trailing sparks. |
| `blk-crescent-wave` | `slash` / `attack` | `once` | Angled flying energy crescent blade mesh with razor rim and instanced ember wake. |
| `blk-motion-trail` | `trail` / `movement` | `loop` | Multi-ribbon dash trail sampling `ctx.anchors.sample` or procedural slipstream curve. |
| `blk-impact-flash` | `impact` / `attack` | `once` | Anisotropic diffraction star flare, expanding Fresnel pressure shell, radial needle sparks, and `emitLight`. |

### Beams & Arcane ([src/blocks/beams.js](../src/blocks/beams.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-beam-tube` | `beam` / `attack` | `once` | Hyper-core cylinder, plasma sheath, spiraling energy helices, muzzle seal, target flare, `from`/`to` anchor support, and `emitLight`. |
| `blk-beam-clash` | `beam` / `attack` | `once` | Opposing dual beams locked at `clashRatio`, turbulent struggle sphere, shockwave disc, plasma sparks, `emitLight`, and climax `emitPost`. |
| `blk-arc-lightning` | `lightning` / `attack` | `once` | Deterministic branching jagged bolts keyed to `floor(t * flickerHz)`, corona flare, and strobe `emitLight`. |
| `blk-charge-orb` | `aura` / `support` | `once` | Condensing core sphere, inward spiraling intake filaments, stacked rune rings, and `emitLight`. |

### Barriers & Portals ([src/blocks/barriers.js](../src/blocks/barriers.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-hex-barrier` | `barrier` / `defense` | `once` | Hexagonal SDF dome or wall rippling under `stress` with fracture and shatter dissolve on `breach`. |
| `blk-runic-ring` | `seal` / `support` | `loop` | `1..6` stacked magic circles rotating at independent speeds with procedural polygrams, ticks, and glyphs. |
| `blk-water-barrier` | `barrier` / `defense` | `loop` | Translucent liquid dome with dual-octave caustics, equatorial rune band, and orbiting droplets. |
| `blk-portal-gate` | `portal` / `movement` | `loop` | Logarithmic spiral dimensional vortex disc, carved outer rune torus, and orbiting sparks. |

### Elements ([src/blocks/elements.js](../src/blocks/elements.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-spark-burst` | `impact` / `attack` | `once` | Velocity-aligned ballistic spark streaks with air drag, wind drift, and floor bounce. |
| `blk-ember-stream` | `fire` / `ambient` | `loop` | Buoyant rising helical embers driven by `ctx.fields(pos).wind`. |
| `blk-fire-stream` | `fire` / `attack` | `once` | Crossed volumetric combustion ribbon sheets with scrolling FBM turbulence. |
| `blk-volume-plume` | `smoke` / `ambient` | `once` | Expanding smoke/dust billboards with dark soot interior and warm rim glow. |
| `blk-water-splash` | `splash` / `feedback` | `once` | Sculpted multi-lobe fluid crown, surface foam ripple, and ballistic spray droplets. |
| `blk-ice-ribbons` | `ice` / `attack` | `once` | Helical faceted glacier ribbons and thrusting crystalline prism spears. |

### Ground & Debris ([src/blocks/ground.js](../src/blocks/ground.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-ground-wave` | `shockwave` / `attack` | `once` | Radial creeping floor wave crest hugging `y = 0.04` with organic perimeter lobes. |
| `blk-ground-crack` | `ground-mark` / `feedback` | `once` | Seeded branching floor fissures etching outward with molten inner glow and scorch halo. |
| `blk-crater-burst` | `explosion` / `attack` | `once` | Floor crater rim decal, erupting plasma column, tumbling rock slabs, and `emitLight`. |
| `blk-fracture-debris` | `debris` / `ambient` | `once` | Instanced 3D faceted shards driven analytically by `ctx.fields(pos)` gravity and vortex orbits. |

### Atmosphere & Cues ([src/blocks/atmosphere.js](../src/blocks/atmosphere.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-vortex-singularity` | `rift` / `attack` | `once` | Dark event-horizon core, relativistic lensing accretion halo, inward wisps, `emitLight`, and `emitPost`. |
| `blk-shockwave-ring` | `shockwave` / `attack` | `once` | Expanding supersonic torus and Mach refraction disc. |
| `blk-aura-halo` | `aura` / `support` | `loop` | Vertical cylindrical ki/flame aura sheath with rising energy wisps. |
| `blk-dust-shaft` | `environment` / `ambient` | `loop` | Volumetric slanted god-ray light cone with floating dust motes. |
| `blk-light-pulse` | `feedback` / `feedback` | `once` | Enveloped dynamic point-light pulse (`emitLight`) with optional core flare sprite. |
| `blk-post-cue` | `feedback` / `feedback` | `once` | Post-processing envelope (`whiteout`, `bloomSpike`, `exposureBoost`) via `emitPost`. |

### Prismatic & Field-Reactive ([src/blocks/prismatic.js](../src/blocks/prismatic.js) · TsubuNova MIT RE)

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-aurora-weave` | `aura` / `ambient` | `loop` | Harmonic iridescent ribbon weave with Fresnel cosine-spectrum shading and sine ripples. |
| `blk-orbital-helix` | `rift` / `support` | `loop` | Twin counter-rotating luminous helices with orbital stardust glints. |
| `blk-astral-bloom` | `seal` / `support` | `loop` | Multi-tier parametric lotus petal surface with luminous vein filigree and astral star core. |
| `blk-crystal-vein` | `crystal` / `attack` | `once` | Erupting faceted crystal spires with mineral veins and Fresnel specular edge highlight. |
| `blk-solar-lensing` | `rift` / `attack` | `loop` | Gravitational black-hole Einstein-ring lensing with Doppler accretion disc, `emitLight`, and `emitPost`. |
| `blk-rune-shell` | `seal` / `defense` | `loop` | Parametric wrapped 3D shell (`dome`, `cone`, `torus`, `lotus`) with animated procedural glyphs. |

### Anime Duel Signature Blocks ([src/blocks/duel.js](../src/blocks/duel.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-homing-ribbons` | `projectile` / `attack` | `once` | Multi-strand 3D curved golden seeker ribbons with glowing tips, spark showers, and moving `emitLight`. |
| `blk-inferno-plume` | `fire` / `attack` | `once` | Volumetric fire torrent with twisted combustion shells, furnace core, dark soot smoke puffs, and `emitLight`. |
| `blk-water-serpent` | `water-flow` / `defense` | `once` | Towering coiled liquid tidal serpent spiral with animated caustics, seafoam crests, and spray droplets. |
| `blk-twin-vortex` | `wind` / `attack` | `once` | Dual counter-rotating sapphire & emerald cyclone funnels with debris wisps and dual `emitLight`. |

### Cinematic Climax & Finale Blocks ([src/blocks/cinematic.js](../src/blocks/cinematic.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-cloud-parting-blast` | `explosion` / `attack` | `once` | Nuclear thermal sun-dome, crackling violet-blue plasma lightning arcs, Wilson condensation ring, and analytical cloud-sea parting into open sky with `emitLight` & `emitPost`. |
| `blk-butterfly-flower` | `growth` / `ambient` | `once` | Swaying 5-petal violet wildflower with translucent veined white mana butterfly gliding along a Bezier approach to alight and fold wings beside the blossom. |

## Verification

- `node --test tests/blocks.test.mjs` verifies light-only registration in `src/blocks/index.js`, runtime registration, deterministic random-access seeking across all 40 blocks, LOD switching, `dispose()` cleanup, anchor sampling, light/post emission, and field queries.
- `node scripts/layers.mjs` and `node scripts/ratchet.mjs` enforce 0 layer violations and 0 ratchet regressions.
