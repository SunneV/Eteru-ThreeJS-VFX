import {classes} from '../combat/space/classes.js'
import {expansionMounts} from './expansionMounts.js'
import {reactor,stations} from './sockets.js'
import {accepts,arsenal,fitMounts,gauge} from './arsenal.js'
import {applyField} from './fieldTypes.js'
import {applyCrew} from './crew.js'
import {auxiliaries,equipment,factoryCore,socketPrice,stockTech,tunedHull,tunedOutput,upgrades} from './shipyard.js'

export {weapons} from './arsenal.js'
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
  const slots=stations(key).map(seat=>({...seat,size:gauge(key,seat.slot),weapon:names[seat.slot]??null}))
  return {key,role,price,hp,shield,speed,turn,arms:names.map(name=>arsenal[name][0].family),slots,generator:reactor(key),wings}
}
export const yard=[
  design('shrike',0,110,24,3.8,36,'rook'),
  design('kestrel',190,99,22,5.05,46,'ion pulse'),
  design('manta',320,158,28,3.45,31,'pulse torpedo'),
  design('caldera',520,212,39,3.15,27,'beam ion pulse'),
  design('arbalest',1000,222,41,2.9,22,'rail ion torpedo'),
  design('vesper',1750,295,54,2.6,20,'beam ion broadside'),
  design('aerie',2950,325,57,2.2,16,'pulse torpedo',3),
  design('rampart',5100,440,64,2,15,'ion rail broadside torpedo'),
  design('eclipse',8400,448,71,2.15,14,'beam ion torpedo',6),
  design('monolith',14300,550,86,1.85,12,'beam rail broadside torpedo'),
  design('meridian',26300,681,108,1.65,10,'beam rail broadside ion torpedo',6)
]
const roster=new Map(yard.map(row=>[row.key,row]))
export const shipFor=key=>roster.get(key)??yard[0]
export {presets as configs} from './power.js'

// Factory apertures keep their replay IDs. A purchased extension appends
// one empty rack, without changing the model in the catalogue.
const plans=new Map(yard.map(ship=>[ship.key,ship.slots.concat(
  expansionMounts(ship.key).map(seat=>({...seat,weapon:null}))
)]))
export const extensionLimit=key=>(plans.get(key)?.length??0)-(roster.get(key)?.slots.length??0)
export function slotsFor(key,bought=0){
  const base=roster.get(key)?.slots??[]
  if(!Number.isInteger(bought)||bought<=0||!base.length)return base
  return plans.get(key).slice(0,base.length+bought)
}
export function socketStatus(save,key=save.ship){
  const plan=plans.get(key),base=slotsFor(key).length
  const bought=equipment(save,key)?.sockets??0
  const total=base+bought,max=plan?.length??0
  const seat=plan?.[total]??null
  const price=seat?socketPrice(shipFor(key),seat,bought):null
  return {base,bought,total,max,next:seat?.slot??null,seat,price}
}
export function launchIssue(model){
  if(!model.loadout.length)return 'needGun'
  return model.loadout.some(gun=>gun.energy<=model.capacity)?'':'weakCore'
}
export function canMount(key,slot,weapon){
  const seat=Number.isInteger(slot)&&plans.get(key)?.[slot]
  return !!seat&&(weapon===null||typeof weapon==='string'&&Object.hasOwn(arsenal,weapon)&&accepts(seat,arsenal[weapon][0]))
}

// Test the selected aperture on the existing drawing. Do not mount a
// phantom weapon on the 3D ship or write through to the active campaign.
export function previewMount(model,slot,key){
  if(!key||!model.slots[slot]||!canMount(model.key,slot,key)||model.slots[slot].weapon===key)return model
  const seat=plans.get(model.key)[slot]
  const slots=[...model.slots]
  slots[slot]={...seat,weapon:key,mounts:fitMounts(seat,arsenal[key][0])}
  return {...model,slots}
}

