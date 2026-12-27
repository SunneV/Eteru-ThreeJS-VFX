import {mulberry32} from '../core/rng.js'

// The distant belt is scenery. Only these near-field bodies occupy lanes
// and intercept shots. Their positions use simulation time, never frame rate.
export function debrisField(seed,index){
  const next=mulberry32((seed|0)^0x3e1a56f3)
  const rocks=[]
  const count=index===2||index===6?38:index===0?14:25
  const side=next()<.5?1:-1
  for(let i=0;i<count;i++){
    const large=i<Math.ceil(count*.24)
    const radius=large?1.95+next()*2.68:.28+next()**2*.99
    const direction=i%2?1:-1
    const angle=(i+next()*.85)*2.39996
    const distance=13+next()*52
    const x=i===0?3+next()*8:Math.cos(angle)*distance
    const z=i===0?side*(13+radius):Math.sin(angle)*distance
    const y=i===0?-radius*.46:(next()-.46)*(large?9:5)
    const margin=large?8:4
    if(i>0&&Math.abs(z)<margin)continue
    if(rocks.some(r=>Math.hypot(x-r.x,z-r.z)<radius+r.radius+1))continue
    const vx=(next()-.5)*.24,vz=i===0?-side*(.29+next()*.24):direction*(.035+next()*(large?.18:.55))
    rocks.push({x,y,z,vx,vz,radius,phase:next()*6.28,spin:direction*(.03+.067*next())/Math.sqrt(radius),
      hp:large?Math.ceil(radius*.91):1,id:rocks.length})
  }
  return rocks
}

// Sweep the ray against a translating sphere in its own frame. High-speed
// beams and moving missiles must not tunnel through cover on a long tick.
function contact(start,end,rock,flight){
  const ax=start.x-rock.x,ay=(start.y??0)-rock.y,az=start.z-rock.z
  const x=end.x-start.x-rock.vx*flight,y=(end.y??0)-(start.y??0),z=end.z-start.z-rock.vz*flight
  const c=ax*ax+ay*ay+az*az-rock.radius*rock.radius
  const b=ax*x+ay*y+az*z,a=x*x+y*y+z*z
  if(c<=0||b>=0||a<1e-8)return Infinity
  const determinant=b*b-a*c
  return determinant>=0?(-b-Math.sqrt(determinant))/a:Infinity
}

function stillCover(queue,rock,at,serial){
  if(!queue)return true
  let hp=rock.hp
  for(const hit of queue){
    if(hit.at>at||hit.at===at&&hit.serial>serial)break
    if(hit.rock===rock.id)hp-=hit.strength
  }
  return hp>0
}

export function blockRound(battle,event,target){
  const origin=event.origin,end=event.miss??target
  if(!battle.rocks?.length||!origin||!end)return false
  const reach=Math.hypot(end.x-origin.x,end.z-origin.z)
  let first=1-(event.miss?0:(target.radius??0)/Math.max(reach,.01)),rock
  for(const candidate of battle.rocks){
    if(candidate.hp<=0)continue
    const fraction=contact(origin,end,candidate,event.flight)
    if(fraction>=first)continue
    if(!stillCover(battle.rockImpacts,candidate,event.time+event.flight*fraction,event.serial))continue
    first=fraction
    rock=candidate
  }
  if(!rock)return false
  const point={
    x:origin.x+(end.x-origin.x)*first,
    y:(origin.y??0)+((end.y??0)-(origin.y??0))*first,
    z:origin.z+(end.z-origin.z)*first
  }
  event.miss=point
  event.flight*=first
  event.rock=rock.id
  const strength=event.weapon==='rail'||event.weapon==='torpedo'?2:1
  const impacts=battle.rockImpacts??=[]
  const hit={at:event.time+event.flight,rock:rock.id,source:event.source,target:event.target,
    serial:event.serial,weapon:event.weapon,power:event.power,point,strength}
  // A fast shot can overtake a missile. Resolve both in arrival order
  // even when a single simulation tick straddles both contacts.
  const index=impacts.findIndex(other=>other.at>hit.at||other.at===hit.at&&other.serial>hit.serial)
  if(index<0)impacts.push(hit)
  else impacts.splice(index,0,hit)
  return true
}

export function moveRocks(battle,dt){
  const rocks=battle.rocks??=debrisField(battle.seed,battle.index)
  for(const rock of rocks){
    if(rock.hp<=0)continue
    rock.x+=rock.vx*dt
    rock.z+=rock.vz*dt
  }
  const queue=battle.rockImpacts
  if(!queue?.length)return
  let next=0
  for(const hit of queue){
    if(hit.at>battle.time){queue[next++]=hit;continue}
    const rock=rocks[hit.rock]
    // A faster round fired after launch can destroy the original cover.
    // The slow round keeps its trajectory and bursts in the debris.
    if(rock.hp<=0){
      battle.events.push({...hit,type:'debrisHit',time:battle.time,broken:false,radius:rock.radius})
      continue
    }
    rock.hp=Math.max(0,rock.hp-hit.strength)
    rock.struck=battle.time
    battle.events.push({...hit,type:'rockHit',time:battle.time,broken:!rock.hp,radius:rock.radius})
  }
  queue.length=next
}
