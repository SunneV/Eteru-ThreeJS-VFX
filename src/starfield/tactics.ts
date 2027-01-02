import {limits,repairHull} from './power.js'
import {moduleTime} from './damage.js'
import {absorbField,fieldFor,fieldPressure,regrow} from './fieldTypes.js'

export const TAU=Math.PI*2
export const sectorAngle=TAU/6
export const degrees=Math.PI/180
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const angleTo=(from,to)=>Math.atan2(to.z-from.z,to.x-from.x)
export const distance=(from,to)=>Math.hypot(to.z-from.z,to.x-from.x)
export const bearing=(from,to)=>wrap(angleTo(from,to)-from.heading)
export const sectorAt=relative=>(Math.floor(wrap(relative)/sectorAngle+.5)+6)%6
export const facing=(from,to)=>sectorAt(bearing(from,to))
export const cycle=(unit,gun)=>gun.delay*unit.spec.cycle*limits(unit).cycle

// Pick one physical barrel. Opposite and overlapping arcs on the same
// battery share energy and reload, never a second simultaneous shot.
export function firingMount(gun,relative,track=false){
  let selected=null,best=Infinity
  for(const mount of gun.mounts){
    const offset=Math.abs(wrap(relative-mount.center))
    const excess=offset-mount.half
    const score=excess<=1e-8?offset:track?Math.PI+excess:Infinity
    if(score<best){
      best=score
      selected=mount
    }
  }
  return selected
}
export const firingLine=(gun,relative)=>firingMount(gun,relative)!==null

export function obstruction(unit,target,gun){
  if(!target||target.hp<=0)return 'noTarget'
  const d=distance(unit,target)
  if(d<gun.min)return 'near'
  if(d>gun.range)return 'far'
  if(!firingLine(gun,bearing(unit,target)))return 'turn'
  const id=gun.id??gun.key
  if(moduleTime(unit,id)>0)return 'fault'
  if(unit.wait[id]>0)return 'reload'
  if(unit.energy<gun.energy)return 'power'
  return ''
}

export function powerTick(unit,dt){
  const {spec}=unit
  const mode=limits(unit)
  const budget=spec.output*mode.output
  let available=unit.energy+dt*budget
  unit.boost=Math.max(0,unit.boost-dt)
  unit.scan=Math.max(0,unit.scan-dt)
  unit.scanned=Math.max(0,unit.scanned-dt)
  unit.warm=Math.max(0,unit.warm-dt)
  unit.recoil=Math.max(0,unit.recoil-dt*3)
  for(const gun of spec.loadout){
    const id=gun.id??gun.key
    unit.wait[id]=Math.max(0,unit.wait[id]-dt)
  }
  for(let i=0;i<6;i++){
    unit.cool[i]=Math.max(0,unit.cool[i]-dt)
    unit.flash[i]=Math.max(0,unit.flash[i]-dt*1.95)
    if(!unit.shields||unit.cool[i]>0)continue
    const points=Math.min(spec.shield-unit.sectors[i],dt*spec.shield*.067*mode.restore,available/mode.fieldCost)
    if(points<=0)continue
    unit.sectors[i]+=points
    available=Math.max(0,available-points*mode.fieldCost)
  }
  unit.energy=Math.min(spec.capacity,available)
  repairHull(unit,dt)
}

export const reinforceCost=18
export function canReinforce(unit,sector){
  return Number.isInteger(sector)&&sector>=0&&sector<6&&unit.shields&&unit.boost<=0&&
    unit.energy>=reinforceCost&&unit.sectors[sector]<unit.spec.shield*1.5
}

export function reinforce(unit,sector){
  if(!canReinforce(unit,sector))return false
  unit.sectors[sector]=Math.min(unit.spec.shield*1.5,unit.sectors[sector]+unit.spec.shield*.65)
  unit.energy-=reinforceCost
  unit.cool[sector]=0
  unit.flash[sector]=1
  unit.boost=4.5
  return true
}

export function impact(unit,from,gun,power,side=facing(unit,from)){
  const shield=unit.shields&&unit.sectors[side]>0
  const multiplier=power*(unit.scanned>0?1.26:1)
  const field=fieldFor(unit.spec.fieldType)
  const strength=multiplier*gun.shield*(shield?fieldPressure(field,gun,side,unit):1)
  const delay=4.7*field.delay
  const absorbed=shield?absorbField(unit,side,gun,field,strength,delay):0
  const broken=shield&&unit.sectors[side]===0
  // A subsequent light hit must not clear an existing recharge lock.
  const lock=shield&&gun.payload==='quench'?2.5:0
  unit.cool[side]=Math.max(unit.cool[side],(broken?7.2*field.delay:delay)+lock)
  unit.flash[side]=1
  const damage=gun.hull*multiplier*(strength>0?1-absorbed/strength:1)
  unit.hp=Math.max(0,unit.hp-damage)
  if(unit.repair&&damage>0)unit.repair.delay=.85
  unit.recoil=clamp(.19+damage*.021+(broken?.38:0),0,1.3)
  const baseResult={shield,broken,side,absorbed,damage}
  const result:typeof baseResult & {origin?:{x:number,y:number,z:number},ability?:string,fault?:string}=baseResult
  if(broken&&regrow(unit,side,field))result.ability='surge'
  return result
}
