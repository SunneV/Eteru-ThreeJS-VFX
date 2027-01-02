// Procedural anime combat motion clips and pure deterministic pose solver.
// Zero Three.js dependency in clip definitions/math; pure f(motions, tNorm) -> Pose.

import {clamp,lerp,poseSegment,smooth} from './poseCurve.js'
import {BASE_READY,KF_BANKS} from './keyframes.js'

const {PI,sin,cos,min,max,abs,exp}=Math
const TAU=2*PI
const smoothstep=t=>smooth(0,1,t)
const smootherstep=(t)=>{const u=clamp(t,0,1);return u*u*u*(u*(u*6-15)+10)}
const expDecel=(t)=>{const u=clamp(t,0,1);return (1-exp(-5.5*u))/(1-exp(-5.5))}

export const ACTOR_SOCKETS=Object.freeze([
  'origin','chest','head','hand_L','hand_R','foot_L','foot_R','front_guard',
  'advance_guard','gravity_focus','vortex_guard',
  'weapon_hilt','weapon_base','weapon_mid','weapon_tip','staff_orb'
])

export const ACTOR_STYLES=Object.freeze([
  'silhouette','mannequin','knight','mage','archmage_ivory','archmage_witch','archmage_dusk'
])

export const MOTION_CLIPS=Object.freeze([
  'idle_ready',
  'sword_horizontal_slash',
  'sword_overhead_cleave',
  'sword_rising_cut',
  'sword_combo_3hit',
  'sword_thrust',
  'dash_forward',
  'boot_slide_brake',
  'guard_raise',
  'staff_cast_beam',
  'staff_slam_ground',
  'aerial_dive_cast',
  'dual_beam_clash_hold',
  'stagger_knockback',
  'mage_standoff_breath',
  'staff_thrust_fire',
  'hex_shield_sprint',
  'beam_duck_evade',
  'vault_leap_ascend',
  'aerial_inferno_dive',
  'water_serpent_summon',
  'hover_aura_burst',
  'orbit_chant_poise',
  'aerial_glide_chase',
  'singularity_palm_cast',
  'twin_vortex_brace',
  'ultimate_sun_charge',
  'ultimate_cannon_charge',
  'sky_evade_leap',
  'ambush_staff_point',
  'dodge_roll_counter',
  'unarmed_punch','spinning_kick',
  'bow_draw_release'
])

export const BONE_NAMES=Object.freeze([
  'pelvis','spine','chest','neck','head',
  'shoulderL','upperArmL','forearmL','handL',
  'shoulderR','upperArmR','forearmR','handR',
  'thighL','shinL','footL',
  'thighR','shinR','footR'
])

const CLIP_PEAKS=Object.freeze({
  idle_ready:0.5,
  sword_horizontal_slash:0.48,
  sword_overhead_cleave:0.52,
  sword_rising_cut:0.5,
  sword_combo_3hit:0.78,
  sword_thrust:0.48,
  dash_forward:0.5,
  boot_slide_brake:0.4,
  guard_raise:0.35,
  staff_cast_beam:0.45,
  staff_slam_ground:0.52,
  aerial_dive_cast:0.72,
  dual_beam_clash_hold:0.5,
  stagger_knockback:0.25,
  mage_standoff_breath:0.5,
  staff_thrust_fire:0.38,
  hex_shield_sprint:0.5,
  beam_duck_evade:0.36,
  vault_leap_ascend:0.45,
  aerial_inferno_dive:0.55,
  water_serpent_summon:0.52,
  hover_aura_burst:0.48,
  orbit_chant_poise:0.5,
  aerial_glide_chase:0.5,
  singularity_palm_cast:0.44,
  twin_vortex_brace:0.42,
  ultimate_sun_charge:0.65,
  ultimate_cannon_charge:0.68,
  sky_evade_leap:0.42,
  ambush_staff_point:0.55,
  dodge_roll_counter:0.52,
  unarmed_punch:.43,spinning_kick:.5,
  bow_draw_release:0.42
})

