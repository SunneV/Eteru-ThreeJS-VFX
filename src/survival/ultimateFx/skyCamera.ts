import {Vector3} from 'three'
import {sat,smooth} from '../../combat/math.js'
import {meteorPoint} from '../../combat/meteor.js'
import {leadingRadius,planDescent} from './meteorPlan.js'

const up=new Vector3(0,1,0)

// Rise above the leading stone before ignition. Track its real descent
// off centre so the destination stays visible, then open out for the wave.
export function createSkyCamera(){
  const path={origin:new Vector3(),landing:new Vector3()}
  const head=new Vector3(),eye=new Vector3(),aim=new Vector3()
  const shot={eye,aim,blend:0,fov:0,roll:0}
  return (cast,aspect,heading)=>{
    const t=cast.age-cast.impact
    planDescent(path,leadingRadius(sat((cast.level-1)*.25)))
    meteorPoint(path,t,head)
    const land=smooth((t+.72)/1.15)
    const sweep=smooth((t+.16)/.83)
    const follow=(1-land)*.64
    const scale=cast.radius/8
    const retreat=(1-land)*9.4+land*(16.6+5.9*sweep)
    const distance=retreat*Math.max(1,Math.min(2.4,1.08/aspect))
    const angle=1.39-.56*land
    const yaw=heading+.16*Math.sin(cast.age*2.15)*(1-sweep)
    aim.copy(head).multiplyScalar(follow).applyAxisAngle(up,heading)
    eye.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle))
    eye.multiplyScalar(distance).add(aim)
    eye.y+=head.y*(1-follow)*(1-land)
    eye.multiplyScalar(scale)
    aim.multiplyScalar(scale)
    eye.x+=cast.x;eye.z+=cast.z
    aim.x+=cast.x;aim.z+=cast.z
    aim.y+=.51
    shot.fov=43+4*sweep
    shot.roll=.066*Math.sin(cast.age*3.1)*(1-sweep)
    shot.blend=smooth(cast.age/.83)*(1-smooth((cast.age-cast.duration+.81)/.81))
    return shot
  }
}
