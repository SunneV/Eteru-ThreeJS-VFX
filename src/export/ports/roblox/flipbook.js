import {attributes,clientScript,moduleScript,rbxmx} from './rbxmx.js'
import {SHEET,grids} from './rules.js'

// Every other effect: a flipbook on ParticleEmitters. Roblox reads square
// sheets of 4 × 4 or 8 × 8 pictures, at most 1024 px wide. A take of several
// sheets plays them one after another.
const STUDS=3,LONGEST=20,FOOT=.2
// Two particles overlap where one hands over to the next, else a frame without
// a picture would show as a blink.
const overlapOf=part=>Math.min(.1,part*.2),FADE=.7
const fixed=x=>+x.toFixed(3)

const take=({studs,across,up,seconds,sheets})=>String.raw`-- Plays the baked effect. The script Player calls this, and so can any client
-- script of yours, for one take at the moment you need it:
--     local Take = require(workspace.EteruEffect.Take)
--     Take.play()
local ContentProvider = game:GetService("ContentProvider")
local RunService = game:GetService("RunService")

local part = script.Parent
local centre = part:WaitForChild("Centre")
-- Studs: the width of the picture, and where its middle lies seen from the foot
-- of the part.
local WIDTH, ACROSS, UP = ${fixed(studs)}, ${fixed(across)}, ${fixed(up)}
local SECONDS, SHEETS = ${fixed(seconds)}, ${sheets}

local emitters = {}
for i = 1, SHEETS do
	emitters[i] = centre:WaitForChild("Sheet" .. i)
end

-- The picture always faces the camera, so its middle moves with the view.
local function place()
	local camera = workspace.CurrentCamera
	if camera then
		local scale = part:GetAttribute("Scale") or 1
		local foot = (part.CFrame * CFrame.new(0, -part.Size.Y / 2, 0)).Position
		centre.WorldPosition = foot + (camera.CFrame.RightVector * ACROSS + Vector3.yAxis * UP) * scale
	end
end
local function hold(moment)
	repeat
		place()
		RunService.PreRender:Wait()
	until os.clock() >= moment
end

local Take = {}

-- True when every sheet has its picture.
function Take.ready()
	for _, emitter in emitters do
		if emitter.Texture == "" then
			return false
		end
	end
	return true
end

-- Loads the sheets, so that the first take shows from its first picture on.
function Take.load()
	ContentProvider:PreloadAsync(emitters)
end

-- Plays one take and returns when it is over. from: when it should have begun,
-- a value of os.clock. The result is the moment at which the next one follows.
function Take.play(from: number?): number
	local now = os.clock()
	local start = if from and now - from < 0.2 then from else now
	local scale = part:GetAttribute("Scale") or 1
	for i, emitter in emitters do
		if i > 1 then
			hold(start + (i - 1) * SECONDS / SHEETS)
		end
		-- A particle is twice as wide as its Size says.
		emitter.Size = NumberSequence.new(WIDTH / 2 * scale)
		place()
		emitter:Emit(1)
	end
	hold(start + SECONDS)
	return start + SECONDS
end

return Take
`
const player=String.raw`-- Repeats the effect. Set the attribute Loop of the part to false for one take,
-- or delete this script and call Take.play() yourself.
local part = script.Parent
local Take = require(part:WaitForChild("Take"))
if not Take.ready() then
	warn("Eteru VFX: upload the pictures and paste their asset ids into the emitters under " .. part:GetFullName() .. ".Centre, see README.md")
	return
end
Take.load()
local moment
repeat
	moment = Take.play(moment)
	local pause = part:GetAttribute("Pause") or 0
	if pause > 0 then
		task.wait(pause)
		moment = nil
	end
until not part:GetAttribute("Loop") or not part:IsDescendantOf(workspace)
`
const names=count=>count>1?Array.from({length:count},(_,i)=>'atlas-'+(i+1)+'.png'):['atlas.png']
const readme=(spec,{seconds,studs,sheets},name)=>`# ${name} for Roblox

A baked view of the effect, played by ParticleEmitters. It always faces the
camera and does not reproduce the 3D simulation.

1. Upload ${sheets>1?`**atlas-1.png** to **atlas-${sheets}.png**`:'**atlas.png**'} in the Asset Manager of Roblox Studio and copy ${sheets>1?'their asset ids':'its asset id'}.
2. Drag **EteruEffect.rbxmx** into the 3D view. The part lies on the ground under
   the effect.
3. Open **EteruEffect › Centre** and paste ${sheets>1?`the ids into **Texture** of
   **Sheet1** to **Sheet${sheets}**, in order,`:'the id into **Texture** of **Sheet1**,'} as \`rbxassetid://123456\`.
4. Press **Play**.

${sheets>1?`The ${sheets} sheets hold`:'The sheet holds'} ${spec.frames} pictures of ${spec.size} px. The take lasts ${seconds.toFixed(2)} seconds and
is ${studs.toFixed(0)} studs wide.
${seconds<spec.duration-1e-6?`A particle of Roblox lives for ${LONGEST} seconds at most, so the take of ${spec.duration.toFixed(2)} seconds plays faster.\n`:''}
- The attributes of the part: **Scale** resizes the effect, **Loop** repeats it
  and **Pause** is the time between two takes in seconds.
- \`require(workspace.EteruEffect.Take).play()\` plays one take from a client
  script of yours. Delete the script **Player** then.
- Raise **LightEmission** of the emitters toward 1 for more glow over a bright
  scene. 0 shows the picture as baked.

Script by SunneV, SPDX-License-Identifier Apache-2.0.
`
// pngs: one picture of the whole take, or several in order.
export function flipbookFiles(spec,pngs,name){
  if(!grids.includes(spec.columns)||spec.columns*spec.size>SHEET)throw Error('Roblox reads sheets of 4 × 4 or 8 × 8 frames up to '+SHEET+' px')
  const {width,across,up}=spec.frame??{width:8.9,across:0,up:2.6},sheets=pngs.length
  const seconds=Math.min(LONGEST*sheets,spec.duration),part=seconds/sheets,overlap=overlapOf(part),studs=width*STUDS
  // The first sheet of a single take has nothing to fade in from.
  const life=k=>{
    const before=spec.loop||k>0,after=spec.loop||k<sheets-1,seconds=Math.min(LONGEST,part+(after?overlap:0)),fade=overlap*FADE/seconds
    return {seconds,clear:[[0,before?1:0],...(before?[[fade,0]]:[]),...(after?[[1-fade,0]]:[]),[1,after?1:0]]}
  }
  const flat=value=>({NumberSequence:[[0,value],[1,value]]})
  const emitter=k=>{
    const {seconds,clear}=life(k)
    return {class:'ParticleEmitter',name:'Sheet'+(k+1),properties:{
      Texture:{Content:''},FlipbookLayout:{token:spec.columns===8?3:2},FlipbookMode:{token:1},FlipbookBlendFrames:{bool:spec.interpolate},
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
