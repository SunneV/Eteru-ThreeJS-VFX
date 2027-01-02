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

// A close pass may move another vessel out of the way, but it must not
// give the pilot a route above the belt. Ease back to the navigation plane
// before reaching the rock, leaving the physical contact to the SDF.
function keepPlane(unit,rocks){
  if(!rocks?.length)return 0
  const [a,b,c]=classes[unit.key].radii
  const vx=unit.velocity*Math.cos(unit.heading)+(unit.slideX??0)
  const vz=unit.velocity*Math.sin(unit.heading)+(unit.slideZ??0)
  const reach=Math.max(a,c)+.65
  const ease=1.5+Math.hypot(vx,vz)*.8
  let weight=0
  for(const rock of rocks){
    if(!rock.hp||Math.abs(rock.y??0)>=b+rock.radius)continue
    const x=rock.x-unit.x,z=rock.z-unit.z
    const dx=vx-(rock.vx??0),dz=vz-(rock.vz??0)
    const edge=reach+rock.radius
    // Test the swept course, not an expanding disk around the pilot.
    // Stones already astern should release the vertical lane promptly.
    const lead=clamp((x*dx+z*dz)/Math.max(.001,dx*dx+dz*dz),0,1.4)
    const gap2=(x-lead*dx)**2+(z-lead*dz)**2
    if(gap2<=edge*edge)return 1
    if(gap2>(edge+ease)**2)continue
    const t=1-(Math.sqrt(gap2)-edge)/ease
    weight=Math.max(weight,t*t*(3-2*t))
  }
  return weight
}

function plan(units,rocks){
  const pairs=[]
  let pins
  for(let i=0;i<units.length;i++){
    const a=units[i]
    if(!a.hp)continue
    for(let j=i+1;j<units.length;j++){
      const b=units[j]
      if(!b.hp)continue
      const gap=corridor(a,b)
      if(!gap)continue
      const side=priority(a.id)>priority(b.id)?1:-1
      const base=b.spec.hp/(a.spec.hp+b.spec.hp)
      pins??=[]
      const left=pins[i]??=keepPlane(a,rocks)
      const right=pins[j]??=keepPlane(b,rocks)
      // Move the unencumbered ship instead. In a shared bottleneck the
      // captain has priority and the escort can still steer around cover.
      const share=base*(1-left)*(1-right)+(a.id<b.id?right*(1-left):right)
      pairs.push({a,b,gap,side,share})
    }
  }
  return pairs
}

// Only ships negotiate vertical clearance. Asteroids occupy their actual
// volume, even while a ship is climbing over another vessel.
export function clearLanes(units,dt,rocks?){
  for(const u of units)u.lane=0
  const pairs=plan(units,rocks)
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
