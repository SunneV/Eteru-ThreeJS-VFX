import {base64,attributes,clientScript,moduleScript,rbxmx} from './rbxmx.js'
import {kit} from './luau/kit.js'
import {flight} from './luau/flight.js'
import {bird} from './luau/bird.js'
import {ground} from './luau/ground.js'
import {sky} from './luau/sky.js'
import {disc} from './luau/disc.js'
import {pictures} from './pictures/index.js'
import {sparks,camera,phoenix,demo} from './luau/show.js'

// The phoenix as a native 3D effect of Roblox. The flight is the one of the
// editor, with the same seed and colours, 30 times a second; the scripts draw
// it with beams, trails and particles. Those carry the pictures of pictures/,
// which are uploaded once; without them everything is drawn in plain colours.
const HZ=30
const whole=(x,unit)=>Math.max(-32767,Math.min(32767,Math.round(x*unit)))
function packed(count,fill){
  // Three bytes make four letters: a rest would need a filler.
  const bytes=new Uint8Array(Math.ceil(count*2/3)*3),view=new DataView(bytes.buffer)
  fill((i,x,unit)=>view.setInt16(i*2,whole(x,unit),true))
  return base64(bytes)
}
function flightText(record){
  const {place,wing,columns,pairs}=record,step=Math.round(record.hz/HZ),frames=Math.floor((columns-1)/step)+1
  const body=packed(frames*7,put=>{
    let last=[0,0,0,1]
    for(let i=0;i<frames;i++){
      const [p,q]=place(i*step),sign=q.reduce((sum,x,k)=>sum+x*last[k],0)<0?-1:1
      last=q.map(x=>x*sign)
      p.forEach((x,k)=>put(i*7+k,x,512))
      last.forEach((x,k)=>put(i*7+3+k,x,32767))
    }
  })
  const each=24*3+1,wings=Array.from({length:pairs},(_,pair)=>packed(frames*each,put=>{
    for(let i=0;i<frames;i++){
      for(let side=0;side<2;side++)for(let j=0;j<12;j++)wing(i*step,pair,side,j).slice(0,3).forEach((x,k)=>put(i*each+(side*12+j)*3+k,x,1024))
      put(i*each+each-1,wing(i*step,pair,0,0)[3],1024)
    }
  }))
  return {frames,body,wings}
}

const n=x=>String(+Number(x).toFixed(4))
const list=(rows,each)=>'{\n'+rows.map(r=>'\t\t{ '+each(r)+' },').join('\n')+'\n\t}'
const color=hex=>{const v=parseInt(hex.slice(1),16);return `Color3.fromRGB(${v>>16}, ${v>>8&255}, ${v&255})`}
const vector=v=>`Vector3.new(${v.map(n).join(', ')})`
function look(record,frames){
  const {moments}=record
  return `-- What the seed ${record.seed} decides, written by Eteru-ThreeJS-VFX. Change the three
-- colours here to repaint the whole bird.
return {
	seed = ${record.seed},
	deep = ${color(record.colors[0])},
	body = ${color(record.colors[1])},
	glow = ${color(record.colors[2])},
	heading = ${record.heading},
	pairs = ${record.pairs},
	tails = ${record.tails},
	signs = ${record.signs},
	star = { ${record.star.join(', ')} },
	storm = { ${record.storm.map(n).join(', ')} },
	slender = ${n(record.slender)},
	tall = ${n(record.tall)},
	summit = ${vector(record.summit)},
	hz = ${HZ},
	from = ${n(record.from)},
	frames = ${frames},
	moments = { ${Object.entries(moments).map(([k,v])=>k+' = '+n(v)).join(', ')} },
	-- Strokes of the wings: start, seconds, strength.
	strokes = ${list(record.strokes,r=>r.map(n).join(', '))},
	-- Film camera: second, eye, aim, lens.
	camera = ${list(record.camera,([t,eye,aim,lens=37])=>[n(t),vector(eye),vector(aim),n(lens)].join(', '))},
	-- Feathers: side, place on the arm, pair, lift, dice, length, width.
	feathers = ${list(record.feathers,r=>r.map(n).join(', '))},
}
`
}

