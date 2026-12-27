import {classes} from '../combat/space/classes.js'
import {fireArcs,reactor,stations,traverse} from './sockets.js'
import {applyCrew} from './crew.js'
import {auxiliaries,equipment,factoryCore,stockTech,tunedHull,tunedOutput,upgrades} from './shipyard.js'

function battery(key,fx,min,range,energy,delay,shield,hull,speed,price){
  const arc=fireArcs[key]
  const mounts=(key==='broadside'?[90,-90]:[0]).map(angle=>traverse(angle,arc))
  return {key,fx,min,range,energy,delay,shield,hull,speed,price,arc,mounts}
}

// Each improved battery concentrates fire in a single, more expensive
// discharge. The generator and the target's facing both matter.
export const weapons={
  pulse:[battery('pulse',5044,0,29,8,2.1,10,10,28,0),battery('pulse',5035,0,33,16,3.05,21,18,22,270)],
  beam:[battery('beam',5030,0,36,13,3.45,19,12,100,0),battery('beam',5029,0,42,24,4.9,38,21,108,480)],
  ion:[battery('ion',5031,0,31,16,4.05,35,6,58,0),battery('ion',5043,0,36,31,6.1,71,12,35,630)],
  torpedo:[battery('torpedo',5036,7,48,21,6.85,15,37,17,0),battery('torpedo',5039,9,55,34,8.85,28,64,15,830)],
  rail:[battery('rail',5041,5,55,24,5.9,13,46,73,0),battery('rail',5033,5,60,37,7.65,27,79,92,920)],
  broadside:[battery('broadside',5037,0,32,17,3.9,22,25,32,0),battery('broadside',5040,0,39,32,6.15,45,47,25,850)]
}
export const generators={
  arc:{capacity:88,output:11,cycle:1,price:0},
  capacitor:{capacity:154,output:14,cycle:.95,price:390},
  flux:{capacity:112,output:22,cycle:.78,price:960},
  stellar:{capacity:192,output:28,cycle:.72,price:1850}
}
export const levels=upgrades

function design(key,price,hp,shield,speed,turn,arms,wings=0){
  const role=key==='meridian'?'titan':classes[key].role
  const names=arms.split(' ')
  const slots=stations(key).map(seat=>({...seat,weapon:names[seat.slot]??null}))
  return {key,role,price,hp,shield,speed,turn,arms:names,slots,generator:reactor(key),wings}
}
export const yard=[
  design('shrike',0,110,24,3.8,36,'pulse beam'),
  design('kestrel',190,99,22,5.05,46,'ion pulse'),
  design('manta',320,158,28,3.45,31,'pulse torpedo'),
  design('caldera',520,212,39,3.15,27,'beam ion pulse'),
  design('arbalest',850,222,41,2.9,22,'rail ion torpedo'),
  design('vesper',1340,295,54,2.6,20,'beam ion broadside'),
  design('aerie',1730,325,57,2.2,16,'pulse torpedo',3),
  design('rampart',2260,440,64,2,15,'ion rail broadside torpedo'),
  design('eclipse',2800,448,71,2.15,14,'beam ion torpedo',6),
  design('monolith',3290,550,86,1.85,12,'beam rail broadside torpedo'),
  design('meridian',4460,681,108,1.65,10,'beam rail broadside ion torpedo',6)
]
const roster=new Map(yard.map(row=>[row.key,row]))
export const shipFor=key=>roster.get(key)??yard[0]
export {presets as configs} from './power.js'

export const slotsFor=key=>roster.get(key)?.slots??[]
export function canMount(key,slot,weapon){
  const seat=Number.isInteger(slot)&&slotsFor(key)[slot]
  return !!seat&&(weapon===null||typeof weapon==='string'&&Object.hasOwn(weapons,weapon)&&(weapon!=='broadside'||seat.broadside))
}

