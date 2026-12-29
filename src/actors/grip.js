import * as T from 'three'
import {smooth} from './poseCurve.js'
import {clipPeak} from './clips.js'

const {sin,cos}=Math
const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1)
const identity=new T.Quaternion(),focusTools=new Set(['staff','crescent_staff','crystal_staff','wand'])

// Floating hands can follow a choreographed cut without inheriting the
// anatomical wrist's roll. Keep the whole sweep in the attacker's heading.
export function createActionGrip(){
  const world=new T.Vector3(),axis=new T.Vector3(),rotation=new T.Quaternion()
  const heading=new T.Quaternion()
  function place(socket,pose,x,y,z,weight=1){
    world.set(x,y,z).multiplyScalar(pose.scale).applyQuaternion(heading)
    world.x+=pose.rootPosition[0]
    world.y+=pose.rootPosition[1]
    world.z+=pose.rootPosition[2]
    socket.parent.worldToLocal(world)
    if(weight===1)socket.position.copy(world)
    else socket.position.lerp(world,weight)
    socket.updateWorldMatrix(false,false)
  }
  function orient(hilt){
    hilt.parent.getWorldQuaternion(rotation).invert()
    hilt.quaternion.setFromUnitVectors(forward,axis.normalize()).premultiply(heading).premultiply(rotation)
  }
  function bow(skel,pose){
    const u=pose.clipPhase
    const draw=smooth(0,.395,u)*(1-smooth(.395,.42,u))
    const z=-.22-.39*draw
    skel.sockets.weapon_tip.position.z=z+.96
    place(skel.sockets.hand_R,pose,-.12,1.31,.72)
    place(skel.sockets.hand_L,pose,-.12+.48*smooth(.42,.54,u),1.31,.72+z-.15*smooth(.42,.56,u))
    axis.set(0,0,1)
    orient(skel.hilt)
    if(skel.string){
      const pos=skel.string.geometry.attributes.position
      pos.setZ(1,z)
      pos.needsUpdate=true
      skel.arrow.position.z=z
      skel.arrow.visible=u<.42
    }
  }
  function groundStrike(skel,pose){
    const u=pose.clipPhase
    const contact=smooth(.3,.52,u)*(1-smooth(.59,.9,u))
    const {hand_R:hand,weapon_tip:tip}=skel.sockets
    world.fromArray(pose.aimAt)
    skel.root.worldToLocal(world)
    const reach=tip.position.length(),rise=Math.min(1.03,reach*.75)
    const span=Math.sqrt(reach*reach-rise*rise)
    world.y+=rise
    world.z-=span
    world.applyMatrix4(skel.root.matrixWorld)
    hand.position.lerp(hand.parent.worldToLocal(world),contact)
    hand.updateWorldMatrix(false,false)
  }
  function shield(skel,pose){
    // Keep the grip behind the plate. The raised wrist of the humanoid rig
    // otherwise turns the shield edge-on through the dummy's face.
    const u=pose.clipPhase
    const raised=pose.clip==='guard_raise'?smooth(0,.25,u)*(1-smooth(.82,1,u)):0
    const recoil=pose.clip==='stagger_knockback'?sin(Math.PI*u):0
    place(skel.sockets.hand_R,pose,-.39+.32*raised,.91+.34*raised-.12*recoil,.59+.24*raised)
    axis.set(-.35*(1-raised),.08+.22*recoil,1).normalize()
    orient(skel.hilt)
  }
  function ward(skel,pose){
    // Keep the focus beside the head while the free hand projects the ward.
    // Scene-specific aimed gestures take precedence over this default pose.
    const u=pose.clipPhase
    const brace=smooth(0,.15,u)*(1-smooth(.86,1,u))
    place(skel.sockets.hand_R,pose,-.43,1.04,.24,brace)
    place(skel.sockets.hand_L,pose,.21,1.3,.72,brace)
    axis.set(-.018,1,.082)
    orient(skel.hilt)
    skel.hilt.quaternion.slerp(identity,1-brace)
  }
  function cut(skel,pose){
    if(pose.stroke){
      const {palm,free}=pose.stroke
      place(skel.sockets.hand_R,pose,palm.x,palm.y,palm.z)
      place(skel.sockets.hand_L,pose,free.x,free.y,free.z)
      axis.copy(pose.stroke.axis)
      orient(skel.hilt)
      return
    }
    const u=pose.clipPhase,peak=clipPeak(pose.clip),sign=pose.reverse?-1:1
    const strike=smooth(peak-.14,peak+.14,u)
    const wind=smooth(0,peak-.15,u),recover=smooth(peak+.16,1,u)
    let angle=(-.88-1.29*wind+4.34*strike-3.05*recover)*sign
    let tilt=.32
    if(pose.clip==='sword_overhead_cleave'){tilt=-1.42;angle*=.71}
    if(pose.clip==='sword_rising_cut'){tilt=1.27;angle*=.74}
    if(pose.clip==='sword_thrust')angle*=.065
    axis.set(sin(angle)*cos(tilt),sin(angle)*sin(tilt),cos(angle))
    const extend=pose.clip==='sword_thrust'?.36+.47*sin(strike*Math.PI):.58
    let level=1.12
    if(pose.zigzag!=null){
      const cross=pose.zigzag===1
      const x=(strike*2-1)*(cross?-1:1)
      const y=cross?.44-.88*strike:pose.zigzag===0?.44:-.44
      axis.set(x*.68,y,1).normalize()
      level+=y*.48
    }
    place(skel.sockets.hand_R,pose,axis.x*extend,level+axis.y*.44,axis.z*extend)
    orient(skel.hilt)
  }
  return (skel,pose)=>{
    heading.setFromAxisAngle(up,pose.heading)
    const foot=skel.sockets.foot_R
    foot.position.set(0,-.05,.06)
    if(pose.clip==='spinning_kick'||pose.clip==='unarmed_punch'){
      const u=pose.clipPhase,peak=clipPeak(pose.clip)
      const reach=smooth(peak-.22,peak,u)*(1-smooth(peak,peak+.25,u))
      if(pose.clip==='spinning_kick'){
        const azimuth=(smooth(.28,.72,u)-.5)*3.86
        const reachZ=.31+.89*reach
        place(foot,pose,Math.sin(azimuth)*reachZ,.17+.92*reach,Math.cos(azimuth)*reachZ)
      }else{
        place(skel.sockets.hand_R,pose,-.32+.31*reach,1.24,.39+.78*reach)
        place(skel.sockets.hand_L,pose,.29,1.35,.47-.29*reach)
      }
    }else if(skel.weapon==='shield')shield(skel,pose)
    else if(skel.weapon==='bow')bow(skel,pose)
    else if(pose.clip==='guard_raise'&&!pose.aimAt&&focusTools.has(skel.weapon))ward(skel,pose)
    else if(pose.clip==='staff_slam_ground'&&pose.aimAt)groundStrike(skel,pose)
    else if(pose.clip.startsWith('sword_')&&pose.clip!=='sword_combo_3hit')cut(skel,pose)
  }
}
