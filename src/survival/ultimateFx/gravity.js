import {gravity} from '../../packs/atlas/fieldsVoid.js'
import {brush} from '../../packs/atlas/brush.js'

// Tilt fragments into opposing tracks that close around the sphere.
function orbit(f,t,y,r,lod){
  const k=Math.min(1,t*5,Math.max(0,(contact-t)*10))
  if(!k)return
  for(let i=0;i<2+lod;i++){
    const tilt=(i%2?.55:-.44)+Math.sin(i+t*7)*.15
    const a=1.57*i+t*(i%2?7:-9)
    f.ring(0,y,0,r*(1.17+.053*i),.012,2,k*.83,tilt,.47*i,0,a,1.71)
    f.ring(0,y,0,r*(1.21+.053*i),.007,1,k*.76,tilt,.47*i,0,a+.28,1.46)
  }
}

// The gallery plunge ends at 62%. Lock that frame to gameplay contact,
// even when the wind-up and the pressure tail have different durations.
const contact=.62
export function gravityHammer(stage,colors){
  const settings={seed:4875,kind:'atlas',colors:colors.slice(0,3),duration:4,quality:'eco'}
  const frame=brush(stage,settings,'line rock orb')
  return (cast,lod,power)=>{
    const t=cast.age-cast.impact
    const phase=t<0?contact*cast.age/cast.impact:contact+(1-contact)*t/(cast.duration-cast.impact)
    stage.scale.setScalar(2.31+.51*power)
    frame.begin(phase,0,0,1,phase)
    gravity(frame,phase,null,lod,orbit)
    frame.end()
  }
}
