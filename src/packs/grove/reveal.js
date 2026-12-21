import {PointLight} from 'three'
import {createActor} from '../../actors/index.js'
import {CYCLE} from './species.js'

// Cutaway. When somebody stands behind the plant, the crown opens from their
// side and the trunk is sawn down to a stump; it all grows back once they have
// left. `gate` runs from 0 (whole) to 1 (stump).
const OPEN=.45,CLOSE=.75
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

// The swordsman of the action previews strolls past behind the plant. A soft key
// light keeps up with them, so the cape and the blade read on a dark stage too.
function walker(path,behind){
  const actor=createActor({as:'Passer-by',scale:1.16,rig:{style:'knight',weapon:'sword',
    motions:[{clip:'idle_ready',at:[0,1],speed:4,yaw:Math.PI/2,from:[-path,0,behind],to:[path,0,behind]}]}},{duration:CYCLE})
  const key=new PointLight(0xfff1de,4,8,1.5)
  key.position.set(-2.1,2.6,.9)
  actor.group.add(key)
  return (t,x)=>{
    actor.update(t*CYCLE,CYCLE)
    actor.group.position.set(x,Math.abs(Math.sin(t*Math.PI*14))*.05,behind)
    actor.group.scale.setScalar(1.16*Math.max(1e-3,smooth(t,0,.05)*(1-smooth(t,.95,1))))
    return actor.group
  }
}

export function createReveal(group,plant,r,{gate,seen}){
  const fixed=Math.max(0,Math.min(1,r.cutaway??0)),path=plant.extent[0]+1.6,behind=plant.wood?-1.15:-plant.extent[0]*.62
  const stroll=r.walkBehind?walker(path,behind):null
  if(stroll)group.add(stroll(0,-path))
  let body=null,eased=0,last=null
  // A body at [x, y, z] in the space of the plant, or null once it has left.
  group.userData.revealAt=at=>{body=at}
  return seconds=>{
    const step=last==null?0:Math.max(0,Math.min(.1,seconds-last))
    last=seconds
    if(body)seen.set(...body)
    eased=body?Math.min(1,eased+step/OPEN):Math.max(0,eased-step/CLOSE)
    let open=Math.max(fixed,eased*eased*(3-2*eased))
    if(stroll){
      const t=((seconds%CYCLE)+CYCLE)%CYCLE/CYCLE,x=path*(2*t-1),hidden=plant.extent[0]*(plant.wood?.92:.8)
      stroll(t,x)
      open=Math.max(open,smooth(x,-hidden-.75,-hidden+.55)*(1-smooth(x,hidden-.35,hidden+1.05)))
      seen.set(x,1,behind)
      group.userData.pressAt({at:[x,.9,behind],way:[.25,0,0],radius:.95})
    }
    gate.value=open
  }
}
