// Fault timers are simulation seconds of work at the base crew rate.
// Either loss of power or an exhausted repair stock must still leave a
// disabled ship able to restart its systems.
export function moduleTime(unit,id){
  const left=unit.faults?.[id]
  return Number.isFinite(left)?left:0
}

export function focusRepair(unit,id){
  const team=unit.repair
  if(!team||id!==null&&(typeof id!=='string'||!moduleTime(unit,id)))return false
  team.focus=team.focus===id?null:id
  return true
}

function facing(point,x,z){
  if(!point)return -1
  const distance=Math.hypot(point.x,point.z)
  return distance?(x*point.x+z*point.z)/distance:0
}

// A broadside has two physical mounts but only one weapon circuit.
// A shot through the stern reaches the engines. A hit amidships can
// reach the generator when there is no battery facing the breach.
function struckModule(unit,side,serial){
  const angle=side*Math.PI/3,x=Math.cos(angle),z=Math.sin(angle)
  const guns=unit.spec.loadout
  let score=Math.max(.5,facing(unit.spec.generator,x,z)*.82)
  let key='reactor'
  if(side===3)return 'drive'
  let available=0
  for(let i=0;i<guns.length;i++){
    const gun=guns[(serial+i)%guns.length],id=gun.id??gun.key
    if(moduleTime(unit,id))continue
    available++
    for(const mount of gun.mounts??[]){
      const factor=facing(mount.pivot,x,z)
      if(factor>score){score=factor;key=id}
    }
  }
  return available>1?key:'reactor'
}

// Only recent hull damage through this opening can combine into a
// critical hit. Hits on another side cannot disable a healthy battery.
const breachWindow=5
const recoveryGrace=2
const criticalShare=.12
const sustainedShare=.09
function history(unit){
  return unit.breaches??={time:0,recent:[],protectedUntil:{},duration:{}}
}

function critical(unit,key,{side,damage}){
  const log=history(unit)
  if(log.protectedUntil[key]>log.time)return false
  let total=damage,hits=1
  for(const entry of log.recent)if(entry.side===side){
    total+=entry.damage
    hits++
  }
  const threshold=hits>=3?sustainedShare:criticalShare
  if(total+1e-8<unit.spec.hp*threshold){
    log.recent.push({side,damage,until:log.time+breachWindow})
    return false
  }
  log.recent=log.recent.filter(entry=>entry.side!==side)
  return true
}

export function moduleHit(unit,hit,serial=0){
  if(unit.hp<=0||!(hit.damage>0)||!Number.isInteger(hit.side)||hit.side<0||hit.side>5)return null
  const key=struckModule(unit,hit.side,serial)
  if(moduleTime(unit,key)||!critical(unit,key,hit))return null
  const shock=Math.min(1,4*hit.damage/unit.spec.hp)
  unit.faults??={}
  unit.faults[key]=5+4*shock
  history(unit).duration[key]=unit.faults[key]
  const locked=unit.lock?.gun
  if(locked&&(locked.id??locked.key)===key)unit.lock=null
  return key
}

export function hasFaults(unit){
  for(const key in unit.faults)if(moduleTime(unit,key)>0)return true
  return false
}

// One clock for the repair crew, the order panel and the battery bars.
// With manual work the displayed time assumes the present energy supply.
function cadence(unit,id){
  const skill=unit.spec.training?.repair??1
  const focus=unit.repair?.focus===id?1.6:1
  return skill*focus*(1+.045*(unit.routing[1]-2))
}

export function repairMeter(unit,id,rate){
  const left=moduleTime(unit,id)
  if(!left)return {fraction:1,seconds:0}
  const started=unit.breaches?.duration?.[id]??left
  const boost=unit.repair?.manual&&unit.energy>0?2:1
  return {fraction:Math.max(0,1-left/started),seconds:left/(rate*boost*cadence(unit,id))}
}

export function repairModules(unit,dt){
  const log=unit.breaches
  if(log){
    log.time+=dt
    while(log.recent.length&&log.recent[0].until<=log.time+1e-8)log.recent.shift()
  }
  if(!hasFaults(unit))return
  const team=unit.repair
  const manual=team?.manual?Math.min(dt,unit.energy/4):0
  if(manual>0){
    unit.energy-=manual*4
    team.live=true
  }
  for(const id in unit.faults){
    const focus=team?.focus===id
    const left=unit.faults[id]-(dt+manual)*cadence(unit,id)
    if(left>1e-8)unit.faults[id]=left
    else{
      delete unit.faults[id]
      const state=history(unit)
      delete state.duration[id]
      state.protectedUntil[id]=state.time+recoveryGrace
      if(focus)team.focus=null
    }
  }
}
