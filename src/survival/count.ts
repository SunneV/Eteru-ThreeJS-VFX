import {hurt} from './damage.js'
import {raiseWard} from './enemyWard.js'
import {sat} from '../combat/math.js'

import {castTime,phases,TIDE_RADIUS,TIDE_WIDTH} from './patterns.js'

export function advancePhase(run,e){
  if(e.windup>0||e.lungeTimer>0||run.cast||run.tides.length)return
  const next=phases[e.stage+1]
  if(!next||e.hp<=0||e.hp>e.maxHp*next.threshold)return
  e.stage++
  e.pattern=0
  e.recovery=.33
  e.teleCd=.36
  e.stun=0
  raiseWard(e,next.ward)
  run.fx?.cue('warning')
  run.fx?.ring(e.x,e.z,e.wardRadius*1.6,'#ff3157')
  run.mist?.emitImpulse(e.x,e.z,0,0,e.wardRadius*2.2,2.1,0,2.4,.51)
}

export function startTide(e){
  const final=e.stage===2
  e.windup=e.windupMax=castTime('tide',true,e.stage)
  e.teleRadius=TIDE_RADIUS
  e.gap=e.teleAngle+(e.tideSide?1:-1)*(final?.83:.72)
  e.tideSide=!e.tideSide
  e.opening=final?.39:.49
}

export function releaseTide(run,e){
  const duration=e.stage===2?1.12:1.36
  run.tides.push({x:e.x,z:e.z,angle:e.gap,opening:e.opening,age:0,duration,
    radius:0,limit:e.teleRadius,damage:e.damage+1,source:e.name,passed:false})
  run.fx?.cue('waveCut')
  run.mist?.emitImpulse(e.x,e.z,0,0,e.teleRadius,2.1,0,-1.7,duration)
}

// A quadratic front matches the mist solver's expanding pressure pulse.
// Resolve a swept crossing once, including iframes or crossing the gap.
// Standing in its wake must never cost a second shield layer.
export function advanceTides(run,dt){
  if(run.bossDefeated)run.tides.length=0
  for(let i=run.tides.length-1;i>=0;i--){
    const t=run.tides[i]
    const before=t.radius
    t.age+=dt
    t.radius=t.limit*(1-(1-sat(t.age/t.duration))**2)
    if(!t.passed){
      const dx=run.x-t.x,dz=run.z-t.z
      const d=Math.hypot(dx,dz)
      if(d<=t.radius+TIDE_WIDTH){
        const safe=dx*Math.sin(t.angle)+dz*Math.cos(t.angle)>d*Math.cos(t.opening)
        if(!safe&&d>=before-TIDE_WIDTH)hurt(run,t.damage,t.source,-dx,-dz,null,true)
        t.passed=true
      }
    }
    if(t.age>=t.duration)run.tides.splice(i,1)
  }
}
