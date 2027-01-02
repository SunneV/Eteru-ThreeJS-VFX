import {mulberry32} from '../core/rng.js'
import {classes} from '../combat/space/classes.js'
import {drillDepth,pointOnLine,shotLine,traceStone} from './rockRay.js'
import {cutLimit,stoneCut} from './rockSdf.js'
import {rockImpact} from './penetration.js'
import {hullEntry} from './shipRay.js'

// The distant belt is scenery. Only these near-field bodies occupy lanes
// and intercept shots. Their positions use simulation time, never frame rate.
export function debrisField(seed,index,units=[]){
  const next=mulberry32((seed|0)^0x3e1a56f3)
  const rocks=[]
  const count=index===2||index===6?38:index===0?14:25
  const side=next()<.5?1:-1
  const crossing=index>0&&(index===2||index===6||seed%3===0)
  // Stretch the outer ends of the belt along long-range gun lanes. The
  // central cover and the number of near-field bodies remain bounded.
  let span=65
  for(const unit of units)span=Math.max(span,Math.abs(unit.x))
  for(let i=0;i<count;i++){
    const large=i<Math.ceil(count*.24)
    const radius=large?1.95+next()*2.68:.28+next()**2*.99
    const direction=i%2?1:-1
    const angle=(i+next()*.85)*2.39996
    const distance=13+next()*52
    const along=distance+Math.max(0,distance-38)*(span-65)/27
    const x=i===0?3+next()*8:Math.cos(angle)*along
    const z=i===0?side*((crossing?1.38:13)+radius):Math.sin(angle)*distance
    // Keep encounter debris on the tactical plane. The steeply tilted
    // outer belt belongs to the sky and never crosses a flight lane.
    const y=i===0?-radius*.17:(next()-.5)*radius*.42
    const margin=large?8:4
    if(i>0&&Math.abs(z)<margin)continue
    if(rocks.some(r=>Math.hypot(x-r.x,z-r.z)<radius+r.radius+1))continue
    const vx=(next()-.5)*.24,vz=i===0?-side*(.29+next()*.24):direction*(.035+next()*(large?.18:.55))
    const phase=next()*6.28,spin=direction*(.03+.067*next())/Math.sqrt(radius)
    if(units.some(u=>u.hp&&Math.hypot(x-u.x,y-u.y,z-u.z)<radius+Math.max(...classes[u.key].radii)+1))continue
    rocks.push({x,y,z,vx,vz,radius,phase,spin,stone:true,
      hp:large?Math.ceil(1.25+radius*1.38):1,id:rocks.length})
  }
  // Two reachable outcrops flank the approach. There is room to hold
  // the centreline; a pilot cutting across either shoulder meets stone.
  for(const hand of [-side,side]){
    const radius=2.35+next()*1.04
    const x=(hand===side?-15:-6)+next()*4,z=hand*(radius+6+next()*1.82)
    if(rocks.some(r=>Math.hypot(x-r.x,z-r.z)<radius+r.radius+1))continue
    if(units.some(u=>u.hp&&Math.hypot(x-u.x,z-u.z)<radius+Math.max(...classes[u.key].radii)+1))continue
    rocks.push({x,y:0,z,vx:next()*.09-.045,vz:-hand*(.035+next()*.04),radius,phase:next()*6.28,
      spin:hand*.04,stone:true,hp:Math.ceil(1.25+radius*1.38),id:rocks.length})
  }
  return rocks
}

// A slow shot may be overtaken. Project only earlier arrivals onto a
// temporary solid. Never put a crater in the world before contact.
function future(rock,queue,at,serial){
  if(!queue?.length)return rock
  let hp=rock.hp,cuts
  for(const hit of queue){
    if(hit.at>at||hit.at===at&&hit.serial>serial)break
    if(hit.rock!==rock.id)continue
    hp-=hit.strength
    if(hp<=0)return null
    if(hit.cut){
      cuts??=rock.cuts?.slice()??[]
      if(cuts.length>=cutLimit)return null
      cuts.push(hit.cut)
    }
  }
  return cuts?{...rock,cuts,hp}:rock
}

// A round passing through an existing bore transfers no energy there.
// Preserve the open segment for the renderer so a moving target or a
// cosmetic spread cannot draw a later shot through its solid rim.
function openBore(span,rock,line,time,stop){
  const skin=traceStone({...rock,cuts:null},line,time,stop)
  if(!skin)return
  span.near=Math.min(span.near,skin.near)
  span.far=Math.max(span.far,skin.far)
}

