import {sat,smooth} from '../combat/math.js'
import {wallContact} from './arena.js'
import {falcon} from './ultimateFx/flight.js'

// A survivor remains an attackable enemy throughout the launch. Integrate
// the horizontal impulse analytically so the landing matches at 30 and 165 Hz.
export function liftEnemy(e,loft,rank=1){
  if(e.hp<=0||e.chestType||e.isElite||e.isBoss||e.commanded||e.ward>0||e.frozen>0)return
  e.airborne=e.loft=loft+.052*(rank-1)+.043*Math.sin(e.phase)
  e.stun=Math.max(e.stun,e.loft+.19)
  e.windup=e.lungeTimer=0
  e.vx=e.vz=0
  e.contactCd=Math.max(e.contactCd,e.loft+.22)
}

export function landEnemy(run,e,dt){
  const step=Math.min(e.airborne,dt)
  e.airborne-=step
  const drag=Math.exp(-step*5.7),scale=(1-drag)/5.7
  const x=e.x+e.kx*scale,z=e.z+e.kz*scale
  const stop=wallContact(run.walls,e.x,0,e.z,x,0,z,e.radius*.65)
  const u=Math.min(1,stop)
  e.x+=(x-e.x)*u
  e.z+=(z-e.z)*u
  const bounce=stop<=1?-.22:drag
  e.kx*=bounce;e.kz*=bounce
  const phase=e.airborne/e.loft
  e.lift=14.2*e.airborne*(e.loft-e.airborne)
  e.tumble=Math.sin(phase*Math.PI)*.82*(e.phase>Math.PI?1:-1)
  if(!e.airborne){
    e.tumble=undefined
    run.mist?.emitField(e.x,e.z,e.radius*1.93,.44,.56,.18)
  }
}

// Defeated actors can finish their reactions in cinematic time. They leave
// the collision list immediately, so no additional loot or hits are counted.
const limit=40
export function launch(run,e,source,dx,dz,power){
  const pool=run.falling,ultimate=source==='ultimate'
  if(!power||pool.length>=limit&&!ultimate)return
  if(pool.length>=limit)pool.shift()
  const a=Math.atan2(dx,dz)||(!dz?e.phase:0)
  const shock=source==='dash'&&power>1.3
  const burst=ultimate?(run.cast?.flight?falcon.force/100:1.26):shock?.82:.39
  const impulse=burst*(.79+.18*Math.cos(e.phase))*(e.isElite?.72:1)
  const speed=(2.6+power*2.7)*impulse
  const life=ultimate?.94+.24*Math.cos(e.phase):shock?.57:.18+.08*power
  pool.push({
    archetype:e.archetype,phase:e.phase,radius:e.radius,x:e.x,z:e.z,lift:e.lift,
    age:0,duration:life,angle:e.angle,flash:.075,size:1,tumble:0,
    vx:Math.sin(a)*speed,vz:Math.cos(a)*speed,vy:1.46+impulse*7.7,
    spin:(e.phase>Math.PI?1:-1)*(.78+impulse*4.5)
  })
}

export function advanceLaunches(run,dt){
  const pool=run.falling
  for(let i=pool.length-1;i>=0;i--){
    const e=pool[i]
    e.age+=dt
    if(e.age>=e.duration){pool.splice(i,1);continue}
    const x=e.x+e.vx*dt,z=e.z+e.vz*dt
    const h=e.lift+e.vy*dt
    if(wallContact(run.walls,e.x,e.lift+.38,e.z,x,h+.38,z,e.radius*.45)<=1){
      e.vx*=-.2
      e.vz*=-.2
    }else{
      if(e.lift<1.6)run.mist?.emitProjectile(e.x,e.lift+.38,e.z,x,h+.38,z,e.radius,11,1)
      e.x=x;e.z=z
    }
    const drag=Math.exp(-dt*1.6)
    e.vx*=drag;e.vz*=drag
    e.vy-=19.6*dt
    e.lift=Math.max(h,0)
    if(h<0)e.vy=Math.abs(e.vy)*.18
    e.tumble+=e.spin*dt
    e.angle+=e.spin*dt*.36
    e.flash-=dt
    e.size=1-smooth(sat((e.age/e.duration-.42)/.58))
  }
}