const LOOP_CLIPS=new Set([
  'idle_ready','dual_beam_clash_hold','mage_standoff_breath',
  'hover_aura_burst','orbit_chant_poise','aerial_glide_chase'
])

export function clipPeak(clipName){
  return CLIP_PEAKS[clipName]??0.48
}

function emptyBones(){
  const b={}
  for(const name of BONE_NAMES)b[name]=[0,0,0]
  return b
}

interface KeyPose {t?:number,offset:number[],rot:number[],bones?:Record<string,number[]>}
function cloneKeyPose(k,withBones):KeyPose{
  if(!withBones)return {offset:k.offset,rot:k.rot}
  const out={
    t:k.t??0,
    offset:[k.offset?.[0]??0,k.offset?.[1]??0,k.offset?.[2]??0],
    rot:[k.rot?.[0]??0,k.rot?.[1]??0,k.rot?.[2]??0],
    bones:{}
  }
  for(const name of BONE_NAMES){
    const src=k.bones?.[name]
    out.bones[name]=[src?.[0]??0,src?.[1]??0,src?.[2]??0]
  }
  return out
}

function sampleCatmullRom(p0,p1,p2,p3,t){
  const t2=t*t,t3=t2*t
  return 0.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)
}

function evalPathCatmullRom(path,u){
  if(!path||!path.length)return null
  if(path.length===1)return [path[0][0],path[0][1],path[0][2]]
  if(path.length===2){
    return [lerp(path[0][0],path[1][0],u),lerp(path[0][1],path[1][1],u),lerp(path[0][2],path[1][2],u)]
  }
  const seg=clamp(u,0,1)*(path.length-1)
  const i=min(path.length-2,Math.floor(seg))
  const f=seg-i
  const p0=path[max(0,i-1)],p1=path[i],p2=path[i+1],p3=path[min(path.length-1,i+2)]
  return [
    sampleCatmullRom(p0[0],p1[0],p2[0],p3[0],f),
    sampleCatmullRom(p0[1],p1[1],p2[1],p3[1],f),
    sampleCatmullRom(p0[2],p1[2],p2[2],p3[2],f)
  ]
}

function sampleKeyframes(keys,u,withBones){
  const t=clamp(u,0,1)
  if(t<=keys[0].t)return cloneKeyPose(keys[0],withBones)
  if(t>=keys[keys.length-1].t)return cloneKeyPose(keys[keys.length-1],withBones)
  for(let i=0;i<keys.length-1;i++){
    const k1=keys[i],k2=keys[i+1]
    if(t<=k2.t){
      const k0=i>0?keys[i-1]:k1
      const k3=i+2<keys.length?keys[i+2]:k2
      const f=clamp((t-k1.t)/max(1e-6,k2.t-k1.t),0,1)
      const sample=poseSegment(k0.t,k1.t,k2.t,k3.t,f)
      const baseOut={t,offset:[0,0,0],rot:[0,0,0]}
  const out:typeof baseOut & {bones?:Record<string,number[]>}=baseOut
      for(let c=0;c<3;c++){
        out.offset[c]=sample(k0.offset?.[c]??0,k1.offset?.[c]??0,k2.offset?.[c]??0,k3.offset?.[c]??0)
        out.rot[c]=sample(k0.rot?.[c]??0,k1.rot?.[c]??0,k2.rot?.[c]??0,k3.rot?.[c]??0)
      }
      if(!withBones)return out
      out.bones=emptyBones()
      for(const name of BONE_NAMES){
        const b0=k0.bones?.[name],b1=k1.bones?.[name],b2=k2.bones?.[name],b3=k3.bones?.[name]
        if(b0||b1||b2||b3){
          for(let c=0;c<3;c++)out.bones[name][c]=sample(b0?.[c]??0,b1?.[c]??0,b2?.[c]??0,b3?.[c]??0)
        }
      }
      return out
    }
  }
  return cloneKeyPose(keys[keys.length-1],withBones)
}

// Each published pose owns its joint arrays. Copy only joints the clip did
// not replace, preserving the authored order of the rest pose.
function completePose(root,bones){
  for(const name of BONE_NAMES){
    if(bones[name]===BASE_READY[name])bones[name]=bones[name].slice()
  }
  root.bones=bones
  return root
}

