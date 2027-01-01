import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {disc} from './score.js'

export const bodyFrame=`
uniform mat3 uAttitude;
uniform vec4 uChest,uJoints,uEffort,uTools;
vec3 world(vec3 p){return uChest.xyz+uAttitude*p*uChest.w;}
void carry(inout vec3 p,inout vec3 n){p=world(p);n=uAttitude*n;}
`

// Two hinged segments of fixed length meet at the knee. Project the outside
// bend onto the plane through the leg, perpendicular to hip -> ankle.
function solve(hip,knee,ankle,bend,axis,femur,tibia){
  axis.subVectors(ankle,hip)
  const d=axis.length(),length=Math.min(d,femur+tibia-.002)
  axis.multiplyScalar(1/d)
  ankle.copy(hip).addScaledVector(axis,length)
  const along=(femur*femur-tibia*tibia+length*length)/(2*length)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  knee.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,femur*femur-along*along)))
}

function legs(own){
  const bones=Array.from({length:30},()=>new Vector3())
  const bend=new Vector3(),axis=new Vector3(),foot=new Vector3(),perch=new Vector3()
  const back=new Matrix3()
  function place(f,t,rotation){
    back.copy(rotation).transpose()
    // Pose the carriers first so the middle pair can reach the combs.
    for(let i=5;i>=0;i--){
      const sign=i%2?1:-1,k=i>>1,a=5*i
      const hip=bones[a],knee=bones[a+1],ankle=bones[a+2],heel=bones[a+3],tip=bones[a+4]
      const hind=k===2,fore=k===0,reach=hind?-.69:fore?.59:-.024
      const brush=k===1?f.brush:0
      const toe=reach+.09*sign,z=(.46+.092*k)*sign
      // Track one point on the moving disc while the body leans to feed.
      const x=.949*toe-.315*z,w=.315*toe+.949*z
      const pad=disc+f.stem-.112*(x*x+w*w)
      perch.set(x-f.x,pad-f.y,w-f.z).applyMatrix3(back).multiplyScalar(1/Math.max(.7,f.scale))
      const trail=hind?.42:fore?.025:.23
      const flutter=.037*Math.sin(t*7.9+sign+3*k+own.pattern)
      foot.set(reach-trail-f.leg*(hind?.58:.19),-.57-.089*k-.15*f.load*Number(hind)+flutter,
        sign*(.28+.134*k+flutter)+(.08+.072*k)*f.pendulum)
      // A foot cannot pass through the rebounding flower. Project it onto
      // the moving disc along world up, blending into free flight above it.
      foot.lerp(perch,f.plant)
      if(brush>.001){
        const shin=sign>0?26:21
        axis.copy(bones[shin]).lerp(bones[shin+1],.72)
        axis.x+=.107
        axis.z+=sign*.122
        foot.lerp(axis,brush)
        foot.y+=.063*Math.sin(brush*Math.PI)
      }
      if(f.scale>.7){
        axis.copy(foot).applyMatrix3(rotation).multiplyScalar(f.scale)
        const r2=(axis.x+f.x)**2+(axis.z+f.z)**2
        const clearance=axis.y+f.y-disc-f.stem+.112*r2
        if(r2<2.1&&clearance<0)foot.add(bend.set(0,-clearance/f.scale,0).applyMatrix3(back))
      }
      hip.set(.246-.23*k,-.186,sign*(.162+.025*k))
      ankle.set(foot.x+(hind?.14:fore?-.12:.05),foot.y+.145+.055*k,
        foot.z-sign*.083+.065*f.pendulum)
      bend.set(fore?.94:hind?-.74:-.34,.55,sign*.91)
      solve(hip,knee,ankle,bend,axis,.327+.035*k,.383+.051*k)
      heel.copy(ankle).lerp(foot,.65)
      heel.x+=.04-.043*k
      heel.z+=.038*sign
      tip.copy(foot)
    }
  }
  return {bones,place}
}

// The very same transform is used for shell, filaments, tarsi and the launch
// position of detached pollen. Reflection is applied only once, here.
export function rig(own,follow){
  const rotation=new Matrix3(),euler=new Euler(),matrix=new Matrix4()
  const feet=legs(own),f={},chest=new Vector4(),joints=new Vector4(),effort=new Vector4(),tools=new Vector4()
  const spar=new Vector3()
  const uniforms={uFlex:{value:spar},uAttitude:{value:rotation},uChest:{value:chest},uJoints:{value:joints},uEffort:{value:effort},uSteer:{value:0},
    uTools:{value:tools},uBones:{value:feet.bones}}
  function pose(t){
    follow(t,f)
    euler.set(f.bank,-f.yaw,f.pitch,'YZX')
    rotation.setFromMatrix4(matrix.makeRotationFromEuler(euler))
    feet.place(f,t,rotation)
    for(let i=0;i<9;i+=3)rotation.elements[i]*=own.direction
    chest.set(f.x*own.direction,f.y,f.z,f.scale)
    joints.set(f.tail,f.nod,f.feel,f.feed)
    uniforms.uSteer.value=f.steer
    spar.set(f.flex,f.bend,f.effort)
    effort.set(f.phase,f.drive,f.spread,f.bank)
    tools.set(f.load,f.stem,f.brush,f.plant)
    return f
  }
  const limb=new Vector3(),across=new Vector3()
  function basket(sign,out){
    const i=sign>0?26:21
    limb.subVectors(feet.bones[i+1],feet.bones[i]).normalize()
    across.set(-limb.y,limb.x,0).normalize().cross(limb)
    const reach=.062+.152*Math.cbrt(f.load*(1+sign*own.bias))
    return out.copy(feet.bones[i]).lerp(feet.bones[i+1],.575).addScaledVector(across,-sign*reach)
      .applyMatrix3(rotation).multiplyScalar(f.scale).add(chest)
  }
  return {pose,basket,uniforms}
}
