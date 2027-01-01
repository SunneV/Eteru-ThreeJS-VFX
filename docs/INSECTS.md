# Insects

Search for `insecta` or `owady`. Each species has one catalog ID and one edition.
Only implemented scenes appear in the library. The local review lists the
planned species separately.

## Honeybee · Pollen Baskets

Open `?fx=5189&seed=5189&view=cinema&repeat=1`. The [worker](../src/packs/insects/bee/stage.js)
sinks into a [cornflower](../src/packs/insects/cornflower/bloom.js), brushes pollen
onto the outside of both hind shins and takes off. The flower springs back
and the load slows her first climb and bank.

| Seconds | Visible action |
| --- | --- |
| 0–2.48 | The flower opens as the bee approaches and brakes. |
| 2.48–4.78 | The legs compress. Two sweeps of the middle legs build up the load. |
| 4.78–5.28 | The worker spreads the wings and presses down before the main stroke. |
| 5.28–8.91 | The stem rebounds. Loose grains follow the launch velocity and fall away as she banks. |
| 8.91–10.40 | The worker flies away and the petals disperse. |

The seed changes the proportions, rhythm, approach, direction, initial load,
balance and flower. `hitPower` scales the load and downwash. Above the carrying
limit the load saturates. Two IK chains per pair let the feet keep their
contacts as the thorax pitches. The same pose locates the pollen emitter.

### Timing and scope

The [flight](../src/packs/insects/bee/flight.js) combines a directed route
with a 240 Hz spring simulation for the landing, body attitude, antennae, legs,
wing tips and stem. The wingbeat is slowed for readability. The model
illustrates inertia and flexible structures. Its units are artistic and it
does not solve aerodynamics. Precomputed state makes reverse seeks, frame
stepping and LOD changes repeatable.

### Review

Run `npm run review:insects` and open `build/insect-review/insekty.html`.
The camera, seed and clock are shared in the two-load view. Use
`#5189/5189/1/2` to open it just before liftoff at quarter speed, or
`#5189/5189/1` for one view. The camera supports free rotation, side, top,
underside and orbit. The optional fourth field selects a pair of views.
The first three fields are ID, seed and load multiplier.

### Adding a species

Append its score to [list.js](../src/packs/insects/list.js), register its
stage in [runtime.js](../src/packs/insects/runtime.js) and map its key to a
row in [the review](../scripts/insect-review/catalogue.js). Keep the score
and localization light so search does not load rendering code. Use
[EXTENDING.md](EXTENDING.md) for catalog IDs, translations and previews.
Check `tests/insects.test.mjs` with `VFX_BROWSER_TESTS=1` for seeded replay,
geometry limits, contact physics and WebGL.
