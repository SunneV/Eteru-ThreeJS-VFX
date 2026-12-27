import {mulberry32} from '../core/rng.js'

// The crew stays with the commander. Only confirmed actions enter the
// debrief, so previewing a ship or retreating cannot farm experience.
export const stations=['helm','gunnery','shields','reactor','repair']
export const milestones=[0,32,78,139,220,324,452,606]
const maximum=milestones.at(-1)

export function roster(saved){
  return Object.fromEntries(stations.map(key=>{
    const xp=saved?.[key]
    return [key,Number.isSafeInteger(xp)&&xp>0?Math.min(xp,maximum):0]
  }))
}

export function duty(crew,key){
  const xp=crew?.[key]??0
  let level=1
  while(level<milestones.length&&xp>=milestones[level])level++
  const from=milestones[level-1],next=milestones[level]
  return {level,xp,next,progress:next?(xp-from)/(next-from):1}
}

export function training(crew){
  const ranks=key=>duty(crew,key).level-1
  const shield=ranks('shields')
  return {
    helm:1+.036*ranks('helm'),gunnery:1+.034*ranks('gunnery'),
    shields:1+.04*shield,reactor:1+.043*ranks('reactor'),repair:1+.091*ranks('repair'),
    reflect:.024*shield,surge:.041*shield
  }
}

// Installed hardware consumes idle power even when auto fire is off.
// Leaving a hardpoint empty can therefore sustain a heavy battery.
export const standbyDraw=gun=>Math.round(gun.energy*.065*10)/10
export function applyCrew(model,crew){
  const crewStats=training(crew)
  const gross=model.output*crewStats.reactor
  const idle=model.loadout.reduce((load,gun)=>load+standbyDraw(gun),0)
  return {...model,training:crewStats,gross,idle,
    turn:model.turn*crewStats.helm,shield:Math.round(model.shield*crewStats.shields),
    cycle:model.cycle/crewStats.gunnery,output:Math.max(gross*.22,gross-idle)}
}

export function experience(battle){
  const pilot=battle.units[0]
  const activity=battle.practice??{}
  const dutyPay=14+Math.min(battle.index,7)*2
  const bonus={
    helm:Math.floor((activity.distance??0)/3+(activity.turn??0)*4),
    gunnery:activity.hits??0,shields:(activity.blocks??0)*3,
    reactor:Math.floor((activity.energy??0)/13),
    repair:Math.ceil((pilot.repair?.capacity-pilot.repair?.stock||0)*.85)+(activity.faults??0)*6
  }
  return Object.fromEntries(stations.map(key=>[key,dutyPay+Math.min(26,bonus[key])]))
}

export function commend(crew,battle){
  if(!battle.units||!crew)return
  const earned=experience(battle)
  battle.promotions=stations.map(key=>{
    const before=duty(crew,key)
    crew[key]=Math.min(maximum,before.xp+earned[key])
    const after=duty(crew,key)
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
