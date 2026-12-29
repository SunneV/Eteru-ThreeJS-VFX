# Refraction

Refraction adds 25 one-shot effects to the Eteru library. Search for `gamedev-ai`
in Studio or call `vfx_search` with that query and a limit of 25. Open
`?fx=5070&seed=11&repeat=1` on a running Studio or local build to view
Undertow Gate. Change the seed to 12 to compare its aperture and spiral.

## Reference and scope

The reference is the [GameDev-AI catalogue](https://github.com/csdjk/GameDev-AI/tree/c454a9ae22d8059c6aa92316208452a3cbdd1a89/skills)
by csdjk. This pack covers the standalone entries in its VFX category at
revision `c454a9ae22d8059c6aa92316208452a3cbdd1a89`. The
[catalogue data](https://github.com/csdjk/GameDev-AI/blob/c454a9ae22d8059c6aa92316208452a3cbdd1a89/website/catalog/data.ts)
also lists Ink Slash directly. Other categories, such as post-processing,
materials and authoring tools, are outside this collection.

The reference informed the timing, material behaviour and visual motifs.
The Eteru implementations use native Three.js geometry, Form Kit, procedural
shaders and Eteru's own camera, light and collision controls. No upstream
source files, images, fonts, meshes, sound or third-party assets are bundled.

## Finding a form

The title in each row links to the renderer. The four lists hold the durations,
camera keys, contacts and seed ranges for [optics](../src/packs/refraction/optics/list.js),
[cuts](../src/packs/refraction/cuts/list.js), [elements](../src/packs/refraction/elements/list.js)
and [matter](../src/packs/refraction/matter/list.js). Look up the form name in
the adjoining `forms.js` to navigate from the catalogue to the shader or rig.
Use [Butterflies](BUTTERFLIES.md) for the separate collection of 16 flights.

## Effect map

| ID | Eteru title | Reference slug | Motion and consequence |
| --- | --- | --- | --- |
| 5067 | [Seal of the Meridian](../src/packs/refraction/optics/sunwheel/index.js) | `astral-seal` | Three geared axes align the counter-rotating inscriptions. Light passes through the meridian and cools to a star on the ground. |
| 5068 | [Moonfall Mirror](../src/packs/refraction/optics/moonGlass/index.js) | `mirror-fracture` | Glass climbs three helices around a recessed lunar vault. The moon breaks out and releases the facets. |
| 5069 | [Stormsplit](../src/packs/refraction/optics/stormsplit.js) | `rift-strike` | Lightning opens a jagged gap and jumps between its walls until they close. |
| 5070 | [Undertow Gate](../src/packs/refraction/optics/undertow/index.js) | `vfx-portal` | Sand streams pass the lip, spiral away from the viewer and spill onto the ground as the throat closes. |
| 5071 | [Last Periapsis](../src/packs/refraction/optics/periapsis/index.js) | `vfx-black-hole` | Tidal shear stretches an icy nucleus into the hot disc. Its two images bend around the dark core. |
| 5072 | [Polar Crown](../src/packs/refraction/optics/polarCrown/index.js) | `rainbow-black-hole` | Collapsing threads force light out along both poles. The belt then unfolds into an aurora. |
| 5073 | [Glasswake](../src/packs/refraction/optics/glasswake/index.js) | `vfx-dimensional-rend` | Moving facets trace reflection rays into an orrery of planets and tilted rings. |
| 5074 | [Inkfall](../src/packs/refraction/cuts/inkfall/index.js) | `ink-slash` | An ink bead draws a broken circle. Droplets follow the brush and leave marks where they land. |
| 5075 | [Fault of the Red Cross](../src/packs/refraction/cuts/redFault/index.js) | `crimson-cross` | Two converging fronts draw red glass into a suspended blade. Its plunge opens one axis of the cross and then the other. |
| 5076 | [Wound of the Caldera](../src/packs/refraction/cuts/slagSeam/index.js) | `molten-cleave` | A white cut splits a basalt wheel. Lava stretches across the opening and falls into coals. |
| 5077 | [Gilt Reversal](../src/packs/refraction/cuts/sunParry/index.js) | `perfect-parry` | The ridges bind and slide, disengage, and meet again. The counter knocks the red sword loose and it bounces off the floor. |
| 5078 | [Lance of the Spring Tide](../src/packs/refraction/cuts/springLance/index.js) | `tidal-lance` | A jet travels 10.7 m at unit scale. A delayed pressure wave breaks the first crown of spray. |
| 5079 | [Cut of the Undertow](../src/packs/refraction/cuts/backwash/index.js) | `tide-cut` | The return stroke folds the crest of a water sheet over into a spreading foam line. |
| 5080 | [Basalt Surge](../src/packs/refraction/elements/basaltSurge/index.js) | `basalt-tide` | An advancing front raises columns along a fault. Glowing cracks free dust and ash from the moving faces. |
| 5081 | [Cinder Mantle](../src/packs/refraction/elements/cinderMantle.js) | `ember-brand` | A pulse crosses both shoulders, pulls at the seams and releases charred scales from the hem. |
| 5082 | [Rime Prison](../src/packs/refraction/elements/rimePrison.js) | `frost-shatter` | Ice petals close over a hollow centre. A running fracture drops shards onto frost. |
| 5083 | [Slag Comet](../src/packs/refraction/elements/slagComet/index.js) | `meteor-fall` | A rotating iron core sheds matter into a hot wake, then transfers its momentum to a smoking crater. |
| 5084 | [Blood Thunder](../src/packs/refraction/elements/bloodThunder/index.js) | `vfx-dark-lightning` | Branches meet a rising discharge from the ground and leave ember lines through the soil. |
| 5085 | [Axis of Night](../src/packs/refraction/elements/nightAxis/index.js) | `vfx-dark-pillar-burst` | Three meridians lift from the seal, align and open into orbits. The released plates turn towards their sockets on the floor. |
| 5086 | [Jade Dragon Cyclone](../src/packs/refraction/matter/jadeCoil/index.js) | `leaf-cyclone` | A jade head leads a continuous dive. Its jaw, fins, whiskers and body respond as it pulls a column of leaves apart. |
| 5087 | [Manta of Sparks](../src/packs/refraction/matter/manta/index.js) | `mesh-particles` | Two streams form banking wings. Their tips skim the pool and pull a spiral of spray into the wake. |
| 5088 | [Prism Breach](../src/packs/refraction/matter/prismBreach/index.js) | `prism-shockwave` | Three pulses charge the source. A single shot reaches the centre at 4.90 s. Crystal grows from contact before the gold front breaks it at 6.16 s. |
| 5089 | [Storm Kite](../src/packs/refraction/matter/stormKite/index.js) | `rose-aegis` | Overlapping steel vanes catch an incoming lance and discharge a crown of lightning. |
| 5090 | [Amber Cascade](../src/packs/refraction/matter/amberCascade/index.js) | `sdf-particle-collision` | Sparks strike ice on a sphere, ring or capsule. Each follows its own reflected trajectory to the water. |
| 5091 | [Starfall Swallowtail](../src/packs/refraction/matter/starwing/index.js) | `vfx-colorful-big-explosion` | A meteor stops the clock. The dial unfolds into wing veins and returning stars light its marks in reverse order. |

## Seed, contact and playback

Each record in [the pack](../src/packs/refraction/list.js) names the choices
that its seed controls. Use the same unsigned 32-bit seed in Studio, a saved
document or MCP. Each form calls `plan(seed)` before choosing the detail level.
That plan fixes the main silhouette, direction and timing relationships.
Separate deterministic samples populate the secondary layers. A lower LOD
reduces their count or resolution while preserving the motion of the subject.

For example, pause Undertow Gate at 3.70 s. Changing the seed varies the
aperture, the spiral and the number of currents. In Amber Cascade, the seed
also chooses a collision surface. The falling sparks meet that surface and
leave it on deflected paths. The returning sparks account for the shoulder
of a capsule. Basalt face erosion and ash
origins share a time field. Fragments and crater debris meet the floor in
transparent captures even when the terrain is hidden.

The primary contact is the strongest entry in `contacts`. Echoes retain their
own time and position. The editor stores normalized times. The renderer
maps the current position back to the authored seconds, so retiming a take
also retimes its contact, light and release. `spellReach` scales the path and
light positions together. `hitPower` adjusts the energy of the strike.
Use the normal view for the full path and cinema for the moving camera.

The search API exposes the editor's seed plan as `seedDecides`. A record can
be located by its Eteru title, original title or reference slug. For example,
`vfx_search` with `{"query":"rose-aegis","limit":1}` finds Storm Kite. Its
[Combat](COMBAT.md#shields) version uses a rosette of metal plates that ring
independently around the hit.

## Depth and reflection

The [vault behind Moonfall Mirror](../src/packs/refraction/optics/moonGlass/vault.js)
and the [throat of Undertow Gate](../src/packs/refraction/optics/undertow/throat.js)
extend behind their rims. Each facet of [Glasswake](../src/packs/refraction/optics/glasswake/orrery.js)
projects a reflected ray from its own position into the same orrery.
Resolve the five silhouettes before shading the nearest planet. Retain the
halo in front of it and clip the tilted rings to the visible surface.
Orbit the camera with playback paused to inspect the occlusion and parallax.

Existing portals and rifts use [realm views](../src/shared/realm.js).
Realm zero is the void. Keep it on the world renderer in all looks so
the depth control and camera angle still affect the interior.
[Portal tests](../tests/portal-depth.test.mjs) exercise this path.

## Two-blade motion

[Gilt Reversal](../src/packs/refraction/cuts/sunParry/motion.js) samples
both crossguards at 200 Hz. Contact starts at 1.15 s, the blades slide until
1.35 s and the counter lands at 2.19 s. The attacker loses its grip at 2.225 s.
Gravity, angular momentum and friction determine the floor contacts at
800 Hz. The edge, trails and sparks use one pose table through seeks and
time changes. For strikes between pawns, see [Combat Studio](COMBAT.md).

## Checks

Run `node --test tests/refraction.test.mjs` to check the catalogue, all 25
plans across 400 seeds each, timeline scrubbing, camera and geometry budgets,
capsule collisions, blade contacts and rebound timing. Set `VFX_BROWSER_TESTS=1` for the WebGL check of
transparent edges, preview visibility and pixel repeatability after a seek.
The browser test needs a local Edge or Chrome. For a full regression run,
use `npm test`, `npm run i18n:check`, `npm run ratchet`, `npm run golden:check`
and `npm run build`.
