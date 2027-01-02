# Insects, flowers and leaves

Search for `insecta` or `owady` in the library. Each insect, flower and
leaf has one catalog ID and one edition. The gallery groups 17 insects by
appearance and behaviour. The two plants have their own page and keep
their existing IDs between the first three insects and the grasshopper.

| Library link | Length | What to watch |
| --- | ---: | --- |
| `?fx=5189&view=cinema` | 11.60 s | A honeybee walks on a cornflower, fills both hind-leg baskets and pushes off under load. |
| `?fx=5190&view=cinema` | 12.85 s | A seven-spot ladybird lands, stows its wings and walks. The cases reopen before the fan unfolds. The leaf throws dew on release. |
| `?fx=5191&view=cinema` | 12.73 s | A European hornet depresses a reed, walks along it, takes off and skims a pond. The two hind feet draw separate wakes. |
| `?fx=5192&view=cinema` | 9.60 s | A cornflower bends in the wind and releases pollen as its stem springs back. The petals peel off at the end. |
| `?fx=5193&view=cinema` | 9.20 s | A pair of drops loads a serrated leaf. The midrib flexes first and the tip follows, flinging the dew into the air. |
| `?fx=5194&view=cinema` | 12.60 s | A blue-winged grasshopper straightens its hind legs before spreading the blue fans. Seeds lift as the grass recoils. |
| `?fx=5195&view=cinema` | 11.60 s | A buff-tailed bumblebee shakes pollen off a flower twice. The loaded legs swing wide in the turn. |
| `?fx=5196&view=cinema` | 11.60 s | A red mason bee brushes pollen onto the underside of her abdomen and flies backwards off the bloom. |
| `?fx=5197&view=cinema` | 11.60 s | A violet carpenter bee drinks, hovers and skims back over the flower. |
| `?fx=5198&view=cinema` | 11.71 s | A rose chafer opens its flight wings under closed covers. Petals lift in groups while two wet ones stay on the leaf. |
| `?fx=5199&view=cinema` | 14.34 s | A stag beetle opens its jaws on oak bark, snaps them shut and climbs over the sap. |
| `?fx=5200&view=cinema` | 14.68 s | A rhinoceros beetle levers a splinter off a branch. Its horn carries the wood until it breaks free. |
| `?fx=5201&view=cinema` | 12.73 s | An Asian hornet hovers above its reflection and sweeps both yellow feet through the pond. |
| `?fx=5202&view=cinema` | 12.73 s | A German yellowjacket cleans its antennae and strikes the water twice in quick succession. |
| `?fx=5203&view=cinema` | 12.73 s | A paper wasp trails its long hind legs through a low turn, drawing two curved wakes. |
| `?fx=5204&view=cinema` | 12.35 s | An emperor dragonfly tracks a swarm, hovers and closes a basket of spiny legs on a gnat. |
| `?fx=5205&view=cinema` | 12.90 s | A beautiful demoiselle displays its indigo wings above a sedge leaf before taking off. |
| `?fx=5206&view=cinema` | 13.12 s | A male firefly lights the leaf veins, flies low and flashes again on a rising turn. |
| `?fx=5207&view=cinema` | 13.25 s | A green lacewing probes a leaf, then draws a thread up from the surface with an egg on top. |

## Timing

| Insect | Landing | Walking | Preparation | Takeoff | In flight |
| --- | ---: | --- | --- | ---: | --- |
| [Honeybee](../src/packs/insects/bee/flight.js) | 2.48 | 2.64–3.86 | Alternating pollen transfers near 4.48 and 5.46, compression at 5.98 | 6.48 | Loaded bank from 7.42 |
| [Ladybird](../src/packs/insects/ladybird/motion.js) | 1.48 | 3.13–5.38 | Cases at 5.63, fans at 6.36 | 7.90 | Bank from 9.02 |
| [Hornet](../src/packs/insects/hornet/motion.js) | 1.89 | 2.23–3.53 | Wings open at 3.53 | 3.97 | Dive from 5.49, skim from 6.69 to 7.47 |

For the other insects the review reads cue lists for
[bees and wasps](../scripts/insect-review/pollinators.js),
[beetles](../scripts/insect-review/beetles.js),
[dragonflies and lacewings](../scripts/insect-review/veils.js) and
[the grasshopper](../scripts/insect-review/catalogue.js).
An action includes its lead-in so you can see the load build up before contact.

The [grasshopper](../src/packs/insects/grasshopper/score.js) lands at
1.64 s and walks from 2.57 s to 4.96 s. The last two feet push from
6.01 s until 6.25 s. Watch the tibiae extend before the rear fans
open and the legs fold under the abdomen. The
[loose grains](../src/packs/insects/grasshopper/awns.js) sample the local
height and velocity of the grass at release. A separate random stream
keeps those paths stable when foliage detail changes.

