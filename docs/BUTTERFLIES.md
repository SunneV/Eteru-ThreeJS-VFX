# Butterflies

Search for `lepidoptera` or `motyle` to find all 16 one-shot flights. Open
`?fx=5105&seed=11&repeat=1` for Storm Jay. Change the seed for a different
turn, wing margin, flight path, pattern and number of receiving stones.
The collection extends the idea of [Starfall Swallowtail](REFRACTION.md).
Each species has its own outline, markings, gesture and environment.

## Scene map

| ID | Species and scene source | Habitat | From emergence to landing |
| --- | --- | --- | --- |
| 5092 | [Maple Admiral](../src/packs/butterflies/grove/admiral.js) | grove | Maple keys root in the soil. Their updraft lifts the admiral and a second spiral takes root. |
| 5093 | [Malachite Vine](../src/packs/butterflies/grove/malachite.js) | grove | Vines raise a chrysalis. The stroke bends nearby stems, then scales ignite the buds from tip to root. |
| 5094 | [Peacock in the Sun Garden](../src/packs/butterflies/grove/peacock.js) | grove | Four eyespots direct light to flowers that turn towards it. |
| 5095 | [Oakleaf Masquerade](../src/packs/butterflies/grove/oakleaf.js) | grove | Two halves of an oak leaf open in a bank that reveals the reverse. The scales light up acorns. |
| 5096 | [Silk of the Moon](../src/packs/butterflies/night/luna.js) | night | Moonlit threads unwind behind the folded moth and collect pearls. |
| 5097 | [Comet of Amber](../src/packs/butterflies/night/comet.js) | night | Two comets cross. Their ribbons sample the actual hindwing tails and return to a double spiral. |
| 5098 | [Twilight Owl](../src/packs/butterflies/night/owl.js) | night | A bronze iris opens, its moving blades casting spoke shadows beneath the eyespots. |
| 5099 | [Lantern Atlas](../src/packs/butterflies/night/atlas.js) | night | Folding shutters release the moth. The windows in its wings light other lanterns. |
| 5100 | [Morpho of the Blue Tide](../src/packs/butterflies/tide/morpho.js) | tide | Colliding waves lift a butterfly. The falling scales disturb the pool. |
| 5101 | [Rain Glasswing](../src/packs/butterflies/tide/glasswing.js) | tide | Rain collects in a lens, which opens along its front lip. Free droplets hit individual basins. |
| 5102 | [Frost Orange-Tip](../src/packs/butterflies/tide/frost.js) | tide | Warm orange tips release a frost flower from the ice and melt its petals. |
| 5103 | [Swordtail of the Reef](../src/packs/butterflies/tide/swordtail.js) | tide | Two jets leave wakes behind a striped swordtail. Shining beads come to rest on coral. |
| 5104 | [Monarch of Ash](../src/packs/butterflies/sky/monarch.js) | sky | Hot seams open in a bed of coals. The downstroke feeds the embers. |
| 5105 | [Storm Jay](../src/packs/butterflies/sky/jay.js) | sky | Two branches of current meet before launch. New arcs follow the wingtips back to charged stones. |
| 5106 | [Sunset Mosaic](../src/packs/butterflies/sky/sunset.js) | sky | Suspended glass focuses coloured light. The downstroke pushes the panes outwards before the colour returns. |
| 5107 | [Birdwing of the Eclipse](../src/packs/butterflies/sky/birdwing.js) | sky | Two spheres align and open from the centre, framing the folded wings from behind. Scales from the last stroke light the rim as the moon moves on. |

## Following the motion

Start in [list.js](../src/packs/butterflies/list.js) for the seed ranges, palette
and timeline. The catalogue registers the collection without importing a
renderer. [scenes.js](../src/packs/butterflies/scenes.js) maps the same form
names to their habitat modules. Read [stage.js](../src/packs/butterflies/stage.js)
for the order of construction and visibility during a take.

| Change | Source |
| --- | --- |
| Forewing and hindwing contours | [Outline stations](../src/packs/butterflies/insect/outlines.js) and [polar interpolation](../src/packs/butterflies/insect/margin.js) |
| Route, bank and hinge motion | [Route keys](../src/packs/butterflies/insect/routes.js), [timing and tracking](../src/packs/butterflies/insect/route.js), [stroke plans](../src/packs/butterflies/insect/beats.js) and [flight rig](../src/packs/butterflies/insect/flight.js) |
| Body, legs and antennae | [Anatomy](../src/packs/butterflies/insect/body.js) |
| Iridescence and wing patterns | [Wing surfaces](../src/packs/butterflies/insect/wings.js) and [pigment by habitat](../src/packs/butterflies/insect/pigment) |
| Dissolving edges and flight of detached scales | [Release times](../src/packs/butterflies/insect/shedding.js) and [particle motion](../src/packs/butterflies/insect/scales.js) |

A habitat places its focus at `[0, origin, 0]` at birth. The thorax reaches
`[0, height, 0]` at the main stroke. The leading and trailing lobes have
separate hinge springs, with a delayed response for the hindwings. The
body and particles sample the same baked route and hinge textures.

The four patterned wings wrap around the thorax at birth. In
[unfurl.js](../src/packs/butterflies/insect/unfurl.js), eight elastic sections
on each wing open from shoulder to tip. Each section responds to pressure,
weight, drag and the acceleration of its hinge. Adjacent sections pull on
one another. The forewings overlap the trailing pair along the folded seam.
When the tip straightens, the existing hinge motion carries the entire wing.

The solver runs at 240 Hz when the effect is built. The route texture stores
60 samples per second. Its first two rows hold position, scale and orientation.
Each wing occupies nine more rows from hinge to tip, including the accumulated
curl, extension and elastic deflection. Resampling the flap texture uses its
actual duration, including fractional frames. Seeking, slowing time or changing
the level of detail therefore preserves the stroke.

`launchAt` supplies the first downstroke in authored seconds to the rig,
light and habitat. Use `uLaunch` to time the response of nearby leaves,
paper, water and sparks. The thorax rides that stroke into a short glide.
Keep `uHit` for the later impact. Check clearance through the first bank
for both turn directions, including the rear of the eclipse and the glass.

The fifth timing value in each species row holds the wing silhouette after
the main stroke. Short double beats release early. Display flights hold the
eyespots longer. This cue drives the route, camera, scale release and light.
The latest point on the wing needs at least 230 ms to reach the habitat
before the earliest possible arrival. The bronze iris waits until the last
scales have reached its amber sockets before sweeping its blades shut.

Each scene exports a GLSL `landing(slot)` function. Every returning scale
leaves at the erosion time of its precise wing coordinate and reaches one of
these locations close to `home`. The arrival spread is 90 ms on either side.
A scale released by the main stroke instead continues on its own trajectory.
Use authored seconds for these events. The [stage clock](../src/core/choreography/stage.js)
maps a retimed preview back to that single time base.

The emitter releases textures found in material uniforms when a level leaves
the cache. Keep that ownership in one place. The habitat can return an update
function for other animation work. Its optional disposal hook handles only
resources outside the render tree.

## Checks

Run `node --test tests/butterflies.test.mjs tests/join-parts.test.mjs`.
The tests compare silhouettes, guard against folded margins, exercise the
flight plans, unfolding order, tip lag, lift and both contacts, check landing slots and verify resource
release through LOD changes. Set `VFX_BROWSER_TESTS=1` for the WebGL playback
and transparent-frame checks. For new forms, review both sides, the last
wingbeat and the landing under more than one seed.
