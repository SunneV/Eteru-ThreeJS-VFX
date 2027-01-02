# Archmage Gothic Duel

Open [Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) in the browser. Under **Style**, use **Characters** to switch between **Ornate**, which opens first, and **Classic**. Both are the same round figure with a ball for a head, two loose hands and no arms or legs. [The costume renderer](../src/actors/mage/index.js) adds the coat, mantle, cloak, sleeves and what is on the head, and keeps the eyes and tears of the figure. Switching preserves the camera, clip clock, effect emitters and target sockets. Set `stage.params.classicActors` to true for a plain opening.

The sprint wall and the impacts share `advance_guard`, a plane beyond the tip of the staff. Shot 09 tracks backwards ahead of the wall so the charge is seen head-on. The planted shield still uses `front_guard`. The pull, lens and debris follow `gravity_focus` as it moves out from the left palm. The two counter-vortices sit ahead of the defender on `vortex_guard`. Check the side view at [7.6 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&view=side&t=7.6), [32.8 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&view=side&t=32.8), [34.7 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&view=side&t=34.7). The final shot uses the wider beam composition and keeps both casters in frame.

```js
import '../src/runtime.js'
import {instantiate, extractSceneEffect} from '../src/api/index.js'

const doc = await fetch('../scenes/archmage-gothic-duel.scene.json').then(r => r.json())
const duel = await instantiate(doc)
duel.update(17.78)
duel.setClassicActors(true)
duel.update(17.78)
const jet = await extractSceneEffect(doc, 'ivory_inferno_torrent')
duel.dispose()
```

## Material and motion controls

- `stage.params.materialPass = "moonstone"` shades the hall and enables the costume switch. Providing the boolean `classicActors` independently enables the switch on a compatible rig.
- `stage.params.motionRails = true` spaces long camera splines and selected travel paths by arc length. Durations, end points, cuts and the simulation clock stay authored. The pose solver uses seconds for secondary lean. A repeating flight gesture can finish a one-way traverse.
- Choose **Volume** on a supported block. `none` keeps the standard renderer. Available treatments include steam, dust, breaking water, electrical arcs, ice, glass, flying debris, absorption, vortices and the central collision. Volume density uses a seeded 3D texture. Short trajectories use instancing. Both evaluate from time for reverse seeks and free-camera inspection.
- For a detached block use the native document renderer. The Three.js module template routes native effects through the same composition path as the editor. See [reusable scene effects](SCENE_RECIPES.md) for re-binding.

## Furnace Breath

Load [the standalone JSON example](../examples/furnace-breath.effect.json) or enable **Furnace Breath** on an inferno plume. Bind `from` and `to` to sockets for a moving emitter and target. Without sockets, yaw, pitch and plume reach define the jet. The plume carries recent emitter displacement, buoyancy, a hot core, an absorbing outer layer and embers.

In a scene, set `quenchSource` to the origin of a water coil. A geometric approximation of the crest controls the contact response. A distant or missing coil cannot quench the jet. Without that binding, `quenchAt` uses normalized local time, with 1 disabling the counter. This is a procedural interaction, without a fluid simulation or a collision solver for arbitrary meshes.

## Verification

Run `node --test tests/duel-volume.test.mjs tests/scene-recipes.test.mjs`. Inspect onset, contact, release, the camera crossing and the finale from the side as well as through the authored camera. Test a paused costume change on a close-up and during a cast. The source material for the visual study is not required by the runtime.
