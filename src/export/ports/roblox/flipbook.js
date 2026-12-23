import {attributes,clientScript,rbxmx} from './rbxmx.js'
import {SHEET,grids} from './rules.js'

// Every other effect: one flipbook on a ParticleEmitter. Roblox reads square
// sheets of 4 × 4 or 8 × 8 pictures, at most 1024 px wide.
const LONGEST=20
const player=String.raw`-- Plays the baked effect on this part. Set Loop to false and call
-- emitter:Emit(1) from your own script for a single take.
local part = script.Parent
local emitter = part:WaitForChild("Effect")
if emitter.Texture == "" then
	warn("Eteru VFX: upload atlas.png and paste its asset id into " .. emitter:GetFullName() .. ".Texture")
	return
end
repeat
	emitter:Emit(1)
	task.wait(emitter.Lifetime.Max + (part:GetAttribute("Pause") or 0))
until not part:GetAttribute("Loop") or not part:IsDescendantOf(workspace)
`
const readme=(spec,seconds,name)=>`# ${name} for Roblox

A baked view of the effect, played by one ParticleEmitter. It always faces the
camera and does not reproduce the 3D simulation.

1. Upload **atlas.png** in the Asset Manager of Roblox Studio and copy its asset id.
2. Drag **EteruEffect.rbxmx** into the 3D view.
3. Select **EteruEffect › Effect** and paste the id into **Texture**, as
   \`rbxassetid://123456\`.
4. Press **Play**.

The sheet holds ${spec.columns} × ${spec.columns} pictures of ${spec.size} px. The take lasts ${seconds.toFixed(2)} seconds.
${seconds<spec.duration-1e-6?`A particle of Roblox lives for ${LONGEST} seconds at most, so the take of ${spec.duration.toFixed(2)} seconds plays faster.\n`:''}
- **Size** of the emitter is the width of the picture in studs.
- Raise **LightEmission** toward 1 for more glow. 0 shows the picture as baked.
- The attributes **Loop** and **Pause** of the part repeat the take.

Script by SunneV, SPDX-License-Identifier Apache-2.0.
`
export function flipbookFiles(spec,png,name){
  if(!grids.includes(spec.columns)||spec.columns*spec.size>SHEET)throw Error('Roblox reads sheets of 4 × 4 or 8 × 8 frames up to '+SHEET+' px')
  const {size,middle}=spec.frame??{size:1,middle:.5}
  // The view of the editor is 24 studs high and stands on the ground.
  const seconds=Math.min(LONGEST,spec.duration),view=24,studs=+(view*size).toFixed(2)
  const flat=value=>({NumberSequence:[[0,value],[1,value]]})
  const emitter={class:'ParticleEmitter',name:'Effect',properties:{
    Texture:{Content:''},FlipbookLayout:{token:spec.columns===8?3:2},FlipbookMode:{token:1},FlipbookBlendFrames:{bool:spec.interpolate},
    Enabled:{bool:false},Rate:{float:0},Lifetime:{NumberRange:[seconds,seconds]},Speed:{NumberRange:[0,0]},Rotation:{NumberRange:[0,0]},RotSpeed:{NumberRange:[0,0]},
    Size:flat(studs),Transparency:flat(0),Color:{ColorSequence:[[0,[1,1,1]],[1,[1,1,1]]]},LightEmission:{float:0},LightInfluence:{float:0},
    LockedToPart:{bool:true},Orientation:{token:0}
  }}
  const part={class:'Part',name:'EteruEffect',properties:{
    Anchored:{bool:true},CanCollide:{bool:false},CanQuery:{bool:false},CanTouch:{bool:false},CastShadow:{bool:false},Transparency:{float:1},
    size:{Vector3:[1,1,1]},CFrame:{CoordinateFrame:[0,+(view*middle).toFixed(2),0]},AttributesSerialize:{BinaryString:attributes({Loop:true,Pause:spec.loop?0:1})}
  },children:[emitter,clientScript('Player',player)]}
  return [
    {name:'EteruEffect.rbxmx',data:rbxmx([part])},
    {name:'atlas.png',data:png},
    {name:'README.md',data:readme(spec,seconds,name)}
  ]
}
