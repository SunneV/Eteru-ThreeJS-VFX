import {graphicsMode} from './quality.js'
import {commend,roster} from './crew.js'
import {canMount,generators,levels,shipFor,slotsFor,systems,weapons,yard} from './catalog.js'
import {bayLimit,calibrationSteps,factoryBay,factoryCore,overhaul,rebate,refitCost,supportPrices} from './shipyard.js'
import {available,payout} from './patrol.js'

export const storageKey='eteru.starfield.command.1'
export const musicLevel=value=>Number.isFinite(value)?Math.min(1,Math.max(0,value)):.65
const initial=yard[0].key
const integer=(n,max,base=0)=>Number.isInteger(n)&&n>=0&&n<=max?n:base
const valid=(list,allowed,starter)=>[...new Set([starter,...(Array.isArray(list)?list.filter(allowed):[])])]
function kit(data,key){
  const standard=factoryCore(shipFor(key))
  const cores=valid(data?.cores,id=>typeof id==='string'&&Object.hasOwn(generators,id),'arc')
  if(!cores.includes(standard))cores.push(standard)
  const tech={},unlocked={},fitted={}
  for(const [name,prices] of Object.entries(levels))tech[name]=integer(data?.tech?.[name],prices.length)
  for(const gun of Object.keys(weapons)){
    unlocked[gun]=data?.unlocked?.[gun]===1?1:0
    fitted[gun]=integer(data?.fitted?.[gun],unlocked[gun])
  }
  const ship=shipFor(key),stock=factoryBay(ship)
  const bays=Math.max(stock,integer(data?.bays,bayLimit(ship),stock))
  const defenses=integer(data?.defenses,supportPrices.flak.length)
  const calibration=overhaul(ship,{tech}).complete?integer(data?.calibration,calibrationSteps.length):0
  return {calibration,cores,core:cores.includes(data?.core)?data.core:standard,tech,unlocked,fitted,bays,defenses,
    hangar:integer(data?.hangar,bays,bays),flak:integer(data?.flak,defenses,defenses)}
}

export function campaign(data={}){
  const ships=valid(data?.ships,key=>yard.some(s=>s.key===key),initial)
  const ship=ships.includes(data?.ship)?data.ship:initial
  const racks={},grades={},berths={},active=kit(data,ship)
  for(const key of ships){
    // A legacy career shared its upgrades across all ships it already owned.
    // Copy those purchases once, never grant them to a future acquisition.
    const build=key===ship?active:kit(data?.berths?data.berths[key]:data,key)
    if(key!==ship)berths[key]=build
    const row=data?.racks?.[key]
    if(!Array.isArray(row))continue
    racks[key]=slotsFor(key).map(({slot,weapon})=>{
      const pick=row[slot]
      return (pick===null||typeof pick==='string')&&canMount(key,slot,pick)?pick:weapon
    })
    grades[key]=racks[key].map((gun,i)=>gun?integer(data?.grades?.[key]?.[i],build.unlocked[gun],build.fitted[gun]):0)
  }
  const cleared=integer(data?.cleared,systems.length)
  const patrol=cleared===systems.length?integer(data?.patrol,1e8):0
  return {racks,grades,berths,ship,ships,...active,cleared,patrol,
    graphics:graphicsMode(data?.graphics),crew:roster(data?.crew),briefed:data?.briefed===true||(data?.briefed===undefined&&cleared>0),
    credits:integer(data?.credits,1e9,160),fund:integer(data?.fund,1e6),
    wins:integer(data?.wins,1e8),sound:data?.sound!==false,music:musicLevel(data?.music),auto:data?.auto!==false}
}

// Each open career owns its last observed slot. Keep this out of simulation
// data so that previews, replays and JSON copies cannot inherit write access.
const slots=new WeakMap()
const readSlot=()=>localStorage.getItem(storageKey)??null
export const isStale=save=>slots.get(save)?.stale===true

export function load(){
  let raw
  try{
    raw=readSlot()
    if(raw===null)return campaign()
    const data=JSON.parse(raw)
    const save=campaign(data)
    if(!data||!Object.keys(save).some(key=>Object.hasOwn(data,key)))throw Error('Unknown career data')
    slots.set(save,{raw,revision:integer(data.revision,Number.MAX_SAFE_INTEGER-1)})
    return save
  }catch{
    // Unknown contents (denied read) cannot be reset. A damaged slot can
    // be replaced only after confirmation and only if it is still the same.
    const save=campaign()
    slots.set(save,{raw,damaged:true})
    return save
  }
}