The seed controls proportions, rhythm, orientation, markings and route.
`hitPower` scales the pollen carried by the bee, the load of the other
insects, the gust on the flower or the weight of the rain. The baskets
saturate at the carrying limit. Compare at the same seed and clock time.

The [motion helpers](../src/shared/meadow/motion.js) combine a directed
route with springs sampled at 240 Hz. Precomputed tracks keep scrubbing
and LOD changes repeatable. The leg chains solve contact against the
moving perch. The [bee's combs](../src/packs/insects/bee/forage.js)
transfer grains into each basket separately. The forefeet catch the
bloom first and the loaded hind legs leave last. On the ladybird the
body rolls onto each supporting tripod before the other feet lift.
The hornet's [two wakes](../src/packs/insects/hornet/pond.js)
sample the solved toe paths at two distinct times. The nearer foot touches
57 ms earlier and leaves 46 ms earlier. Each spray inherits its own toe's speed. Its [reflected image](../src/packs/insects/hornet/mirror.js)
uses the same pose and is clipped to the water. Wingbeats are slowed
for readability. The units are artistic and the flight does not solve
aerodynamics.

The [cornflower](../src/shared/meadow/cornflower/bloom.js) and
[leaf](../src/shared/meadow/blade/leaf.js) supply the same geometry to
the insects and to the [standalone studies](../src/packs/meadow/runtime.js).
The latter have their own timing, cameras and seed recipes. They can
play independently of the insect pack.

Three [outer petals](../src/shared/meadow/cornflower/release.js) inherit the
pose and velocity of the corolla at their individual release times. They
turn in air even after the supporting stem swings the other way. The
[dew solver](../src/shared/meadow/blade/release.js) compares local braking
with capillary hold. Light impacts can leave beads attached. In the rain,
the first drop rolls into the second one. A [crown](../src/packs/meadow/crown.js)
spreads over the bent surface. Each of its eleven crests holds a leading
bead until its own release. Lower detail levels remove the secondary
spray first and keep these same eleven paths. At 6.724 s the
[remaining water](../src/packs/meadow/lens.js) leaves the tip with its last
supported velocity, just before the blade recoils.

## Wing mechanics

Start with the anatomy of the family. Each rig samples one motion clock.
The membranes, raised veins, covers and shadows read that pose even when
the user steps backwards or changes detail level.

| Family | Articulation and placement |
| --- | --- |
| [Bees, wasps and hornets](../src/packs/insects/hymenoptera/planform.js) | The forewing and shorter hindwing align at the hook row. The [surface](../src/packs/insects/hymenoptera/foil.js) overlaps at rest in bees and folds lengthwise in wasps. [Inertia](../src/packs/insects/hymenoptera/drive.js) follows the span and load. |
| [Beetles](../src/packs/insects/beetles/hinges.js) | The two covers clear the [fan](../src/packs/insects/beetles/fan.js) before the tips deploy. The returning tip pivots away from the inner fold. The tucked membrane relaxes under the cover up to the abdominal midline. The [struts](../src/packs/insects/beetles/spars.js) flatten between the layers. The rose chafer feeds the three layers through a lateral slot while the median seam stays closed. |
| [Ladybird](../src/packs/insects/ladybird/motion.js) | The tips stay outside as the covers close. Three abdominal strokes tuck them away. Two creases and the posterior lobe unfold before takeoff. |
| [Grasshopper](../src/packs/insects/grasshopper/wings.js) | The hind legs launch the body. The leathery forewings rotate clear, the blue fans spread and their trailing edge cups during each downstroke. |
| [Dragonfly and damselfly](../src/packs/insects/veils/anatomy.js) | Ten segments, four stationary sockets and two [rocking plates](../src/packs/insects/veils/fulcrum.js) per wing. The [strokes](../src/packs/insects/veils/strokes.js) carry both the membrane and the [raised spars](../src/packs/insects/veils/spars.js). |
| [Lacewing](../src/packs/insects/veils/motion.js) | The rear pair tucks first. The roof lifts over the silk stalks before opening. The [tip](../src/packs/insects/veils/rig.js) releases the [egg](../src/packs/insects/veils/eggs.js) as the forelegs take the weight. |

The emperor keeps the wings spread at rest. It brings the two strokes
closer together to accelerate and switches to counterstroking in a hover.
A [single midge](../src/packs/insects/veils/swarm.js) moves from the
middle feet to the turning head. The male demoiselle closes both pairs
above the abdomen, opens them briefly on the sedge and glides after launch.

The proportions follow the species accounts for
[Anax imperator](https://www.delta-intkey.com/britin/odo/www/imperato.htm)
and [Calopteryx virgo](https://www.delta-intkey.com/britin/odo/www/virgo.htm).
The male emperor has rounded upper appendages and one short, toothed
lower plate. The damselfly has a lower pair. For the emperor's plate
and forehead mark see [Degabriele, figs. 36–37](https://www.um.edu.mt/library/oar/handle/123456789/1502).
See also the [wing base diagram, fig. 23](https://repository.si.edu/server/api/core/bitstreams/329aec87-72f6-441b-b56c-1ebd3080e3dc/content#page=68),
[stroke phasing](https://pubmed.ncbi.nlm.nih.gov/17930724/),
[ladybird folding](https://pmc.ncbi.nlm.nih.gov/articles/PMC5465895/),
[beetle deployment](https://arxiv.org/abs/2407.18180),
[the lateral notch in rose chafers](https://www.sciencedirect.com/science/article/pii/S1055790316300938),
[the hook row in honeybees](https://www.sciencedirect.com/science/article/pii/S002219101930191X),
[longitudinal folding in wasps](https://www.danforthlab.entomology.cornell.edu/wp-content/uploads/3danforth_michener_1988_aesa.pdf) and
[hindwing deformation in a locust](https://pubmed.ncbi.nlm.nih.gov/19091683/).
These are motion references. The timings and the spring parameters are authored for this gallery.

## Watching a motion

Run `npm run review:insects` and open either page in `build/insect-review/`.
Both pages play on entry and loop automatically. Open
`insekty.html#gatunki` to see the thumbnails. Choose `Odtwórz wszystkie`
to cycle through the four groups from the current insect at the selected
speed. A custom seed, load and paired view carry into the next cycle.
Default seeds follow each species' library ID. Choosing a particular action
or insect ends the tour. In Atelier each study links to its own film rating.
The insect navigation also opens the selected species in the frame viewer
(`anatomia.html#ID`). These links are omitted from the standalone build.
The buttons under the
canvas start a motion at normal speed. Six detail buttons per study choose
the [macro camera](../scripts/insect-review/macro.js) at quarter speed.
The camera lifts over the dew for the walking shot and leaves extra room
for the wing stroke on narrow screens. Choose `Pełny cykl` to return to
the full film. Other angles include the
side, top, underside and orbit. Drag to inspect any angle.

In the insect gallery, choose `Skrzydła` to follow the wing bases.
The first tap starts just before the motion at quarter speed. Tap the
active button again to replay it at the selected speed. Returning from
another lens preserves the current time and pause state. The [lens](../scripts/insect-review/wing-view.js)
uses the midpoint of the two thoraxes when comparing loads. The [cue and
framing](../scripts/insect-review/wing-motion.js) follow the species.
The camera crops the tips deliberately. Choose `Góra` for the whole span.

| Local review URL | Entry point |
| --- | --- |
| `insekty.html#5204/5204/1/1/nasady` | First powered beat on the rush |
| `insekty.html#5199/0/1/2/nasady` | Opening the stag beetle covers at two loads |
| `insekty.html#5189/5189/1/1/start` | Bee preparing to launch |
| `insekty.html#5190/5190/1/1/chodzenie` | Alternating tripods on the leaf |
| `insekty.html#5191/5191/1/1/detal-dwie-smugi` | Both wakes at quarter speed |
| `insekty.html#5194/5194/1/1/start` | Hind leg compression and takeoff |
| `insekty.html#5194/0/1/2/detal-nasiona` | Grass recoil and seed release under two loads |
| `insekty.html#5200/5200/1/1/detal-odprysk` | Levering a splinter off a branch |
| `insekty.html#5207/5207/1/1/detal-nitka` | Drawing out the egg stalk |
| `kwiaty.html#5192/5192/1/1/lot-pylku` | Pollen release |
| `kwiaty.html#5192/5192/1/1/detal-lot-platkow` | Detached outer petals |
| `kwiaty.html#5193/5193/1/1/detal-oderwanie` | The tip sheds the last bead |
| `kwiaty.html#5193/5193/1/1/detal-korona-wody` | Splash crown at quarter speed |
| `insekty.html#5189/5189/1/2` | Two loads just before the bee pushes off |

The first three fields are ID, unsigned 32-bit seed and load multiplier.
The optional fourth field selects a single view or two synchronized views.
The pair uses 0.4× and 1.6× with the same seed, clock and camera. The fifth
field selects a motion. Copy the address after selecting any motion to share it.

## Adding a study

Give each new score the next free library ID and keep existing variants in order.
These two shelves grow independently. IDs can have gaps within either shelf.
Append the score to [the insect list](../src/packs/insects/list.js) or
[the plant list](../src/packs/meadow/list.js), register its stage in that
pack's `runtime.js` and add a row in the [insect](../scripts/insect-review/catalogue.js)
or [plant](../scripts/insect-review/plants.js) review. Keep catalog data
independent from rendering code. See [EXTENDING.md](EXTENDING.md) for
IDs, translations and previews. Run the insect and meadow tests with
`VFX_BROWSER_TESTS=1` for seeded replay, geometry budgets, contacts and WebGL.
