import {liftEnemy} from './launch.js'
import {wallContact} from './arena.js'
import {chill} from './conditions.js'
import {sat} from '../combat/math.js'
import {hit,ignite} from './damage.js'
import {hurtRadius} from './enemyWard.js'
import {ELEMENTS} from './data.js'

// The maximum legal overlap is two early waves, two pairs waiting at
// portals and one shield pulse. Each front owns its own contact history.
export const MAX_PULSES=10

// Gameplay, audio, particles and the landing preview read one pulse definition.
export const fronts={
  sun:{color:'#ffce55',source:'shield_parry',spin:.32,kick:.16,solar:true},
  aftershock:{color:'#7af2ff',source:'dash',spin:1.26,kick:.16,loft:.46},
  undertow:{color:'#bc87ff',source:'dash',kick:.09},
  collapse:{color:'#eea9ff',source:'dash',spin:-2.16,kick:.23,loft:.53,twin:true}
}

export function pulse(run,x,z,cue,profile,element=null,offset=0){
  if(!profile||run.pulses.length>=MAX_PULSES)return
  const {range,damage,duration=.32,force=1.16,inward=false,delay=0}=profile
  const front=fronts[cue]
  const tone=ELEMENTS[element]?.accent||front.color
  run.pulses.push({x,z,cue,front,element,tone,rank:profile.rank||1,age:-delay-offset,range,radius:inward?range:0,
    duration,delay,damage,force,inward,source:front.source,seen:new Set(),started:false})
}

function start(run,b){
  b.started=true
  run.fx?.pulse?.(b)
  if(!b.inward)run.mist?.emitImpulse(b.x,b.z,0,0,b.range*1.1,b.force*1.37,0,
    b.front.spin,b.duration)
}

export function imbue(e,element,damage){
  if(e.chestType||e.ward>0)return
  if(element==='fire')ignite(e,damage*.21,'dash')
  else if(element==='ice')chill(e,1.45,.35)
  else if(element==='earth'&&!e.isBoss)e.stun=Math.max(e.stun,.18)
}

function sweep(run,b){
  const u=sat(b.age/b.duration)
  const before=b.radius
  b.radius=b.range*(b.inward?1-u*u:1-(1-u)**2)
  const outer=Math.max(before,b.radius),inner=Math.min(before,b.radius)
  if(b.inward)run.mist?.emitField(b.x,b.z,b.radius+.32,-2.63*b.force,-2.49*b.force,.21)
  const sense=b.inward?-1:1
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||b.seen.has(e.id))continue
      const dx=e.x-b.x,dz=e.z-b.z,r=hurtRadius(e)
      const d2=dx*dx+dz*dz
      if(d2>(outer+r)**2||inner>r&&d2<(inner-r)**2)continue
      if(wallContact(run.walls,b.x,.26,b.z,e.x,.26,e.z)<1)continue
      b.seen.add(e.id)
      if(b.element)imbue(e,b.element,b.damage)
      const blast=b.front.loft
      const force=b.force*(b.element==='earth'?1.25:1)
      const centered=blast&&d2<.0001
      hit(run,e,b.source,b.damage,centered?Math.sin(e.phase):sense*dx,centered?Math.cos(e.phase):sense*dz,force)
      if(blast)liftEnemy(e,blast,b.rank)
    }
  }
}

export function advancePulses(run,dt){
  for(let i=run.pulses.length-1;i>=0;i--){
    const b=run.pulses[i]
    b.age+=dt
    if(b.age<0)continue
    if(!b.started)start(run,b)
    sweep(run,b)
    if(b.age>=b.duration)run.pulses.splice(i,1)
  }
}
