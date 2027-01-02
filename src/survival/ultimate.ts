import {smooth} from '../combat/math.js'
import {beginFlight} from './ultimateFx/flight.js'
import {forEachMeteor} from './ultimateFx/meteorPlan.js'
import {meteorImpact,updateRuins} from './districts.js'
import {hit} from './damage.js'
import {ultimateHint} from './spellbook.js'
import {syncShield} from './shield.js'
import {gatherEnemies} from './gravity.js'
import {ultimateTiming,ULTIMATE_WAVE_TIME,ultimateWave} from './ultimateFx/timing.js'

export function triggerUltimate(run){
  if(run.arrival)return false
  if(!run.profiles.ultimate){
    run.notify?.(ultimateHint(run))
    return false
  }
  if(run.cast||run.dash||run.modal||run.ultimaCharge<100||run.hp<=0||run.bossDefeated)return false
  run.ultimaCharge=0
  run.chargeFlow=0
  run.dashPreview=null
  run.cast={
    ...run.profiles.ultimate,x:run.x,z:run.z,age:0,seed:run.nextId++,
    ...ultimateTiming(run.ultimateId),hitIds:new Set()
  }
  if(run.cast.id==='angel')beginFlight(run,run.cast)
  run.vx=run.vz=0
  run.casts++
  run.fx?.windup(run.cast)
  return true
}

function impact(run,c){
  run.fx?.ultimate(c)
  run.mist?.emitImpulse(c.x,c.z,0,0,c.radius,3.8,0,2.4,ULTIMATE_WAVE_TIME)
  if(c.flight){
    const {stance,yaw}=c.flight
    run.x=run.prevX=stance[0]
    run.z=run.prevZ=stance[2]
    run.aimAngle=yaw
    if(run.arena)updateRuins(run)
    run.fx?.crater(c.x,c.z,c.radius*.49,c.accent)
  }
  if(c.id==='angel'&&run.shieldHitsMax){
    run.shieldHits=run.shieldHitsMax
    run.shieldCd=0
    syncShield(run)
  }else if(c.id==='gravity'){
    run.fx?.crater(c.x,c.z,c.radius*.46,c.accent)
  }else if(c.id==='pillar'){
    run.dashCharges=Math.min(run.stats.dashCharges,run.dashCharges+1)
    if(run.dashCharges===run.stats.dashCharges)run.dashTimer=0
    run.fx?.crater(c.x,c.z,c.radius*.36,c.accent)
  }
}

function landRocks(run,c,before,since){
  forEachMeteor(c,(x,z,size,time,index)=>{
    if(time<=before||time>since)return
    const radius=2.1*size
    meteorImpact(run,x,z,radius)
    run.mist?.emitImpulse(x,z,x-c.x,z-c.z,radius*1.35,1.3+size,.48,1.86,.34)
    if(index)run.fx?.blast(x,z,radius,false,'meteor')
  })
}

function sweep(run,c){
  const r=ultimateWave(c)
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||c.hitIds.has(e.id))continue
      const dx=e.x-c.x,dz=e.z-c.z
      if(dx*dx+dz*dz>r*r)continue
      c.hitIds.add(e.id)
      hit(run,e,'ultimate',Math.max(c.damage,e.barrierHp||0),dx,dz,4)
      e.stun=e.isBoss?.43:1.35
    }
  }
  for(const pool of run.threats){
    for(let i=pool.length-1;i>=0;i--){
      const p=pool[i]
      if(p.reflected||pool===run.hazards&&!p.hostile)continue
      if((p.x-c.x)**2+(p.z-c.z)**2<=r*r)pool.splice(i,1)
    }
  }
}

// The cast and shock front use real seconds. Enemies and cooldowns use scaled time.
export function advanceUltimate(run,dt){
  const c=run.cast
  const previous=c.age
  c.age+=dt
  const since=c.age-c.impact
  if(c.id==='gravity'&&previous<c.impact)gatherEnemies(run,c,previous)
  if(since<0){
    run.mist?.emitField(c.x,c.z,c.radius*0.88,-2.62,2.88,1.52)
  }else{
    if(previous<c.impact)impact(run,c)
    if(previous<=c.impact+ULTIMATE_WAVE_TIME){
      if(c.id==='meteors')landRocks(run,c,previous-c.impact,since)
      sweep(run,c)
    }
  }
  if(c.age>=c.duration){
    run.cast=null
    run.invuln=Math.max(run.invuln,0.44)
  }
  return 0.075+0.925*smooth((since-0.44)/1.02)
}