export function coverAlong(battle,line,stop=1,serial=Infinity,span?){
  const hits=[]
  if(!line)return hits
  for(const rock of battle.rocks??[]){
    const trace=traceStone(rock,line,battle.time,stop)
    if(!trace){
      if(span&&rock.cuts?.length)openBore(span,rock,line,battle.time,stop)
      continue
    }
    const solid=future(rock,battle.rockImpacts,battle.time+line.flight*trace.near,serial)
    if(!solid)continue
    const hit=solid===rock?trace:traceStone(solid,line,battle.time,stop)
    if(hit)hits.push({rock,hit})
    else if(span)openBore(span,rock,line,battle.time,stop)
  }
  return hits.sort((a,b)=>a.hit.near-b.hit.near||a.rock.id-b.rock.id)
}

function schedule(battle,event,line,rock,hit,work){
  const delay=line.flight*hit.near
  const at=event.time+delay,leaveAt=event.time+line.flight*hit.far
  const point=pointOnLine(line,hit.near)
  const exit=work.through?pointOnLine(line,hit.far):null
  const center={...rock,x:rock.x+(rock.vx??0)*delay,z:rock.z+(rock.vz??0)*delay}
  const depth=drillDepth(hit,work.depth)
  const cut=stoneCut(center,at,point,hit.direction,depth,work.radius,work.through)
  const impact={at,rock:rock.id,source:event.source,target:event.target,
    serial:event.serial,weapon:event.weapon,model:event.model,grade:event.grade,round:event.round,
    power:event.power*(event.pierces?.at(-1)?.retained??1),
    magnitude:event.magnitude??1,point,exit,leaveAt,through:work.through,direction:line.direction,
    normal:hit.normal,thickness:hit.thickness,strength:work.strength,cut}
  const queue=battle.rockImpacts??=[]
  const index=queue.findIndex(e=>e.at>at||e.at===at&&e.serial>impact.serial)
  if(index<0)queue.push(impact)
  else queue.splice(index,0,impact)
  if(work.through){
    const pierces=event.pierces??=[]
    pierces.push({entry:point,exit,at,leaveAt,retained:work.retained})
  }else{
    event.miss=point
    event.flight=delay
    event.rock=rock.id
  }
}

// Both the sight and the projectile spend the same energy budget, in
// contact order. Inspecting the sight never schedules damage.
export function penetrationPlan(battle,line,event,gun,stop=1,span?){
  const path=coverAlong(battle,line,stop,event.serial,span)
  let retained=1
  for(let i=0;i<path.length;i++){
    const step=path[i]
    step.work=rockImpact(event,gun,step.hit.thickness,retained,i)
    retained=step.work.retained
    if(!step.work.through){path.length=i+1;break}
  }
  return path
}

export function blockRound(battle,event,target,gun?){
  const origin=event.origin,end=event.miss??target
  if(!battle.rocks?.length||!origin||!end)return false
  const line=shotLine(origin,end,event.flight)
  if(!line)return false
  const stop=event.miss?1:target.key?Math.min(1,hullEntry(target,origin,line.direction)/line.range):
    Math.max(0,1-(target.radius??0)/line.range)
  const span={near:Infinity,far:0}
  const path=penetrationPlan(battle,line,event,gun,stop,span)
  const last=path.at(-1),blocked=!!last&&!last.work.through
  const limit=blocked?last.hit.near:stop
  if(span.near<limit){
    event.directSpan=[span.near*line.range,Math.min(span.far,limit)*line.range]
    event.directEnd??=pointOnLine(line,1)
  }
  for(const {rock,hit,work} of path)schedule(battle,event,line,rock,hit,work)
  return blocked
}

export function moveRocks(battle,dt){
  const rocks=battle.rocks??=debrisField(battle.seed,battle.index,battle.units)
  for(const rock of rocks){
    if(rock.hp<=0)continue
    rock.x+=(rock.vx??0)*dt
    rock.z+=(rock.vz??0)*dt
  }
  const queue=battle.rockImpacts
  if(!queue?.length)return
  let next=0
  for(const hit of queue){
    if(hit.at>battle.time){queue[next++]=hit;continue}
    const rock=rocks[hit.rock]
    // A faster shot can take out the obstruction in flight. Its debris
    // still receives a terminal burst, never a second destruction.
    if(rock.hp<=0){
      battle.events.push({...hit,type:'debrisHit',time:hit.at,broken:false,radius:rock.radius})
      continue
    }
    rock.hp=Math.max(0,rock.hp-hit.strength)
    rock.struck=hit.at
    if(rock.hp&&hit.cut){
      const cuts=rock.cuts??=[]
      if(cuts.length<cutLimit)cuts.push(hit.cut)
      else rock.hp=0
    }
    battle.events.push({...hit,type:'rockHit',time:hit.at,broken:!rock.hp,radius:rock.radius})
  }
  queue.length=next
}
