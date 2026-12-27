import {hasFaults,moduleTime,repairModules} from './damage.js'
import {fieldFor} from './fieldTypes.js'

// Twelve reactor feeds. A detent moved to one bus always comes from
// another one. Reserve applies only to automatic weapons and repairs.
export const presets={green:[8,2,2],yellow:[3,6,3],red:[2,2,8]}
export const buses=['drive','field','weapons']
export const feeds=12
export const initialPower=alert=>[...presets[alert]]

// Preserve the charge fraction of in-flight reloads when priorities change.
function updateCycle(unit,previous){
  const scale=limits(unit).cycle/previous
  for(const gun of unit.spec.loadout)unit.wait[gun.id??gun.key]*=scale
}

const validFeed=value=>Number.isInteger(value)&&value>=1&&value<=8

export function routePower(unit,values){
  if(!Array.isArray(values)||values.length!==buses.length)return false
  const p=[...values]
  if(!p.every(validFeed)||p[0]+p[1]+p[2]!==feeds)return false
  const previous=limits(unit).cycle
  unit.routing=p
  updateCycle(unit,previous)
  unit.alert=Object.keys(presets).find(k=>p.every((v,i)=>v===presets[k][i]))??'custom'
  return true
}

export function distribution(unit,index,value){
  if(!Number.isInteger(index)||!buses[index]||!validFeed(value))return false
  const p=[...unit.routing]
  const a=(index+1)%3,b=(index+2)%3
  const delta=value-p[index],step=Math.sign(delta)
  for(let i=0;i<Math.abs(delta);i++){
    const other=step*(p[a]-p[b])>0?a:b
    p[other]-=step
    p[index]+=step
  }
  return routePower(unit,p)
}

export function selectMode(unit,alert){
  if(!Object.hasOwn(presets,alert))return false
  return routePower(unit,presets[alert])
}

// Low-speed maneuvering jets bring heavy ships around in a playable
// time. Their benefit tapers off on already agile interceptors.
export const helmRate=spec=>2.7*spec.turn/(1+spec.turn/48)
export const weaponCycle=weapons=>1.28-.064*weapons

export function limits(unit){
  const [drive,shield,weapons]=unit.routing
  const driveRatio=(drive-3)*.07
  const thrust=moduleTime(unit,'drive')?.67:1
  const speed=unit.spec.speed*(1+driveRatio)*thrust
  // Steering jets compete with forward motion. Cutting the throttle
  // only tightens a turn as the ship actually sheds its momentum.
  const pace=Math.min(1,unit.velocity/speed)
  const turn=helmRate(unit.spec)*(1+driveRatio*.78)*thrust/(1+.69*pace*pace)
  const output=(.92+.027*weapons)*(moduleTime(unit,'reactor')?.66:1)
  const field=fieldFor(unit.spec.fieldType)
  return {speed,turn,restore:(.12+.251*shield)*field.restore,fieldCost:.5*field.cost,cycle:weaponCycle(weapons),output}
}

export function repairState(unit){
  const stock=Math.round(unit.spec.hp*.33)
  return {stock,capacity:stock,threshold:50,manual:false,live:false,delay:0,focus:null}
}

export function canRepair(unit){
  return !!unit.repair&&unit.hp>0&&(unit.hp<unit.spec.hp&&unit.repair.stock>0||hasFaults(unit))
}

export const hullRepairRate=spec=>spec.hp*.021*(spec.training?.repair??1)

export function repairHull(unit,dt){
  const team=unit.repair
  if(team)team.live=false
  repairModules(unit,dt)
  if(!team)return
  team.delay=Math.max(0,team.delay-dt)
  if(!canRepair(unit)){team.manual=false;return}
  const ceiling=unit.spec.hp*(team.manual?1:team.threshold/100)
  if(team.delay>0||unit.hp>=ceiling||team.stock<=0)return
  const watts=team.manual?unit.energy:unit.energy-unit.reserve*unit.spec.capacity/100
  if(watts<=0)return
  const rate=hullRepairRate(unit.spec)
  const hp=Math.min(ceiling-unit.hp,rate*dt,team.stock,watts*rate/6)
  team.live=hp>0
  unit.energy=Math.max(0,unit.energy-hp*6/rate)
  unit.hp+=hp
  team.stock-=hp
  if(!canRepair(unit))team.manual=false
}
