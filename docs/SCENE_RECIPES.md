# Reusable scene effects

Preview [the opening beam](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&solo=opening_golden_beam) or [the water serpent dome](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&solo=water_serpent_dome) in the scene. Use the API facade to detach a component when authoring another scene.

```js
import {extractSceneEffect, get, instantiate} from './src/api/index.js'

const scene = await fetch('scenes/archmage-gothic-duel.scene.json').then(r => r.json())
const draft = await extractSceneEffect(scene, 'opening_golden_beam')
const preview = await instantiate(draft)
preview.update(0.52, [0, 0])
preview.dispose()

const ctx = {library: {get: key => key === 'scene:archmage-gothic-duel' ? scene : null}}
const water = await get('scene-fx:archmage-gothic-duel/water_serpent_dome', ctx)
```

The result is a detached, editable effect or composition in the current document format. It includes resolved inputs and palette. Published components retain their origin for the renderer. The actor window, speed, world transform, external sockets, stage, fields and camera belong to the scene. The draft uses the component's own duration and procedural path. Bind its from/to parameters to new sockets when embedding it. Keep Solo for inspecting the original performance. This operation does not allocate a published ID or update the library.

## Moving gravity

An attractor may set `anchor` to a rig socket such as `ivory_mage.hand_L`. The dungeon stage can select that attractor with `stage.params.gravityField`. Its normalized display window controls both the field and the debris capture and release. The scene converts the window into simulation seconds and samples the same socket for the field and the orbit. After release it samples the hand at the release time, including on an out-of-order seek. Stages without this binding retain their existing timing and static center.

Run `node --test tests/scene-recipes.test.mjs` to exercise extraction, rebinding, replay and release.
