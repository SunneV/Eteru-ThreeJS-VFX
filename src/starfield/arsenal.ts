import {fireArcs,traverse} from './sockets.js'
import {specialBatteries} from './specialBatteries.js'

function battery(key,fx,min,range,energy,delay,shield,hull,speed,price){
  const arc=fireArcs[key]
  const mounts=(key==='broadside'?[90,-90]:[0]).map(angle=>traverse(angle,arc))
  return {key,fx,min,range,energy,delay,shield,hull,speed,price,arc,mounts}
}

// Each improved battery concentrates fire in a single, more expensive
// discharge. The generator and the target's facing both matter.
const fleet={
  pulse:[battery('pulse',5044,0,42,8,2.1,10,10,28,0),battery('pulse',5035,0,48,16,3.05,21,18,22,270)],
  beam:[battery('beam',5030,0,56,13,3.45,19,12,100,0),battery('beam',5029,0,66,24,4.9,38,21,108,480)],
  ion:[battery('ion',5031,0,46,16,4.05,35,6,58,0),battery('ion',5043,0,54,31,6.1,71,12,35,630)],
  torpedo:[battery('torpedo',5036,11,76,21,6.85,15,37,17,0),battery('torpedo',5039,14,87,34,8.85,28,64,15,830)],
  rail:[battery('rail',5041,8,92,24,5.9,13,46,73,0),battery('rail',5033,8,100,37,7.65,27,79,92,920)],
  broadside:[battery('broadside',5037,0,48,17,3.9,22,25,32,0),battery('broadside',5040,0,59,32,6.15,45,47,25,850)]
}

export const sizes=['S','M','L','XL']
export const socketLimits={
  shrike:['S','S'],kestrel:['S','S','S'],manta:['S','M','S'],
  caldera:['M','S','S'],arbalest:['L','S','M','S'],vesper:['M','M','L','S'],
  aerie:['M','L','S','S'],rampart:['M','XL','L','M','S'],eclipse:['L','M','L','M'],
  monolith:['L','XL','XL','M','M'],meridian:['XL','XL','XL','L','L']
}
export const families=Object.keys(fleet)
export const tier=size=>sizes.indexOf(size)
export const gauge=(key,slot)=>socketLimits[key]?.[slot]??'S'
export const massFactor=size=>({S:.87,M:1.04,L:1.28,XL:1.62})[size]??1
// A stock mount can fire its shorter, aftermarket alternatives. Side
// feeds still require the matching paired recoil frame on the hull.
export function accepts(seat,gun){
  return !!gun&&(gun.family!=='broadside'||seat.broadside)&&tier(gun.size)<=tier(seat.size)
}

// Existing factory weapons keep their exact simulation and replay IDs.
// A purchased second copy is a physical item even for the factory line.
const service={
  pulse:['S',0,135],beam:['S',1,235],ion:['S',2,310],
  torpedo:['S',3,370],rail:['S',4,435],broadside:['M',6,560]
}
const nextMark=at=>at+Math.max(3,Math.round((at+4)*.26))
export const weapons=Object.fromEntries(families.map(key=>{
  const [size,at,price]=service[key]
  return [key,fleet[key].map((gun,grade)=>({...gun,model:key,family:key,size,
    price:grade?gun.price:price,at:grade?nextMark(at):at,grade,burst:1,gap:0}))]
}))

