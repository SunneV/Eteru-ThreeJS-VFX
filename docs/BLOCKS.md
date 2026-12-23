# Native VFX Blocks (`src/blocks/`)

The `blocks` pack contains **59 native VFX blocks** (`blk-*`). Each uses `defineBlock` in [src/core/blocks.js](../src/core/blocks.js) and supports random-access playback, four LOD levels, and WebGL resource disposal. The block context supplies palettes, seeded randomness, anchor sampling, fields, lights and post-processing cues.

| Block | Controls |
| --- | --- |
| `blk-angelic-strike` | Combat dummy, wing motion, forward tilt, span, four power levels, reactive mist, halos and impact |
| `blk-volume-plume` | Ray-marched local volume with depth falloff and LOD sampling |

## Architecture & Lazy Split

- **[src/blocks/catalog.js](../src/blocks/catalog.js)** — Metadata for the catalog, IDs, taxonomy, parameter schemas, anchors, events, actions and per-LOD budgets.
- **[src/blocks/index.js](../src/blocks/index.js)** — Registers the metadata with `src/core/registry.js` for `schema()`, `validate()` and catalog queries.
- **[src/blocks/runtime.js](../src/blocks/runtime.js)** — Imports the implementation modules and calls `registerBlockRuntime(allBlocks())`.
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

## Synchronizing bolts, glass panels and reflected beams

1. Place a `blk-hex-barrier` actor with `shape: "wall"` or `"single"` at the intended centre of contact. The wall contains 13 separate sheets. Its height is twice the radius. Leave the actor rotation at zero and the scale at one. Use the block's `yaw` and `pitch` in degrees. Zero faces +Z, yaw 90 faces +X and a positive pitch tilts the normal up.
2. Set `from` on `blk-zoltraak-barrage` to a moving socket such as `caster.staff_orb` and `to` to the barrier's `shield.origin`. Each bolt samples the socket at release and the destination at contact. Its tail stops at the plane. `shieldSplash` controls the reflected sparks. `groundFurrow` adds a scar and flying turf over the world ground at Y = 0.
3. Use the same `count`, `spread` in metres, `yaw` and `pitch` on both blocks. Set `impactAt` and `lastImpactAt` in each actor's local timeline. For example, a 2.5 s barrage starting at 4.15 s with phases 0.68 and 0.92 hits at 5.85 s and 6.45 s. A 1.5 s shield starting at 5.55 s uses phases 0.2 and 0.6. For one impact use `count: 1`. Set `breachAt` after the final hit to scatter the glass.
4. For a sustained `blk-beam-tube`, use the same destination and match `normalYaw` and `normalPitch` to the panel. Set `reflectLength` in metres. The reflected front starts when the incoming beam reaches the plane at phase 0.24. `sootSheath` adds cinders and compression rings. `dashed` controls moving breaks along the beam.

## Catalog

### Combat ([src/blocks/combat.js](../src/blocks/combat.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-ribbon-slash` | `slash` / `attack` | `once` | Dynamic 3D blade ribbon sampling `from`/`to` anchors over `trailSpan` with standalone swing fallback and trailing sparks. |
| `blk-crescent-wave` | `slash` / `attack` | `once` | Angled flying energy crescent blade mesh with razor rim and instanced ember wake. |
| `blk-motion-trail` | `trail` / `movement` | `loop` | Multi-ribbon dash trail sampling `ctx.anchors.sample` or procedural slipstream curve. |
| `blk-impact-flash` | `impact` / `attack` | `once` | Anisotropic diffraction star flare, expanding Fresnel pressure shell, radial needle sparks, and `emitLight`. |
| [`blk-zoltraak-barrage`](../src/blocks/barrage.js) | `volley` / `attack` | `once` | 1–16 projectiles with individual release poses, synchronized impacts, directional sparks and optional ground disturbance. |

