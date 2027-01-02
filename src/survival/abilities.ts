import {touchesTrail} from './dashGround.js'
import {advanceFurrows,cleave} from './volleys/furrows.js'
import {advanceRain,rain} from './volleys/amber.js'
import {advanceCrowns,crown} from './volleys/crown.js'
import {advanceLunar,moonstep} from './volleys/lunar.js'
import {sat} from '../combat/math.js'
import {MAX_HAZARDS,TAU,nearest} from './arena.js'
import {prepareIncantation,releaseIncantation} from './incantations.js'
import {advanceBeams,channel} from './rays.js'
import {advanceWaves,fireWaves} from './crescent.js'
import {hit,hurt,strikeArea} from './damage.js'
import {advanceReap,startReap} from './scythe.js'
import {advanceMelee,chain,startCombo} from './melee.js'
import {meteorImpact} from './districts.js'
import {meteorLandingHeight} from './ultimateFx/meteorPlan.js'
import {castTarget,updateAttackCenter} from './targeting.js'
import {advancePulses,imbue,pulse} from './shockwaves.js'
import {windUp} from './primary.js'
import {dashProgress} from './movement.js'
import {moveProjectiles,raiseNeedles,shootArrows,shootFire} from './projectiles.js'

export function danger(run,source,x,z,radius,delay,damage,hazardType='boss_meteor'){
  if(run.hazards.length>=MAX_HAZARDS)return
  run.hazards.push({hazardType,source,x,z,radius,damage,delay,t:0,hostile:true})
}

function callStrikes(run,id,p,target){
  run.selected.clear()
  for(let i=0;i<p.count&&run.hazards.length<MAX_HAZARDS;i++){
    const e=i?nearest(run,run.x,run.z,p.range,run.selected):target
    if(!e)break
    run.selected.add(e.id)
    const lead=id==='meteor'?0.48:0.19
    run.hazards.push({
      hazardType:id,x:e.x+(e.vx||0)*lead,z:e.z+(e.vz||0)*lead,origin:e,
      damage:p.damage,radius:p.radius,t:0,delay:p.delay+0.07*i,evolved:p.evolved,jumps:p.jumps,ignite:p.ignite
    })
  }
}

function detonate(run,h){
  const {x,z,radius,damage,hazardType:id}=h
  const electric=id==='lightning'||id==='hex'
  const {fx,mist}=run
  if(electric){
    fx?.lightning(x,z)
    mist?.emitProjectile(x,8,z,x,0,z,0.28*radius,35,2)
  }else if(fallingRock(h))meteorImpact(run,x,z,radius)
  else if(id!=='quake')fx?.crater(x,z,radius)
  fx?.blast(x,z,radius,electric,fallingRock(h)?'meteor':'earth')
  fx?.ring(x,z,radius,electric?'#85d5ff':h.hostile?'#ff5362':'#ffb563')
  mist?.emitImpulse(x,z,0,0,radius,1+radius*0.34,0,electric?-2.3:1.55,0.43)
  if(h.hostile){
    if(Math.hypot(run.x-x,run.z-z)<radius)hurt(run,damage,h.source,0,0)
    return
  }
  if(id==='lightning')chain(run,h.origin,h.jumps,damage*(h.evolved?0.76:0.44),id)
  strikeArea(run,id,x,z,radius,damage,electric?0.95:1.65,h.ignite&&!h.echo)
  if(id==='meteor'&&h.evolved&&!h.echo){
    h.echo=true
    h.radius*=1.24
    h.damage*=0.75
    h.delay=0.36
    h.t=0
    return true
  }
}

export function hazardPosition(h){
  const u=sat(h.t/h.delay)
  const floor=meteorLandingHeight(h)
  h.height=floor+10*(1-u*u)
  h.offset=0.42*(h.height-floor)
}

export function fallingRock(h){
  return !h.echo&&(h.hazardType==='meteor'||h.hazardType==='boss_meteor')
}

function advanceHazards(run,dt){
  for(let i=run.hazards.length-1;i>=0;i--){
    const h=run.hazards[i]
    if(fallingRock(h)){
      hazardPosition(h)
      const y=h.height,x=h.x+h.offset
      h.t+=dt
      hazardPosition(h)
      run.mist?.emitProjectile(x,y,h.z,h.x+h.offset,h.height,h.z,h.radius*0.28,24,2)
    }else h.t+=dt
    if(h.t>=h.delay&&!detonate(run,h))run.hazards.splice(i,1)
  }
}

