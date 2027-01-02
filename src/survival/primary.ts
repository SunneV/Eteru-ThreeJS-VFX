import {clipPeak} from '../actors/clips.js'
import {castTarget} from './targeting.js'

export const attacks={
  orb:{clip:'staff_thrust_fire',from:0,to:1},
  bolt:{clip:'bow_draw_release',from:.255,to:.695},
  needles:{clip:'orbit_chant_poise',from:.07,to:.95},
  orbit:{clip:'twin_vortex_brace',from:.04,to:.91},
  lightning:{clip:'ultimate_sun_charge',from:.24,to:.94},
  beam:{clip:'staff_cast_beam',from:.09,to:.87},
  wave:{clip:'sword_rising_cut',from:.09,to:.92},
  meteor:{clip:'staff_slam_ground',from:.06,to:.95},
  shield_parry:{clip:'guard_raise',from:.015,to:.94},
  furrows:{clip:'sword_overhead_cleave',from:.08,to:.93},
  amber:{clip:'aerial_dive_cast',from:.39,to:.98},
  moon_crown:{clip:'singularity_palm_cast',from:.03,to:.96},
  moonstep:{clip:'bow_draw_release',from:.16,to:.88},
  aura:{clip:'sword_horizontal_slash',from:.12,to:.96}
}

export function clipTime(id,t){
  const a=attacks[id]
  return a?a.from+(a.to-a.from)*t:t
}

export function basicTiming(id,p){
  const a=attacks[id]
  if(!a)return
  const duration=Math.min(id==='meteor'?.67:id==='furrows'?.55:.46,(p.cycle||p.cooldown)*.79)
  p.motion=duration
  p.hold=id==='beam'?p.duration:0
  p.release=duration*(clipPeak(a.clip)-a.from)/(a.to-a.from)
}

// Hold the authored peak through a channel, then play the follow-through.
export function castPhase(basic){
  const hold=basic.hold||0
  const pause=Math.min(hold,Math.max(0,basic.age-basic.release))
  return Math.min(1,(basic.age-pause)/(basic.duration-hold))
}

// Keep the same animation phase through a draft. Firing follows the clip
// peak even if a target only appears after the cooldown has expired.
export function windUp(run,id,p,dt){
  if(!p.release)return true
  if(run.cast||run.dash){
    run.basic=null
    return false
  }
  let b=run.basic
  if(b&&b.age>=b.duration)run.basic=b=null
  if(!b&&run.cooldowns[id]<=p.release){
    if(id!=='aura'&&!castTarget(run,id,p))return false
    run.basic=b={age:0,duration:p.motion+p.hold,hold:p.hold,release:p.release,fired:false}
  }
  if(!b)return false
  b.age+=dt
  return !b.fired&&b.age>=b.release
}
