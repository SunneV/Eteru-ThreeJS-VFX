import {discContact,wallContact} from '../arena.js'
import {hit,strikeArea} from '../damage.js'
import {hurtRadius} from '../enemyWard.js'
import {living} from './flight.js'

const id='moon_crown'
const {cos,sin,hypot}=Math
const orderTime=.29
const handoff=.21

function heir(run,c,reach,transfer=false){
  let choice=null,score=Infinity
  const {x,z,visited}=c
  const ux=x-run.x,uz=z-run.z,len=hypot(ux,uz)||1
  for(const e of run.enemies){
    if(e.hp<=0||e.commanded||visited.has(e.id)||e.lift>.7)continue
    const dx=e.x-x,dz=e.z-z,d=hypot(dx,dz)
    if(d>reach)continue
    // Let the first handoff reach a second runner when one is in range.
    // Subsequent bearers aim for the nearest shield to end the chain.
    const facing=(dx*ux+dz*uz)/(len*d||1)
    const protectedUnit=e.ward>0||e.isElite||e.isBoss
    const priority=transfer&&c.leg===1&&protectedUnit?reach+4:e.ward>0?-1.5:0
    const cost=d-facing*1.58+priority
    if(cost>=score||wallContact(run.walls,x,.7,z,e.x,.7,e.z,.1)<1)continue
    score=cost
    choice=e
  }
  return choice
}

function claim(run,c,e){
  if(e.isElite||e.isBoss||e.chestType||e.ward>0||e.commanded)return false
  c.target=e
  c.visited.add(e.id)
  c.struck.clear()
  c.ax=c.x=e.x;c.az=c.z=e.z
  const goal=heir(run,c,c.p.relay)
  const dx=goal?goal.x-e.x:e.x-run.x,dz=goal?goal.z-e.z:e.z-run.z
  const yaw=Math.atan2(dx,dz)
  c.dx=sin(yaw);c.dz=cos(yaw)
  const reach=goal?Math.min(c.p.relay,hypot(dx,dz)+1.15):Math.min(3.12,c.p.relay)
  const stop=wallContact(run.walls,e.x,0,e.z,e.x+c.dx*reach,0,e.z+c.dz*reach,e.radius*.65)
  c.distance=reach*Math.min(1,stop)
  c.wall=stop<=1
  c.wind=c.leg?handoff:orderTime
  c.duration=c.wind+c.distance/c.p.rush
  c.time=0
  c.leg++
  e.commanded=true
  e.lift=e.airborne=e.frozen=0
  e.tumble=undefined
  e.angle=yaw
  e.action=null
  e.windup=e.lungeTimer=e.castTimer=e.vx=e.vz=e.kx=e.kz=0
  run.fx?.cue('decree',run.fx.pan(e.x,e.z),.96+c.leg*.075)
  run.mist?.emitField(e.x,e.z,1.64,-.91,1.83,.24)
  return true
}

export function startProcession(run,c){
  if(!c.p.orders)return
  c.visited=new Set()
  c.struck=new Set()
  c.leg=0
  c.ramHits=0
  c.marching=claim(run,c,c.target)
}

function trample(run,c,x,z){
  const {p,target}=c
  const width=target.radius+p.sweep
  const n=run.enemies.length
  for(let i=0;i<n;i++){
    const e=run.enemies[i]
    if(e.hp<=0||e.commanded||e.lift>.7||c.struck.has(e.id))continue
    if(discContact(x,z,c.x,c.z,e.x,e.z,hurtRadius(e)+width)>1)continue
    if(wallContact(run.walls,c.x,.69,c.z,e.x,.69,e.z)<1)continue
    c.struck.add(e.id)
    c.ramHits++
    const damage=p.ram*(1+.11*(c.leg-1))
    hit(run,e,id,damage,c.dx+.52*(e.x-c.x),c.dz+.52*(e.z-c.z),.63)
    if(!e.isElite&&!e.isBoss&&!e.ward)e.stun=Math.max(e.stun,.27)
    if(p.evolved&&c.ramHits%3===0){
      strikeArea(run,id,c.x,c.z,p.blast,p.damage*.75,.34,false,target)
      run.fx?.ring(c.x,c.z,p.blast,'#da9cff')
    }
  }
}

function pass(run,c){
  const {p,target:e,x,z}=c
  e.commanded=false
  e.vx=e.vz=0
  if(e.hp>0){
    e.stun=Math.max(e.stun,.52)
    e.contactCd=Math.max(e.contactCd,.64)
    hit(run,e,id,p.ram*(c.wall?1.34:1.04),c.dx,c.dz,.51)
  }
  const next=c.leg<p.orders&&heir(run,c,p.relay,true)
  run.mist?.emitImpulse(x,z,c.dx,c.dz,1.52,1.17,.54,1.2,.23)
  if(next){
    c.fromX=x;c.fromZ=z
    if(claim(run,c,next))return
    // An elite inherits the remaining jewels, never the movement override.
    c.target=next
    c.x=next.x;c.z=next.z
    c.age=0
    c.marching=false
    return
  }
  c.marching=false
  c.age=c.end
  c.spent=p.count
  strikeArea(run,id,x,z,p.radius,p.damage*p.eclipse,1.06,false,e)
  run.mist?.emitImpulse(x,z,0,0,p.radius,1.6,0,-1.49,.31)
  run.fx?.cue('eclipse',run.fx.pan(x,z))
}

export function advanceProcession(run,c,dt){
  const e=c.target
  if(!living(e)){pass(run,c);return}
  c.time+=dt
  if(c.time<c.wind)return
  const d=Math.min(c.distance,(c.time-c.wind)*c.p.rush)
  const x=c.x,z=c.z
  e.x=c.x=c.ax+c.dx*d
  e.z=c.z=c.az+c.dz*d
  e.vx=c.dx*c.p.rush;e.vz=c.dz*c.p.rush
  const h=e.radius+c.p.sweep
  run.mist?.emitBlade(x-c.dz*h,.69,z+c.dx*h,c.x+c.dz*h,.69,c.z-c.dx*h,e.vx,e.vz,h)
  trample(run,c,x,z)
  if(c.time>=c.duration)pass(run,c)
}
