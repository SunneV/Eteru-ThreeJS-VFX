import {nearest} from '../arena.js'
import {hit,strikeArea} from '../damage.js'
import {crownTarget} from '../targeting.js'
import {startProcession,advanceProcession} from './procession.js'
import {advanceWardBlades,stealBlade} from './wardBlades.js'
import {living} from './flight.js'

const id='moon_crown'
export const eclipseFade=.37

// One marked enemy carries the whole coronation. The centre, the field
// pulling the crowd and the final blast all follow the same world point.
export function crown(run,p,target){
  if(!target||run.crowns.length>=3)return
  const c={p,target,x:target.x,z:target.z,age:0,next:p.windup,
    hits:0,spent:0,end:p.windup+(p.count-1)*p.interval}
  startProcession(run,c)
  run.crowns.push(c)
}

function mark(run,c){
  if(!living(c.target)){
    // Pass unspent jewels to the closest survivor in the circle first.
    c.hits=0
    c.target=nearest(run,c.x,c.z,c.p.radius)||crownTarget(run,c.p)
  }
  if(!c.target)return
  c.x=c.target.x
  c.z=c.target.z
}

function gather(run,c,dt){
  const {p,x,z}=c
  const reach=p.radius
  const force=p.draw*(1+.53*c.age/c.end)*dt
  for(const e of run.enemies){
    if(e===c.target||e.hp<=0||e.isBoss||e.ward>0)continue
    const dx=x-e.x,dz=z-e.z,d2=dx*dx+dz*dz
    if(d2>=reach*reach||d2<.39)continue
    const k=force*(e.isElite?.38:1)/Math.max(1.46,Math.sqrt(d2))
    e.kx+=k*dx
    e.kz+=k*dz
  }
  run.mist?.emitField(x,z,reach,-1.7,-1.41,.24)
}

function strike(run,c){
  const {p,target:e,x,z}=c
  const last=++c.spent===p.count
  const breaker=e?.ward>0?p.breaker:1
  if(e){
    const value=p.damage*(1+p.ramp*c.hits++)*breaker
    if(p.orders&&breaker>1&&!e.chestType)stealBlade(run,c)
    hit(run,e,id,value,x-run.x,z-run.z,last?1.18:.21)
    const broken=p.shatter&&breaker>1&&!e.ward
    if(broken||p.evolved&&c.hits%3===0){
      const size=broken?p.shatter:p.blast
      strikeArea(run,id,x,z,size,p.damage*(broken?1.38:.75),.46)
      run.fx?.ring(x,z,size,'#da9cff')
      run.mist?.emitImpulse(x,z,0,0,size*1.25,1.02,0,1.4,.2)
    }
  }
  if(last){
    // The final jewel already paid the marked target's single-target hit.
    strikeArea(run,id,x,z,p.radius,p.damage*p.eclipse,1.13,false,e)
    run.fx?.cue('eclipse',run.fx.pan(x,z))
    run.mist?.emitImpulse(x,z,0,0,p.radius*1.33,1.56,0,1.92,.34)
  }else if(c.spent%2===1){
    run.fx?.cue('chime',run.fx.pan(x,z),.89+.025*c.spent)
  }
}

export function advanceCrowns(run,dt){
  if(run.wardBlades.length)advanceWardBlades(run,dt)
  for(let i=run.crowns.length-1;i>=0;i--){
    const c=run.crowns[i]
    c.age+=dt
    if(c.marching){
      advanceProcession(run,c,dt)
      continue
    }
    if(c.spent<c.p.count){
      mark(run,c)
      gather(run,c,Math.min(dt,c.end+dt-c.age))
      while(c.next<=c.age&&c.spent<c.p.count){
        mark(run,c)
        strike(run,c)
        c.next+=c.p.interval
      }
    }
    if(c.age>=c.end+eclipseFade)run.crowns.splice(i,1)
  }
}