const ids=`-- The ids of the uploaded pictures, see README.md: paste the number of each one
-- behind its name. While one is missing, all of it is drawn in plain colours.
return {
${Object.entries(pictures).map(([name,{shows}])=>`	${name} = 0, -- Eteru${name}.png, ${shows}`).join('\n')}
}
`
const readme=record=>`# Eteru Phoenix for Roblox

A native 3D effect: beams, trails, particles and lights. The bird flies the same way as in Eteru-ThreeJS-VFX, with
seed ${record.seed} and the colours of your export.

## See it

1. Open a place in Roblox Studio.
2. Drag **EteruPhoenix.rbxmx** into the 3D view, or right-click **Workspace** and
   choose **Insert from File**.
3. Move the invisible part **Pad** to where the circle shall lie. The front of
   the pad is where the bird looks.
4. Press **Play**. The summoning takes ${n(record.moments.take)} seconds and starts again.

It now flies in plain colours. The next step gives it its feathers.

## Its full look

Roblox draws beams only with pictures that belong to your account, so the
${Object.keys(pictures).length} files of the folder **pictures** have to be uploaded once:

1. Publish or save your place to Roblox, then open the **Asset Manager** in Studio.
2. Import all files of the folder **pictures** at once and wait until Roblox has
   checked them.
3. Copy the asset id of each picture and paste the number behind its name in the
   script **EteruPhoenix › Phoenix › Pictures**, for example \`Feather = 123456,\`.
4. Press **Play**. Studio writes a line to the Output as long as an id is missing.

If a group owns the game, upload the pictures to the group.

## Set it up

The model has four attributes. \`Scale\` is 1 for a bird that climbs to about 65
studs. \`Speed\` is the tempo. \`Quality\` is auto, high, medium or low; auto draws the light version on
phones. \`FilmCamera\` plays the camera of the editor.

## Use it in your game

Move the **EteruPhoenix** model to **ReplicatedStorage** and delete its script
**Show**. Then call the module from a LocalScript:

\`\`\`lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Phoenix = require(ReplicatedStorage.EteruPhoenix.Phoenix)

local show = Phoenix.play({
	cframe = CFrame.new(0, 0, 0),   -- middle of the circle, on the ground
	target = enemy.PrimaryPart,     -- optional: what it dives into
	scale = ${n(record.scale)},
	speed = 1.4,                    -- faster for a fight
	camera = false,                 -- true plays the film camera
	onMoment = function(name)
		-- "lands" "opens" "climbs" "sun" "cries" "dives" "hits" "reborn" "ends"
		if name == "hits" then
			-- shake the camera, play a sound
		end
	end,
})
\`\`\`

\`Phoenix.new(options)\` builds a show without starting it, \`show:Play()\` starts
it, \`show:Stop()\` ends it early.

The picture is drawn on each client, so fire a RemoteEvent to all players. Deal
damage on the server: it strikes \`Phoenix.HitsAt / speed\` seconds after the
start (${n(record.moments.hits)} s at normal speed).

## Repaint it

Change the colours or the seed in the editor and export again: the pictures are
painted out of both. The colours of the light and of the sparks are also in
**Phoenix › Look** as \`deep\`, \`body\` and \`glow\`.

## Good to know

- The show adds a BloomEffect to Lighting when none of yours glows and removes it at
  the end. \`bloom = false\` keeps your lighting as it is.
- Sparks and dust use two textures that come with Roblox: the default sparkle of
  a ParticleEmitter and its smoke.
- Build the show early with \`Phoenix.new\` when it has to start on a beat: its
  beams and pictures are then ready before the first feather falls.
- The folder **src** has the same scripts as files, for Rojo and code review.

Scripts by SunneV, SPDX-License-Identifier Apache-2.0.
`

// record: what the form tells about itself, see \`record\` in forms/phoenix.js.
export function phoenixFiles(record){
  const {frames,body,wings}=flightText(record),data=text=>'return "'+text+'"\n'
  const parts={Look:look(record,frames),Pictures:ids,Kit:kit,Bird:bird,Ground:ground,Sky:sky,Disc:disc,Sparks:sparks,Camera:camera}
  const flown=[['Body',body],...wings.map((text,i)=>['Wings'+(i+1),text])]
  const pad={class:'Part',name:'Pad',properties:{Anchored:{bool:true},CanCollide:{bool:false},CanQuery:{bool:false},CanTouch:{bool:false},CastShadow:{bool:false},Transparency:{float:1},size:{Vector3:[20,.2,20]},CFrame:{CoordinateFrame:[0,.1,0]}}}
  const model={class:'Model',name:'EteruPhoenix',properties:{AttributesSerialize:{BinaryString:attributes({Quality:'auto',Scale:+record.scale.toFixed(3),Speed:+record.speed.toFixed(3),FilmCamera:false})}},children:[
    pad,clientScript('Show',demo),
    moduleScript('Phoenix',phoenix,[...Object.entries(parts).map(([name,source])=>moduleScript(name,source)),moduleScript('Flight',flight,flown.map(([name,text])=>moduleScript(name,data(text))))])
  ]}
  const file=(name,text)=>({name:'src/'+name,data:text})
  return [
    {name:'EteruPhoenix.rbxmx',data:rbxmx([model])},
    {name:'README.md',data:readme(record)},
    file('Show.client.luau',demo),file('Phoenix/init.luau',phoenix),...Object.entries(parts).map(([name,source])=>file('Phoenix/'+name+'.luau',source)),
    file('Phoenix/Flight/init.luau',flight),...flown.map(([name,text])=>file('Phoenix/Flight/'+name+'.luau',data(text)))
  ]
}
