import {mulberry32} from '../core/rng.js'

// The crew stays with the commander. Only confirmed actions enter the
// debrief, so previewing a ship or retreating cannot farm experience.
export const stations=['helm','gunnery','shields','reactor','repair']
// Preserve the eight original ranks and their exact bonuses on existing saves.
// Veteran levels taper the stat gain rather than multiplying a maxed reactor.
export const milestones=[0,32,78,139,220,324,452,606]
while(milestones.length<100){
  const step=milestones.length-8
  milestones.push(milestones.at(-1)+158+Math.round(1.47*step))
}
const maximum=milestones.at(-1)

export function roster(saved?){
  return Object.fromEntries(stations.map(key=>{
    const xp=saved?.[key]
    return [key,Number.isSafeInteger(xp)&&xp>0?Math.min(xp,maximum):0]
  }))
}

export function duty(crew,key,gain=0){
  const xp=Math.min(maximum,(crew?.[key]??0)+gain)
  let level=1
  while(level<milestones.length&&xp>=milestones[level])level++
  const from=milestones[level-1],next=milestones[level]
  return {level,xp,next,progress:next?(xp-from)/(next-from):1}
}

export function training(crew){
  const ranks=key=>{
    const rank=duty(crew,key).level-1
    return rank<=7?rank:7+5.25*Math.log1p((rank-7)/40)/Math.log1p(92/40)
  }
  const shield=ranks('shields')
  return {
    helm:1+.036*ranks('helm'),gunnery:1+.034*ranks('gunnery'),
    accuracy:Math.round(.82*ranks('gunnery')),
    shields:1+.04*shield,reactor:1+.043*ranks('reactor'),repair:1+.091*ranks('repair'),
    reflect:.012*shield,surge:.0205*Math.min(shield,7)+.014*Math.max(0,shield-7)
  }
}

// Installed hardware consumes idle power even when auto fire is off.
// Leaving a hardpoint empty can therefore sustain a heavy battery.
export const reserveFraction=.22
export const extensionDraw=2.4
export function standbyDraw(gun){
  // Heavy weapons share a coolant loop. Their extra energy is mostly
  // drawn on discharge, so fitting two does not starve the whole deck.
  const base=gun.size==='L'||gun.size==='XL'?Math.min(gun.energy,24):gun.energy
  const standby=base*.065+(gun.energy-base)*.022+(gun.expansion?extensionDraw:0)
  return Math.round(standby*10)/10
}
export function applyCrew(model,crew){
  const crewStats=training(crew)
  const gross=model.output*crewStats.reactor
  const idle=model.loadout.reduce((load,gun)=>load+standbyDraw(gun),model.supportLoad??0)
  return {...model,training:crewStats,gross,idle,
    turn:model.turn*crewStats.helm,shield:Math.round(model.shield*crewStats.shields),
    cycle:model.cycle/crewStats.gunnery,output:Math.max(gross*reserveFraction,gross-idle)}
}

// The watch previews activity separately from the contract award. Neither
// is paid until settlement. Reuse its counters between bridge updates.
export const contractXP=battle=>14+Math.min(battle.index,7)*2+
  (battle.tour?Math.min(12,4+Math.floor(battle.tour/4)):0)
export function activityXP(battle,points:Partial<Record<'helm'|'gunnery'|'shields'|'reactor'|'repair',number>>={}){
  const {repair,faults,breaches}=battle.units[0]
  const activity=battle.practice??{}
  points.helm=Math.floor((activity.distance??0)/3+(activity.turn??0)*4)
  points.gunnery=activity.hits??0
  points.shields=(activity.blocks??0)*3
  points.reactor=Math.floor((activity.energy??0)/13)
  // Credit work performed, never the incoming hit. Each new job adds a
  // fault to the log and one unworked unit here until repairs have begun.
  let completed=activity.faults??0
  for(const id in faults){
    const duration=breaches?.duration[id]
    if(duration)completed-=faults[id]/duration
  }
  const restored=repair?repair.capacity-repair.stock:0
  points.repair=Math.ceil(restored*.85)+Math.floor(Math.max(0,completed)*6+1e-8)
  for(const key of stations)points[key]=Math.min(26,points[key])
  return points
}

export function experience(battle){
  const earned=activityXP(battle),pay=contractXP(battle)
  for(const key of stations)earned[key]+=pay
  return earned
}

export function commend(crew,battle){
  if(!battle.units||!crew)return
  const earned=experience(battle)
  battle.promotions=stations.map(key=>{
    const before=duty(crew,key),after=duty(crew,key,earned[key])
    crew[key]=after.xp
    return {key,...after,earned:after.xp-before.xp,advanced:after.level>before.level}
  })
}

// Keep replays deterministic. Only a working shield may intercept a round.
// A reflected projectile is never rolled again when it reaches its source.
export function guard(unit,event,seed){
  const skills=unit.spec.training
  if(!skills?.reflect||!unit.shields||event.ricochet)return ''
  const roll=mulberry32(seed+event.serial*7919)()
  if(roll<skills.reflect)return 'reflect'
  if(roll<skills.reflect+skills.surge)return 'surge'
  return ''
}
