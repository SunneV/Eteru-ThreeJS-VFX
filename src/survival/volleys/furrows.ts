import {chill} from '../conditions.js'
import {TAU,nearest} from '../arena.js'
import {firstContact} from '../targeting.js'
import {hit} from '../damage.js'

const MAX_FURROWS=16
const delay=.145

function send(run,cast,x,z,angle,depth,fan){
  const {p}=cast
  if(run.furrows.length>=MAX_FURROWS)return
  const length=depth?p.jump:p.range
  const dx=Math.sin(angle),dz=Math.cos(angle)
  run.furrows.push({
    cast,x,y:.61,z,ax:x,az:z,dx,dz,length,depth,fan,
    age:depth?-delay:0,progress:0,cooling:0,
    radius:p.radius*(depth?.79:1),targetHit:null
  })
}

export function cleave(run,p,target){
  const from=run.sigils.furrows||run
  const angle=Math.atan2(target.x-from.x,target.z-from.z)
  const cast={p,struck:new Set(),reserved:new Set()}
  for(let i=0;i<p.count;i++){
    const lane=i===0?0:Math.ceil(.5*i)*(i%2===1?1:-1)
    send(run,cast,from.x,from.z,angle+lane*.207,0,lane*.23)
  }
}

// Each fork spends its own contact. Siblings reserve different destinations.
// A wall ends the branch. A missed cut can never start another wave.
function relay(run,b,e){
  const {cast,x,z,depth}=b
  const {p,reserved,struck}=cast
  struck.add(e.id)
  reserved.add(e.id)
  if(p.chill&&depth&&!e.chestType){
    chill(e,1.35,1-p.chill)
    run.fx?.ring(e.x,e.z,e.radius*1.72,'#b3f7ff')
  }
  hit(run,e,'furrows',p.damage*.77**depth,b.dx,b.dz,1.12-.13*depth)
  if(depth>=p.relays)return
  let fired=0
  for(let i=0;i<(depth?1:p.fork);i++){
    const next=nearest(run,x,z,p.jump,reserved,true)
    if(!next)break
    reserved.add(next.id)
    const angle=Math.atan2(next.x-x,next.z-z)
    send(run,cast,x,z,angle,depth+1,0)
    fired++
  }
  if(!fired)return
  run.fx?.cue('furrows',run.fx.pan(x,z),1.2+depth*.14)
  run.fx?.ring(x,z,b.radius*2.7,'#77f1ff')
  run.mist?.emitField(x,z,b.radius*2.4,-1.23,1.48,.21)
}

export function advanceFurrows(run,dt){
  for(let i=run.furrows.length-1;i>=0;i--){
    const b=run.furrows[i]
    if(b.cooling){
      b.cooling+=dt
      if(b.cooling>=.38)run.furrows.splice(i,1)
      continue
    }
    b.age+=dt
    if(b.age<0)continue
    const u=Math.min(1,b.age*b.cast.p.speed/b.length)
    const side=1.35*b.fan*Math.sin(u*TAU*.5)
    const x=b.ax+b.dx*b.length*u-b.dz*side,z=b.az+b.dz*b.length*u+b.dx*side
    const t=firstContact(run,b,x,b.y,z,b.cast.struck)
    const travel=Math.min(1,t)
    const bx=b.x+(x-b.x)*travel,bz=b.z+(z-b.z)*travel
    run.mist?.emitBlade(b.x,.09,b.z,bx,1.77*b.radius,bz,b.dx,b.dz,b.radius)
    b.x=bx
    b.z=bz
    b.progress+=(u-b.progress)*travel
    if(t>1&&u<1)continue
    b.cooling=.001
    if(b.targetHit)relay(run,b,b.targetHit)
    run.mist?.emitImpulse(bx,bz,b.dx,b.dz,b.radius*1.9,.84,.35,1.13,.19)
  }
}