// Physical rack numbers never move across empty spaces. Duplicate weapon
// names get separate feed IDs; the first keeps the original replay ID.
function fit(model,save,kit){
  const {key}=model
  const rack=save?.racks?.[key]
  const slots=model.slots.map(seat=>{
    const value=rack?.[seat.slot]
    return {...seat,weapon:canMount(key,seat.slot,value)?value:seat.weapon}
  })
  const loadout=[],count={}
  for(const seat of slots){
    const {weapon,slot,mounts}=seat
    if(!weapon)continue
    const n=count[weapon]??0
    count[weapon]=n+1
    const id=n?weapon+':'+n:weapon
    const rank=save?.grades?.[key]?.[slot]??kit?.fitted?.[weapon]??0
    const grade=rank===1?1:0
    const gun=weapons[weapon][grade]
    loadout.push({...gun,id,slot,grade,mounts,arc:mounts[0].arc})
  }
  return {slots,loadout,arms:loadout.map(gun=>gun.key)}
}

export function outfit(save,key=save.ship){
  const base=shipFor(key),kit=equipment(save,key)
  const {drive,armor,field}=kit?.tech??stockTech()
  const coreKey=kit?.core??factoryCore(base),core=generators[coreKey]
  const rank=kit?.calibration??0
  const factor=Math.sqrt(base.hp/110)
  return applyCrew({...base,...fit(base,save,kit),...auxiliaries(base,kit),core:coreKey,fieldId:[5017,5019,5024,5062][field],
    hp:Math.round(base.hp*(1+.18*armor)*tunedHull(rank)),shield:Math.round(base.shield*(1+.24*field)),
    speed:base.speed*(1+.086*drive),turn:base.turn*(1+.08*drive),
    capacity:Math.round(core.capacity*(.75+.25*factor)),output:core.output*(.81+.19*factor)*tunedOutput(rank),
    cycle:core.cycle},save.crew)
}

const sentries={anvil:1,prisma:1,solstice:1,crucible:1,leviathan:1,cathedra:2,aureole:1}
function enemy(key,hp,shield,speed,turn,arms,fieldId=5017,wings=0){
  const model=design(key,0,hp,shield,speed,turn,arms,wings)
  return {...model,...fit(model),flak:sentries[key]??0,fieldId,cycle:1.17,capacity:104,output:13}
}

// A first clear opens the next route. Earlier contracts stay available
// for testing a different build without losing the flagship.
export const systems=[
  {name:'Ilyra',at:[11,63],reward:440,threat:1,foes:[enemy('rivet',194,28,2.55,25,'pulse',5021)]},
  {name:'Talos',at:[14,21],reward:565,threat:2,foes:[enemy('heron',145,23,3,22,'beam',5019),enemy('lamprey',94,18,2.6,28,'pulse',5062)]},
  {name:'Aster Vale',at:[35,31],reward:740,threat:3,foes:[enemy('anvil',278,41,1.85,15,'rail pulse',5021)]},
  {name:'Nacre',at:[38,73],reward:1080,threat:4,foes:[enemy('prisma',250,40,1.95,17,'ion beam',5024),enemy('splinter',143,24,3.35,27,'pulse',5024)]},
  {name:'Ossa',at:[59,62],reward:1420,threat:5,foes:[enemy('solstice',233,36,2.3,17,'beam torpedo',5019),enemy('thresher',167,29,2.4,19,'ion pulse',5062)]},
  {name:'Cinder',at:[64,20],reward:1940,threat:6,foes:[enemy('crucible',420,61,1.7,14,'ion rail torpedo',5021),enemy('rivet',154,30,2.55,25,'beam',5021)]},
  {name:'Eidolon',at:[84,30],reward:2560,threat:7,foes:[enemy('leviathan',530,72,1.8,13,'beam torpedo',5062,3),enemy('lamprey',115,17,2.6,28,'pulse',5062),enemy('thresher',137,23,2.4,19,'ion',5062)]},
  {name:'Helion',at:[88,71],reward:3100,threat:8,foes:[enemy('cathedra',703,94,1.7,13,'rail ion beam',5024),enemy('aureole',486,76,1.74,14,'torpedo pulse',5019,4),enemy('splinter',141,22,3.35,27,'pulse',5024)]}
]
export const rewardFor=(save,index)=>Math.floor(systems[index].reward*(index<save.cleared ? .6 : 1))
