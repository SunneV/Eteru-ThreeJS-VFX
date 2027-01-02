import {attributes,clientScript,moduleScript,rbxmx} from './rbxmx.js'
import {SHEET,grids} from './rules.js'
import {take,player} from './playback2d.js'

const STUDS=3,LONGEST=20,FOOT=.2
// A short handoff bridges one frame of scheduling drift. Never smear a
// fast sequence over several frames or keep a third particle alive.
const overlapOf=(part,columns)=>Math.min(LONGEST-part,.08,part*.27,part*1.35/(columns*columns))
// Keep the outgoing image visible when the next PreRender is one tick late.
const FADE=.35
const fixed=x=>+x.toFixed(3)

const names=count=>count>1?Array.from({length:count},(_,i)=>'atlas-'+(i+1)+'.png'):['atlas.png']
const readme=(spec,{seconds,studs,sheets},name)=>`# ${name} for Roblox

This is the **2D flipbook**. The image faces the camera. Choose 3D in Eteru
if the viewer should be able to walk around the effect.

1. Upload ${sheets>1?`**atlas-1.png** to **atlas-${sheets}.png**`:'**atlas.png**'} in the Asset Manager of Roblox Studio and copy ${sheets>1?'their asset ids':'its asset id'}.
2. Drag **EteruEffect.rbxmx** into the 3D view. The part lies on the ground under
   the effect.
3. Open **EteruEffect › Centre** and paste ${sheets>1?`the ids into **Texture** of
   **Sheet1** to **Sheet${sheets}**, in order,`:'the id into **Texture** of **Sheet1**,'} as \`rbxassetid://123456\`.
4. Press **Play**. The clock starts only after the client preloads the sheets.
   If a picture is missing, check **Output**, the image IDs and the experience's
   permission to use those images.

${sheets>1?`The ${sheets} sheets hold`:'The sheet holds'} ${spec.frames} pictures of ${spec.size} px. The take lasts ${seconds.toFixed(2)} seconds and
is ${studs.toFixed(1)} studs wide. This is ${(spec.frames/seconds).toFixed(1)} frames per second.

The sheets use about ${(sheets*(spec.columns*spec.size)**2/262144).toFixed(1)} MiB as raw RGBA pixels before compression and mipmaps.
Studio can stream lower-resolution textures on a tight memory budget.
For close-ups, export a short range as a 2 × 2 grid. A 4 × 4 grid balances
detail and motion. For a long take, an 8 × 8 grid fits more motion per image.
Turn off frame blending for crisp silhouettes during fast movement.
${seconds<spec.duration-1e-6?`A particle of Roblox lives for ${LONGEST} seconds at most, so the take of ${spec.duration.toFixed(2)} seconds plays faster.\n`:''}
- Set **Scale** on the part to resize the effect. **Loop** repeats it and
  **Pause** is the time between two takes in seconds.
- Delete **Player** to trigger the effect from your own LocalScript.
  Call \`local Take = require(workspace.EteruEffect.Take)\` and \`Take.load()\`
  during setup. Call \`Take.play()\` when needed. It returns nil on failure.
- Raise **LightEmission** of the emitters toward 1 for more glow over a bright
  scene. 0 shows the picture as baked.

Script by SunneV, SPDX-License-Identifier Apache-2.0.
`
// pngs: one picture of the whole take, or several in order.
export function flipbookFiles(spec,pngs,name){
  if(!grids.includes(spec.columns)||!Number.isInteger(spec.size)||spec.size<1||spec.columns*spec.size>SHEET)throw Error('Roblox reads sheets of 2 × 2, 4 × 4 or 8 × 8 frames up to '+SHEET+' px')
  if(!Number.isFinite(spec.duration)||spec.duration<=0||!pngs.length)throw Error('Missing Roblox flipbook frames or duration')
  const {width,across,up}=spec.frame??{width:8.9,across:0,up:2.6},sheets=pngs.length
  const seconds=Math.min(LONGEST*sheets,spec.duration),part=seconds/sheets,overlap=overlapOf(part,spec.columns),studs=width*STUDS
  // The first sheet of a single take has nothing to fade in from.
  const life=k=>{
    const blend=overlap>.00005,before=blend&&(spec.loop||k>0),after=blend&&(spec.loop||k<sheets-1)
    const seconds=part+(after?overlap:0),fade=overlap*FADE/seconds
    return {seconds,clear:[[0,before?1:0],...(before?[[fade,0]]:[]),...(after?[[1-fade,0]]:[]),[1,after?1:0]]}
  }
  const flat=value=>({NumberSequence:[[0,value],[1,value]]})
  const emitter=k=>{
    const {seconds,clear}=life(k)
    return {class:'ParticleEmitter',name:'Sheet'+(k+1),properties:{
      Texture:{Content:''},FlipbookLayout:{token:Math.log2(spec.columns)},FlipbookMode:{token:1},
      FlipbookStartRandom:{bool:false},FlipbookBlendFrames:{bool:spec.interpolate},
      Enabled:{bool:false},Rate:{float:0},Lifetime:{NumberRange:[seconds,seconds]},Speed:{NumberRange:[0,0]},Rotation:{NumberRange:[0,0]},RotSpeed:{NumberRange:[0,0]},
      Size:flat(studs/2),Transparency:{NumberSequence:clear},Color:{ColorSequence:[[0,[1,1,1]],[1,[1,1,1]]]},LightEmission:{float:0},LightInfluence:{float:0},
      LockedToPart:{bool:true},Orientation:{token:0}
    }}
  }
  // An emitter in a part starts its particles anywhere inside of it, one in an
  // attachment at one point.
  const centre={class:'Attachment',name:'Centre',properties:{CFrame:{CoordinateFrame:[fixed(across*STUDS),fixed(up*STUDS-FOOT/2),0]}},
    children:pngs.map((_,k)=>emitter(k))}
  const source=take({studs,across:across*STUDS,up:up*STUDS,seconds,sheets})
  const model={class:'Part',name:'EteruEffect',properties:{
    Anchored:{bool:true},CanCollide:{bool:false},CanQuery:{bool:false},CanTouch:{bool:false},CastShadow:{bool:false},Transparency:{float:1},
    size:{Vector3:[2,FOOT,2]},CFrame:{CoordinateFrame:[0,FOOT/2,0]},AttributesSerialize:{BinaryString:attributes({Loop:true,Pause:spec.loop?0:1,Scale:1})}
  },children:[centre,moduleScript('Take',source),clientScript('Player',player)]}
  return [
    {name:'EteruEffect.rbxmx',data:rbxmx([model])},
    ...names(sheets).map((name,i)=>({name,data:pngs[i]})),
    {name:'README.md',data:readme(spec,{seconds,studs,sheets},name)}
  ]
}
