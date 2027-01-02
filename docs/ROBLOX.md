# Roblox export

Open [Eteru VFX](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx), pick an effect and go to **VFX → Export → Engine shaders**. The [Studio guide](STUDIO.md#roblox) describes the controls.

| Choose | Files to import | Expected behaviour |
| --- | --- | --- |
| Roblox · 3D | `Eteru3D.rbxmx` | Animated vertices, colours and triangles that you can walk around. |
| Roblox · 3D with a single Watercolor Grove plant | `EteruGrove.rbxmx` | Skinned branches, embedded bark and foliage, wind and snow. |
| Roblox · 2D | `EteruEffect.rbxmx` and the PNG sheets | The rendered angle follows the camera. Short takes can use 512 px per frame. |
| Roblox · 3D · Phoenix (Luau) | `EteruPhoenix.rbxmx` for the full #419 take | A dedicated player with optional images in `pictures/`. |

## See the model in motion

1. Extract the ZIP. Drag the model into **Workspace** and position the anchor.
2. Press **Play**. The 3D player builds the meshes on the client and starts its clock only after preparation. In edit mode the anchor is transparent.
3. Move around the model. Try [a rose](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&view=cinema&repeat=1&seed=4868), [a butterfly](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5103&view=cinema&repeat=1&seed=5103) and [an oak on a cliff](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5182&view=cinema&repeat=1&seed=5182).
4. If nothing appears, look in **Output**. Check [Mesh and Image API requirements](https://create.roblox.com/docs/reference/engine/classes/EditableMesh) before publishing. Editable memory depends on the client and is shared with other models.

Set `AutoPlay` to false before Play to drive the exported geometry from a client script. Set `Speed`, `Scale`, `Loop` and `Pause` on the anchor. Pause is the interval in seconds between loops.

```lua
local anchor = workspace:WaitForChild("Eteru3D")
local take = require(anchor:WaitForChild("Take"))
if take.load() then
    take.play()
end
```

Use `take.seek(seconds)` to hold a pose and `take.stop()` to hide the effect. The general geometry player supports `take.unload()` to reclaim editable meshes before switching effects. Use `take.destroy()` to retire a player permanently. Grove uses the name `EteruGrove`.

### Moving around a large effect

Try [Judgment](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4561&view=cinema&repeat=1&seed=4561), [Giant Meteor](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=411&view=cinema&repeat=1&seed=411) or [Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=normal&repeat=1&seed=5066). In Studio, move the camera around the anchor to inspect the depth of the impact and the gaps between moving parts. A long flight can take the action well outside a character's view.

At `Scale = 1` the geometry player uses up to three studs per source unit. For a very large scene the player scales the pivot and all three axes together. Read the resulting base scale from `take.studsPerMeter` or `effect.json`. To place a large scene on a smaller stage, reduce `Scale` before Play.

## Export a preset or your own mesh

In [MCP](MCP.md#export-targets) set `target` to `"roblox"` and `options.robloxMode` to `"3d"` or `"2d"`. Calls without this option retain the previous behaviour. For a variation, set the seed on the effect document before export. The generated animation records that variation. Change the seed in the editor and export again to make another one.

The JavaScript API accepts an existing Three.js object hierarchy. Standard meshes can run in Node without WebGL.

```js
import * as THREE from 'three'
import {writeFile} from 'node:fs/promises'
import {convertThree} from './src/api/index.js'

const gem = new THREE.Mesh(
  new THREE.OctahedronGeometry(1),
  new THREE.MeshStandardMaterial({color: 0x5bcfc3})
)
const result = await convertThree(gem, {
  name: 'Jade',
  duration: 3,
  fps: 30,
  loop: true,
  update(t) {
    gem.rotation.y = Math.PI * 2 * t / 3
    gem.position.y = 1.5 + .2 * Math.sin(gem.rotation.y)
  }
})
const model = result.files.find(f => f.name === 'Eteru3D.rbxmx')
await writeFile(model.name, model.data)
```

Omit `update` and `duration` for a static model. The callback receives absolute seconds, including backward seeks during sampling. It should leave the object at the requested pose. Keep its hierarchy and mesh indices stable for the take. The converter reads world transforms, vertex colours, readable albedo maps at the original UVs, morphs and skinned positions. Points and sprites become closed solids. Line segments get a small cross-section. For supported GLSL 1 ShaderMaterial programs, supply a WebGL 2 `renderer` with floating-point render targets and a `camera`. Raw shaders, custom passes and screen effects are outside this interface.

## Quality and cost

- `effect.json` reports the number of triangles, layers, poses and bytes. The general converter shares render layers to reduce client allocations. It keeps depth-writing surfaces separate from translucent light. Small particles use closed geometry.
- The general player preloads up to 48 MiB of animation data. This limit covers the decoded animation buffer. Meshes, tables and the imported model also consume memory. Each pose has a direct offset. Hidden sections use no vertex records in that pose. The player interpolates positions within connected groups and skips discontinuous jumps or changes of particle identity.
- Some Eteru effects compute a shape inside a shader. Dedicated samplers reconstruct volumes for supported families such as flames, smoke, moving gates and [quicksand](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=559&view=cinema&repeat=1&seed=559). The storm sampler follows the wind around the local axis. [Lightning](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=1711&view=cinema&repeat=1&seed=1711) keeps the rings that mark each strike. Closed cross-sections give narrow trails depth. Meshes and wing membranes use their original moving positions with fewer vertices.
- An export samples a finite number of poses. Long takes reduce the sample rate and the vertex budget. For a single attack in a long fight, mark its start and end with **I** and **O**, then export that range.
- The player does not run Three.js shaders. Material maps, refraction, soft smoke, transparency sorting, highlights, glow, camera choreography and post-processing can look different. A shape drawn entirely by a fragment shader can remain a surface. Inspect the result from multiple directions on the intended device.
- Butterfly wings use a shared pattern on both faces. Species with a different underside such as the [oakleaf](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5095&view=cinema&repeat=1&seed=5095) can look different from below. Large swarms and fireworks have fewer small elements than the original. Re-export older models to use the updated meshes and player.
- Render one large effect at a time on memory-constrained clients. Avoid copying a large model for every particle. The 2D mode is available separately when a single camera angle is sufficient.
