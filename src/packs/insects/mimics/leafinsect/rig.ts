import {skeleton,solve} from '../../armature.js'
import {contacts} from '../../contact.js'
import {smooth,stepPhase} from '../../../../shared/meadow/motion.js'
import {plant,offset} from './motion.js'

interface LeafPose {
  scale?:number
  bough?:number
  whip?:number
  flex?:number
  wave?:number
  lean?:number
  turn?:number
  nod?:number
  rattle?:number
  wind?:number
  probe?:number
  load?:number
  press?:number
}


// Rows start with the forelegs. The first tip to touch the soft young
// leaf belongs to the near foreleg. Two other feet take its weight.
export const segments=[
  [.671,.647],[.788,.664],[1.029,.938]
]
const origins=[[.672,-.06,.116],[.383,-.076,.127],[.086,-.063,.151]]
const feet=[1.694,.418,-1.017],heel=[-.201,-.047,.189]

export function rig(p,at){
  const chain=skeleton(p.direction),shadows=contacts(chain.uniforms),f:LeafPose={scale:p.size}
  function locate(i,f,bones,back,bend,axis){
    const row=i>>1,s=i%2?1:-1,k=i*5
    const base=bones[k],knee=bones[k+1],ankle=bones[k+2],pad=bones[k+3],tip=bones[k+4]
    const [a,b,c]=origins[row]
    base.set(a,b,c*s)
    const phase=stepPhase(f.walk,row,-s),h=Math.sin(Math.PI*phase)
    const touch=i===1?f.probe:0,w=Math.floor(f.walk)+phase
    const x=-.82+.37*w+feet[row]*p.size+.124*touch*h
    const span=smooth(1.364,2.526,x)
    const z=s*(.057+.212*span+.111*h+.092*h*touch)
    const reach=plant(x,z,f)+(.188+.066*touch)*h+.003
    tip.set(x-f.x,reach-f.y,z+offset(x,f)-f.z).applyMatrix3(back).multiplyScalar(1/p.size)
    // Resolve the heel in the local slope of the leaf. An offset in the
    // body frame alone would drive it through the blade as the petiole rolls.
    const ax=x+(heel[row]+(row===1?.037:0)*h)*p.size
    const az=z+s*(row===1?.207:.136)*p.size
    const lift=reach-plant(x,z,f)
    const ay=plant(ax,az,f)+lift+(.091+.054*h)*p.size
    ankle.set(ax-f.x,ay-f.y,az+offset(ax,f)-f.z).applyMatrix3(back).multiplyScalar(1/p.size)
    if(row===0)bend.set(.43,.48+.41*touch,1.31*s)
    if(row===1)bend.set(.103,.204,1.561*s)
    if(row===2)bend.set(-.56,.36,1.53*s)
    solve(base,knee,ankle,bend,axis,...segments[row] as [number,number])
    pad.lerpVectors(ankle,tip,.66)
    pad.y+=.033+.042*h
    pad.z+=s*(.026+.014*h)
  }
  function pose(t){
    at(t,f)
    chain.pose(f,locate)
    shadows()
    chain.joints.set(f.bough,f.whip,f.flex,f.wave)
    chain.tools.set(f.lean,f.turn,f.nod,f.rattle)
    chain.effort.set(f.wind,f.probe,f.load,f.press)
    return f
  }
  return {pose,uniforms:chain.uniforms}
}
