import * as T from 'three'
import {clipPeak} from '../actors/clips.js'
import {approach,flightPhase,mix,sat,smooth} from './plan.js'

const span=(t,start,end)=>sat((t-start)/(end-start))
const arc=u=>Math.sin(Math.PI*u)**2
const travel=dive=>dive**1.72
const contactLift=(a,dive)=>Math.min(0,a.impactY??0)*smooth((dive-.82)/.18)

// Only the falling segment is needed by the trail. Keep endpoints clamped and
// write directly to the renderer's vector without allocating poses per stamp.
export function angelDivePoint(b,t,out){
  const a=b.angel,dive=flightPhase(a,t),f=travel(dive),start=a.apex,end=b.stance
  return out.set(start[0]+(end[0]-start[0])*f,
    start[1]+(end[1]-start[1])*f+contactLift(a,dive),
    start[2]+(end[2]-start[2])*f)
}

// Absolute-time trajectory. The same clock drives contact, evasion and the
// physical blade, even when jumping directly into a later attack in a combo.
export function angelPose(b,t){
  const a=b.angel,peak=clipPeak(b.clip)
  const {p:entry,u,visibility}=approach(b,t),step=smooth(u)
  const open=span(t,b.ready,a.lift),rise=span(t,a.lift,a.hover)
  const hang=span(t,a.hover,b.release),dive=flightPhase(a,t)
  const wind=span(t,b.ready,b.release),finish=span(t,a.contact,b.end)
  const brace=span(t,a.contact,a.recover),recover=span(t,a.recover,b.end)
  const gather=smooth((open-.46)/.54)*(1-smooth(rise/.19))
  const dart=smooth(dive/.37)*(1-smooth((dive-.72)/.28))
  const settle=smooth(brace)*(1-smooth(recover))
  const p=mix(entry,a.apex,smooth(rise))
  // Explosive vertical push, deceleration into the hang, then a late, hard dive.
  const thrust=(1-(1-rise)**2.55)*(1-(1-rise)**18)
  // The downstroke arrests a short sink before the primaries start recovery.
  const support=arc(span(hang,.13,.51))+arc(span(hang,.58,.96))
  const sink=arc(span(hang,0,.24))+arc(span(hang,.45,.69))
  p[1]=entry[1]+a.height*thrust-.16*gather+.25*support-.12*sink
  const at=mix(p,b.stance,travel(dive))
  at[1]+=contactLift(a,dive)*(1-smooth(recover/.54))-.075*settle
  // The overhead clip arches the spine backwards. Compensate during
  // ascent and suspension, then release the correction into the dive.
  const lean=(.31+.14*arc(rise))*smooth((open-.42)/.58)*(1-smooth(dive/.32))
  const pitch=.13*arc(u)+.13*gather+lean+.14*arc(rise)+.14*smooth(hang)*(1-smooth(dive/.37))
    +2.28*dart+.09*settle
  const roll=b.lane*(.08*arc(u)-.16*arc(rise)+.06*arc(hang)+.19*arc(dive)-.06*settle)
  const phase=.085*step+.10*smooth(open)+.075*smooth(rise)+.04*smooth(hang)
    +.055*smooth(dive/.67)+(peak-.355)*smooth((dive-.68)/.32)
    +.024*smooth(brace)+(1-peak-.024)*smooth(recover)
  const gaze=smooth((rise-.57)/.43)*(1-smooth(recover))
  const air=smooth((at[1]-.025)/.38)*smooth(rise/.04)
  const stride=arc(u)*Math.sin(u*Math.PI*2)
  const grip=(.34+.1*smooth(brace))*smooth((hang-.23)/.77)*(1-smooth((phase-.74)/.17))
  const extend=.38*smooth((dive-.68)/.32)*(1-smooth((phase-.55)/.18))
  // Reach up to a raised shield with the sword instead of lifting the feet.
  const wristY=Math.max(0,a.impactY??0)*smooth((dive-.82)/.18)*(1-smooth(recover/.54))
  return {p:at,yaw:b.yaw,pitch,roll,gaze,phase,wind,finish,u,visibility,air,stride,grip,extend,wristY}
}

// The upper pill is tapered. These sockets sit on its rear surface in mesh
// coordinates so the roots follow both the animated spine and the actual dive.
function backFrame(torso){
  const left=new T.Vector3(),right=new T.Vector3(),center=new T.Vector3(),quaternion=new T.Quaternion()
  const frame={left,right,center,quaternion}
  return ()=>{
    torso.getWorldQuaternion(quaternion)
    const matrix=torso.matrixWorld
    left.set(.108,.79,-.138).applyMatrix4(matrix)
    right.set(-.108,.79,-.138).applyMatrix4(matrix)
    center.set(0,.79,-.175).applyMatrix4(matrix)
    return frame
  }
}

export function createAngelMotion(hero){
  const root=hero.rig.group,pivot=new T.Vector3(),inverse=new T.Quaternion()
  const hilt=hero.rig.sockets.weapon_hilt,wrist=new T.Quaternion()
  const hand=hero.rig.sockets.hand_R,glove=root.getObjectByName('dummy_hand_R')
  const head=hero.rig.sockets.head.parent,look=new T.Vector3(),gaze=new T.Quaternion()
  hero.backFrame=backFrame(hero.torso)
  return (b,t)=>{
    const pose=angelPose(b,t)
    hero.pose(b.clip,pose.phase,pose.p,pose.yaw)
    root.visible=pose.visibility>0
    // Draw the sword past the head on the weapon side. The original grip
    // crossed the empty center of the floating dummy during an overhead cut.
    if(pose.grip>0){
      glove.position.x-=pose.grip
      glove.position.y+=pose.wristY
      glove.position.z+=pose.extend
      root.localToWorld(pivot.copy(glove.position))
      hand.position.copy(hand.parent.worldToLocal(pivot))
    }
    // Pivot the entire actor around the sternum, including the weapon sockets.
    root.rotateX(pose.pitch)
    root.rotateZ(pose.roll)
    pivot.set(0,1.1,0).applyQuaternion(root.quaternion)
    root.position.fromArray(pose.p).sub(pivot)
    root.position.y+=1.1
    // The torso banks past horizontal. Counter-rotate just the face to
    // keep the opponent in view as the shoulders roll through the dive.
    if(b.target&&pose.gaze>0){
      head.parent.worldToLocal(look.fromArray(b.target)).sub(head.position).normalize()
      pivot.set(0,0,1).applyQuaternion(head.quaternion)
      gaze.setFromUnitVectors(pivot,look).multiply(head.quaternion)
      head.quaternion.slerp(gaze,pose.gaze)
    }
    // At ground level the normal overhead follow-through would bury half
    // the blade. Lower the hand but turn the wrist so the edge skims the floor.
    const turn=smooth((pose.phase-clipPeak(b.clip))/.09)*(1-smooth((pose.phase-.73)/.12))
    if(turn>0){
      hilt.parent.getWorldQuaternion(inverse).invert()
      pivot.set(Math.cos(b.yaw),0,-Math.sin(b.yaw)).applyQuaternion(inverse)
      hilt.quaternion.premultiply(wrist.setFromAxisAngle(pivot,-1.24*turn))
    }
    root.updateMatrixWorld(true)
    return pose
  }
}
