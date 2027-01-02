import {angular,sat} from '../combat/math.js'
import {MAX_ARROWS,MAX_HAZARDS,MAX_NEEDLES,TAU,discContact,nearest,wallContact} from './arena.js'
import {MAX_ENEMY_ORBS,MAX_FIRE_ORBS,ORB_HEIGHT,shieldReach} from './combatFx/limits.js'
import {hit,hurt,strikeArea} from './damage.js'
import {firstContact} from './targeting.js'
import {computeMagicArrowPlan} from './stats.js'

export function shootEnemy(run,e,angle,speed=5.4,radius=0.25,guided=false){
  if(run.enemyOrbs.length>=MAX_ENEMY_ORBS)return
  run.enemyOrbs.push({
    x:e.x,y:ORB_HEIGHT,z:e.z,vx:speed*Math.sin(angle),vz:speed*Math.cos(angle),
    age:0,life:guided?6:4.2,radius,guided,speed,stall:0,damage:e.isElite?3:2,source:e.name,reflected:false
  })
  run.fx?.cue('hostile',run.fx.pan?.(e.x,e.z))
}

export function shootFire(run,p,target){
  const {x,z}=run.sigils.orb||run
  const angle=Math.atan2(target.x-x,target.z-z)
  const spread=Math.min(0.35,1.3/p.count)
  for(let i=0;i<p.count&&run.fireOrbs.length<MAX_FIRE_ORBS;i++){
    const a=angle+(i-(p.count-1)/2)*spread
    run.fireOrbs.push({
      x,y:ORB_HEIGHT,z,vx:p.speed*Math.sin(a),vz:p.speed*Math.cos(a),fireSeed:(run.elapsed*.71+i*.382)%1,
      age:0,life:(p.range-Math.hypot(x-run.x,z-run.z))/p.speed,radius:p.radius,damage:p.damage,blast:p.blast,evolved:p.evolved
    })
  }
}

function orbImpact(run,o,hostile=false){
  const r=o.blast||o.radius*4.8
  run.fx?.orbImpact(o.x,o.z,o.vx,o.vz,r,hostile)
  run.mist?.emitImpulse(o.x,o.z,o.vx,o.vz,r*1.35,Math.min(3,r*0.8),0.45,1.8)
  if(hostile)return
  const source=o.reflected?'shield_parry':'orb'
  strikeArea(run,source,o.x,o.z,r,o.damage,1.72,o.evolved)
  if(o.evolved&&run.hazards.length<MAX_HAZARDS){
    run.hazards.push({hazardType:source,x:o.x,z:o.z,radius:r*1.3,damage:o.damage*0.7,t:0,delay:0.36,echo:true})
  }
}

function enemyContact(run,o,x,z){
  const guard=run.shieldHits>0
  const rim=guard?shieldReach(run.shieldRadius):0.49
  const t=discContact(o.x,o.z,x,z,run.x,run.z,rim+o.radius)
  if(t===Infinity)return false
  o.x+=(x-o.x)*t
  o.z+=(z-o.z)*t
  const reaction=hurt(run,o.damage,o.source,o.x-run.x,o.z-run.z,null,o.guided)
  orbImpact(run,o,true)
  if(reaction==='broken'&&o.guided){
    // Let the fractured outer shell visibly scatter before the core travels on.
    o.stall=0.23
    o.speed*=0.78
    o.radius*=0.84
    o.damage=Math.max(1,o.damage-0.5)
  }else if(reaction==='blocked'||reaction==='broken'){
    o.guided=false
    o.reflected=true
    o.vx*=-2.2
    o.vz*=-2.2
    o.damage+=run.profiles.shield_parry.damage
    o.life=o.age+1.4
  }else o.life=0
  return true
}

function trace(run,p,x,y,z,t,dt,heat){
  const u=Math.min(t,1)
  const dx=(x-p.x)*u,dy=(y-p.y)*u,dz=(z-p.z)*u
  const speed=Math.hypot(dx,dy,dz)/Math.max(0.001,dt)
  run.mist?.emitProjectile(p.x,p.y,p.z,p.x+dx,p.y+dy,p.z+dz,p.radius,speed,heat)
  p.x+=dx
  p.y+=dy
  p.z+=dz
}

function moveOrbs(run,shots,dt){
  for(let i=shots.length-1;i>=0;i--){
    const o=shots[i],hostile=shots===run.enemyOrbs&&!o.reflected
    o.age+=dt
    if(o.stall>0){o.stall-=dt;continue}
    if(o.guided){
      const angle=angular(Math.atan2(o.vx,o.vz),Math.atan2(run.x-o.x,run.z-o.z),1-Math.exp(-dt*2.7))
      o.vx=o.speed*Math.sin(angle)
      o.vz=o.speed*Math.cos(angle)
    }
    const x=o.x+dt*o.vx,z=o.z+dt*o.vz
    const t=hostile?wallContact(run.walls,o.x,o.y,o.z,x,o.y,z,o.radius):firstContact(run,o,x,o.y,z)
    if(hostile&&enemyContact(run,o,o.x+(x-o.x)*Math.min(t,1),o.z+(z-o.z)*Math.min(t,1))){
      if(!o.reflected&&o.stall<=0)shots.splice(i,1)
      continue
    }
    trace(run,o,x,o.y,z,t,dt,1.85)
    if(t<=1||o.age>=o.life){
      orbImpact(run,o,hostile)
      shots.splice(i,1)
    }
  }
}