function orbit(run,p,dt){
  const blades=run.orbit
  const sweep=p.cycle?1-sat(run.cooldowns.orbit/p.cycle):1
  const reach=1-.77*Math.sin(Math.PI*sat(sweep/.46))**2
  run.orbitAngle=(run.orbitAngle+dt*p.speed)%TAU
  for(let i=0;i<p.count;i++){
    const b=blades[i]??={}
    const inner=p.evolved&&i%2===1
    const ringCount=p.evolved?(inner?Math.floor(p.count/2):Math.ceil(p.count/2)):p.count
    const direction=inner?-1:1
    const a=run.orbitAngle*direction+TAU*(p.evolved?Math.floor(i/2):i)/ringCount
    b.inner=inner
    b.spin=((b.spin??i*.42)+dt*(7+p.speed*1.52)*direction)%TAU
    const x=Math.cos(a),z=Math.sin(a)
    b.angle=a
    b.radius=p.range*(inner?0.57:1)*reach
    b.size=p.radius
    b.x=run.x+x*b.radius+(p.cycle?run.attackCenter.x:0)
    b.z=run.z+z*b.radius+(p.cycle?run.attackCenter.z:0)
    const {x:bx,z:bz}=b
    run.mist?.emitRotor?.(bx,bz,-z*direction,x*direction,p.radius,p.speed*direction)
    for(const list of run.collisionLists){
      for(const e of list){
        if(e.hp<=0||e.barrierBroken||e.orbitCd>0)continue
        if((e.x-bx)**2+(e.z-bz)**2>(e.radius+p.radius)**2)continue
        hit(run,e,'orbit',p.damage,x,z,0.67)
        e.orbitCd=p.cooldown
      }
    }
  }
  blades.length=p.count
}

function trails(run,dt){
  for(let i=run.dashes.length-1;i>=0;i--){
    const d=run.dashes[i]
    if(run.dash!==d)d.age+=dt
    if(d.age>=d.life){run.dashes.splice(i,1);continue}
    if(!d.element||dashProgress(d)<1)continue
    d.nextTick-=dt
    if(d.nextTick<=0){
      d.nextTick+=.36
      if(d.segments){
        for(const s of d.segments)run.mist?.emitBlade(s.ax,.21,s.az,s.bx,.25,s.bz,s.bx-s.ax,s.bz-s.az,d.radius)
      }else run.mist?.emitBlade(d.ax,.21,d.az,d.bx,.25,d.bz,d.bx-d.ax,d.bz-d.az,d.radius)
    }
    const contact=d.lastTouch??=new Map()
    for(const e of run.enemies){
      if(contact.get(e.id)>d.age||!touchesTrail(run.walls,d,e))continue
      contact.set(e.id,d.age+.36)
      imbue(e,d.element,d.damage)
      hit(run,e,'dash',d.damage,e.x-d.bx,e.z-d.bz,d.element==='earth'?0.68:0.12)
    }
  }
}

function cast(run,id,p){
  if(id==='slash'){
    startCombo(run,p)
    return true
  }
  if(id==='aura'){
    startReap(run,p)
    return true
  }
  const target=castTarget(run,id,p)
  if(!target)return false
  if(id==='orb')shootFire(run,p,target)
  else if(id==='bolt')shootArrows(run,p,target)
  else if(id==='needles')raiseNeedles(run,p,target)
  else if(id==='beam')channel(run,p,target)
  else if(id==='wave')fireWaves(run,p,target)
  else if(id==='furrows')cleave(run,p,target)
  else if(id==='amber')rain(run,p,target)
  else if(id==='moon_crown')crown(run,p,target)
  else if(id==='moonstep')moonstep(run,p,target)
  else callStrikes(run,id,p,target)
  run.fx?.cast(id)
  return true
}

export function advanceAbilities(run,dt){
  for(const id in run.weapons){
    const p=run.profiles[id]
    run.cooldowns[id]=Math.max(0,run.cooldowns[id]-dt)
    if(p.cycle)updateAttackCenter(run,p,dt)
    const ready=windUp(run,id,p,dt)&&prepareIncantation(run,id,p,dt)
    if(p.cycle&&ready&&!run.cooldowns[id]){
      run.basic.fired=true
      run.cooldowns[id]=p.cycle
      if(id==='shield_parry')pulse(run,run.x+run.attackCenter.x,run.z+run.attackCenter.z,'sun',p)
      else run.fx?.cue('swing',0,1.38)
    }
    if(id==='shield_parry')continue
    if(id==='orbit'){orbit(run,p,dt);continue}
    if(!ready||run.dash||run.cast||run.cooldowns[id]>0)continue
    if(p.release)run.basic.fired=true
    if(cast(run,id,p)){
      releaseIncantation(run,id)
      run.cooldowns[id]=p.cooldown
    }
  }
  if(run.pulses.length)advancePulses(run,dt)
  if(run.reap.active)advanceReap(run,dt)
  if(run.profiles.slash)advanceMelee(run,dt)
  advanceWaves(run,dt)
  advanceBeams(run,dt)
  trails(run,dt)
  moveProjectiles(run,dt)
  advanceHazards(run,dt)
  if(run.furrows.length)advanceFurrows(run,dt)
  if(run.amber.length)advanceRain(run,dt)
  if(run.crowns.length||run.wardBlades.length)advanceCrowns(run,dt)
  if(run.lunar.length||run.afterimage||run.shades.length)advanceLunar(run,dt)
}
