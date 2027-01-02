import {Vector4} from 'three'
import {rig,articulate} from '../rig.js'
import {solve} from '../../armature.js'
import {body} from './body.js'
import {wings} from './wings.js'
import {filaments,tails} from './tails.js'
import {swarm} from './swarm.js'
import {pond} from './pond.js'
import {skim,free} from './score.js'

export {motion} from './motion.js'
const hip=[.196,-.016,-.181],length=[0,.272,.314]

function reach(i,f,bones,back,bend,axis){
  const row=i>>1,side=i%2?1:-1,k=i*5
  const toe=bones[k+4]
  bones[k].set(hip[row],-.091,.094*side)
  if(row===0){
    const extension=1.418+.111*f.drift+.036*Math.sin(f.time*8.371+side)
    toe.set(extension,.012-.127*f.drift+.181*f.leg+.103*Math.sin(f.time*6.912+side),
      side*(.153+.097*f.fan)+.289*f.sway)
    // Keep the long front femora outside the two eyes during the catch.
    const heel=bones[k+2],pad=bones[k+3]
    heel.copy(toe).addScaledVector(axis.set(-1,.272,.231*side).normalize(),.271)
    bend.set(.11,-.382,side)
    solve(bones[k],bones[k+1],heel,bend,axis,.532,.594)
    pad.copy(heel).lerp(toe,.723)
    pad.y+=.034
  }else{
    toe.set(.368-.498*row-.139*f.leg,-.399-.071*row-.092*f.leg+.071*f.drift,
      side*(.113+.089*row+.138*f.drift)+.213*f.sway)
    articulate(bones,k,row,side,length[row],bend,axis)
  }
}

export function actor(p,sample){
  const skin=rig(p,sample,reach),{uniforms}=skin
  const fan=filaments(p,sample,uniforms)
  function pose(t){
    const f=skin.pose(t)
    return fan(f)
  }
  const touch=pose(skim),trace=new Vector4(touch.x,touch.z,0,0)
  const lift=pose(free)
  trace.z=lift.x;trace.w=lift.z
  uniforms.uTrace={value:trace}
  return {uniforms,pose}
}

export function build(s,sample){
  const {uniforms,pose}=actor(s.own,sample)
  Object.assign(s.uniforms,uniforms)
  body(s)
  wings(s)
  tails(s)
  swarm(s)
  pond(s)
  return t=>pose(t).toArray(s.picture.contact)
}
