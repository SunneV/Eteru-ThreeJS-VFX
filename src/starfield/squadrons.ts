import {moduleTime} from './damage.js'
import {launchBays,launchDelay,returnTime,sortieArc,sortieOffset} from './sortiePath.js'
import {flakLevels,interceptFighter} from './pointDefense.js'
import {distance} from './tactics.js'

export {flakLevels}
export const rebuildSeconds=12
const section=3,releaseDelay=1.8
const vector=()=>({x:0,y:0,z:0})

// Small, serializable flight records. Only the renderer owns Three objects.
export function flightDeck({key,wings:capacity}){
  if(!capacity)return null
  const planes=Array.from({length:capacity},(_,slot)=>({
    slot,hp:2,airborne:false,readyAt:-Infinity,point:vector(),drift:vector()
  }))
  const bays=launchBays(key).map(local=>({local,start:vector(),rail:vector(),offset:vector()}))
  return {planes,bays,end:vector(),queue:[],work:0,next:0}
}

export function getWingStatus(unit){
  const deck=unit.hangar,flak=unit.spec.flak??0
  const capacity=deck?.planes.length??0,lost=deck?.queue.length??0
  let airborne=0
  if(deck)for(const plane of deck.planes)if(plane.airborne)airborne++
  return {capacity,ready:capacity-lost-airborne,airborne,lost,rebuild:(deck?.work??0)/rebuildSeconds,
    flak,reload:flak?1-unit.flakWait/flakLevels[flak].delay:0}
}

// One fabrication line per carrier. A repaired craft waits on deck until
// the next launch instead of appearing halfway through a firing pass.
function rebuild(deck,time,dt){
  if(!deck.queue.length)return
  deck.work+=dt
  if(deck.work+1e-8<rebuildSeconds)return
  const plane=deck.planes[deck.queue.shift()]
  plane.hp=2
  plane.readyAt=time
  deck.work=deck.queue.length?Math.max(0,deck.work-rebuildSeconds):0
}

function approach(unit,target,time,dt){
  const {bays,end,planes}=unit.hangar
  const c=Math.cos(unit.heading),s=Math.sin(unit.heading)
  end.x=target.x;end.y=target.y;end.z=target.z
  for(const {local,start,rail,offset} of bays){
    start.x=unit.x+c*local.x-s*local.z
    start.y=unit.y+local.y
    start.z=unit.z+s*local.x+c*local.z
    rail.x=c*local.speed
    rail.z=s*local.speed
    sortieOffset(start,end,offset)
  }
  for(const plane of planes){
    if(!plane.hp||plane.readyAt>unit.wingTime)continue
    const departure=unit.wingTime+launchDelay(plane.slot)
    const arrival=returnTime(departure,target.deadAt)
    if(time<departure||time>=arrival){
      if(plane.airborne)plane.hp=2
      plane.airborne=false
      continue
    }
    const {point,drift}=plane
    const {x,y,z}=point
    sortieArc(point,plane.slot,time,bays[plane.slot%2],end,target,departure,arrival)
    const rate=plane.airborne?1/dt:0
    drift.x=(point.x-x)*rate
    drift.y=(point.y-y)*rate
    drift.z=(point.z-z)*rate
    plane.airborne=true
  }
}

function fly(battle,unit,dt){
  const {time,units}=battle,deck=unit.hangar
  rebuild(deck,time,dt)
  if(time>=unit.sortie&&deck.queue.length<deck.planes.length&&!moduleTime(unit,'reactor')){
    const target=units[unit.id?0:battle.target]
    if(target.hp>0&&distance(unit,target)<55){
      unit.sortie=time+8
      unit.wingTime=time
      unit.wingTarget=target.id
      deck.next=0
      battle.events.push({type:'launch',source:unit.id,target:target.id,time})
    }
  }
  const target=units[unit.wingTarget]
  if(target)approach(unit,target,time,dt)
}

// Update every flight before taking any shot. Escorts protect their allies
// and both sides can interrupt an incoming section on the release tick.
export function flySquadrons(battle,dt){
  for(const unit of battle.units)if(unit.hp>0&&unit.hangar)fly(battle,unit,dt)
  for(const unit of battle.units)if(unit.hp>0&&unit.spec.flak)interceptFighter(battle,unit,dt)
}

export function releaseSection(unit,time){
  const deck=unit.hangar,first=deck.next
  if(first>=deck.planes.length||time-unit.wingTime<releaseDelay+launchDelay(first))return
  const fighters=[]
  deck.next=Math.min(first+section,deck.planes.length)
  for(let i=first;i<deck.next;i++)if(deck.planes[i].airborne)fighters.push(i)
  // Split the original payload between sections. Every loss costs its own
  // share of the salvo, including in an incomplete final section.
  if(fighters.length)return {fighters,power:fighters.length*(.15+.5/deck.planes.length)}
}
