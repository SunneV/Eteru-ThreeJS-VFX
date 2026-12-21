import {angular,sat,smooth} from '../combat/math.js'
import {castTarget} from './targeting.js'
import {wallContact} from './arena.js'
import {BEAM_SOURCE_Y} from './beamFx/profile.js'
import {ORB_HEIGHT} from './combatFx/limits.js'

const heights={beam:BEAM_SOURCE_Y,orb:ORB_HEIGHT,bolt:1.04,needles:2.55,lightning:2.28,meteor:2.43,moon_crown:1.31,amber:2.16,moonstep:1.04,furrows:.67}
const ritual=new Set(['aura','orbit','shield_parry'])
const overhead=new Set(['needles','lightning','meteor','amber'])

// A single moving anchor drives both the casting disc and the shot.
// Release locks it in world space while the last concentric marks dissipate.
function track(run,s,p,target,dt){
  const aim=target?Math.atan2(target.x-run.x,target.z-run.z):Math.atan2(run.vx,run.vz)
  s.angle=s.fresh?aim:angular(s.angle,aim,1-Math.exp(-dt*25))
  s.fresh=false
  const dx=Math.sin(s.angle),dz=Math.cos(s.angle)
  let distance=s.ground||s.id==='needles'?0:s.above?.56:.91
  if(target)distance=Math.min(distance,.4*Math.hypot(target.x-run.x,target.z-run.z))
  const y=heights[s.id]??(s.ground?.08:1.05)
  const t=wallContact(run.walls,run.x,y,run.z,run.x+dx*distance,y,run.z+dz*distance,s.id==='moon_crown'?.17:p.radius||.15)
  distance*=Math.min(1,t)
  s.x=run.x+dx*distance
  s.z=run.z+dz*distance
  s.y=y
  s.radius=(s.ground?1.32:s.above?.91:.67)*(1+.055*p.level)*(p.evolved?1.2:1)
  s.strength=smooth(s.charge)
}

export function prepareIncantation(run,id,p,dt){
  if(!p.incantation&&id!=='orbit'&&id!=='shield_parry')return true
  const s=run.sigils[id]??={id,angle:0,ground:ritual.has(id),above:overhead.has(id),
    charge:0,strength:0,release:0,fresh:true}
  if(s.release>0){
    s.release=Math.max(0,s.release-dt)
    s.strength=smooth(s.release/.21)
    s.fresh=true
    if(s.release>0&&run.cooldowns[id]>.1)return false
  }
  if(run.cast||run.dash){
    s.strength=s.charge=0
    return false
  }
  if(id==='orbit'||id==='shield_parry'){
    s.charge=id==='orbit'?.35:run.shieldFlash
    track(run,s,p,null,dt)
    return true
  }
  if(run.cooldowns[id]>p.incantation)return false
  const target=castTarget(run,id,p)
  if(!target&&id!=='aura'&&id!=='slash'){
    s.charge=Math.max(0,s.charge-dt*4)
    s.strength=smooth(s.charge)
    return false
  }
  s.charge=sat(s.charge+dt/p.incantation)
  track(run,s,p,target,dt)
  if(s.charge>0)run.mist?.emitField(s.x,s.z,s.radius,-s.charge*.7,s.charge,.26)
  return s.charge===1
}

export function releaseIncantation(run,id){
  const s=run.sigils[id]
  if(!s)return
  s.charge=0
  s.release=Math.min(.21,run.profiles[id].cooldown*.3)
  s.strength=1
  run.mist?.emitImpulse(s.x,s.z,Math.sin(s.angle),Math.cos(s.angle),s.radius*1.52,.62,.48,.9,.16)
}
