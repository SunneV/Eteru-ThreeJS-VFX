import {clipSurfaces} from './coverage.js'
import {blocks} from '../blocks.js'
import {attributes,clientScript,moduleScript,rbxmx} from '../rbxmx.js'
import {autoplay,takeSource} from './runtime/player.js'

function readme(s,spec){
  return `# ${s.short||'Three.js model'} · Roblox 3D

1. Drag Eteru3D.rbxmx into Workspace in Roblox Studio.
2. Position or rotate its anchor.
3. Press Play. The client decodes the embedded animation before playback.
   This file needs no asset upload or remote script.

For a published experience, review [Roblox Mesh & Image API requirements](https://create.roblox.com/docs/reference/engine/classes/EditableMesh).
If the APIs are unavailable or the client runs out of editable memory,
the player reports a warning.

The model has ${spec.vertices} vertices and ${spec.triangles} triangles in ${spec.layers.length} layers.
Each layer is a MeshPart with its own moving vertices and vertex colors.
Transforms and shader deformations are sampled into the animation. Triangle
reduction, lighting, particles, cutouts and transparent sorting can differ.
The original Three.js scene and its camera are not needed to play the model.

Set AutoPlay to false to control it from a client script.

\`\`\`lua
local take = require(workspace.Eteru3D:WaitForChild("Take"))
if take.load() then
    take.play()
end
\`\`\`

Use take.seek(seconds), take.stop() or take.destroy(). Attributes on the
anchor control Loop, Pause in seconds, Speed and Scale.
At Scale 1 this model uses ${spec.studsPerMeter.toFixed(5)} studs per source unit.
The player limits all axes and the pivot together for very large models.
`
}

function validate(input){
  if(!input||!Array.isArray(input.layers)||!input.layers.length||
    !Number.isInteger(input.frames)||input.frames<1||input.frames>1440||
    !Number.isFinite(input.duration)||input.duration<=0||
    !Number.isFinite(input.box?.span)||input.box.span<=0||
    !Array.isArray(input.box.center)||input.box.center.length!==3||!input.box.center.every(Number.isFinite))
    throw Error('Invalid 3D geometry metadata')
  for(const a of input.layers){
    if(!Number.isInteger(a.vertices)||a.vertices<3||a.vertices>59997||
      !Number.isInteger(a.triangles)||a.triangles<1||a.triangles>19999||
      typeof a.name!=='string'||typeof a.glow!=='boolean'||typeof a.solid!=='boolean'||a.groups!==undefined)
      throw Error('Invalid 3D geometry layer')
  }
}

export function geometryFiles(s,bake,doc=null){
  const {frames,spec:input}=bake??{}
  if(!input?.box||!Array.isArray(frames)||frames.length!==input.frames||
    frames.some(f=>!(f instanceof Uint8Array)||f.length<10)||
    frames.reduce((n,f)=>n+f.length,0)!==input.bytes)throw Error('Missing geometry animation data')
  validate(input)
  if(frames.some((f,i)=>f.length!==input.frameSize+(i===0?input.indexBytes:0)))throw Error('Incorrect 3D frame length')
  const {blocks:payload,spec}=clipSurfaces(bake)
  // Match the visible pivot to the size Roblox will actually accept.
  spec.studsPerMeter=Math.min(3,2048/spec.box.span)
  spec.motion='island-v1'
  const chunks=blocks(payload)
  const model={class:'Part',name:'Eteru3D',properties:{
    Anchored:{bool:true},CanCollide:{bool:false},CanQuery:{bool:false},CanTouch:{bool:false},
    CastShadow:{bool:false},Transparency:{float:1},size:{Vector3:[2,.2,2]},CFrame:{CoordinateFrame:[0,.1,0]},
    AttributesSerialize:{BinaryString:attributes({AutoPlay:true,Loop:spec.loop,Pause:spec.loop?0:1,Speed:1,Scale:1})}
  },children:[moduleScript('Take',takeSource(spec,chunks.length),chunks),clientScript('Player',autoplay)]}
  const name=doc?.name||s.short
  const json=(name,value)=>({name,data:JSON.stringify(value,null,2)})
  return [
    {name:'Eteru3D.rbxmx',data:rbxmx([model])},
    json('effect.json',{...spec,name,seed:s.seed,format:'eteru-roblox-geometry-v1'}),
    json('project.json',{format:'eteru-threejs-vfx-v1',author:'SunneV',settings:s}),
    ...(doc&&!s.id?[json('document.vfx.json',doc)]:[]),
    {name:'README.md',data:readme({...s,short:name},spec)}
  ]
}
