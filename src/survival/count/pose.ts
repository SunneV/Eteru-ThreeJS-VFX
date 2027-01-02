import * as T from 'three'
import {angular,sat,smooth} from '../../combat/math.js'
import {arrivalTime,roarFrame} from './timing.js'
import {entrance,rest,strikes} from './stances.js'

const {sin,hypot,exp}=Math
const interpolate=(a,b,k)=>a+(b-a)*k
const ease=(t,a,b)=>smooth((t-a)/(b-a))

// The locked target is a gameplay value. Catch up visually around the
// short arc after a player blinks past the Count, never rotate the attack.
function sample(turn,e,time,arrival){
  const dt=time-turn.time
  const heading=e.angle||0
  if(e!==turn.actor||dt<0||dt>.45||arrival||e.specimen){
    turn.yaw=heading
    turn.speed=0
  }else if(dt>0){
    turn.yaw=angular(turn.yaw,heading,1-exp(-dt*(e.windup>0?16:9)))
    const speed=sat(hypot(e.vx||0,e.vz||0)/Math.max(1,e.speed||1))
    turn.speed=interpolate(turn.speed,speed,1-exp(-dt*11))
  }
  turn.time=time
  turn.actor=e
}

export function sampleGesture(out,e,arrival?){
  let a=rest,b=rest,k=0,strength=0,power=0,impact=0
  if(arrival){
    const t=arrival.shot
    const {approach,beckon,brace,roar}=entrance
    if(t<1.6){
      a=approach;b=beckon;k=ease(t,.66,1.6)
    }else if(t<2.11){
      a=beckon;b=brace;k=ease(t,1.6,2.11)
    }else if(t<roarFrame){
      a=brace;b=roar;k=ease(t,2.11,roarFrame)
    }else{
      a=roar;k=ease(t,roarFrame+.065,3.54)
    }
    power=arrival.roar
    strength=1
  }else if(strikes[e.action]&&(e.windup>0||e.castTimer>0)){
    const pair=strikes[e.action]
    a=pair[0];b=pair[1]
    const loading=e.windup>0
    const u=loading?sat(1-e.windup/e.windupMax):1
    const release=loading?0:sat(1-e.castTimer/.35)
    // The edge reaches its target on the gameplay tick. Let momentum
    // carry it past the contact before returning to the resting guard.
    strength=ease(u,0,.68)*(1-ease(release,.09,1))
    impact=ease(u,.76,1)
    k=impact+.096*sin(Math.PI*ease(release,0,.48))
    power=ease(u,.2,.96)*(1-ease(release,.13,.96))
    if(e.action==='charge'&&e.lungeTimer>0)strength=Math.max(strength,ease(e.lungeTimer,0,.135))
  }
  for(const key of channels){
    const dst=out[key],start=rest[key]
    for(let i=0;i<dst.length;i++)dst[i]=interpolate(start[i],interpolate(a[key][i],b[key][i],k),strength)
  }
  out.energy=power
  out.cut=impact*strength
  out.grip=(e.action==='eclipse'||e.action==='dive')?strength*ease(k,.3,.92):0
  return out
}
const channels=Object.keys(rest) as (keyof typeof rest)[]
type Gesture = {[K in keyof typeof rest]:number[]} & {energy?:number,cut?:number,grip?:number}
export function gestureState():Gesture {
  const state={} as Gesture
  for(const key of channels)state[key]=[...rest[key]]
  return state
}

export function bindCountPose(rig,face){
  const {group,sockets}=rig
  const torso=group.getObjectByName('dummy_torso_pivot')
  const head=group.getObjectByName('dummy_head_pivot')
  const right=group.getObjectByName('dummy_hand_R'),left=group.getObjectByName('dummy_hand_L')
  const cape=group.getObjectByName('dummy_physics_cape')
  const anchor=new T.Vector3(),wrist=new T.Quaternion(),rotation=new T.Euler(),local=new T.Matrix4()
  const turn={time:0,yaw:0,speed:0}
  const action=group.userData.countGesture=gestureState()
  const hilt=sockets.weapon_hilt

  function place(socket,hand){
    local.copy(socket.parent.matrixWorld).invert().multiply(group.matrixWorld)
    socket.position.copy(hand.position).applyMatrix4(local)
  }

  return function pose(e,elapsed,arrival){
    // elapsed is held during the entrance. Meet the gameplay animation
    // clock exactly when the camera releases, including cape simulation.
    const time=elapsed+8+(arrival?arrival.age-arrivalTime:0)
    sample(turn,e,time,arrival)
    sampleGesture(action,e,arrival)
    const {energy,cut,grip,torso:body,head:gaze,shaft}=action
    const travel=arrival?sin(Math.PI*arrival.travel):turn.speed
    const breath=sin(time*2.7),drift=sin(time*3.1+.4)
    const kick=arrival?arrival.roar:sat(e.flash||0)*.62
    const bow=arrival?1-ease(arrival.shot,.72,1.5):0
    face.browAngry=.72+.27*energy
    face.eyeOpen=1.05-.57*bow+.36*energy-.27*cut
    face.manaSpark=energy
    rig.update(time,2*time,.41+.64*travel+energy)

    torso.rotation.set(body[0]+.021*breath+.105*travel-.04*kick,
      body[1]+.028*drift,body[2]+.025*drift,'YXZ')
    torso.position.y=.412+.025*breath-.079*cut
    torso.scale.set(1,1+.012*breath-.036*cut,1)
    head.position.set(0,1.27*torso.scale.y,0).applyQuaternion(torso.quaternion).add(torso.position)
    head.rotation.set(gaze[0]-.028*drift-.057*kick,gaze[1]+.021*breath,-body[2]*.34,'YXZ')

    const sweep=shaft[0]-.08*travel,angle=shaft[1]+.044*breath
    wrist.setFromEuler(rotation.set(-angle,sweep,shaft[2]+.047*drift,'YXZ'))
    right.position.fromArray(action.right)
    left.position.fromArray(action.left)
    right.position.y+=.036*drift
    left.position.y+=.042*sin(time*2.7-.64)
    left.rotation.z=.27*energy+.09*drift
    right.rotation.z=-.31*energy-.07*breath
    if(grip)left.position.lerp(anchor.set(0,0,.355).applyQuaternion(wrist).add(right.position),grip)
    // Align the physical blade sockets, the grip and both visible gloves.
    // The parent matrices belong to the untransformed sampled skeleton.
    place(sockets.hand_L,left)
    place(sockets.hand_R,right)
    hilt.quaternion.setFromRotationMatrix(local).multiply(wrist)

    // Pivot the flowing fabric around its fixed collar, not the waist.
    const flare=.12+.21*travel+.28*energy+.047*drift
    cape.rotation.set(flare,.11*drift+.25*body[1],0,'YXZ')
    cape.scale.set(1.48+.38*energy,1.13,1.22)
    anchor.set(0,.84,-.16)
    cape.position.copy(anchor).multiply(cape.scale).applyQuaternion(cape.quaternion).negate().add(anchor)
    group.position.set(e.x,(e.lift||0)+.084+.071*breath+.032*travel,e.z)
    group.rotation.set(e.tumble||0,turn.yaw,.018*sin(time*1.72),'YXZ')
  }
}
