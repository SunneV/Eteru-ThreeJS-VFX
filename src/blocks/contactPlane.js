import {clamp,DEG} from './shared.js'

// Zero yaw faces +Z. Positive pitch raises the normal without rotating the grid about it.
export function planeRotation(T,yaw,pitch){
  return new T.Quaternion().setFromEuler(new T.Euler(-pitch*DEG,yaw*DEG,0,'YXZ'))
}

// Shared by the projectile emitter and the receiving panels. The pattern must not depend
// on the random seed, scene duration, LOD, or playback direction of either block.
export function contactPattern({count,spread,impactAt,lastImpactAt}){
  const n=clamp(Math.round(count),1,16)
  return Array.from({length:n},(_,i)=>{
    const angle=(i-1)*Math.PI*2/6+(i>6?Math.PI/6:0)
    const distance=i===0?0:spread*(i>6?1:0.76)
    const at=impactAt+Math.max(0,lastImpactAt-impactAt)*i/Math.max(1,n-1)
    return {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance,at}
  })
}
