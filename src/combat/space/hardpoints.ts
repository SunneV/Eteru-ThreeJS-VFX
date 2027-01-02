import * as T from 'three'
import {classes} from './classes.js'
import {eclipseSeats} from './eclipse.js'
import {styles} from './styles.js'

// Mount coordinates are unscaled shipyard positions. Rotation, recoil,
// muzzle flashes and projectiles always use the same local datum.
const ports={
  vesper:[-2.21,.73,.35,0,1.55,-.072],
  rampart:[-3.51,1.24,.74,0,1.85,-.035],
  meridian:[-.91,.78,.78,-.05,2.49,0]
}
const mirrored=(x,y,z)=>[[x,y,z],[x,y,-z]]
const mounts={
  caldera:[...mirrored(1.01,.57,.554),...mirrored(.61,-.51,.56)],
  arbalest:[...mirrored(.51,.425,.661),...mirrored(.51,-.338,.661)],
  vesper:[.37,1.49].flatMap(x=>[[x,.72-.074*x,0],[x,-.56+.074*x,0]]),
  rampart:[-.3,.99,2.29].flatMap(x=>[[x,1.09-.063*x,0],[x,-.92+.063*x,0]]),
  meridian:[1.44,2.89,4.34].flatMap(x=>[[x,1.35-.19*x,0],[x,-.84+.103*x,0]]),
  aerie:[[-.42,.99,0],[.84,.85,0],[2.09,.68,0],...mirrored(-1.76,.947,2.89),...mirrored(.27,.867,2.767)],
  eclipse:eclipseSeats.flatMap(row=>mirrored(...row as Parameters<typeof mirrored>)),
  monolith:[...mirrored(1.58,2.12,.76),...mirrored(1.58,-1.86,.76),...mirrored(-1.92,4.91,1.43),...mirrored(-1.92,-4.32,1.43)]
}
const bow=(x,y=0)=>[[x,y,0]]
Object.assign(mounts,{
  // Slot 0 of an Ironclad sits inside the muzzle of its fixed giant.
  solstice:[...bow(5.3,-.15),[1.9,.7,0],[1.9,-.7,0],...mirrored(.9,.1,.8)],
  aureole:[...bow(9,-.24),[3.3,1.12,0],[3.3,-1,0],...mirrored(-1.8,3.22,3.12),...mirrored(-1.8,-3.02,3.12),
    ...mirrored(2.4,.05,1.08),...mirrored(0,.1,1.5)],
  anvil:[[3.85,-.7,2.02],[2.9,1.23,.7],[-2.6,1.66,-.4],[2.7,-.86,-.6],[-2.6,-1.38,.2]],
  crucible:[[6.95,.13,3.3],[4.9,1.42,-1.35],[4.9,1.42,.35],[-6.6,1.7,-1.5],[4.6,-1.86,-1.3],[4.6,-1.86,.6],[-5,-2.11,0]],
  thresher:[...bow(4.3),...mirrored(.6,.62,1.05),...mirrored(-1.2,.6,.95)],
  leviathan:[...bow(6.9,-.2),...mirrored(2.6,1.5,2.05),...mirrored(.2,1.9,2.2),...mirrored(-2.4,1.3,1.6)],
  prisma:[...bow(4.9),...mirrored(.9,-.6,1.05),[.9,1.2,0]],
  cathedra:[...bow(6.1),[-.1,2.4,0],[-.1,-2.2,0],...mirrored(1.7,1.5,1.3),...mirrored(1.7,-1.3,1.3)]
})
const length={solstice:.36,aureole:.44,anvil:.95,crucible:1.22,thresher:.42,leviathan:.6,prisma:.4,cathedra:.6,caldera:.67,arbalest:.81,vesper:.98,rampart:1.28,meridian:1.33,aerie:1.11,monolith:1.38,eclipse:.88}

function station(key,point,slot,battery){
  const [x,y,z]=point
  const size=length[key]*classes[key].scale*(battery?.91:1)
  const pivot=new T.Vector3(x,y,z).multiplyScalar(classes[key].scale)
  if(battery)pivot.z+=Math.sign(z)*size*.125
  else if(key==='monolith')pivot.z+=Math.sign(z)*size*.08
  else pivot.y+=Math.sign(y)*size*.119
  return {pivot,size,slot,battery,bare:!!styles[classes[key].style]?.bare,orders:[]}
}

export function hardpoints(key){
  const line=mounts[key]
  if(!line)return []
  const guns=line.map((p,i)=>station(key,p,i,false))
  if(ports[key]){
    const [x,dx,y,dy,z,dz]=ports[key]
    for(const sign of [1,-1])for(let i=0;i<5;i++){
      guns.push(station(key,[x+dx*i,y+dy*i,sign*(z+dz*i)],guns.length,true))
    }
  }
  return guns
}

export function assignGun(actor,slot,broadside){
  const all=actor.guns
  if(!all.length)return null
  const battery=broadside&&ports[actor.unit.key]
  const available=all.filter(g=>battery?g.battery&&g.pivot.z>0:!g.battery&&!g.cover)
  return available[slot%available.length]??all[slot%all.length]
}

export function gunPulse(salvo,t,rate){
  let age=Infinity
  for(const shot of salvo.shots)if(t>=shot.launch)age=(t-shot.launch)*rate
  return age<.42?Math.min(1,age/.031)*Math.exp(-Math.max(0,age-.031)*10):0
}

const normal=new T.Vector3()
export function muzzleAt(gun,body,target,pulse,out){
  out.copy(gun.pivot).applyQuaternion(body.quaternion).add(body.position)
  normal.subVectors(target,out).normalize()
  return out.addScaledVector(normal,gun.size*(1-.185*pulse))
}
