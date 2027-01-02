import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {route,smooth,stepPhase} from '../../../../shared/meadow/motion.js'
import {skeleton,solve} from '../../armature.js'
import {contacts} from '../../contact.js'
import {blade} from './motion.js'
import {hit,duration} from './score.js'

interface MantisPose {
  scale?:number
  t?:number
  bank?:number
  turn?:number
  tilt?:number
  look?:number
  tail?:number
  wind?:number
  flutter?:number
  stem?:number
  roll?:number
  wave?:number
  lift?:number
  fold?:number
  claw?:number
  yaw?:number
  walk?:number
}


function walk(p,i,f,chain,back,bend,axis){
  const k=5*i,s=i%2?1:-1,hind=i>=4,row=i>>1
  const root=chain[k],knee=chain[k+1],ankle=chain[k+2],pad=chain[k+3],tip=chain[k+4]
  root.set(hind?-.245:.111,hind?-.049:-.072,s*.115)
  const pg=stepPhase(f.walk,row,s),height=Math.sin(pg*Math.PI)
  const stride=.328*(Math.floor(f.walk)+pg-2)
  const x=-.312+(hind?-.943:.487)*p.size+stride
  const z=s*(hind?.69:.839)*p.size
  const y=blade(x,z,f.stem,f.roll)+.117*height+.006
  tip.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/f.scale)
  // The foot rolls from the pads to the last hook before it lifts.
  ankle.copy(tip)
  ankle.x+=hind?.181:-.14
  ankle.z-=s*.072
  ankle.y+=.138+.076*height
  if(hind)bend.set(-1.01,1.237,.72*s)
  else bend.set(.416,1.339,.948*s)
  solve(root,knee,ankle,bend,axis,hind?.781:.699,hind?.829:.741)
  pad.lerpVectors(ankle,tip,.658)
  pad.y+=.039*height-.021
}

function arm(p,i,f,chain,neck){
  const k=i*5,s=i?1:-1,reach=p.reach,age=f.t-hit
  const root=chain[k],elbow=chain[k+1],joint=chain[k+2],hook=chain[k+3],toe=chain[k+4]
  const clamp=smooth(-.157,.017,age)
  const apart=Math.sin(f.wave*3.1+s*.71)*.016*(1-clamp)
  const angle=f.coxa+apart,blade=f.femur-.37*apart
  const jaw=blade-Math.PI+f.claw+apart*1.1
  const gap=.134+.134*(1-clamp)+s*apart+.019*Math.cos(f.wave*4)*(1-clamp)
  root.set(.701*reach,-.119,.126*s).applyMatrix3(neck)
  root.x+=.08
  root.y+=.063
  function extend(to,from,length,rotation,z){
    const span=Math.sqrt((length*reach)**2-(z-from.z)**2)
    to.set(from.x+span*Math.cos(rotation),from.y+span*Math.sin(rotation),z)
  }
  extend(elbow,root,.603,angle,s*(gap+.129))
  extend(joint,elbow,.702,blade,s*(gap+.012))
  extend(hook,joint,.572,jaw,s*gap)
  extend(toe,hook,.233,jaw+.897+f.fold,s*(gap+.085))
}

// The midge comes in on an independent arc. Its last wing beats and
// the carrier share a point between the teeth from the strike onwards.
const preyPath=[
  [0,-5,2.4,-5],[1.3,-4.32,2.76,-4.34],[2.67,-2.62,3.8,-1.34],
  [3.15,-.59,3.92,.025],[3.58,1.748,3.37,.68],[4.12,2.47,2.76,-.663],
  [4.57,2.04,3.34,-.271],[4.92,1.345,3.322,.751],[5.41,1.724,2.892,.547],
  [5.964,1.921,3.273,.531],[6.213,2.041,2.92,.291]
]

