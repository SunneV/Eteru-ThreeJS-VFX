# Insects, flowers and leaves

Search for `insecta` or `owady` in the library. Each insect, flower and
leaf has one catalog ID and one edition. The local review lists the
planned species separately from the animated studies.

| Library link | Length | What to watch |
| --- | ---: | --- |
| `?fx=5189&view=cinema` | 11.60 s | A honeybee walks on a cornflower, fills both hind-leg baskets and pushes off under load. |
| `?fx=5190&view=cinema` | 12.85 s | A seven-spot ladybird lands, stows its wings and walks. The cases reopen before the fan unfolds. The leaf throws dew on release. |
| `?fx=5191&view=cinema` | 12.73 s | A European hornet depresses a reed, walks along it, takes off and skims a pond. The two hind feet draw separate wakes. |
| `?fx=5192&view=cinema` | 9.60 s | A cornflower bends in the wind and releases pollen as its stem springs back. The petals peel off at the end. |
| `?fx=5193&view=cinema` | 9.20 s | A pair of drops loads a serrated leaf. The midrib flexes first and the tip follows, flinging the dew into the air. |

## Timing

| Insect | Landing | Walking | Preparation | Takeoff | In flight |
| --- | ---: | --- | --- | ---: | --- |
| [Honeybee](../src/packs/insects/bee/flight.js) | 2.48 | 2.64–3.86 | Pollen sweeps at 4.53 and 5.51, compression at 5.98 | 6.48 | Loaded bank from 7.42 |
| [Ladybird](../src/packs/insects/ladybird/motion.js) | 1.48 | 3.13–5.38 | Cases at 5.63, fans at 6.36 | 7.90 | Bank from 9.02 |
| [Hornet](../src/packs/insects/hornet/motion.js) | 1.89 | 2.23–3.53 | Wings open at 3.53 | 3.97 | Dive from 5.49, skim from 6.69 to 7.47 |

The seed controls proportions, rhythm, orientation, markings and route.
`hitPower` scales the pollen carried by the bee, the load of the other
insects, the gust on the flower or the weight of the rain. The baskets
saturate at the carrying limit. Compare at the same seed and clock time.

The [motion helpers](../src/shared/meadow/motion.js) combine a directed
route with springs sampled at 240 Hz. Precomputed tracks keep scrubbing
and LOD changes repeatable. The leg chains solve contact against the
moving perch. The hornet's [two wakes](../src/packs/insects/hornet/pond.js)
sample the solved toe paths. Its [reflected image](../src/packs/insects/hornet/mirror.js)
uses the same pose and is clipped to the water. Wingbeats are slowed
for readability. The units are artistic and the flight does not solve
aerodynamics.

The [cornflower](../src/shared/meadow/cornflower/bloom.js) and
[leaf](../src/shared/meadow/blade/leaf.js) supply the same geometry to
the insects and to the [standalone studies](../src/packs/meadow/runtime.js).
The latter have their own timing, cameras and seed recipes. They can
play independently of the insect pack.

## Watching a motion

Run `npm run review:insects` and open either page in `build/insect-review/`.
Both pages play on entry and loop automatically. The buttons under the
canvas start a motion at normal speed. Detail buttons start at quarter speed.
Use `Pełny cykl` to play from the beginning. Camera choices include film,
side, top, underside and orbit. Drag to inspect any angle.

| Local review URL | Entry point |
| --- | --- |
| `insekty.html#5189/5189/1/1/start` | Bee preparing to launch |
| `insekty.html#5190/5190/1/1/chodzenie` | Alternating tripods on the leaf |
| `insekty.html#5191/5191/1/1/detal-dwie-smugi` | Both wakes at quarter speed |
| `kwiaty.html#5192/5192/1/1/lot-pylku` | Pollen release |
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
