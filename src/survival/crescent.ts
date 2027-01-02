import {sat} from '../combat/math.js'
import {MAX_WAVES,wallContact} from './arena.js'
import {WAVE_INNER,WAVE_Y,waveSpan} from './beamFx/profile.js'
import {hit,strikeArea} from './damage.js'
import {hurtRadius} from './enemyWard.js'

const {sin,cos,hypot,PI}=Math
const center=.75

export function wave(run,source,angle,p,damage=p.damage){
  if(run.aetherWaves.length>=MAX_WAVES)return
  const origin=run.sigils[source]||run
  const x=sin(angle),z=cos(angle)
  const offset=source==='wave'?p.radius*.67:0
  run.aetherWaves.push({id:run.nextId++,source,level:p.level,evolved:p.evolved,angle,
    x:origin.x-x*offset,z:origin.z-z*offset,radius:p.radius,arcRad:p.arcRad,
    vx:x*p.speed,vz:z*p.speed,damage,age:0,returning:p.returning,life:p.range/p.speed,hitIds:new Set()})
}

export function fireWaves(run,p,target){
  const origin=run.sigils.wave||run
  const aim=Math.atan2(target.x-origin.x,target.z-origin.z)
  const spread=Math.min(.57,2.4/p.count)
  for(let i=0;i<p.count;i++)wave(run,'wave',aim+(i-(p.count-1)*.5)*spread,p)
}

function startReturn(run,w,x,z){
  const dx=run.x-x,dz=run.z-z
  const d=hypot(dx,dz)
  if(d<.58||run.aetherWaves.length+2>MAX_WAVES)return
  const speed=hypot(w.vx,w.vz)
  const span=Math.min(w.radius*2.39,d*.406)
  const life=Math.max(.31,(d+.86*span)/(speed*1.29))
  for(let side=-1;side<=1;side+=2){
    const nx=side*dz/d,nz=-side*dx/d
    const radius=w.radius*.72
    run.aetherWaves.push({id:run.nextId++,source:w.source,level:w.level,evolved:w.evolved,
      side,ax:x,az:z,acrossX:nx*span,acrossZ:nz*span,homeX:run.x,homeZ:run.z,
      x:x-nx*radius*center,z:z-nz*radius*center,angle:Math.atan2(nx,nz),
      vx:nx*speed,vz:nz*speed,life,age:0,damage:w.damage*w.returning,
      radius,arcRad:Math.min(PI,w.arcRad+PI*.11),hitIds:new Set()})
  }
  run.fx?.ring(x,z,w.radius*.48,'#fde1fe')
  run.fx?.cue('moonSplit',run.fx.pan(x,z))
  run.mist?.emitField(x,z,w.radius,-.97,1.22,.23)
}

// Both half-ellipses follow the moving duelist. The analytic path is also
// sampled for the curved wake, so the blade, hit sector and vapour agree.
export function returnPoint(w,u,out){
  const k=.5-.5*cos(PI*u),s=sin(PI*u)
  out.x=w.ax+(w.homeX-w.ax)*k+w.acrossX*s
  out.z=w.az+(w.homeZ-w.az)*k+w.acrossZ*s
  return out
}

function touch(run,w,x,z,dx,dz){
  const limit=cos(waveSpan(w)+.06)
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||w.hitIds.has(e.id))continue
      const ex=e.x-w.x,ez=e.z-w.z,d2=ex*ex+ez*ez,r=hurtRadius(e)
      if(d2>(w.radius+r)**2)continue
      const d=Math.sqrt(d2)
      if(d<w.radius*WAVE_INNER-r||ex*dx+ez*dz<limit*d)continue
      if(wallContact(run.walls,x,WAVE_Y,z,e.x,WAVE_Y,e.z)<=1)continue
      w.hitIds.add(e.id)
      hit(run,e,w.source,w.damage,w.vx,w.vz,w.side?.62:.95)
    }
  }
}

const dest={x:0,z:0}
function advance(run,w,dt){
  const step=Math.min(dt,w.life-w.age)
  if(step<=0)return true
  const ax=w.x+sin(w.angle)*w.radius*center,az=w.z+cos(w.angle)*w.radius*center
  w.age+=step
  if(w.side){
    w.homeX=run.x;w.homeZ=run.z
    returnPoint(w,sat(w.age/w.life),dest)
    w.vx=(dest.x-ax)/step
    w.vz=(dest.z-az)/step
    w.angle=Math.atan2(w.vx,w.vz)
  }
  const dx=sin(w.angle),dz=cos(w.angle)
  const t=wallContact(run.walls,ax,WAVE_Y,az,ax+w.vx*step,WAVE_Y,az+w.vz*step,.12)
  const x=ax+w.vx*step*Math.min(t,1),z=az+w.vz*step*Math.min(t,1)
  w.x=x-dx*w.radius*center
  w.z=z-dz*w.radius*center
  run.mist?.emitArc(w)
  touch(run,w,ax,az,dx,dz)
  if(t>1&&w.age<w.life-1e-8)return false
  if(w.evolved&&w.source==='wave'&&!w.side){
    strikeArea(run,'wave',x,z,w.radius,w.damage*.56,1.25)
    run.fx?.ring(x,z,w.radius,'#e598ff')
    run.mist?.emitImpulse(x,z,dx,dz,w.radius,1.23,.12,1.7)
  }
  if(t<=1)run.fx?.stone({x,y:WAVE_Y,z})
  else if(w.side===1)run.fx?.ring(x,z,.57,'#ffb6fa')
  if(w.returning){
    const gap=t<=1?.16:0
    startReturn(run,w,x-dx*gap,z-dz*gap)
  }
  return true
}

export function advanceWaves(run,dt){
  if(!run.aetherWaves.length)return
  const n=Math.max(1,Math.ceil(dt*60))
  for(let step=0;step<n;step++){
    for(let i=run.aetherWaves.length-1;i>=0;i--){
      if(advance(run,run.aetherWaves[i],dt/n))run.aetherWaves.splice(i,1)
    }
  }
}