export function shootArrows(run,p,target){
  const {x,z}=run.sigils.bolt||run
  const angle=Math.atan2(target.x-x,target.z-z)
  const guided=target!==run.cursorTarget
  const reach=p.range-Math.hypot(x-run.x,z-run.z)
  const plan=p.volley||computeMagicArrowPlan(p.count)
  for(const shot of plan){
    if(run.magicArrows.length>=MAX_ARROWS)break
    const launch=angle+shot.fanOffset
    const dx=Math.sin(launch),dz=Math.cos(launch)
    const home=guided&&Math.abs(shot.fanOffset)<.052
    const end=home?target:{x:x+dx*reach,z:z+dz*reach}
    const dist=Math.hypot(end.x-x,end.z-z)
    const arc=dist*(home?shot.controlFrac:.5)
    run.magicArrows.push({
      t:0,dur:Math.max(.09,dist/p.speed),target:end,
      x,y:1.04,z,p0x:x,p0z:z,
      cx:x+dx*arc,cz:z+dz*arc,
      height:home?shot.arcHeight:.42,radius:p.radius,damage:p.damage,pierce:p.pierce,
      trail:[],hitIds:new Set(),speed:p.speed
    })
  }
}

function arcStep(run,a,dt){
  const u=sat(a.t/a.dur),v=1-u
  if(a.target.hp<=0||a.target.barrierBroken){
    a.target=nearest(run,a.x,a.z,5.5,a.hitIds)||a.target
  }
  const x=v*v*a.p0x+2*u*v*a.cx+u*u*a.target.x
  const z=v*v*a.p0z+2*u*v*a.cz+u*u*a.target.z
  const y=1.04-0.2*u+2*u*v*a.height
  a.vx=(x-a.x)/dt
  a.vy=(y-a.y)/dt
  a.vz=(z-a.z)/dt
  const t=firstContact(run,a,x,y,z,a.hitIds)
  trace(run,a,x,y,z,t,dt,0.52)
  if(t===Infinity)return u>=1
  const e=a.targetHit
  if(!e){run.fx?.stone(a);return true}
  hit(run,e,'bolt',a.damage,a.vx,a.vz,0.75)
  if(a.pierce<=0||e.ward>0)return true
  a.hitIds.add(e.id)
  const next=nearest(run,a.x,a.z,5.4,a.hitIds)
  if(!next)return true
  a.pierce--
  a.target=next
  a.p0x=a.x
  a.p0z=a.z
  a.cx=(a.x+next.x)*0.5
  a.cz=(a.z+next.z)*0.5
  a.height=0.34
  a.dur=0.07+Math.hypot(next.x-a.x,next.z-a.z)/a.speed
  a.t=0
  return false
}

function moveArrows(run,dt){
  for(let i=run.magicArrows.length-1;i>=0;i--){
    const a=run.magicArrows[i]
    a.t+=dt
    if(arcStep(run,a,dt)){run.magicArrows.splice(i,1);continue}
    const tail=a.trail.length>=12?a.trail.shift():{}
    tail.x=a.x
    tail.y=a.y
    tail.z=a.z
    a.trail.push(tail)
  }
}

export function raiseNeedles(run,p,first=null){
  const targets=[],seen=new Set()
  for(let i=0;i<p.targets;i++){
    const e=i===0&&first||nearest(run,run.x,run.z,p.range,seen)
    if(!e)break
    targets.push(e)
    seen.add(e.id)
  }
  const phase=run.rng()*TAU
  for(let i=0;i<p.count&&run.needles.length<MAX_NEEDLES;i++){
    const angle=phase+TAU*(i+run.rng()*0.32)/p.count
    const offset=0.84+0.05*p.count
    run.needles.push({
      angle,dx:Math.sin(angle)*offset,dz:Math.cos(angle)*offset,
      x:run.x,y:run.sigils.needles?.y||1,z:run.z,base:run.sigils.needles?.y||1,
      vx:0,vz:0,age:0,delay:p.windup+i*0.036,
      target:targets[i%targets.length],profile:p,radius:p.radius,launched:false
    })
  }
}

export function needleHeight(age,fall){
  return 2.75-1.95*sat(age/fall)
}

function moveNeedles(run,dt){
  for(let i=run.needles.length-1;i>=0;i--){
    const s=run.needles[i],p=s.profile
    s.age+=dt
    if(s.age<s.delay){
      const f=sat(s.age/p.windup)
      trace(run,s,run.x+s.dx*f,s.base+(2.75-s.base)*f,run.z+s.dz*f,1,dt,0.4)
      continue
    }
    if(!s.launched){
      s.launched=true
      const target=s.target?.hp<=0||s.target?.barrierBroken?nearest(run,s.x,s.z,p.range):s.target
      const a=target?Math.atan2(target.x-s.x,target.z-s.z):s.angle
      s.vx=p.speed*Math.sin(a)
      s.vz=p.speed*Math.cos(a)
      s.fall=target?Math.max(0.06,Math.hypot(target.x-s.x,target.z-s.z)/p.speed):0.23
      run.fx?.cue('needle')
    }
    const age=s.age-s.delay
    const x=s.x+s.vx*dt,z=s.z+s.vz*dt,y=needleHeight(age,s.fall)
    const t=firstContact(run,s,x,y,z)
    trace(run,s,x,y,z,t,dt,0.82)
    if(t<Infinity||age>=p.range/p.speed){
      if(s.targetHit)hit(run,s.targetHit,'needles',p.damage,s.vx,s.vz,0.76)
      else if(t<Infinity)run.fx?.stone(s)
      run.needles.splice(i,1)
    }
  }
}

export function moveProjectiles(run,dt){
  moveOrbs(run,run.fireOrbs,dt)
  moveOrbs(run,run.enemyOrbs,dt)
  moveArrows(run,dt)
  moveNeedles(run,dt)
}
