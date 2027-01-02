import {chill} from './conditions.js'
import {hurtRadius} from './enemyWard.js'
import {angular} from '../combat/math.js'
import {wave} from './crescent.js'
import {nearest,wallContact} from './arena.js'
import {hit,ignite,strikeArea} from './damage.js'
import {sweepDirection} from './targeting.js'
import {bladeRise,edgeHeight,swingBearing,swingFraction,swingPattern} from './swings.js'

export const CHAIN_RANGE=5.5

export function startCombo(run,profile){
  run.comboRemaining=profile.strikes
  run.strikeTimer=0
}

export function linkTargets(run,start,count,visit){
  const seen=run.linked
  seen.clear()
  seen.add(start.id)
  let origin=start
  for(let i=0;i<count;i++){
    const target=nearest(run,origin.x,origin.z,CHAIN_RANGE,seen)
    if(!target)break
    seen.add(target.id)
    visit(origin,target)
    origin=target
  }
}

export function chain(run,start,count,damage,source){
  linkTargets(run,start,count,(a,b)=>{
    run.fx?.lightning(b.x,b.z,a.x,a.z)
    run.mist?.emitProjectile(a.x,1,a.z,b.x,0.82,b.z,0.38,30,1.9)
    run.mist?.emitImpulse(b.x,b.z,0,0,1.65,0.88,0,-0.8)
    hit(run,b,source,damage,b.x-a.x,b.z-a.z,0.55)
  })
}

function slice(run,swing,e,dx,dz){
  const {profile,pattern,angle}=swing
  const traits=profile.traits
  let force=1.18+profile.sizeMult*0.18
  if(traits.vortex_draw){
    dx=Math.sin(angle)*profile.range*0.55-dx
    dz=Math.cos(angle)*profile.range*0.55-dz
    force=1.15+traits.vortex_draw.power*0.5
  }
  if(traits.cinder_burn)ignite(e,1.3*traits.cinder_burn.power*run.stats.might,'slash')
  if(traits.frost_edge){
    chill(e,2.6,Math.max(0.23,0.67-traits.frost_edge.power*0.23))
  }
  hit(run,e,'slash',profile.damage*(pattern.cross?1.32:1),dx,dz,force)
  if(traits.storm_arc&&!swing.chained){
    swing.chained=true
    chain(run,e,Math.min(5,1+traits.storm_arc.rank),profile.damage*0.47*traits.storm_arc.power,'slash')
  }
}

function edgeContact(run,swing,from,to,sign){
  const {angle,profile}=swing
  const half=profile.arcRad*0.5
  const start=(2*from-1)*half,end=(2*to-1)*half
  for(const list of run.collisionLists){
    const count=list.length
    for(let i=0;i<count;i++){
      const e=list[i]
      if(e.hp<=0||e.barrierBroken||swing.hitIds.has(e.id))continue
      const dx=e.x-run.x,dz=e.z-run.z
      const d=Math.hypot(dx,dz)
      const r=hurtRadius(e)
      if(d>profile.range+r)continue
      const delta=angular(0,Math.atan2(dx,dz)-angle,1)*sign
      const margin=Math.asin(Math.min(1,r/(d||1)))
      if(delta<start-margin||delta>end+margin)continue
      if(wallContact(run.walls,run.x,1,run.z,e.x,1,e.z)<=1)continue
      swing.hitIds.add(e.id)
      if(e.chestType)hit(run,e,'slash',profile.damage,dx,dz)
      else slice(run,swing,e,dx,dz)
    }
  }
}

function bladeWake(run,swing,from,to,sign){
  if(!run.mist)return
  const {range,sizeMult,arcRad,traits}=swing.profile
  const steps=Math.min(18,Math.max(1,Math.ceil((to-from)*arcRad*range/.61)))
  const strength=Math.min(3.2,.66+.54*sizeMult+.04*range+(traits.cinder_burn?.35:0))
  const rise=bladeRise(swing)
  const forward=sign===swing.pattern.sign
  let a=swingBearing(swing,forward?from:1-from)
  let x=run.x+Math.sin(a)*range,z=run.z+Math.cos(a)*range
  let y=edgeHeight(swing,rise,from,to)
  for(let i=1;i<=steps;i++){
    const f=from+(to-from)*i/steps
    a=swingBearing(swing,forward?f:1-f)
    const bx=run.x+Math.sin(a)*range,bz=run.z+Math.cos(a)*range
    const by=edgeHeight(swing,rise,f,to)
    const reach=1.2+.67*rise*rise
    const air=strength/Math.max(1,Math.max(y,by)*.33)
    run.mist.emitBlade(x,Math.min(y,reach),z,bx,Math.min(by,reach),bz,bx-x,bz-z,air)
    x=bx;y=by;z=bz
  }
  if(swing.pattern.overhead&&to===1){
    const dx=Math.sin(swing.angle),dz=Math.cos(swing.angle)
    run.mist.emitImpulse(run.x+dx*range,run.z+dz*range,dx,dz,range*.46,strength,.58,sign,.24)
  }
}

function launchWave(run,s){
  const {traits,range,damage,arcRad}=s.profile
  const dirX=Math.sin(s.angle),dirZ=Math.cos(s.angle)
  const x=run.x+dirX*range*0.55,z=run.z+dirZ*range*0.55
  if(traits.vortex_draw)run.mist?.emitField(x,z,range*0.86,-2.8,3,1.28)
  if(traits.aether_wave){
    const speed=10.5*run.stats.projSpeed
    wave(run,'slash',s.angle,{speed,range:speed*.95,radius:range*.85,
      arcRad:Math.min(Math.PI,arcRad),level:s.profile.level,evolved:s.profile.evolved},damage*traits.aether_wave.power)
  }
  if((s.profile.evolved&&run.comboRemaining===0)||s.pattern.cross){
    const r=range*(s.profile.evolved?1.24:0.74)
    run.fx?.ring(x,z,r,'#ffc980')
    run.mist?.emitImpulse(x,z,dirX,dirZ,r,1.56,0.4,1.4,0.37)
    strikeArea(run,'slash',x,z,r,damage*0.53,1.6)
  }
}

function advanceSwing(run,s,dt){
  const before=swingFraction(s)
  s.age+=dt
  const after=swingFraction(s)
  if(after>before){
    const sign=s.pattern.sign
    edgeContact(run,s,before,after,sign)
    bladeWake(run,s,before,after,sign)
    if(s.pattern.cross){
      edgeContact(run,s,before,after,-sign)
      bladeWake(run,s,before,after,-sign)
    }
  }
  if(before===0&&after>0)run.fx?.swing(s)
  if(before<0.5&&after>=0.5)launchWave(run,s)
}

export function advanceMelee(run,dt){
  run.strikeTimer-=dt
  if(run.comboRemaining>0&&run.strikeTimer<=0&&run.swings.length<6){
    const profile=run.profiles.slash
    const pattern=swingPattern(run.slashCycle++)
    const s={id:run.nextId++,age:0,angle:sweepDirection(run,'slash'),pattern,profile,hitIds:new Set(),chained:false}
    run.swings.push(s)
    run.comboRemaining--
    run.strikeTimer=profile.interval
    run.fx?.startSwing(s)
  }
  for(let i=run.swings.length-1;i>=0;i--){
    const s=run.swings[i]
    advanceSwing(run,s,dt)
    if(s.age>=s.profile.swingDuration)run.swings.splice(i,1)
  }
}