function solveProceduralClip(clip,u,withBones){
  if(clip==='spinning_kick'||clip==='unarmed_punch'){
    const kick=clip==='spinning_kick'
    const a=clipPeak(clip)
    const power=smoothstep(u/a)*(1-smoothstep((u-a)/(1-a)))
    const turn=kick?TAU*smoothstep((u-.04)/.92):0
    const root={offset:[0,(kick?.21:-.055)*power,0],rot:[0,turn,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[(kick?-.35:.28)*power,(kick?.32:-.36)*power,.13*power]
    bones.chest=[.04,-.34*power,0]
    bones.head=[(kick?.21:-.16)*power,-.16*power,0]
    return completePose(root,bones)
  }
  if(clip==='bow_draw_release'){
    const draw=smoothstep(u/.4)*(1-smoothstep((u-.4)/.045))
    const root={offset:[0,-.045*draw,0],rot:[0,0,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[.05,-.12-.28*draw,0]
    bones.head=[-.1,.22+.18*draw,0]
    bones.upperArmR=[-1.42,.12,-.22]
    bones.forearmR=[-.18,0,0]
    bones.upperArmL=[-1.35,.8*draw,.4]
    bones.forearmL=[-1.8*draw,0,0]
    return completePose(root,bones)
  }
  if(clip==='idle_ready'){
    const breath=sin(u*TAU),sway=sin(u*TAU*0.5)
    const root={offset:[0,-0.03+0.015*breath,0],rot:[0,0,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.chest=[bones.chest[0]+0.03*breath,bones.chest[1]+0.04*sway,bones.chest[2]]
    bones.upperArmR=[bones.upperArmR[0]+0.04*breath,bones.upperArmR[1],bones.upperArmR[2]]
    bones.upperArmL=[bones.upperArmL[0]+0.03*breath,bones.upperArmL[1],bones.upperArmL[2]]
    bones.head=[bones.head[0]-0.025*breath,bones.head[1],bones.head[2]]
    return completePose(root,bones)
  }
  if(clip==='mage_standoff_breath'){
    const breath=sin(u*TAU),sway=sin(u*TAU*0.5)
    const root={offset:[0,0.04+0.03*breath,0],rot:[0,0,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[0.06+0.02*breath,-0.16,0]
    bones.chest=[0.04+0.028*breath,-0.18+0.03*sway,0]
    bones.head=[-0.04-0.02*breath,0.26,0]
    bones.upperArmR=[-0.46+0.035*breath,-0.18,-0.32]
    bones.forearmR=[-0.92,0,0]
    bones.handR=[-0.28,0,0]
    bones.upperArmL=[-0.32+0.03*breath,0.28,0.36]
    bones.forearmL=[-0.72+0.04*breath,0,0.12]
    bones.thighR=[-0.2,-0.08,-0.08]
    bones.shinR=[0.34,0,0]
    bones.thighL=[0.18,0.08,0.08]
    bones.shinL=[0.22,0,0]
    return completePose(root,bones)
  }
  if(clip==='dash_forward'){
    const stride=sin(u*TAU*2.5),cosStride=cos(u*TAU*2.5)
    const env=sin(PI*clamp(u,0,1))
    const root={offset:[0,-0.14*env+0.05*abs(stride)*env,0],rot:[0.18*env,0,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[0.38*env,0.12*stride,0]
    bones.chest=[0.32*env,-0.14*stride,0]
    bones.head=[-0.48*env,0,0]
    bones.upperArmR=[0.68*env,-0.1,-0.32]
    bones.forearmR=[-0.42,0,0]
    bones.upperArmL=[-0.85*stride*env,0.12,0.24]
    bones.forearmL=[-1.05,0,0]
    bones.thighR=[-0.62*stride*env,0,-0.06]
    bones.shinR=[0.35+0.48*max(0,cosStride)*env,0,0]
    bones.thighL=[0.62*stride*env,0,0.06]
    bones.shinL=[0.35+0.48*max(0,-cosStride)*env,0,0]
    return completePose(root,bones)
  }
  if(clip==='dual_beam_clash_hold'){
    const surge=sin(u*TAU*3),tremor=sin(u*29.3)*0.025
    const root={offset:[0,-0.16+0.02*surge,0.03*sin(u*TAU*2)],rot:[0,-0.15,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[-0.12+0.04*surge,-0.14,0]
    bones.chest=[-0.14+0.05*surge,-0.18,tremor]
    bones.head=[0.18,0.18,-tremor]
    bones.upperArmR=[-1.54+0.05*surge+tremor,-0.08,-0.12]
    bones.forearmR=[-0.16,0,0]
    bones.handR=[0.88,0,0]
    bones.upperArmL=[-1.48+0.05*surge-tremor,0.24,0.14]
    bones.forearmL=[-0.22,0,0]
    bones.thighR=[0.34,0,-0.12]
    bones.shinR=[0.36,0,0]
    bones.thighL=[-0.46,0,0.12]
    bones.shinL=[0.62,0,0]
    return completePose(root,bones)
  }
  if(clip==='hover_aura_burst'){
    const env=sin(PI*clamp(u,0,1))
    const flare=smootherstep(clamp(u*1.8,0,1))*smootherstep(clamp((1-u)*2.4,0,1))
    const pulse=sin(u*TAU*2)*0.03
    const root={offset:[0,0.68*env+pulse,0],rot:[-0.12*flare,0,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[-0.22*flare,0,0]
    bones.chest=[-0.28*flare,0,0]
    bones.head=[0.26*flare,0,0]
    bones.upperArmR=[-0.45-0.12*flare,-0.22-0.18*flare,-0.32-0.92*flare]
    bones.forearmR=[-0.72+0.48*flare,0,-0.25*flare]
    bones.handR=[-0.32*flare,0,0]
    bones.upperArmL=[-0.45-0.12*flare,0.22+0.18*flare,0.32+0.92*flare]
    bones.forearmL=[-0.72+0.48*flare,0,0.25*flare]
    bones.thighR=[-0.24-0.3*env,0,-0.12]
    bones.shinR=[0.42+0.52*env,0,0]
    bones.thighL=[-0.16-0.26*env,0,0.12]
    bones.shinL=[0.34+0.48*env,0,0]
    return completePose(root,bones)
  }
  if(clip==='orbit_chant_poise'){
    const hover=sin(u*TAU),sway=sin(u*TAU*0.5)
    const root={offset:[0,0.45+0.06*hover,0],rot:[0,0.04*sway,0]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[0.05,-0.12+0.03*sway,0]
    bones.chest=[0.06+0.02*hover,-0.15,0]
    bones.head=[0.16-0.02*hover,0.22,0]
    bones.upperArmR=[-0.78,0.48,-0.52]
    bones.forearmR=[-1.08,0.35,0.45]
    bones.handR=[0.22,0.85,0.3]
    bones.upperArmL=[-0.85,-0.32,0.48]
    bones.forearmL=[-1.12,-0.25,-0.35]
    bones.thighR=[-0.25+0.03*hover,0,-0.08]
    bones.shinR=[0.48,0,0]
    bones.thighL=[-0.12-0.02*hover,0,0.08]
    bones.shinL=[0.28,0,0]
    return completePose(root,bones)
  }
  if(clip==='aerial_glide_chase'){
    const bank=sin(u*TAU)
    const flutter=sin(u*TAU*2)*0.03
    const root={offset:[0,0.85+0.06*sin(u*TAU*2),0],rot:[0.74,0.08*bank,0.22*bank]}
    if(!withBones)return root
    const bones={...BASE_READY}
    bones.spine=[0.18,0,0]
    bones.chest=[0.22,0,0]
    bones.head=[-0.62,0,-0.12*bank]
    bones.upperArmR=[0.82+flutter,-0.14,-0.28]
    bones.forearmR=[-0.22,0,0]
    bones.handR=[-0.38,0,0]
    bones.upperArmL=[0.78-flutter,0.14,0.32]
    bones.forearmL=[-0.28,0,0]
    bones.thighR=[0.15,0,-0.06]
    bones.shinR=[0.22,0,0]
    bones.thighL=[0.2,0,0.06]
    bones.shinL=[0.32,0,0]
    return completePose(root,bones)
  }
  if(clip==='ambush_staff_point'){
    const pose=sampleKeyframes(KF_BANKS[clip],u,withBones)
    if(!withBones)return pose
    const pressure=smoothstep(u/.28)*(1-smoothstep((u-.86)/.14))
    const tremor=sin(u*TAU*5.7)+.37*sin(u*TAU*10.4)
    pose.bones.chest[0]+=pressure*(.04*sin(13.*u)+.007*tremor)
    pose.bones.upperArmR[0]+=pressure*(.031*sin(19.*u)+.009*tremor)
    pose.bones.forearmL[0]-=pressure*(.26+.13*sin(16.*u))
    pose.bones.head[2]+=.085*pressure*sin(6.7*u)
    return pose
  }
  const bank=KF_BANKS[clip]
  if(bank)return sampleKeyframes(bank,u,withBones)
  return solveProceduralClip('idle_ready',u,withBones)
}

function sampleClip(clip,u,weapon,withBones){
  const pose=solveProceduralClip(clip,u,withBones)
  if(!withBones)return pose
  const {bones}=pose
  const isStaff=weapon==='staff'||weapon==='crescent_staff'||weapon==='crystal_staff'||weapon==='fern_staff'
  if(isStaff&&(clip==='idle_ready'||clip==='guard_raise'||clip==='dash_forward')){
    bones.handR[0]-=0.55
  }else if(weapon==='greatsword'){
    bones.upperArmL[1]+=0.28
    bones.forearmL[0]-=0.22
  }else if(weapon==='spear'){
    bones.handR[0]+=0.28
  }else if(weapon==='shield'){
    bones.upperArmR[1]+=0.25
    bones.forearmR[0]-=0.35
  }
  return pose
}

function blendPoses(a,b,k){
  const baseOut={
    offset:[0,1,2].map(i=>lerp(a.offset[i],b.offset[i],k)),
    rot:[0,1,2].map(i=>lerp(a.rot[i],b.rot[i],k))
  }
  const out:typeof baseOut & {bones?:Record<string,number[]>}=baseOut
  if(!a.bones)return out
  out.bones=emptyBones()
  for(const name of BONE_NAMES){
    for(let i=0;i<3;i++)out.bones[name][i]=lerp(a.bones[name][i],b.bones[name][i],k)
  }
  return out
}

function angleDiff(a,b){
  return ((b-a+PI)%TAU+TAU)%TAU-PI
}

function angleLerp(a,b,t){
  return a+angleDiff(a,b)*t
}

function evalClipEase(ease,x){
  const u=clamp(x,0,1)
  if(ease==='linear')return u
  if(ease==='in')return u*u*u
  if(ease==='out')return 1-(1-u)**3
  if(ease==='exp')return expDecel(u)
  return smootherstep(u)
}

function motionEndPhase(m){
  const spd=m.speed??1
  if(LOOP_CLIPS.has(m.clip))return (spd%1)||1
  return clamp(spd,0,1)
}

function motionPositionAt(m,u,rootPos){
  const moveEase=m.clip==='boot_slide_brake'?expDecel(u):m.clip==='aerial_dive_cast'?smoothstep(u):smootherstep(u)
  if(m.path?.length){
    const pt=evalPathCatmullRom(m.path,moveEase)
    if(pt)return pt
  }
  const fromPt=m.from??rootPos
  const toPt=m.to??fromPt
  return [lerp(fromPt[0],toPt[0],moveEase),lerp(fromPt[1],toPt[1],moveEase),lerp(fromPt[2],toPt[2],moveEase)]
}

function evalMotionList(motions,tNorm,rootPos,rootRot,weapon,seconds,withBones=true){
  if(!motions||!motions.length){
    const clip=typeof motions==='string'?motions:'idle_ready'
    const p=sampleClip(clip,tNorm,weapon,withBones)
    return {
      pos:[rootPos[0]+p.offset[0],rootPos[1]+p.offset[1],rootPos[2]+p.offset[2]],
      rot:[rootRot[0]+p.rot[0],rootRot[1]+p.rot[1],rootRot[2]+p.rot[2]],
      bones:p.bones,clip,clipPhase:tNorm
    }
  }
  const sorted=motions
  const t=clamp(tNorm,0,1)
  const idx=sorted.findIndex(m=>t>=(m.at?.[0]??0)-1e-7&&t<=(m.at?.[1]??1)+1e-7)
  let active,u,travel,prev=null
  if(idx>=0){
    active=sorted[idx]
    const a=active.at?.[0]??0,b=active.at?.[1]??1
    const rawU=clamp((t-a)/max(1e-6,b-a),0,1)
    const spd=active.speed??1
    // A looping pose must never send the actor back to its first waypoint.
    travel=rawU
    u=rawU===1?motionEndPhase(active):LOOP_CLIPS.has(active.clip)?(rawU*spd)%1:clamp(rawU*spd,0,1)
    if(idx>0)prev=sorted[idx-1]
  }else if(t<(sorted[0].at?.[0]??0)){
    active=sorted[0];u=0
  }else{
    // Gap between clips or after last clip
    const beforeIdx=sorted.findLastIndex(m=>(m.at?.[1]??1)<t)
    if(beforeIdx>=0&&beforeIdx<sorted.length-1){
      const m0=sorted[beforeIdx],m1=sorted[beforeIdx+1]
      const rawGap=(t-m0.at[1])/max(1e-6,m1.at[0]-m0.at[1])
      const gapFrac=evalClipEase(m0.ease,rawGap)
      const p0=sampleClip(m0.clip,motionEndPhase(m0),weapon,withBones)
      const p1=sampleClip(m1.clip,0,weapon,withBones)
      const blended=blendPoses(p0,p1,gapFrac)
      const base0=motionPositionAt(m0,1,rootPos)
      const base1=motionPositionAt(m1,0,rootPos)
      const yaw0=m0.yaw??rootRot[1],yaw1=m1.yaw??rootRot[1]
      return {
        pos:[lerp(base0[0],base1[0],gapFrac)+blended.offset[0],lerp(base0[1],base1[1],gapFrac)+blended.offset[1],lerp(base0[2],base1[2],gapFrac)+blended.offset[2]],
        rot:[rootRot[0]+blended.rot[0],angleLerp(yaw0+p0.rot[1],yaw1+p1.rot[1],gapFrac),rootRot[2]+blended.rot[2]],
        bones:blended.bones,clip:gapFrac<0.5?m0.clip:m1.clip,
        clipPhase:gapFrac<.5?motionEndPhase(m0):0,heading:angleLerp(yaw0,yaw1,gapFrac),
        reverse:gapFrac<.5?m0.reverse:m1.reverse
      }
    }
    active=sorted[sorted.length-1];u=motionEndPhase(active);travel=1
  }

  let pose=sampleClip(active.clip,u,weapon,withBones)
  const wPos=motionPositionAt(active,travel??u,rootPos)
  let aimTransition
  let wx=wPos[0],wy=wPos[1],wz=wPos[2]
  let yaw=active.yaw??rootRot[1]
  let facing=yaw+pose.rot[1]

  const adjacentPrev=prev&&abs((active.at?.[0]??0)-(prev.at?.[1]??1))<=0.025
  // A fixed fraction gives a fast jump only a handful of frames to
  // recover. Allow enough time for the landing without erasing its peak.
  const length=((active.at?.[1]??1)-(active.at?.[0]??0))*seconds
  const blendWindow=seconds>1?clamp(.27/max(length,.001),.18,.4):.18
  if(adjacentPrev&&travel<blendWindow){
    const bf=evalClipEase(prev.ease,travel/blendWindow)
    if(withBones&&(prev.aimAt||active.aimAt)){
      const weight=prev.aimAt&&active.aimAt?bf:evalClipEase(prev.ease,travel/.18)
      aimTransition={from:prev.aimAt,clip:prev.clip,weight}
    }
    const prevPose=sampleClip(prev.clip,motionEndPhase(prev),weapon,withBones)
    pose=blendPoses(prevPose,pose,bf)
    const prevEnd=motionPositionAt(prev,1,rootPos)
    // Close only the gap between authored waypoints. Blending the entire
    // path again would brake on entry and then catapult into the next key.
    const start=active.path?.[0]??active.from??rootPos
    wx+=(prevEnd[0]-start[0])*(1-bf)
    wy+=(prevEnd[1]-start[1])*(1-bf)
    wz+=(prevEnd[2]-start[2])*(1-bf)
    const prevYaw=prev.yaw??rootRot[1]
    // A dodge can finish half a turn from its initial heading. Blend the
    // composed world orientation once so the next stance cannot add a spin.
    facing=angleLerp(prevYaw+prevPose.rot[1],facing,bf)
    yaw=angleLerp(prevYaw,yaw,bf)
  }
  // Bring the raised staff on target after the wrist has cleared the back swing.
  // Blending while the tip is behind the wrist can flip the shortest aim arc.
  if(withBones&&active.clip==='staff_slam_ground'&&active.aimAt&&adjacentPrev&&!prev.aimAt&&travel<.355){
    aimTransition={weight:smootherstep(clamp((travel-.155)/.20,0,1))}
  }
  return {
    pos:[wx+pose.offset[0],wy+pose.offset[1],wz+pose.offset[2]],
    rot:[rootRot[0]+pose.rot[0],facing,rootRot[2]+pose.rot[2]],
    bones:pose.bones,clip:active.clip,clipPhase:u,aimAt:active.aimAt,aimTransition,
    heading:yaw,reverse:active.reverse,zigzag:active.zigzag
  }
}

function motionTrack(motions){
  return Array.isArray(motions)&&motions.some((m,i)=>i>0&&(m.at?.[0]??0)<(motions[i-1].at?.[0]??0))
    ?motions.slice().sort((a,b)=>(a.at?.[0]??0)-(b.at?.[0]??0)):motions
}

// Reuse the exact same timing, path, easing and blend rules for motion
// derivatives and the dummy's previous position. Neither requires joints.
function evalMotionRoot(track,t,rootPos,rootRot,seconds){
  return evalMotionList(track,t,rootPos,rootRot,null,seconds,false)
}

export function sampleRootPosition(motions,tNorm,rootPos,rootRot,motionSeconds=1){
  const t=clamp(Number.isFinite(tNorm)?tNorm:0,0,1)
  return evalMotionRoot(motionTrack(motions),t,rootPos,rootRot,motionSeconds).pos
}

export function solvePose(motions,tNorm=0,rootPos=[0,0,0],rootRot=[0,0,0],scale=1,weapon='sword',motionSeconds=1){
  const t=clamp(Number.isFinite(tNorm)?tNorm:0,0,1)
  const track=motionTrack(motions)
  const cur=evalMotionList(track,t,rootPos,rootRot,weapon,motionSeconds)
  // Finite-difference velocity for deterministic secondary chains & torso lean
  // A long take still measures velocity in world units per second.
  // Limit the symmetric sampling window so turns do not leak across cuts.
  const dt=min(0.015,0.12/motionSeconds)
  const tPrev=max(0,t-dt),tNext=min(1,t+dt)
  const span=max(1e-4,(tNext-tPrev)*motionSeconds)
  const pA=evalMotionRoot(track,tPrev,rootPos,rootRot,motionSeconds)
  const pB=evalMotionRoot(track,tNext,rootPos,rootRot,motionSeconds)
  const vx=(pB.pos[0]-pA.pos[0])/span
  const vy=(pB.pos[1]-pA.pos[1])/span
  const vz=(pB.pos[2]-pA.pos[2])/span
  const yawVel=angleDiff(pA.rot[1],pB.rot[1])/span
  const speedHoriz=Math.hypot(vx,vz)

  // Local velocity relative to facing yaw
  const cy=cos(cur.rot[1]),sy=sin(cur.rot[1])
  const fwdVel=vx*sy+vz*cy
  const sideVel=vx*cy-vz*sy

  // Subtle deterministic analytical secondary motion on top of solved bones
  const breath=sin(t*TAU*1.65)
  const velLean=clamp(fwdVel*0.04,-0.14,0.22)
  const hipSway=sin(t*TAU*1.1)*0.022+clamp(sideVel*0.028,-0.07,0.07)
  cur.bones.pelvis[2]+=hipSway
  cur.bones.spine[2]-=hipSway*0.6
  cur.bones.spine[0]+=velLean*0.55
  cur.bones.chest[0]+=velLean*0.45+0.022*breath
  cur.bones.head[0]+=-velLean*0.45-0.014*breath
  cur.bones.shoulderL[2]+=0.016*breath
  cur.bones.shoulderR[2]-=0.016*breath

  // Deterministic 6-segment cloak billow (travelling damped wave + yaw & velocity)
  const drag=clamp(0.14+0.13*speedHoriz+0.22*max(0,fwdVel)-0.1*max(0,-vy),0.05,1.35)
  const chestPitch=cur.bones.chest[0]+cur.bones.spine[0]
  const cloak=[]
  for(let i=0;i<6;i++){
    const uSeg=i/5
    const phase=t*TAU*2.6-i*0.56
    const wave=sin(phase)*(0.045+0.03*i+0.035*min(2.5,speedHoriz))
    const flutter=sin(t*TAU*5.2-i*0.95)*(0.012+0.016*min(2.5,speedHoriz))*uSeg
    const sway=cos(phase*0.78+0.4)*(0.03+0.02*i)-sideVel*0.065*(0.4+0.2*i)-yawVel*0.045*(0.5+0.25*i)
    const pitch=(i===0?0.16:0.08)+drag*(0.18-0.018*i)-chestPitch*0.28+wave+flutter
    cloak.push([clamp(pitch,-0.35,1.25),clamp(sway,-0.85,0.85),clamp(sway*0.42,-0.5,0.5)])
  }

  // Deterministic 4-segment twin hair chains (trailing head rotation, velocity, wind ripple)
  const headPitch=cur.bones.head[0]+cur.bones.neck[0]+chestPitch*0.6
  const headYaw=cur.bones.head[1]+cur.bones.neck[1]
  const hairDrag=clamp(0.12+0.14*max(0,fwdVel)+0.08*speedHoriz-0.08*vy-headPitch*0.35,-0.25,1.05)
  const hairL=[],hairR=[]
  for(let i=0;i<4;i++){
    const phase=t*TAU*3.1-i*0.72
    const ripple=sin(phase)*(0.038+0.024*i+0.02*min(2,speedHoriz))
    const rx=clamp((i===0?0.14:0.05)+hairDrag*(0.22-0.03*i)+ripple,-0.35,1.05)
    const ry=clamp(-yawVel*0.045*(0.4+0.25*i)-headYaw*0.12+cos(phase*0.8)*0.04,-0.45,0.45)
    const flare=i===0?0.18:(0.04-0.02*i)
    const sideShift=-sideVel*0.07*(0.4+0.2*i)
    const yawFlare=yawVel*0.032
    const latWave=sin(phase*0.9+0.5)*(0.025+0.015*i)
    hairL.push([rx,ry,clamp(flare+sideShift+yawFlare+latWave,-0.65,0.85)])
    hairR.push([rx,ry,clamp(-flare+sideShift-yawFlare-latWave,-0.85,0.65)])
  }

  return {
    rootPosition:[cur.pos[0],cur.pos[1],cur.pos[2]],
    rootRotation:[cur.rot[0],cur.rot[1],cur.rot[2]],
    scale,
    clip:cur.clip,
    clipPhase:cur.clipPhase,
    aimAt:cur.aimAt,aimTransition:cur.aimTransition,
    heading:cur.heading??rootRot[1],
    reverse:cur.reverse,
    zigzag:cur.zigzag,
    velocity:[vx,vy,vz],
    bones:cur.bones,
    cloak,
    hairL,
    hairR
  }
}