// In order: name, chassis, contracts, credits, two VFX, opening, min/max
// range, reactor draw, cycle, damage to field/hull, speed, rounds and gap.
// The last two values describe actual launches. Split the rated damage
// over individual rounds rather than multiplying a salvo by its count.
const patterns={
  rail:[
    ['Rook','S',0,155,5041,5041,54,0,63,12,2.52,18,24,76,3,.145],
    ['Nail','S',2,265,5041,5034,30,7,84,18,3.8,14,35,95,1,0],
    ['Gannet','M',5,640,5041,5041,68,2,66,27,3.6,29,44,66,4,.13],
    ['Skewer','M',12,1220,5034,5041,32,14,115,33,5.4,28,69,99,2,.19],
    ['Keel','M',23,2150,5041,5034,48,5,92,37,4.1,42,59,109,3,.09],
    ['Pilum','L',12,3800,5041,5041,25,20,131,56,8.5,45,126,121,1,0],
    ['Harrier','L',61,7100,5034,5041,45,9,113,54,6.1,57,116,95,5,.155],
    ['Longbow','XL',24,18900,5041,5041,19,28,178,75,11.3,96,274,151,1,0],
    ['Bastille','XL',236,38200,5041,5034,29,15,132,85,9.7,148,212,106,4,.28]
  ],
  pulse:[
    ['Vela','S',1,190,5035,5044,138,0,34,9,1.43,13,12,36,1,0],
    ['Skein','S',4,360,5042,5034,108,0,53,15,2.7,22,20,31,2,.16],
    ['Sirocco','M',6,695,5035,5035,95,0,56,23,3.2,37,31,29,1,0],
    ['Gleam','M',11,1180,5044,5042,126,0,45,24,2.5,27,31,54,1,0],
    ['Morrow','M',25,2400,5042,5042,66,5,77,33,3.8,38,43,38,3,.18],
    ['Coronal','L',18,4050,5036,5043,91,0,64,41,4.45,64,60,25,1,0],
    ['Petrel','L',72,8500,5044,5037,118,0,56,41,3.3,55,55,45,1,0],
    ['Narwhal','XL',39,21300,5042,5042,71,6,86,60,6.5,128,131,41,3,.26],
    ['Umbra','XL',310,46000,5040,5043,60,10,100,82,8.5,176,168,28,2,.3]
  ],
  beam:[
    ['Lyra','S',1,255,5029,5030,72,0,51,12,2.1,16,15,119,1,0],
    ['Glint','S',6,490,5032,5029,48,0,67,19,3.25,22,23,130,1,0],
    ['Albion','M',9,900,5030,5032,85,0,72,25,3.25,32,27,135,1,0],
    ['Cairn','M',17,1400,5033,5033,42,7,88,31,4.9,29,57,140,1,0],
    ['Auriga','M',29,2600,5032,5030,106,0,64,33,4.2,54,39,144,1,0],
    ['Parhelion','L',46,4950,5032,5029,70,0,90,49,6.1,96,69,155,1,0],
    ['Crucis','L',83,9700,5029,5033,32,10,116,59,7.3,78,122,169,1,0],
    ['Heliostat','XL',152,26200,5033,5029,22,18,135,70,9.1,156,198,181,1,0],
    ['Daybreak','XL',370,56500,5032,5033,42,0,112,93,10.6,241,185,175,1,0]
  ],
  ion:[
    ['Lyric','S',2,280,5031,5034,98,0,42,12,2.1,22,4,91,1,0],
    ['Lumen','S',5,425,5034,5043,48,0,60,18,3.8,43,9,47,1,0],
    ['Ozone','M',8,780,5031,5031,88,0,54,25,3,44,10,102,1,0],
    ['Perihel','M',16,1320,5043,5040,62,5,72,32,5.25,79,16,39,1,0],
    ['Vortex','M',27,2500,5034,5031,76,0,66,38,4,65,21,48,2,.19],
    ['Nadir','L',44,4750,5040,5043,42,10,103,50,6.6,148,33,26,1,0],
    ['Volta','L',69,8200,5031,5031,95,0,64,44,3.9,93,15,126,1,0],
    ['Galvani','XL',132,22400,5043,5043,45,12,117,67,8,234,79,45,2,.32],
    ['Paleon','XL',284,43100,5031,5033,58,0,100,80,8.5,281,93,138,1,0]
  ],
  torpedo:[
    ['Wasp','S',2,325,5038,5038,154,5,66,16,3.8,13,31,25,1,0],
    ['Pike','S',5,470,5038,5039,113,9,81,20,5.1,18,42,20,2,.21],
    ['Osprey','M',8,820,5039,5039,148,8,74,27,5.4,32,54,24,1,0],
    ['Drake','M',15,1340,5036,5035,93,13,92,33,6.9,48,70,17,1,0],
    ['Katran','M',27,2380,5038,5038,116,11,103,38,6.3,36,82,28,3,.32],
    ['Mako','L',41,4600,5039,5038,135,10,107,46,7.3,62,122,21,1,0],
    ['Sunfall','L',74,8700,5036,5040,89,17,124,56,9.3,93,164,18,2,.39],
    ['Siren','XL',141,22800,5038,5038,83,22,160,76,11.8,124,305,23,4,.27],
    ['Vulcan','XL',348,54000,5036,5040,69,20,146,98,12.9,197,362,14,2,.47]
  ],
  broadside:[
    ['Crest','M',7,680,5042,5042,98,0,47,24,3.4,32,34,32,2,.18],
    ['Lynx','M',13,1250,5044,5037,115,0,45,27,2.85,27,33,46,1,0],
    ['Talion','M',21,1890,5041,5041,56,5,77,37,5.1,38,71,72,4,.2],
    ['Foehn','L',28,3300,5037,5039,106,0,69,39,4.7,66,74,40,1,0],
    ['Reaper','L',52,5850,5042,5042,94,2,86,47,5.4,85,91,37,3,.16],
    ['Abyss','L',90,10900,5040,5040,61,9,101,60,7.9,129,130,26,1,0],
    ['Boreas','XL',118,20400,5039,5037,112,6,94,63,7.1,121,172,40,1,0],
    ['Avalon','XL',208,33700,5041,5041,65,10,118,80,9.6,127,263,104,5,.23],
    ['Erebus','XL',394,61300,5042,5040,92,5,110,96,10.4,204,252,31,3,.29]
  ]
}

