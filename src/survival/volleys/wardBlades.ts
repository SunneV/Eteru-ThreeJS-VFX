import {nearest} from '../arena.js'
import {hit} from '../damage.js'
import {fly,lift,living,release,trajectory} from './flight.js'

// The jewel peels off the struck panel. An isolated elite is exposed to
// its own returning shrapnel. A crowded one loses an escort instead.
export function stealBlade(run,c){
  if(run.wardBlades.length>=16)return
  const {p,target:e,x,z}=c
  const skip=new Set([e.id])
  const target=nearest(run,x,z,p.relay,skip,true)||e
  const a=2.4*c.spent,r=target===e?1.72:e.radius+.28
  const shot=trajectory('moon_crown','shard',p,target,.072,c.spent)
  shot.skip=target===e?null:skip
  shot.radius=.147+.007*p.level
  shot.curve=.25*Math.sin(a)
  lift(shot,x+r*Math.cos(a),e.isBoss?2.92:2.08,z+r*Math.sin(a))
  release(shot,target.x,.78,target.z)
  run.wardBlades.push(shot)
}

export function advanceWardBlades(run,dt){
  for(let i=run.wardBlades.length-1;i>=0;i--){
    const s=run.wardBlades[i]
    s.age+=dt
    if(s.age<s.launch)continue
    if(living(s.target))s.end.set(s.target.x,.78,s.target.z)
    if(!fly(run,s,dt))continue
    const e=s.targetHit
    if(e)hit(run,e,s.id,s.p.fragment,e.x-s.origin.x,e.z-s.origin.z,.86)
    else run.fx?.stone(s)
    run.mist?.emitImpulse(s.x,s.z,0,0,1.21,.86,0,1.21,.18)
    run.wardBlades.splice(i,1)
  }
}