// Physical rack numbers never move across empty spaces. Duplicate weapon
// names get separate feed IDs; the first keeps the original replay ID.
function fit(model,save?,kit?){
  const {key}=model
  const rack=save?.racks?.[key]
  const seats=kit?.sockets?slotsFor(key,kit.sockets):model.slots
  const slots=seats.map(seat=>{
    const value=rack?.[seat.slot]
    return {...seat,weapon:canMount(key,seat.slot,value)?value:seat.weapon}
  })
  const loadout=[],count={}
  for(const seat of slots){
    const {weapon,slot}=seat
    if(!weapon)continue
    const family=arsenal[weapon][0].family
    const n=count[family]??0
    count[family]=n+1
    const id=n?family+':'+n:family
    const rank=save?.grades?.[key]?.[slot]??kit?.fitted?.[weapon]??0
    const grade=rank===1?1:0
    const gun=arsenal[weapon][grade],mounts=fitMounts(seat,gun)
    seat.mounts=mounts
    const bank={...gun,id,slot,grade,mounts,arc:mounts[0].arc}
    if(seat.expansion)bank.expansion=true
    loadout.push(bank)
  }
  return {slots,loadout,arms:loadout.map(gun=>gun.key)}
}

export function outfit(save,key=save.ship){
  const base=shipFor(key),kit=equipment(save,key)
  const {drive,armor,field}=kit?.tech??stockTech()
  const coreKey=kit?.core??factoryCore(base),core=generators[coreKey]
  const rank=kit?.calibration??0
  const factor=Math.sqrt(base.hp/110)
  const standardFieldId=[5017,5019,5024,5062][field]
  return applyField(applyCrew({...base,...fit(base,save,kit),...auxiliaries(base,kit),core:coreKey,standardFieldId,fieldId:standardFieldId,
    hp:Math.round(base.hp*(1+.18*armor)*tunedHull(rank)),shield:Math.round(base.shield*(1+.24*field)),
    speed:base.speed*(1+.086*drive),turn:base.turn*(1+.08*drive),
    capacity:Math.round(core.capacity*(.75+.25*factor)),output:core.output*(.81+.19*factor)*tunedOutput(rank),
    cycle:core.cycle},save.crew),kit?.fieldType)
}

const sentries={anvil:1,prisma:1,solstice:1,crucible:1,leviathan:1,cathedra:2,aureole:1}
function enemy(key,hp,shield,speed,turn,arms,fieldId=5017,wings=0){
  const model=design(key,0,hp,shield,speed,turn,arms,wings)
  const result={...model,...fit(model),flak:sentries[key]??0,fieldId,cycle:1.17,capacity:104,output:13}
  return result as typeof result & {patrolHp?:number,pincer?:boolean}
}

// A first clear opens the next route. Earlier contracts stay available
// for testing a different build without losing the flagship.
export const systems=[
  {name:'Ilyra',at:[11,63],reward:440,threat:1,foes:[{...enemy('rivet',168,28,2.55,25,'pulse',5021),patrolHp:194}]},
  {name:'Talos',at:[14,21],reward:565,threat:2,foes:[enemy('heron',145,23,3,22,'beam',5019),enemy('lamprey',94,18,2.6,28,'pulse',5062)]},
  {name:'Aster Vale',at:[35,31],reward:740,threat:3,foes:[enemy('anvil',278,41,1.85,15,'rail pulse',5021)]},
  {name:'Nacre',at:[38,73],reward:1080,threat:4,foes:[enemy('prisma',250,40,1.95,17,'ion beam',5024),enemy('splinter',143,24,3.35,27,'pulse',5024)]},
  {name:'Ossa',at:[59,62],reward:1420,threat:5,foes:[enemy('solstice',233,36,2.3,17,'beam torpedo',5019),enemy('thresher',167,29,2.4,19,'ion pulse',5062)]},
  {name:'Cinder',at:[64,20],reward:1940,threat:6,foes:[enemy('crucible',420,61,1.7,14,'ion rail torpedo',5021),enemy('rivet',154,30,2.55,25,'beam',5021)]},
  {name:'Eidolon',at:[84,30],reward:2560,threat:7,foes:[enemy('leviathan',530,72,1.8,13,'beam torpedo',5062,3),enemy('lamprey',115,17,2.6,28,'pulse',5062),enemy('thresher',137,23,2.4,19,'ion',5062)]},
  {name:'Helion',at:[88,71],reward:3100,threat:8,foes:[enemy('cathedra',703,94,1.7,13,'rail ion beam',5024),enemy('aureole',486,76,1.74,14,'torpedo pulse',5019,4),enemy('splinter',141,22,3.35,27,'pulse',5024)]}
]
export const rewardFor=(save,index)=>Math.floor(systems[index].reward*(index<save.cleared ? .6 : 1))
