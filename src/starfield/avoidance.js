import {classes} from '../combat/space/classes.js'
import {angleTo,clamp,distance} from './tactics.js'

// Keep the vertical order fixed across the bow. At a four-way crossing
// the two escorts and a flagship need consistent lanes, not pair swaps.
const priority=id=>id%2?id:-id
const extent=(u,a)=>{
  const [length,,width]=classes[u.key].radii
  const axis=a-u.heading
  return Math.hypot(length*Math.cos(axis),width*Math.sin(axis))
}
function corridor(a,b){
  const line=angleTo(a,b)
  const reach=extent(a,line)+extent(b,line)+.35
  const height=a.rise+b.rise+.85
  const entry=4+height*.71+(a.spec.speed+b.spec.speed)*1.26
  const f=clamp(1+(reach-distance(a,b))/entry,0,1)
  return f*f*(3-2*f)*height
}

function plan(units){
  const pairs=[]
  for(let i=0;i<units.length;i++){
    const a=units[i]
    if(!a.hp)continue
    for(let j=i+1;j<units.length;j++){
      const b=units[j]
      if(!b.hp)continue
      const gap=corridor(a,b)
      if(!gap)continue
      const side=priority(a.id)>priority(b.id)?1:-1
      const share=b.spec.hp/(a.spec.hp+b.spec.hp)
      pairs.push({a,b,gap,side,share})
    }
  }
  return pairs
}

// Plan a vertical fly-by in advance. Stay on the same side of each rock
// for the entire crossing so the helmsman never chases its spinning rim.
export function clearLanes(units,dt,rocks){
  for(const u of units){
    u.lane=0
    if(!rocks||!u.hp)continue
    for(const rock of rocks){
      if(!rock.hp||Math.abs(rock.y)>rock.radius+u.rise+.8)continue
      const required=rock.radius+u.rise+.85-Math.abs(rock.y)
      const reach=rock.radius+extent(u,angleTo(u,rock))+.55
      const lead=3+u.spec.speed*1.35+required*.92
      const p=clamp(1+(reach-distance(u,rock))/lead,0,1)
      const lift=required*p*p*(3-2*p)
      if(lift>Math.abs(u.lane))u.lane=rock.y>0?-lift:lift
    }
  }
  const pairs=plan(units)
  // Revisit adjacent constraints after lifting another ship. Most frames
  // have no overlap. A lone pair is resolved in one pass.
  for(let n=0;n<12&&pairs.length;n++){
    let error=0
    for(const {a,b,gap,side,share} of pairs){
      const needed=gap-(a.lane-b.lane)*side
      if(needed<=0)continue
      error=Math.max(error,needed)
      a.lane+=side*needed*share
      b.lane-=side*needed*(1-share)
    }
    if(error<.001||pairs.length===1)break
  }
  for(const u of units){
    if(!u.hp)continue
    const maxLift=dt*(5+u.spec.speed)
    const lift=clamp((u.lane-u.y)*(1-Math.exp(-7*dt)),-maxLift,maxLift)
    u.y+=lift
    u.climb=dt?lift/dt:0
  }
}
