import {sweepDirection} from './targeting.js'
import {hurtRadius} from './enemyWard.js'
import {sat,smooth} from '../combat/math.js'
import {TAU,wallContact} from './arena.js'
import {hit} from './damage.js'
import {heal} from './entities.js'

export const scytheLead=.68
export const scytheFade=.14

export function createReap(){
  const result={active:false,age:0,turn:0,progress:0,bearing:0,hits:0,hitIds:new Set()}
  return result as typeof result & {start?:number}
}

export function startReap(run,profile){
  const g=run.reap
  g.profile=profile
  g.active=true
  g.start=sweepDirection(run,'aura')+scytheLead
  g.bearing=g.start
  g.age=g.turn=g.hits=g.progress=0
  g.hitIds.clear()
  run.fx?.reap?.(0)
}

// Match the visible leading edge even across a long frame or a wrap at ±π.
function cut(run,g,from,to){
  const {range,damage,knockback,evolved}=g.profile
  const {x,z}=run
  const sin=Math.sin(g.bearing),cos=Math.cos(g.bearing)
  const reach=range*(.97+.03*Math.sin(Math.PI*to))
  const middle=g.start-(from+to)*Math.PI,half=(to-from)*Math.PI
  run.mist?.emitBlade(x+.48*sin,.79,z+.48*cos,x+reach*sin,.78,z+reach*cos,
    -cos*reach,sin*reach,.89+.07*g.profile.level)
  run.mist?.emitField(x,z,range,.38,-1.47,.15)
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||g.hitIds.has(e.id))continue
      const dx=e.x-x,dz=e.z-z
      const d=Math.hypot(dx,dz)
      const r=hurtRadius(e)
      if(d>range+r)continue
      const offset=middle-Math.atan2(dx,dz)
      const miss=Math.abs(Math.atan2(Math.sin(offset),Math.cos(offset)))
      const pad=Math.asin(Math.min(1,(r+.12)/Math.max(.01,d)))
      if(d>r+.25&&miss>half+pad)continue
      if(wallContact(run.walls,x,.83,z,e.x,.83,e.z)<1)continue
      g.hitIds.add(e.id)
      // The hook sweeps tangentially while the broad edge pushes outwards.
      hit(run,e,'aura',damage,dx-.52*dz,dz+.52*dx,knockback)
      if(e.chestType)continue
      g.hits++
      if(g.hits===1||g.hits===4){
        run.fx?.reapHit?.(dx,dz,g.hits===4)
        run.mist?.emitImpulse(e.x,e.z,dx,dz,1.3+range*.1,1.35,.76,-1.1,.22)
      }
      if(run.hero.id==='witch'&&g.hits===2)heal(run,.18)
      if(evolved&&g.hits===4)heal(run,.24)
    }
  }
}

export function advanceReap(run,dt){
  const g=run.reap
  if(!g.active)return
  const {duration,count}=g.profile
  g.age+=dt
  const u=sat(g.age/duration)
  const from=g.progress
  g.progress=u*.59+smooth(u)*.41
  g.bearing=g.start-g.progress*TAU
  if(from<1)cut(run,g,from,g.progress)
  if(g.age>=duration&&g.turn+1<count){
    g.age-=duration
    g.turn++
    g.progress=0
    g.hitIds.clear()
    run.fx?.reap?.(g.turn)
  }
  if(g.age>=duration+scytheFade)g.active=false
}
