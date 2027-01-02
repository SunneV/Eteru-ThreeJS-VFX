import {attributes,clientScript,moduleScript,rbxmx} from '../rbxmx.js'
import {blocks} from '../blocks.js'
import {geometrySpec} from '../geometry/spec.js'
import {autoplay} from '../geometry/runtime/player.js'
import {gardenAssets} from './source.js'
import {assemble} from './mesh.js'
import {pack} from './codec.js'
import {takeSource} from './player.js'

export {supportsGrove} from './source.js'

const json=(name,value)=>({name,data:JSON.stringify(value,null,2)})
export async function grovePort(s,clip=geometrySpec(s)){
  const {start,duration,frames,loop}=clip
  if(!Number.isFinite(start)||!Number.isFinite(duration)||start<0||duration<=0||!Number.isInteger(frames)||frames<2||frames>1440)
    throw Error('Invalid plant animation range')
  const plant=await gardenAssets(s)
  try{
    const plan={id:s.id,mode:'3d',start,duration,frames,loop:!!loop}
    const {spec,stream}=pack(assemble(plant,plan),plan)
    const chunks=blocks([stream])
    const anchor={class:'Part',name:'EteruGrove',properties:{
      Anchored:{bool:true},CanCollide:{bool:false},CanQuery:{bool:false},CanTouch:{bool:false},
      CastShadow:{bool:false},Transparency:{float:1},size:{Vector3:[2,.2,2]},CFrame:{CoordinateFrame:[0,.1,0]},
      AttributesSerialize:{BinaryString:attributes({AutoPlay:true,Loop:!!spec.loop,Pause:spec.loop?0:1,Speed:1,Scale:1})}
    },children:[moduleScript('Take',takeSource(spec,chunks.length),chunks),clientScript('Player',autoplay)]}
    const notes=['Import EteruGrove.rbxmx into Workspace and press Play. Requires Roblox Mesh and Image APIs.',
      'Native skinned MeshParts, vertex pigments and embedded procedural bark and leaf textures.',
      'Wind, snow and airborne leaves use shared samples. Lighting, brush edges and loose particles can differ from the editor.']
    if(spec.reduced.length)notes.push('Client memory budget uses '+spec.reduced.map(o=>o.name+' LOD '+o.lod).join(', ')+'.')
    return {files:[
      {name:'EteruGrove.rbxmx',data:rbxmx([anchor])},
      json('effect.json',{...spec,name:s.short,seed:s.seed,studsPerMeter:3,format:'eteru-roblox-grove-v1'}),
      json('project.json',{format:'eteru-threejs-vfx-v1',author:'SunneV',settings:s}),
      {name:'README.md',data:readme(s,spec,notes)}
    ],notes,spec}
  }finally{plant.dispose()}
}

function readme(s,spec,notes){
  return `# ${s.short} · Eteru Grove

1. Drag EteruGrove.rbxmx into Workspace in Roblox Studio.
2. Position the anchor and press Play. Preparation completes before the clock starts.
3. Adjust Scale, Speed, Loop and Pause on the anchor, or set AutoPlay to false
   and use require(workspace.EteruGrove:WaitForChild("Take")) on the client.
   Call take.load(), then take.play() or take.seek(seconds). Use take.stop()
   to hide the plant, and take.destroy() to release its resources permanently.

The plant has ${spec.vertices} vertices, ${spec.triangles} triangles and
${spec.tracks} motion tracks across ${spec.layers.length} MeshParts.${spec.drift?` An extra mesh animates ${spec.drift.items} leaf, powder and wind elements.`:''}
${notes.join('\n')}

All geometry and textures are embedded. Published experiences need the
[Roblox Mesh and Image APIs](https://create.roblox.com/docs/reference/engine/classes/EditableMesh)
and sufficient editable memory on the device.
`
}
