import {smooth} from '../../combat/math.js'
import {ENEMIES} from '../data.js'
import {clearArena,silence} from './silence.js'
import {arrivalTime,roarAt,tearAt,roarFrame,lastFrame,shotTime} from './timing.js'
import {wallContact} from '../arena.js'
import {spawnEnemy} from '../entities.js'

export {roarAt,arrivalTime}
const distance=9.6,step=2.42
const {sin,cos,PI}=Math

// Search in alternating directions from the usual camera bearing. If the
// hero is pressed against a wall, prefer a clear threshold and landing.
function approach(run){
  let best=-1,heading=PI/4
  for(let i=0;i<24;i++){
    const a=PI/4+(i%2?1:-1)*Math.ceil(i*.5)*PI/12
    const dx=sin(a),dz=cos(a)
    const x=run.x-dx*distance,z=run.z-dz*distance
    const clear=wallContact(run.walls,x,0,z,x+step*dx,0,z+step*dz,1.3)>1
    const view=wallContact(run.walls,x,1.24,z,run.x+dx*3.3,1.9,run.z+dz*3.3,1.12)
    const score=(clear?2:0)+Math.min(1,view)
    if(score>best){best=score;heading=a}
    if(score===3)break
  }
  return heading
}

export function inviteCount(run,type){
  if(run.arrival||run.dash||run.cast||run.boss||!ENEMIES[type]?.isBoss)return false
  const crowd=clearArena(run)
  const yaw=approach(run),dx=sin(yaw),dz=cos(yaw)
  const e=spawnEnemy(run,type,run.x-dx*(distance-step),run.z-dz*(distance-step))
  if(!e)return false
  const x=e.x-dx*step,z=e.z-dz*step
  run.arrival={x,z,dx,dz,yaw,crowd,age:0,shot:0,depth:-5.2,open:0,roar:0,travel:0,blend:0,closeUp:false}
  e.angle=yaw
  e.x=e.prevX=x-5.2*dx
  e.z=e.prevZ=z-5.2*dz
  e.teleCd=1.42
  return true
}

export function advanceArrival(run,dt){
  const c=run.arrival,e=run.boss
  if(!e){run.arrival=null;return}
  const prev=c.age
  const age=c.age=Math.min(arrivalTime,c.age+dt)
  const t=c.shot=shotTime(age)
  silence(run,c)
  if(age>=tearAt&&prev<tearAt)run.fx?.cue('threshold')
  c.blend=smooth(t/.79)*(1-smooth((t-3.05)/(lastFrame-3.05)))
  c.closeUp=c.blend>.35
  c.open=smooth((t-.18)/.77)*(1-smooth((t-2.54)/.7))
  c.travel=smooth((t-.62)/1.58)
  c.depth=-5.2+(step+5.2)*c.travel
  e.x=e.prevX=c.x+c.dx*c.depth
  e.z=e.prevZ=c.z+c.dz*c.depth
  c.roar=smooth((t-roarFrame+.19)/.19)*(1-smooth((t-roarFrame)/.76))
  e.lift=Math.sin(c.travel*PI)*.57+c.roar*.2
  if(age>=roarAt&&prev<roarAt){
    run.fx?.cue('roar')
    run.fx?.ring(e.x,e.z,6.8,'#ff632b')
    run.mist?.emitImpulse(e.x,e.z,c.dx,c.dz,8.5,3.8,.4,2.4,.51)
  }
  run.airTime+=dt
  run.stepTime=0
  run.mist?.emitField(c.x,c.z,3.2,-2.36*c.open,.77*c.open,1.85*c.open)
  run.mist?.emitLight(e.x,1.48,e.z,5.8,'#ff491d',1.31*c.open+2.56*c.roar)
  run.mist?.step(dt,run.x,run.z,run.airTime)
  if(age>=arrivalTime){
    e.lift=0
    run.arrival=null
    run.invuln=Math.max(run.invuln,.74)
  }
}