### Beams & Arcane ([src/blocks/beams.js](../src/blocks/beams.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-beam-tube` | `beam` / `attack` | `once` | Hyper-core cylinder, plasma sheath, spiraling energy helices, muzzle seal, target flare, `from`/`to` anchor support, and `emitLight`. |
| `blk-beam-clash` | `beam` / `attack` | `once` | Opposing dual beams locked at `clashRatio`, turbulent struggle sphere, shockwave disc, plasma sparks, `emitLight`, and climax `emitPost`. |
| `blk-arc-lightning` | `lightning` / `attack` | `once` | Deterministic branching jagged bolts keyed to `floor(t * flickerHz)`, corona flare, and strobe `emitLight`. |
| `blk-charge-orb` | `aura` / `support` | `once` | Condensing core, filaments and rings. `lightIntensity` adjusts illumination of nearby actors independently of the visible glow. |

### Barriers & Portals ([src/blocks/barriers.js](../src/blocks/barriers.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-hex-barrier` | `barrier` / `defense` | `once` | Dome, prism, planar glass array or single hexagon. The planar sheets recoil and flash individually and shatter on `breach`. |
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
| `blk-inferno-plume` | `fire` / `attack` | `once` | Fire cone with a furnace core and smoke at the destination. Optional `from` and `to` anchors follow the emitter and target at every frame. |
| `blk-water-serpent` | `water-flow` / `defense` | `once` | Towering coiled liquid tidal serpent spiral with animated caustics, seafoam crests, and spray droplets. |
| `blk-twin-vortex` | `wind` / `attack` | `once` | Dual counter-rotating sapphire & emerald cyclone funnels with debris wisps and dual `emitLight`. |

### Cinematic Climax & Finale Blocks ([src/blocks/cinematic.js](../src/blocks/cinematic.js))

| ID | Type / Role | Playback | Key Features |
|---|---|---|---|
| `blk-cloud-parting-blast` | `explosion` / `attack` | `once` | Nuclear thermal sun-dome, crackling violet-blue plasma lightning arcs, Wilson condensation ring, and analytical cloud-sea parting into open sky with `emitLight` & `emitPost`. |
| `blk-butterfly-flower` | `growth` / `ambient` | `once` | A translucent butterfly follows a Bézier curve to the moving stamen. After contact its body follows the flower as the wings fold. |

### Spells of the Archmages ([src/blocks/spells/](../src/blocks/spells/), [src/blocks/impact/](../src/blocks/impact/))

Both duels are built from these blocks. A spell follows one course: it gathers around something visible, lets go, lands with weight and leaves a mark that cools. [src/packs/archmage](../src/packs/archmage/spells.js) puts them together as 20 library effects, IDs 4931–4950.

| ID | What it draws |
|---|---|
| `blk-impact-burst` | One hit in seven matters: fire, frost, volt, light, wind, stone and matter. An uneven flash, a shockwave along the surface, thrown matter, bouncing sparks and dust. |
| `blk-impact-mark` | Cracks and soot, or rime, that cool from their thin ends. |
| `blk-force-beam` | Twisted strands in a torn sheath with rings of pressed air. |
| `blk-spell-circle` | Circles written by a pen of light, stacked into a barrel or a tower. |
| `blk-sun-orb` | A sun wound from threads of fire. It boils and drains into the next spell. |
| `blk-ward-glass` | Panes that reflect the place, ripple, crack and burst. |
| `blk-comet-volley` | Shots that swing out, turn late and each end in a hit of their own. |
| `blk-wind-crescent` | A blade of pressed air with a slipstream that pulls the mist. |
| `blk-flight-wake` | The way of a flying body as torn silk. |
| `blk-force-clash` | Two beams that fight over their meeting point. |
| `blk-twin-gale` | Two counter-rotating funnels that carry splinters. |
| `blk-nova-burst` | A sun that draws in, bursts and rolls over the ground. |
| `blk-event-horizon` | A hole with a burning disc and bent light. |

## Verification

- `node --test tests/blocks.test.mjs` checks registration, deterministic seeking, LOD, disposal, anchors, lights, field queries, projectile timing during slow motion, panel reactions and reflection geometry.
- `node scripts/layers.mjs` and `node scripts/ratchet.mjs` enforce 0 layer violations and 0 ratchet regressions.