function write(save,replacement){
  const slot=slots.get(save)??{raw:null}
  if(slot.stale||slot.raw===undefined||!save||typeof save!=='object')return false
  try{
    // The revision also distinguishes a reset to identical starting values.
    const revision=(slot.revision??0)+1
    const raw=JSON.stringify({...(replacement??save),revision})
    if(readSlot()!==slot.raw){
      slots.set(save,{stale:true})
      return false
    }
    if(slot.damaged&&!replacement)return false
    localStorage.setItem(storageKey,raw)
    slots.set(save,{raw,revision})
    return true
  }catch{return false}
}

export const persist=save=>write(save)

// Replace only the Starfield career after a confirmed write. A failed
// storage operation must leave both the old save and live session intact.
export function resetCareer(save){
  const fresh=campaign({graphics:save.graphics,sound:save.sound,music:save.music})
  if(!write(save,fresh))return false
  Object.assign(save,fresh)
  return true
}

function quoteSupport(save,part,level){
  const max=part==='hangar'?bayLimit(shipFor(save.ship)):supportPrices.flak.length
  if(!Number.isInteger(level)||level<0||level>max)return null
  const count=part==='hangar'?save.bays:save.defenses
  if(level<=count)return 0
  return level===count+1?supportPrices[part][count]:null
}

export function quote(save,category,key){
  switch(category){
    case 'ship':
      if(shipFor(key).key!==key)return null
      return save.ships.includes(key)?0:shipFor(key).price-rebate(save,shipFor(key))
    case 'core':
      if(!Object.hasOwn(generators,key))return null
      return save.cores.includes(key)?0:generators[key].price
    case 'calibration':
      if(save.cleared<systems.length||!overhaul(shipFor(save.ship),save).complete)return null
      return calibrationSteps[save.calibration]??null
    case 'tech':
      if(!Object.hasOwn(levels,key))return null
      return refitCost(shipFor(save.ship),key,save.tech[key])
    case 'hangar':case 'flak':return quoteSupport(save,category,key)
    case 'arm':
      if(!Object.hasOwn(weapons,key))return null
      return save.unlocked[key]?0:weapons[key][1].price
    default:return null
  }
}

function board(save,key){
  if(save.ship===key)return
  const purchase=!save.ships.includes(key)
  if(purchase){
    save.fund-=rebate(save,shipFor(key))
    save.ships.push(key)
  }
  save.berths[save.ship]=kit(save,save.ship)
  Object.assign(save,save.berths[key]??kit(null,key))
  delete save.berths[key]
  save.ship=key
}

export function equip(save,category,key){
  const price=quote(save,category,key)
  if(price===null||price>save.credits)return false
  save.credits-=price
  if(category==='ship')board(save,key)
  else if(category==='calibration')save.calibration++
  else if(category==='tech'){
    save.tech[key]++
    const status=overhaul(shipFor(save.ship),save)
    if(status.complete)save.fund+=status.total
  }else if(category==='arm'){
    save.unlocked[key]=1
    save.fitted[key]=1-save.fitted[key]
  }else if(category==='hangar'||category==='flak'){
    const owned=category==='hangar'?'bays':'defenses'
    save[owned]=Math.max(save[owned],key)
    save[category]=key
  }else{
    if(price)save.cores.push(key)
    save.core=key
  }
  return true
}

// A heavy blueprint is purchased once per ship. The actual mounting and grade
// belong to this particular position on this hull, including empty bays.
export function install(save,slot,weapon,grade=0){
  const key=save.ship,layout=slotsFor(key)
  if(!Number.isInteger(slot)||!layout[slot]||!canMount(key,slot,weapon))return false
  if(grade!==0&&grade!==1||weapon===null&&grade)return false
  if(weapon!==null&&(typeof weapon!=='string'||!Object.hasOwn(weapons,weapon)))return false
  const cost=grade?quote(save,'arm',weapon):0
  if(cost===null||cost>save.credits)return false
  const row=save.racks[key]??layout.map(item=>item.weapon)
  const grades=save.grades[key]??row.map(gun=>save.fitted[gun]??0)
  if(row[slot]===weapon&&grades[slot]===grade)return false
  save.credits-=cost
  if(grade)save.unlocked[weapon]=1
  row[slot]=weapon
  grades[slot]=grade
  save.racks[key]=row
  save.grades[key]=grades
  return true
}

export function settle(save,battle){
  const {index,tour=0}=battle
  if(battle.paid||battle.done!=='won'||!available(save,index,tour))return 0
  battle.paid=true
  commend(save.crew,battle)
  const reward=payout(save,index,tour)
  save.credits+=reward
  save.wins++
  if(tour)save.patrol=Math.max(save.patrol,(tour-1)*systems.length+index+1)
  else save.cleared=Math.max(save.cleared,index+1)
  return reward
}
