import * as T from 'three'
import {signatureGrip} from './stances.js'

const forward=new T.Vector3(0,0,1)
const up=new T.Vector3(0,1,0)

// Keep the dummy's floating hands, weapon and VFX sockets on one pose.
// The authored solver owns every blade swing and the bow's moving nock.
export function createHeroGrip({id,rig,right,left,motion}){
  const {hand_R:main,hand_L:assist,weapon_hilt:hilt}=rig.sockets
  const inv=new T.Matrix4(),rotation=new T.Quaternion()
  const direction=new T.Vector3(),orient=new T.Quaternion(),cant=new T.Quaternion()
  const offset=new T.Vector3()
  const arrow=rig.group.getObjectByName('nocked_arrow')
  const bow=rig.weapon==='bow'
  const signature=signatureGrip({id,left,right},point,direction,angle=>orient.multiply(cant.setFromAxisAngle(forward,angle)))
  const string=rig.group.getObjectByName('bow_string')?.geometry.attributes.position

  function place(socket,hand){
    inv.copy(socket.parent.matrixWorld).invert()
    socket.position.copy(hand.position).applyMatrix4(rig.group.matrixWorld).applyMatrix4(inv)
    socket.updateMatrixWorld(true)
  }

  function point(x,y,z){
    direction.set(x,y,z).normalize()
    orient.setFromUnitVectors(forward,direction)
  }

  function mirrorCut(){
    // Reflect in the aim plane. Reversing the entire authored arc would
    // turn a rising cut into a descending one on alternate swings.
    rotation.copy(rig.group.quaternion).invert()
    direction.set(Math.cos(motion.yaw),0,-Math.sin(motion.yaw)).applyQuaternion(rotation)
    right.position.reflect(direction)
    rotation.setFromAxisAngle(up,-motion.yaw)
    hilt.getWorldQuaternion(orient).premultiply(rotation)
    orient.set(orient.x,-orient.y,-orient.z,orient.w).premultiply(rotation.invert())
    orient.premultiply(rotation.copy(rig.group.quaternion).invert())
  }

  function holdBow({cast,guard,dash,hop,swing,cut,phase}){
    // Retain the exact separation in the authored draw/release, including
    // the free hand following through when the string springs forward.
    if(motion.clip==='bow_draw_release')offset.subVectors(left.position,right.position)
    else{
      // Other body clips have unrelated phases. Keep the arrow nocked
      // in transit instead of firing it halfway through a dash.
      offset.set(0,0,-.478)
      string.setZ(1,offset.z)
      string.needsUpdate=true
      arrow.visible=!cut
      arrow.position.z=offset.z
      rig.sockets.weapon_tip.position.z=.96+offset.z
    }
    const arc=cut?Math.sin((phase-.48)*Math.PI*2)*Math.sin(phase*Math.PI):0
    point(.99*(1-cast)-arc*2,-.12+.32*guard-.48*dash+.12*cast,.14+.86*cast+.54*Math.abs(arc))
    const ghost=id==='phantom'
    orient.multiply(cant.setFromAxisAngle(forward,(ghost?-.86:.48)*cast-.56*arc))
    right.position.set(.51-.59*cast-.45*arc,1.04+hop+.25*cast-.16*dash,.421+.36*cast+.038*swing+.11*dash)
    if(ghost)right.position.y+=.159*cast
    left.position.copy(right.position).add(offset.applyQuaternion(orient))
  }

  function holdFocus({cast,guard,dash,hop,swing,recoil,ultimate,reap}){
    const scythe=id==='witch'
    const lift=.12*guard+.05*dash+(scythe?-.08:.25)*cast+.03*swing+.13*ultimate
    const baseY=scythe?.91:.79
    right.position.set(-.312-.08*dash-.081*ultimate,baseY+lift+hop,.34+.21*cast-.11*recoil)
    if(scythe){
      const pitch=reap?.17*Math.cos(reap.progress*Math.PI*2):.14
      right.position.x+=cast*.27
      point(-.28*(1-cast)-.22*ultimate,.96*(1-cast)+pitch*cast,.05+.95*cast)
      orient.multiply(cant.setFromAxisAngle(forward,Math.PI+.14*cast))
      if(reap)hilt.scale.setScalar(1+cast*Math.min(2.6,.865*reap.profile.range-1.42))
    }else point(.78-.63*cast,.66-.59*cast+.3*ultimate,.085+cast)
    left.position.copy(right.position).addScaledVector(direction,scythe?.39:.62)
  }

  function holdSword({cut,guard,dash,hop,swing,recoil}){
    left.position.set(.36-.27*guard,.895+hop+.2*guard+.045*swing,.184+.29*guard-.13*recoil)
    if(cut)return
    right.position.set(-.36-.06*dash,.91+hop+.04*swing,.21-.18*dash-.06*swing)
    point(-.54-.25*dash,-.52+.58*dash+.24*guard,.67-.98*dash)
  }

  return function updateGrip(state){
    if(bow)holdBow(state)
    else if(id==='knight')holdSword(state)
    else if(state.cut){
      // A scythe and staff can follow a purchased slash without forcing
      // the second hand through the torso on a full rotation.
      left.position.set(.39,1.02+state.hop,.33)
    }else if(id==='witch'||id==='mage')holdFocus(state)
    else signature(state)
    left.position.x+=state.leanX
    left.position.z+=state.leanZ
    place(assist,left)
    if(!state.cut||bow||state.mirror){
      if(state.mirror&&!bow)mirrorCut()
      else{
        right.position.x+=state.leanX
        right.position.z+=state.leanZ
      }
      place(main,right)
      main.getWorldQuaternion(rotation).invert()
      hilt.quaternion.copy(rotation).multiply(rig.group.quaternion).multiply(orient)
      hilt.updateMatrixWorld(true)
    }
    left.updateMatrixWorld(true)
    right.updateMatrixWorld(true)
    // The contact shadows belong to the same landmarks as the sockets.
    state.leftShadow.position.set(left.position.x-.08,.013,left.position.z-.06)
    state.rightShadow.position.set(right.position.x-.08,.013,right.position.z-.06)
  }
}
