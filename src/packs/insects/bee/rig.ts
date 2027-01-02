import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {discHeight} from '../../../shared/meadow/cornflower/support.js'
import {contact} from './forage.js'
import {disc} from './score.js'
import {stepPhase} from '../../../shared/meadow/motion.js'
import {solve} from '../armature.js'

function legs(own,timing){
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
      const brush=k===1?(sign>0?f.brushNear:f.brushFar):0
      const share=(sign>0?f.near:f.far)*(1+sign*own.bias)
      const swing=stepPhase(f.walk,k,sign)
      const behind=1-(Math.floor(f.walk)+swing)*.5
      const toe=reach+.09*sign-(hind?.153:.292)*behind,z=(.46+.092*k)*sign
      // Track one point on the moving disc while the body leans to feed.
      const x=.949*toe-.315*z,w=.315*toe+.949*z
      const pad=discHeight(disc,f,x,w)+.115*Math.sin(swing*Math.PI)
      perch.set(x-f.x,pad-f.y,w-f.z).applyMatrix3(back).multiplyScalar(1/Math.max(.7,f.scale))
      // In flight the filled baskets splay as the leg swings back.
      // Weight the swing by the actual load on each side. During a
      // combing pass the moving disc still governs the foot.
      const cargo=hind?share*(1-f.plant):0
      const trail=hind?.387+.051*share:fore?.025:.23
      const flutter=.037*Math.sin(t*7.9+sign+3*k+own.pattern)
      foot.set(reach-trail-f.leg*(hind?.541+.173*cargo:.19),
        -.57-.089*k-.136*cargo+flutter+.123*cargo*f.leg,
        sign*(.28+.134*k+flutter+.169*cargo*Math.abs(f.leg))+
        (.081+.072*k)*f.pendulum*(hind?.971+.494*cargo:.8))
      // A foot cannot pass through the rebounding flower. Project it onto
      // the moving disc along world up, blending into free flight above it.
      foot.lerp(perch,contact(t,k,timing))
      if(brush>.001){
        const shin=sign>0?26:21
        axis.copy(bones[shin]).lerp(bones[shin+1],.72)
        axis.x+=.107
        axis.z+=sign*.122
        foot.lerp(axis,brush)
        foot.y+=.098*Math.sin(brush*Math.PI)
        foot.z+=sign*.083*Math.sin(brush*Math.PI)
      }
      // A mason bee combs the underside of her abdomen with the hind
      // legs while the fore and middle pairs keep their planted tripod.
      if(hind&&f.scoop>0){
        const stroke=f.scoop*(.82+.18*sign*Math.sin(t*14.5))
        axis.set(-.718-.218*stroke,-.454-.095*f.tail,.192*sign)
        foot.lerp(axis,stroke)
      }
      if(f.scale>.7){
        axis.copy(foot).applyMatrix3(rotation).multiplyScalar(f.scale)
        const r2=(axis.x+f.x)**2+(axis.z+f.z)**2
        const clearance=axis.y+f.y-discHeight(disc,f,axis.x+f.x,axis.z+f.z)
        if(r2<(own.pelt!==undefined?3.46:2.1)&&clearance<0)foot.add(bend.set(0,-clearance/f.scale,0).applyMatrix3(back))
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
  const feet=legs(own,follow.timing),f:Partial<Record<'bank'|'yaw'|'pitch'|'x'|'y'|'z'|'scale'|'tail'|'nod'|'feel'|'feed'|'steer'|'look'|'near'|'far'|'brushNear'|'brushFar'|'flex'|'bend'|'effort'|'sweep'|'under'|'brake'|'twist'|'phase'|'drive'|'spread'|'load'|'stem'|'brush'|'plant',number>>={},chest=new Vector4(),joints=new Vector4(),effort=new Vector4(),tools=new Vector4()
  const spar=new Vector3(),baskets=new Vector4()
  const pair=new Vector4()
  const uniforms={uPair:{value:pair},uBaskets:{value:baskets},uLook:{value:0},uFlex:{value:spar},uAttitude:{value:rotation},uChest:{value:chest},uJoints:{value:joints},uEffort:{value:effort},uSteer:{value:0},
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
    uniforms.uLook.value=f.look
    baskets.set(f.near,f.far,f.brushNear,f.brushFar)
    spar.set(f.flex,f.bend,f.effort)
    pair.set(f.sweep,f.under,f.brake,f.twist)
    effort.set(f.phase,f.drive,f.spread,f.bank)
    tools.set(f.load,f.stem,f.brush,f.plant)
    return f
  }
  const limb=new Vector3(),across=new Vector3()
  function basket(sign,out){
    const i=sign>0?26:21
    limb.subVectors(feet.bones[i+1],feet.bones[i]).normalize()
    across.set(-limb.y,limb.x,0).normalize().cross(limb)
    const reach=.062+.152*Math.cbrt((sign>0?f.near:f.far)*(1+sign*own.bias))
    return out.copy(feet.bones[i]).lerp(feet.bones[i+1],.575).addScaledVector(across,-sign*reach)
      .applyMatrix3(rotation).multiplyScalar(f.scale).add(chest)
  }
  return {pose,basket,uniforms}
}
