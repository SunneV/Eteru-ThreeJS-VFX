import {BEAM_SOURCE_Y,BEAM_TARGET_Y} from './beamFx/profile.js'
import {angular,sat} from '../combat/math.js'
import {MAX_BEAMS,nearest,pathDistance,wallContact} from './arena.js'
import {manualAim} from './targeting.js'
import {hit} from './damage.js'

function aimAt(origin,target){
  return Math.atan2(target.x-origin.x,target.z-origin.z)
}

export function channel(run,p,target){
  const origin=run.sigils.beam||run
  run.selected.clear()
  const main=aimAt(origin,target)
  for(let i=0;i<p.count&&run.beams.length<MAX_BEAMS;i++){
    const enemy=i?nearest(run,run.x,run.z,p.range,run.selected):target
    if(enemy)run.selected.add(enemy.id)
    const angle=enemy?aimAt(origin,enemy):main+.18*(i%2===1?1:-1)*Math.ceil(i*.5)
    run.beams.push({
      id:run.nextId++,level:p.level,evolved:p.evolved,target:enemy,angle,
      ax:origin.x,az:origin.z,bx:origin.x,bz:origin.z,dx:origin.x-run.x,dz:origin.z-run.z,
      age:0,duration:p.duration,pull:(p.pull||0)+(p.evolved?6:0),radius:p.radius,reach:p.range,tick:p.tick,next:.05,damage:p.damage
    })
  }
}

function aimBeam(run,b,dt){
  const e=b.target
  if(e===run.cursorTarget&&manualAim(run,'beam'))b.angle=run.aimAngle
  else if(e&&e.hp>0&&!e.barrierBroken){
    b.angle=angular(b.angle,Math.atan2(e.x-run.x,e.z-run.z),1-Math.exp(-dt*7))
  }
  const dx=Math.sin(b.angle),dz=Math.cos(b.angle)
  const distance=b.reach*sat(b.age/.073)
  const t=wallContact(run.walls,run.x,BEAM_SOURCE_Y,run.z,run.x+dx*distance,BEAM_TARGET_Y,run.z+dz*distance,b.radius)
  const d=distance*Math.min(1,t)
  const f=sat(d/1.05)
  b.ax=run.x+b.dx*f
  b.az=run.z+b.dz*f
  b.bx=run.x+dx*d
  b.bz=run.z+dz*d
  run.mist?.emitProjectile(b.ax,BEAM_SOURCE_Y,b.az,b.bx,BEAM_TARGET_Y,b.bz,b.radius,19,b.evolved?2.45:1.55)
}

function strikeBeam(run,b){
  const dx=Math.sin(b.angle),dz=Math.cos(b.angle)
  for(const list of run.collisionLists){
    for(const e of list){
      if(e.hp<=0||e.barrierBroken||pathDistance(e,b)>e.radius+b.radius)continue
      const side=(e.x-b.ax)*dz-(e.z-b.az)*dx
      if(b.pull&&!e.chestType){
        e.kx-=side*dz*b.pull
        e.kz+=side*dx*b.pull
      }
      hit(run,e,'beam',b.damage,dx,dz,b.evolved?.11:.26)
    }
  }
  run.mist?.emitImpulse(b.bx,b.bz,dx,dz,b.radius*3.1,.84,.42,b.evolved?-1.35:.52,.19)
}

export function advanceBeams(run,dt){
  for(let i=run.beams.length-1;i>=0;i--){
    const b=run.beams[i]
    b.age+=dt
    if(b.age>=b.duration||run.dash){run.beams.splice(i,1);continue}
    aimBeam(run,b,dt)
    if(b.age>=b.next){
      b.next+=b.tick
      strikeBeam(run,b)
    }
  }
}
