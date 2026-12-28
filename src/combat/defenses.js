import * as T from 'three'
import {byTarget,lastContact} from './events.js'
import {breaksGround,breaksOnHit,smooth} from './plan.js'
import {edgeOf,shapeOf,waitOf} from './wards/blow.js'
import {createCrystal} from './wards/crystal.js'
import {createScales} from './wards/scales.js'

// Resolve by arrival, not launch. A faster bolt can overtake a slower one.
// The breaking blow is intercepted for its full duration, including beam holds.
export function applyBarriers(plan){
  let targets
  for(const {i,defense:mode} of plan.enemies){
    if(!breaksOnHit(mode))continue
    targets??=byTarget(plan)
    const hits=targets[i].filter(e=>!e.groupWard).sort((a,b)=>a.contact-b.contact||a.id-b.id)
    const capacity=mode==='fracture'?hits.length:breaksGround(plan.config.power)?1:2
    for(const [index,e] of hits.entries()){
      if(index<capacity){
        e.defense='ward'
        e.barrier={mode,damage:(index+1)/capacity,breaks:index+1===capacity}
      }else{
        e.defense='hit'
        delete e.barrier
      }
    }
  }
  return plan
}

const forward=new T.Vector3(0,0,1)
const turnBack=new T.Quaternion(),facing=new T.Vector3()
export function barrierWindow(hits,ready){
  const first=hits[0],last=hits.at(-1),start=Math.max(ready,first.contact-.54)
  const breach=last.barrier.breaks?last.contact+last.hold:Infinity
  const raiseTime=Math.min(.26,first.contact-start)
  const radius=first.barrier.mode==='shatter'?1.32:1.16
  return {start,breach,radius,riseAt:t=>t>=first.contact?1:smooth((t-start)/Math.max(.0001,raiseTime))}
}

// Fast out of the contact, then ever slower. A beam pushes for as long as it holds.
const advance=(age,hold)=>hold>.2?.35*(1-Math.exp(-age*26))+.65*smooth(age/hold):.86*(1-Math.exp(-age*30))+.14*(1-Math.exp(-age*4))

function defense(group,o,hits,ready,plan){
  const first=hits[0],last=hits.at(-1)
  const {breach,radius,riseAt}=barrierWindow(hits,ready)
  const root=new T.Group()
  root.name='Barrier '+first.barrier.mode+' '+(o.enemy.i+1)
  group.add(root)
  const make=first.barrier.mode==='shatter'?createScales:createCrystal
  const shape=shapeOf(plan.config),wait=waitOf(plan.config)
  // The edge of every blow in the plane of the shield.
  const edges=hits.map(e=>{
    const line=edgeOf(e,plan)
    turnBack.setFromUnitVectors(forward,facing.subVectors(e.origin,e.end).normalize()).invert()
    line.applyQuaternion(turnBack).setZ(0)
    return line.lengthSq()>1e-4?line.normalize():line.set(1,0,0)
  })
  const {panel,shards,uniforms:u,geometry,material}=make(root,{seed:first.seed,radius,compact:plan.config.compact,
    shape,turn:Math.atan2(edges[0].y,edges[0].x)})
  u.blunt.value=shape.blunt
  u.wait.value=wait
  u.slit.value.set(edges[0].x,edges[0].y,0,shape.half)
  // Surface effects follow the recoil of the actual barrier.
  o.reactionPanel={root,panel,radius}
  // A wall that never breaks has no end to its life.
  const life=u.life.value=last.barrier.breaks?Math.min(2,plan.duration-breach):2
  const worn=hits.find(e=>!e.barrier.breaks&&e.barrier.damage>=.5)

  function update(t){
    const after=t-breach,rise=riseAt(t),broken=after>=0
    root.visible=rise>0&&(!broken||after<life)
    // Splinters start in the original impact plane when the victim is knocked back.
    root.position.copy(broken?last.end:o.ward)
    root.quaternion.setFromUnitVectors(forward,broken?last.barrier.normal:o.front)
    const current=lastContact(hits,t),hit=hits[current]
    const age=hit?t-hit.contact:0,prior=hits[current-1]?.barrier.damage??0
    const damage=hit?prior+(hit.barrier.damage-prior)*advance(age,hit.hold):0
    for(const [i,strike] of u.strikes.value.entries()){
      const e=hits[current-i]
      // A held beam keeps feeding the light at its contact.
      const since=e?t-e.contact-wait:-1
      strike.set(0,0,0,since<0?-1:Math.min(since,.05)+Math.max(0,since-Math.max(.05,e.hold)))
      if(e)u.blows.value[i].set(edges[current-i].x,edges[current-i].y,0,shape.half)
    }
    const straining=hit?.barrier.breaks?hit.hold>.2?smooth(age/hit.hold)**2:1:0
    u.clock.value=t
    u.rise.value=rise
    u.damage.value=damage
    u.crack.value=hit?.2+1.05*Math.sqrt(damage):0
    u.strain.value=straining*(broken?1.25*Math.exp(-Math.max(0,after-wait)*5):1)
    u.pierced.value=shape.pierce&&hit?t-first.contact:-1
    u.after.value=broken?after:-1
    u.knocked.value=worn&&t>=worn.contact?t-worn.contact:-1
    panel.visible=t<breach
    shards.visible=broken
  }
  function dispose(){
    delete o.reactionPanel
    geometry.dispose()
    material.dispose()
    root.removeFromParent()
  }
  return {update,dispose}
}

export function createBarriers(group,plan,cast){
  const instances=[]
  for(const {i,defense:mode} of plan.enemies){
    if(!breaksOnHit(mode))continue
    const o=cast.opponents[i]
    const hits=o.events.filter(e=>e.barrier)
    if(hits.length)instances.push(defense(group,o,hits,plan.groupWard?.breach??0,plan))
  }
  const update=t=>{for(const instance of instances)instance.update(t)}
  update.dispose=()=>{for(const instance of instances)instance.dispose();instances.length=0}
  return update
}
