import {graphicsMode} from './quality.js'
import {commend,roster} from './crew.js'
import {extensionLimit,generators,levels,shipFor,socketStatus,systems,weapons,yard} from './catalog.js'
import {cargo,clearedContracts,fieldQuote,restoreMounts} from './locker.js'
import {powerCheck} from './grid.js'
export {powerCheck}
export {install,armQuote} from './locker.js'
import {bayLimit,calibrationSteps,factoryBay,factoryCore,overhaul,rebate,refitCost,supportPrices} from './shipyard.js'
import {available,payout} from './patrol.js'

export const storageKey='eteru.starfield.command.1'
export const musicLevel=value=>Number.isFinite(value)?Math.min(1,Math.max(0,value)):.65
const initial=yard[0].key
const integer=(n,max,base=0)=>Number.isInteger(n)&&n>=0&&n<=max?n:base
const valid=(list,allowed,starter)=>[...new Set([starter,...(Array.isArray(list)?list.filter(allowed):[])])]
function kit(data,key,cleared=0){
  const standard=factoryCore(shipFor(key))
  const cores=valid(data?.cores,id=>typeof id==='string'&&Object.hasOwn(generators,id),'arc')
  if(!cores.includes(standard))cores.push(standard)
  const tech:Record<string,number>={},unlocked:Record<string,number>={},fitted:Record<string,unknown>={}
  for(const [name,prices] of Object.entries(levels))tech[name]=integer(data?.tech?.[name],prices.length)
  for(const gun of Object.keys(weapons)){
    unlocked[gun]=data?.unlocked?.[gun]===1?1:0
    fitted[gun]=integer(data?.fitted?.[gun],unlocked[gun])
  }
  const ship=shipFor(key),stock=factoryBay(ship)
  const bays=Math.max(stock,integer(data?.bays,bayLimit(ship),stock))
  const defenses=integer(data?.defenses,supportPrices.flak.length)
  const calibration=overhaul(ship,{tech}).complete?integer(data?.calibration,calibrationSteps.length):0
  const sockets=integer(data?.sockets,extensionLimit(key))
  const inventory=cargo(data,ship,cleared,sockets)
  for(const name of Object.keys(weapons)){
    if(!inventory.stock[name]?.[1])unlocked[name]=fitted[name]=0
  }
  return {...inventory,sockets,calibration,cores,core:cores.includes(data?.core)?data.core:standard,tech,unlocked,fitted,bays,defenses,
    hangar:integer(data?.hangar,bays,bays),flak:integer(data?.flak,defenses,defenses)}
}

export function campaign(data:Record<string,unknown>={}){
  const ships=valid(data?.ships,key=>yard.some(s=>s.key===key),initial)
  const ship=ships.includes(data?.ship)?data.ship:initial
  const cleared=integer(data?.cleared,systems.length)
  const patrol=cleared===systems.length?integer(data?.patrol,1e8):0
  const racks:Record<string,number[]>={},grades:Record<string,number>={},berths:Record<string,ReturnType<typeof kit>>={},active=kit(data,ship,cleared+patrol)
  for(const key of ships){
    // A legacy career shared its upgrades across all ships it already owned.
    // Copy those purchases once, never grant them to a future acquisition.
    const build=key===ship?active:kit(data?.berths||data?.stock?data.berths?.[key]:data,key,cleared+patrol)
    if(key!==ship)berths[key]=build
    restoreMounts({racks,grades,ship},data,shipFor(key),build)
  }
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

function write(save,replacement?){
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

export function quote(save,category,key?){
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
    case 'socket':{
      const {next,price}=socketStatus(save)
      return next===key?price:null
    }
    case 'field':return fieldQuote(save,key)
    case 'arm':{
      if(!Object.hasOwn(weapons,key))return null
      const part=weapons[key][1]
      return save.stock[key]?.[1]?0:clearedContracts(save)>=part.at?part.price:null
    }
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
  save.berths[save.ship]=kit(save,save.ship,clearedContracts(save))
  Object.assign(save,save.berths[key]??kit(null,key))
  delete save.berths[key]
  save.ship=key
}

export function equip(save,category,key?){
  const price=quote(save,category,key)
  if(price===null||price>save.credits)return false
  if(['core','arm','hangar','flak'].includes(category)&&!powerCheck(save,category,key).ok)return false
  save.credits-=price
  if(category==='ship')board(save,key)
  else if(category==='calibration')save.calibration++
  else if(category==='tech'){
    save.tech[key]++
    const status=overhaul(shipFor(save.ship),save)
    if(status.complete)save.fund+=status.total
  }else if(category==='socket'){
    save.sockets++
    save.racks[save.ship]?.push(null)
    save.grades[save.ship]?.push(0)
  }else if(category==='field'){
    if(price)save.fields.push(key)
    save.fieldType=key
  }else if(category==='arm'){
    const pair=save.stock[key]??=[0,0]
    if(price)pair[1]++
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

export function settle(save,battle){
  const {index,tour=0}=battle
  if(battle.paid||battle.done!=='won'||!available(save,index,tour))return 0
  battle.paid=true
  commend(save.crew,battle)
  const reward=payout(save,index,tour)
  save.credits+=reward
  save.wins++
  battle.firstClear=tour?(tour-1)*systems.length+index===save.patrol:index===save.cleared
  if(tour)save.patrol=Math.max(save.patrol,(tour-1)*systems.length+index+1)
  else save.cleared=Math.max(save.cleared,index+1)
  return reward
}
