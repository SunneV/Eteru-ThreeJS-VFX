import {nearest,wallContact} from '../arena.js'
import {leaveShade,advanceShades} from './shades.js'
import {hit} from '../damage.js'
import {fly,lift,living,release,trajectory} from './flight.js'

const CAP=40

function aim(s,run){
  const {cast,p}=s
  if(!living(cast.target))cast.target=nearest(run,s.x,s.z,p.range)
  if(!cast.target)return false
  s.target=cast.target
  release(s,s.target.x,.8,s.target.z)
  run.fx?.cue('spectral',run.fx.pan(s.x,s.z),.96+.047*(s.index%6))
  return true
}

function arrow(run,cast,x,z,index,delay,bonus=false){
  if(run.lunar.length>=CAP)return
  const s=trajectory('moonstep','spiral',cast.p,cast.target,delay,index)
  s.cast=cast
  s.roll=index%2?Math.PI:0
  s.bonus=bonus
  lift(s,x,1.04,z)
  run.lunar.push(s)
  if(index>0)leaveShade(run,s)
}

export function moonstep(run,p,target){
  const angle=Math.atan2(target.x-run.x,target.z-run.z)
  const cast={target,p,marked:null}
  const origin=run.sigils.moonstep||run
  arrow(run,cast,origin.x,origin.z,0,0)
  for(let i=1;i<p.count;i++){
    const side=run.shadeSide*(i%2===1?1:-1)*Math.min(3.2,1.85+Math.ceil(i*.5)*.44)
    const x=run.x+Math.cos(angle)*side,z=run.z-Math.sin(angle)*side
    const t=Math.max(0,Math.min(1,wallContact(run.walls,run.x,.9,run.z,x,.9,z,.24))-.055)
    arrow(run,cast,run.x+(x-run.x)*t,run.z+(z-run.z)*t,i,p.window+p.interval*(i-1))
  }
  if(p.traps)run.shadeSide*=-1
  run.afterimage={cast,remaining:p.window}
}

export function echoDash(run){
  const step=run.afterimage
  if(!step||step.remaining<=0)return
  const {cast}=step
  arrow(run,cast,run.x,run.z,cast.p.count,.085,true)
  run.afterimage=null
}

function pin(run,s,e){
  const {cast,p}=s
  const marked=e===cast.marked
  cast.marked=e
  if(s.index>0&&p.refund&&run.dashCharges<run.stats.dashCharges){
    run.dashTimer=Math.min(run.profiles.dash.cooldown,run.dashTimer+p.refund)
    run.mist?.emitField(run.x,run.z,1.05,-.96,-1.7,.295)
  }
  if(marked&&!e.isBoss&&!e.chestType)e.stun=Math.max(e.stun,p.evolved?.71:.29)
  hit(run,e,s.id,p.damage*(marked?p.repeat:1),e.x-s.origin.x,e.z-s.origin.z,marked?1.12:.45)
  if(marked||s.bonus)run.fx?.ring(e.x,e.z,p.radius*6.2,'#90dcff')
}

export function advanceLunar(run,dt){
  if(run.shades.length)advanceShades(run,dt)
  if(run.afterimage&&(run.afterimage.remaining-=dt)<=0)run.afterimage=null
  for(let i=run.lunar.length-1;i>=0;i--){
    const s=run.lunar[i]
    s.age+=dt
    if(!s.flight){
      if(s.age<s.launch)continue
      if(!aim(s,run)){run.lunar.splice(i,1);continue}
    }
    if(living(s.target))s.end.set(s.target.x,.8,s.target.z)
    if(!fly(run,s,dt))continue
    const e=s.targetHit
    if(e)pin(run,s,e)
    run.mist?.emitImpulse(s.x,s.z,0,0,s.radius*6,.64,0,1.55,.18)
    run.lunar.splice(i,1)
  }
}