const markReach={S:6,M:6,L:7,XL:8}

function buildPair(family,row){
  const [name,size,at,price,first,last,arc,min,range,energy,delay,shield,hull,speed,burst,gap]=row
  const model=name.toLowerCase()
  const make=grade=>{
    const improved=!!grade
    const scale=improved?1.38:1
    const draw=size==='L'||size==='XL'?1.25:1.35
    const gun=battery(family,improved?last:first,min,range+(improved?markReach[size]:0),
      improved?Math.ceil(energy*draw):energy,improved?Math.round(delay*116)/100:delay,
      Math.round(shield*scale),Math.round(hull*scale),speed,improved?Math.round(price*.355)*5:price)
    const result={...gun,family,name,model,grade,size,arc,burst,gap,at:improved?nextMark(at):at,
      mounts:gun.mounts.map(m=>traverse(m.center*180/Math.PI,arc))}
    return result as typeof result & {payload?:number|string,trait?:string}
  }
  return [make(0),make(1)]
}

export const arsenal={...weapons}
for(const [family,rows] of Object.entries(patterns)){
  for(const row of rows){
    const pair=buildPair(family,row)
    arsenal[pair[0].model]=pair
  }
}
for(const [family,payload,name,size,at,price,fx,...stats] of specialBatteries){
  const pair=buildPair(family,[name,size,at,price,fx,fx,...stats])
  for(const gun of pair){
    gun.payload=payload
    gun.trait='ammo.'+payload
  }
  arsenal[pair[0].model]=pair
}
export const armKeys=Object.keys(arsenal)
export const familyGuns=Object.fromEntries(families.map(family=>[family,
  armKeys.filter(key=>arsenal[key][0].family===family).sort((a,b)=>arsenal[a][0].at-arsenal[b][0].at)
]))
// Matched apertures are also used by the yard drawing, actual muzzle,
// firing solution, aiming reticle and CPU battle simulation.
export function fitMounts(seat,gun){
  if(!gun.name)return seat.mounts
  return seat.mounts.map(mount=>{
    const arc=Math.min(mount.arc,gun.arc)
    return {...mount,arc,half:arc*Math.PI/360}
  })
}