const bearings=route([
  [0,.71,.18,.04],[2.67,.61,.144,.17],[3.32,.08,-.32,-.57],[3.63,-1.06,-.326,-.51],
  [4.1,-2.61,.269,-.74],[4.32,-3.91,.413,-.612],[4.85,-5.12,-.07,-.37],
  [5.21,-6.97,-.41,.664],[5.87,-6.76,.144,.571],[6.253,-7.16,-.407,.55],
  [hit,-6.187,-.61,.347],[6.607,-5.908,-.311,-.238],[7.25,-6.06,-.94,.04],
  [8.44,-6.12,-.59,.131],[9.12,-6.22,-.86,-.18],[duration,-5.97,-.77,.04]
])
export function rig(p,at){
  const chain=skeleton(p.direction),uniforms=chain.uniforms
  const pads=contacts(uniforms),bones=uniforms.uBones.value
  const neck=new Matrix3(),head=new Matrix3(),top=new Vector3(),fly=new Vector4()
  const euler=new Euler(),m=new Matrix4(),origin=new Vector3(),caught=new Vector3()
  const target=[],f:MantisPose={scale:p.size},flight=new Vector4()
  Object.assign(uniforms,{uNeck:{value:neck},uFace:{value:head},uTop:{value:top},uMidge:{value:fly},uBuzz:{value:flight}})
  function locate(i,f,bones,back,bend,axis){
    if(i<2)arm(p,i,f,bones,neck)
    else walk(p,i,f,bones,back,bend,axis)
  }
  function place(t){
    at(t,f)
    f.t=t
    neck.setFromMatrix4(m.makeRotationFromEuler(euler.set(f.bank*.27,-.23*f.turn,f.tilt,'YZX')))
    const feed=smooth(7.47,9.21,t)
    top.set(.893*p.reach,.02,0).applyMatrix3(neck)
    top.x+=.08+.041*feed
    top.y+=.063-.067*feed
    head.setFromMatrix4(m.makeRotationFromEuler(euler.set(.065*f.turn,-f.turn,-f.look,'YZX')))
    chain.pose(f,locate)
    pads()
    chain.tools.set(f.tail,f.wind,f.turn,f.flutter)
    chain.joints.set(f.stem,f.roll,f.wave,f.lift)
    chain.effort.set(f.fold,f.claw,f.tilt,f.yaw)
    caught.set(0,0,0)
    for(const k of [0,5]){
      caught.addScaledVector(bones[k+2],.545+.116*feed)
      caught.addScaledVector(bones[k+1],.192-.052*feed)
      caught.addScaledVector(bones[k+3],.263-.064*feed)
    }
    const pelvis=uniforms.uChest.value
    caught.multiplyScalar(f.scale*.5).applyMatrix3(uniforms.uAttitude.value).add(pelvis)
  }
  // Solve the intercept once, including weight, leaf deflection and the
  // seeded reach. Until the closing stroke the fly keeps an independent path.
  place(hit)
  const x=caught.x*p.direction,z=caught.z/p.path
  const buzz=route([...preyPath,[6.387,x+.115,caught.y+.137,z+.078],[hit,x,caught.y,z]])
  function pose(t){
    place(t)
    buzz(t,target)
    const lock=smooth(hit-.019,hit,t)
    const dist=(1-smooth(6.11,hit,t))*p.path
    origin.set((target[0]+.051*dist*Math.sin(f.wave*23))*p.direction,
      target[1]+.081*dist*Math.sin(f.wave*14.2),target[2]*p.path+.066*dist*Math.cos(f.wave*15.3))
    origin.lerp(caught,lock)
    fly.set(origin.x,origin.y,origin.z,smooth(1.74,2.41,t)*smooth(.11,.76,duration-t))
    bearings(t,target)
    const struggle=Math.exp(-1.43*Math.max(0,t-hit))
    const beat=1-smooth(hit,hit+.18,t)
    flight.set(target[0],target[1],target[2]+.16*struggle*Math.sin(t*21.88),
      .19*struggle+.81*beat)
    return f
  }
  return {uniforms,pose}
}
