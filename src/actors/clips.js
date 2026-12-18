// Procedural anime combat motion clips and pure deterministic pose solver.
// Zero Three.js dependency in clip definitions/math; pure f(motions, tNorm) -> Pose.

const {PI,sin,cos,min,max,abs,atan2}=Math
const TAU=2*PI
const clamp=(x,lo,hi)=>min(hi,max(lo,x))
const lerp=(a,b,t)=>a+(b-a)*t
const smoothstep=(t)=>{const u=clamp(t,0,1);return u*u*(3-2*u)}

export const ACTOR_SOCKETS=Object.freeze([
  'origin','chest','head','hand_L','hand_R','foot_L','foot_R','front_guard',
  'weapon_hilt','weapon_base','weapon_mid','weapon_tip','staff_orb'
])

export const ACTOR_STYLES=Object.freeze(['silhouette','mannequin','knight','mage'])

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
  'stagger_knockback'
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
  stagger_knockback:0.25
})

export function clipPeak(clipName){
  return CLIP_PEAKS[clipName]??0.48
}

function emptyBones(){
  const b={}
  for(const name of BONE_NAMES)b[name]=[0,0,0]
  return b
}

function sampleKeyframes(keys,u){
  const t=clamp(u,0,1)
  if(t<=keys[0].t)return keys[0]
  for(let i=0;i<keys.length-1;i++){
    const a=keys[i],b=keys[i+1]
    if(t<=b.t){
      const f=smoothstep((t-a.t)/max(1e-6,b.t-a.t))
      const out={t,offset:[0,0,0],rot:[0,0,0],bones:emptyBones()}
      for(let k=0;k<3;k++){
        out.offset[k]=lerp(a.offset?.[k]??0,b.offset?.[k]??0,f)
        out.rot[k]=lerp(a.rot?.[k]??0,b.rot?.[k]??0,f)
      }
      for(const name of BONE_NAMES){
        const ba=a.bones?.[name],bb=b.bones?.[name]
        if(ba||bb){
          out.bones[name]=[
            lerp(ba?.[0]??0,bb?.[0]??0,f),
            lerp(ba?.[1]??0,bb?.[1]??0,f),
            lerp(ba?.[2]??0,bb?.[2]??0,f)
          ]
        }
      }
      return out
    }
  }
  return keys[keys.length-1]
}

// Keyframe banks: rotations in radians [rx, ry, rz] (local Euler XYZ).
// Actor faces +Z by default; right side is -X, left side is +X (Three.js right-handed).
// Arms hang down along -Y in bind pose, so rx < 0 swings arm forward (+Z),
// rz < 0 lifts right arm out (-X), rz > 0 lifts left arm out (+X).
const BASE_READY={
  pelvis:[0,0.18,0],
  spine:[0.08,-0.1,0],
  chest:[0.06,-0.14,0],
  neck:[-0.06,0.06,0],
  head:[-0.04,0.08,0],
  shoulderR:[0,0,-0.08],
  upperArmR:[-0.38,-0.18,-0.28],
  forearmR:[-0.78,0,0],
  handR:[0.12,0,0],
  shoulderL:[0,0,0.08],
  upperArmL:[-0.45,0.22,0.32],
  forearmL:[-0.95,0,0],
  handL:[0,0,0],
  thighR:[-0.22,-0.1,-0.06],
  shinR:[0.38,0,0],
  footR:[-0.14,0,0],
  thighL:[0.16,0.08,0.06],
  shinL:[0.24,0,0],
  footL:[-0.32,0,0]
}

const KF_BANKS={
  sword_horizontal_slash:[
    {t:0,offset:[0,-0.06,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.24,offset:[0.05,-0.1,-0.08],rot:[0,-0.75,0],bones:{
      ...BASE_READY,
      chest:[0.14,-0.55,0.06],head:[-0.08,0.52,0],
      upperArmR:[-0.2,-0.45,-1.25],forearmR:[-0.45,0,-0.25],handR:[0.2,-0.3,0.4],
      upperArmL:[-0.75,0.5,0.45],forearmL:[-0.85,0,0],
      thighR:[-0.35,-0.2,-0.12],shinR:[0.58,0,0],thighL:[0.28,0.12,0.1],shinL:[0.35,0,0]
    }},
    {t:0.48,offset:[0,-0.08,0.26],rot:[0,0.55,0],bones:{
      ...BASE_READY,
      chest:[0.22,0.62,-0.08],head:[-0.12,-0.48,0],
      upperArmR:[-1.38,0.68,-0.42],forearmR:[-0.18,0,0.12],handR:[0.05,0.55,1.25],
      upperArmL:[0.35,0.1,0.55],forearmL:[-0.65,0,0],
      thighR:[0.34,0,-0.08],shinR:[0.22,0,0],thighL:[-0.48,0.1,0.08],shinL:[0.62,0,0]
    }},
    {t:0.75,offset:[-0.06,-0.07,0.22],rot:[0,0.82,0],bones:{
      ...BASE_READY,
      chest:[0.16,0.72,-0.05],head:[-0.08,-0.58,0],
      upperArmR:[-1.12,1.15,-0.2],forearmR:[-0.32,0,0],handR:[0.15,0.4,1.35],
      upperArmL:[0.42,-0.15,0.58],forearmL:[-0.7,0,0],
      thighR:[0.28,0,-0.08],shinR:[0.26,0,0],thighL:[-0.42,0.1,0.08],shinL:[0.52,0,0]
    }},
    {t:1,offset:[0,-0.04,0.1],rot:[0,0.12,0],bones:BASE_READY}
  ],
  sword_overhead_cleave:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.26,offset:[0,0.14,-0.12],rot:[0,0.05,0],bones:{
      ...BASE_READY,
      spine:[-0.18,0,0],chest:[-0.22,0,0],head:[0.18,0,0],
      upperArmR:[-2.65,-0.12,-0.22],forearmR:[-0.55,0,0],handR:[-0.35,0,0],
      upperArmL:[-2.55,0.22,0.18],forearmL:[-0.58,0,0],
      thighR:[-0.18,0,-0.06],shinR:[0.3,0,0],thighL:[0.14,0,0.06],shinL:[0.2,0,0]
    }},
    {t:0.52,offset:[0,-0.24,0.34],rot:[0,0.08,0],bones:{
      ...BASE_READY,
      spine:[0.34,0.12,0],chest:[0.42,0.16,0],head:[-0.42,-0.12,0],
      upperArmR:[-0.65,0.18,-0.14],forearmR:[-0.22,0,0],handR:[0.55,0,0],
      upperArmL:[-0.62,-0.18,0.16],forearmL:[-0.25,0,0],
      thighR:[-0.56,-0.08,-0.08],shinR:[0.82,0,0],footR:[-0.24,0,0],
      thighL:[0.45,0.08,0.08],shinL:[0.38,0,0],footL:[-0.42,0,0]
    }},
    {t:0.78,offset:[0,-0.18,0.28],rot:[0,0.04,0],bones:{
      ...BASE_READY,
      spine:[0.22,0.06,0],chest:[0.24,0.08,0],head:[-0.24,-0.06,0],
      upperArmR:[-0.55,0.1,-0.18],forearmR:[-0.42,0,0],handR:[0.38,0,0],
      upperArmL:[-0.52,-0.1,0.22],forearmL:[-0.48,0,0],
      thighR:[-0.42,-0.06,-0.06],shinR:[0.62,0,0],thighL:[0.32,0.06,0.06],shinL:[0.32,0,0]
    }},
    {t:1,offset:[0,-0.04,0.12],rot:[0,0,0],bones:BASE_READY}
  ],
  sword_rising_cut:[
    {t:0,offset:[0,-0.06,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.24,offset:[-0.08,-0.28,-0.05],rot:[0,0.45,0],bones:{
      ...BASE_READY,
      spine:[0.36,0.22,0.1],chest:[0.32,0.34,0.1],head:[-0.36,-0.25,0],
      upperArmR:[0.35,0.35,-0.55],forearmR:[-0.48,0,0],handR:[0.2,0.2,-0.4],
      upperArmL:[-0.55,-0.2,0.45],forearmL:[-0.85,0,0],
      thighR:[-0.68,0,-0.12],shinR:[1.08,0,0],thighL:[0.22,0,0.12],shinL:[0.72,0,0]
    }},
    {t:0.5,offset:[0.06,0.38,0.24],rot:[0,-0.48,0],bones:{
      ...BASE_READY,
      spine:[-0.22,-0.24,-0.08],chest:[-0.26,-0.32,-0.1],head:[0.22,0.32,0],
      upperArmR:[-2.55,-0.35,-0.42],forearmR:[-0.15,0,0],handR:[-0.25,-0.3,0.4],
      upperArmL:[0.28,0.2,0.52],forearmL:[-0.55,0,0],
      thighR:[-0.12,0,-0.08],shinR:[0.22,0,0],thighL:[0.24,0,0.08],shinL:[0.34,0,0]
    }},
    {t:0.8,offset:[0,0.08,0.16],rot:[0,-0.18,0],bones:{
      ...BASE_READY,
      upperArmR:[-1.85,-0.2,-0.35],forearmR:[-0.45,0,0],
      thighR:[-0.34,0,-0.08],shinR:[0.58,0,0],thighL:[0.22,0,0.08],shinL:[0.4,0,0]
    }},
    {t:1,offset:[0,-0.04,0.08],rot:[0,0,0],bones:BASE_READY}
  ],
  sword_combo_3hit:[
    {t:0,offset:[0,-0.06,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.14,offset:[0.05,-0.08,0.1],rot:[0,-0.6,0],bones:{
      ...BASE_READY,chest:[0.16,-0.45,0],upperArmR:[-0.45,-0.45,-1.1],forearmR:[-0.35,0,0],handR:[0.15,0,0.5]
    }},
    {t:0.28,offset:[0,-0.1,0.24],rot:[0,0.65,0],bones:{
      ...BASE_READY,chest:[0.24,0.62,0],upperArmR:[-1.32,0.95,-0.35],forearmR:[-0.22,0,0],handR:[0.12,0.4,1.1]
    }},
    {t:0.44,offset:[-0.06,-0.12,0.34],rot:[0,0.95,0],bones:{
      ...BASE_READY,chest:[0.2,0.75,-0.12],upperArmR:[-1.15,1.25,-0.18],forearmR:[-0.4,0,0],handR:[0.1,0.3,-1.2]
    }},
    {t:0.58,offset:[0.04,-0.08,0.46],rot:[0,-0.55,0],bones:{
      ...BASE_READY,chest:[0.18,-0.52,0.1],upperArmR:[-1.42,-0.55,-0.95],forearmR:[-0.2,0,0],handR:[0.1,-0.3,-0.8]
    }},
    {t:0.72,offset:[0,0.16,0.52],rot:[0,0.05,0],bones:{
      ...BASE_READY,spine:[-0.18,0,0],chest:[-0.22,0,0],
      upperArmR:[-2.62,-0.1,-0.22],forearmR:[-0.5,0,0],upperArmL:[-2.45,0.2,0.2],forearmL:[-0.55,0,0]
    }},
    {t:0.84,offset:[0,-0.24,0.68],rot:[0,0.1,0],bones:{
      ...BASE_READY,spine:[0.38,0.12,0],chest:[0.44,0.16,0],head:[-0.42,-0.1,0],
      upperArmR:[-0.62,0.15,-0.16],forearmR:[-0.2,0,0],handR:[0.58,0,0],
      upperArmL:[-0.58,-0.15,0.18],forearmL:[-0.22,0,0],
      thighR:[-0.58,0,-0.08],shinR:[0.88,0,0],thighL:[0.48,0,0.08],shinL:[0.4,0,0]
    }},
    {t:1,offset:[0,-0.05,0.45],rot:[0,0,0],bones:BASE_READY}
  ],
  sword_thrust:[
    {t:0,offset:[0,-0.05,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.24,offset:[0,-0.12,-0.18],rot:[0,-0.55,0],bones:{
      ...BASE_READY,
      chest:[0.12,-0.48,0],head:[-0.06,0.48,0],
      upperArmR:[0.28,-0.18,-0.45],forearmR:[-1.35,0,0],handR:[0.85,0,0],
      upperArmL:[-0.95,0.28,0.25],forearmL:[-0.45,0,0],
      thighR:[-0.12,0,-0.08],shinR:[0.36,0,0],thighL:[0.22,0,0.08],shinL:[0.45,0,0]
    }},
    {t:0.48,offset:[0,-0.18,0.48],rot:[0,-0.32,0],bones:{
      ...BASE_READY,
      spine:[0.26,-0.2,0],chest:[0.32,-0.28,0],head:[-0.28,0.38,0],
      upperArmR:[-1.48,-0.12,-0.08],forearmR:[-0.08,0,0],handR:[1.38,0,0],
      upperArmL:[0.45,0.18,0.42],forearmL:[-0.48,0,0],
      thighR:[0.52,0,-0.08],shinR:[0.12,0,0],thighL:[-0.68,0,0.08],shinL:[0.82,0,0]
    }},
    {t:0.78,offset:[0,-0.12,0.38],rot:[0,-0.2,0],bones:{
      ...BASE_READY,
      spine:[0.18,-0.12,0],chest:[0.2,-0.18,0],head:[-0.18,0.24,0],
      upperArmR:[-1.28,-0.1,-0.12],forearmR:[-0.22,0,0],handR:[1.15,0,0],
      thighR:[0.38,0,-0.08],shinR:[0.22,0,0],thighL:[-0.52,0,0.08],shinL:[0.65,0,0]
    }},
    {t:1,offset:[0,-0.05,0.16],rot:[0,0,0],bones:BASE_READY}
  ],
  boot_slide_brake:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.32,offset:[0,-0.24,0.14],rot:[0,0.38,0],bones:{
      ...BASE_READY,
      spine:[-0.22,0.22,-0.08],chest:[-0.24,0.26,-0.08],head:[0.26,-0.32,0],
      upperArmR:[0.42,-0.15,-0.55],forearmR:[-0.38,0,0],handR:[0.25,0,0],
      upperArmL:[-0.82,0.18,0.52],forearmL:[-0.42,0,0],
      thighR:[-0.78,-0.15,-0.12],shinR:[0.98,0,0],footR:[0.22,0,0],
      thighL:[0.44,0.12,0.14],shinL:[0.36,0,0],footL:[-0.35,0,0]
    }},
    {t:0.75,offset:[0,-0.2,0.22],rot:[0,0.32,0],bones:{
      ...BASE_READY,
      spine:[-0.14,0.18,-0.06],chest:[-0.16,0.22,-0.06],head:[0.18,-0.24,0],
      upperArmR:[0.25,-0.18,-0.45],forearmR:[-0.5,0,0],
      upperArmL:[-0.65,0.22,0.42],forearmL:[-0.65,0,0],
      thighR:[-0.62,-0.1,-0.1],shinR:[0.82,0,0],thighL:[0.32,0.1,0.1],shinL:[0.35,0,0]
    }},
    {t:1,offset:[0,-0.06,0.22],rot:[0,0.1,0],bones:BASE_READY}
  ],
  guard_raise:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.25,offset:[0,-0.14,-0.04],rot:[0,-0.18,0],bones:{
      ...BASE_READY,
      spine:[0.16,-0.12,0],chest:[0.18,-0.16,0],head:[-0.12,0.18,0],
      upperArmR:[-1.08,0.42,-0.28],forearmR:[-1.18,0.22,0.38],handR:[0.15,0.3,0.45],
      upperArmL:[-1.12,-0.42,0.26],forearmL:[-1.15,-0.18,-0.32],
      thighR:[-0.36,-0.1,-0.1],shinR:[0.58,0,0],thighL:[0.28,0.1,0.1],shinL:[0.42,0,0]
    }},
    {t:0.82,offset:[0,-0.14,-0.04],rot:[0,-0.18,0],bones:{
      ...BASE_READY,
      spine:[0.16,-0.12,0],chest:[0.18,-0.16,0],head:[-0.12,0.18,0],
      upperArmR:[-1.08,0.42,-0.28],forearmR:[-1.18,0.22,0.38],handR:[0.15,0.3,0.45],
      upperArmL:[-1.12,-0.42,0.26],forearmL:[-1.15,-0.18,-0.32],
      thighR:[-0.36,-0.1,-0.1],shinR:[0.58,0,0],thighL:[0.28,0.1,0.1],shinL:[0.42,0,0]
    }},
    {t:1,offset:[0,-0.05,0],rot:[0,0,0],bones:BASE_READY}
  ],
  staff_cast_beam:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.22,offset:[0,-0.08,-0.06],rot:[0,-0.25,0],bones:{
      ...BASE_READY,
      spine:[-0.08,-0.18,0],chest:[-0.08,-0.2,0],head:[0.06,0.22,0],
      upperArmR:[-1.35,-0.12,-0.25],forearmR:[-0.55,0,0],handR:[0.42,0,0],
      upperArmL:[-1.25,0.25,0.22],forearmL:[-0.45,0,0],
      thighR:[0.24,0,-0.08],shinR:[0.28,0,0],thighL:[-0.32,0,0.08],shinL:[0.42,0,0]
    }},
    {t:0.45,offset:[0,-0.12,-0.12],rot:[0,-0.18,0],bones:{
      ...BASE_READY,
      spine:[-0.14,-0.12,0],chest:[-0.16,-0.16,0],head:[0.14,0.18,0],
      upperArmR:[-1.58,-0.05,-0.12],forearmR:[-0.15,0,0],handR:[0.88,0,0],
      upperArmL:[-1.48,0.32,0.14],forearmL:[-0.18,0,0],
      thighR:[0.32,0,-0.1],shinR:[0.34,0,0],thighL:[-0.42,0,0.1],shinL:[0.56,0,0]
    }},
    {t:0.84,offset:[0,-0.12,-0.14],rot:[0,-0.16,0],bones:{
      ...BASE_READY,
      spine:[-0.12,-0.1,0],chest:[-0.14,-0.14,0],head:[0.12,0.16,0],
      upperArmR:[-1.54,-0.05,-0.14],forearmR:[-0.18,0,0],handR:[0.85,0,0],
      upperArmL:[-1.42,0.3,0.16],forearmL:[-0.22,0,0],
      thighR:[0.3,0,-0.1],shinR:[0.34,0,0],thighL:[-0.4,0,0.1],shinL:[0.54,0,0]
    }},
    {t:1,offset:[0,-0.05,0],rot:[0,0,0],bones:BASE_READY}
  ],
  staff_slam_ground:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.28,offset:[0,0.22,-0.08],rot:[0,0.08,0],bones:{
      ...BASE_READY,
      spine:[-0.2,0,0],chest:[-0.24,0,0],head:[0.18,0,0],
      upperArmR:[-2.58,-0.12,-0.22],forearmR:[-0.45,0,0],handR:[0.35,0,0],
      upperArmL:[-2.35,0.22,0.2],forearmL:[-0.48,0,0],
      thighR:[-0.28,0,-0.08],shinR:[0.44,0,0],thighL:[0.12,0,0.08],shinL:[0.28,0,0]
    }},
    {t:0.52,offset:[0,-0.3,0.2],rot:[0,0.04,0],bones:{
      ...BASE_READY,
      spine:[0.36,0.08,0],chest:[0.4,0.1,0],head:[-0.36,-0.08,0],
      upperArmR:[-0.85,0.14,-0.18],forearmR:[-0.28,0,0],handR:[0.15,0,0],
      upperArmL:[-0.8,0.12,0.24],forearmL:[-0.32,0,0],
      thighR:[-0.72,0,-0.12],shinR:[1.15,0,0],footR:[-0.32,0,0],
      thighL:[0.44,0,0.12],shinL:[0.48,0,0],footL:[-0.48,0,0]
    }},
    {t:0.8,offset:[0,-0.24,0.18],rot:[0,0.02,0],bones:{
      ...BASE_READY,
      spine:[0.22,0.05,0],chest:[0.24,0.06,0],head:[-0.22,-0.05,0],
      upperArmR:[-0.75,0.1,-0.2],forearmR:[-0.42,0,0],handR:[0.18,0,0],
      thighR:[-0.56,0,-0.1],shinR:[0.88,0,0],thighL:[0.32,0,0.1],shinL:[0.42,0,0]
    }},
    {t:1,offset:[0,-0.05,0.06],rot:[0,0,0],bones:BASE_READY}
  ],
  aerial_dive_cast:[
    {t:0,offset:[0,-0.08,0],rot:[0,0,0],bones:{
      ...BASE_READY,thighR:[-0.48,0,-0.08],shinR:[0.78,0,0],thighL:[-0.4,0,0.08],shinL:[0.68,0,0]
    }},
    {t:0.32,offset:[0,1.65,0.2],rot:[0.18,0,0],bones:{
      ...BASE_READY,
      spine:[-0.25,0,0],chest:[-0.28,0,0],head:[0.24,0,0],
      upperArmR:[-2.62,-0.18,-0.32],forearmR:[-0.32,0,0],handR:[0.25,0,0],
      upperArmL:[-2.25,0.28,0.35],forearmL:[-0.45,0,0],
      thighR:[-0.55,0,-0.12],shinR:[1.15,0,0],thighL:[0.22,0,0.12],shinL:[0.65,0,0]
    }},
    {t:0.56,offset:[0,0.95,0.45],rot:[0.58,0,0],bones:{
      ...BASE_READY,
      spine:[0.24,0,0],chest:[0.28,0,0],head:[-0.45,0,0],
      upperArmR:[-1.35,0.12,-0.22],forearmR:[-0.18,0,0],handR:[0.85,0,0],
      upperArmL:[0.38,0.18,0.45],forearmL:[-0.48,0,0],
      thighR:[0.18,0,-0.1],shinR:[0.45,0,0],thighL:[-0.42,0,0.1],shinL:[0.75,0,0]
    }},
    {t:0.72,offset:[0,-0.34,0.62],rot:[0.08,0,0],bones:{
      ...BASE_READY,
      spine:[0.42,0.1,0],chest:[0.44,0.12,0],head:[-0.44,-0.1,0],
      upperArmR:[-0.78,0.15,-0.18],forearmR:[-0.25,0,0],handR:[0.65,0,0],
      upperArmL:[-0.55,-0.15,0.32],forearmL:[-0.55,0,0],
      thighR:[-0.82,0,-0.14],shinR:[1.28,0,0],thighL:[0.46,0,0.14],shinL:[0.62,0,0]
    }},
    {t:1,offset:[0,-0.08,0.52],rot:[0,0,0],bones:BASE_READY}
  ],
  stagger_knockback:[
    {t:0,offset:[0,-0.04,0],rot:[0,0,0],bones:BASE_READY},
    {t:0.25,offset:[0,-0.08,-0.45],rot:[-0.26,0.22,0.08],bones:{
      ...BASE_READY,
      spine:[-0.36,0.18,0.08],chest:[-0.42,0.24,0.12],head:[-0.28,-0.18,0.14],
      upperArmR:[-0.45,-0.35,-0.95],forearmR:[-0.4,0,0],handR:[0,0,0],
      upperArmL:[-0.52,0.35,0.92],forearmL:[-0.45,0,0],
      thighR:[-0.32,0,-0.12],shinR:[0.48,0,0],thighL:[0.28,0,0.12],shinL:[0.38,0,0]
    }},
    {t:0.62,offset:[0,-0.12,-0.62],rot:[-0.14,0.12,0.04],bones:{
      ...BASE_READY,
      spine:[-0.18,0.1,0],chest:[-0.22,0.14,0],head:[0.12,-0.12,0],
      upperArmR:[-0.35,-0.25,-0.55],forearmR:[-0.65,0,0],
      upperArmL:[-0.4,0.25,0.58],forearmL:[-0.72,0,0],
      thighR:[-0.42,0,-0.1],shinR:[0.62,0,0],thighL:[0.32,0,0.1],shinL:[0.45,0,0]
    }},
    {t:1,offset:[0,-0.05,-0.48],rot:[0,0,0],bones:BASE_READY}
  ]
}

function solveProceduralClip(clip,u){
  if(clip==='idle_ready'){
    const breath=sin(u*TAU),sway=sin(u*TAU*0.5)
    const bones=structuredClone(BASE_READY)
    bones.chest[0]+=0.03*breath
    bones.chest[1]+=0.04*sway
    bones.upperArmR[0]+=0.04*breath
    bones.upperArmL[0]+=0.03*breath
    bones.head[0]-=0.025*breath
    return {offset:[0,-0.03+0.015*breath,0],rot:[0,0,0],bones}
  }
  if(clip==='dash_forward'){
    const stride=sin(u*TAU*2.5),cosStride=cos(u*TAU*2.5)
    const env=sin(PI*clamp(u,0,1))
    const bones=structuredClone(BASE_READY)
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
    return {offset:[0,-0.14*env+0.05*abs(stride)*env,0],rot:[0.18*env,0,0],bones}
  }
  if(clip==='dual_beam_clash_hold'){
    const surge=sin(u*TAU*3),tremor=sin(u*29.3)*0.025
    const bones=structuredClone(BASE_READY)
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
    return {offset:[0,-0.16+0.02*surge,0.03*sin(u*TAU*2)],rot:[0,-0.15,0],bones}
  }
  const bank=KF_BANKS[clip]
  if(bank)return sampleKeyframes(bank,u)
  return solveProceduralClip('idle_ready',u)
}

function applyWeaponAdjustments(bones,weapon,clip){
  if(weapon==='staff'&&(clip==='idle_ready'||clip==='guard_raise'||clip==='dash_forward')){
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
}

function blendPoses(a,b,f){
  const k=smoothstep(f)
  const out={
    offset:[0,1,2].map(i=>lerp(a.offset[i],b.offset[i],k)),
    rot:[0,1,2].map(i=>lerp(a.rot[i],b.rot[i],k)),
    bones:emptyBones()
  }
  for(const name of BONE_NAMES){
    for(let i=0;i<3;i++)out.bones[name][i]=lerp(a.bones[name][i],b.bones[name][i],k)
  }
  return out
}

function angleLerp(a,b,t){
  let d=((b-a+PI)%TAU+TAU)%TAU-PI
  return a+d*t
}

function evalMotionList(motions,tNorm,rootPos,rootRot,weapon){
  if(!motions||!motions.length){
    const clip=typeof motions==='string'?motions:'idle_ready'
    const p=solveProceduralClip(clip,tNorm)
    applyWeaponAdjustments(p.bones,weapon,clip)
    return {
      pos:[rootPos[0]+p.offset[0],rootPos[1]+p.offset[1],rootPos[2]+p.offset[2]],
      rot:[rootRot[0]+p.rot[0],rootRot[1]+p.rot[1],rootRot[2]+p.rot[2]],
      bones:p.bones,clip,clipPhase:tNorm
    }
  }
  const sorted=motions.slice().sort((a,b)=>(a.at?.[0]??0)-(b.at?.[0]??0))
  const t=clamp(tNorm,0,1)
  let idx=sorted.findIndex(m=>t>=(m.at?.[0]??0)-1e-7&&t<=(m.at?.[1]??1)+1e-7)
  let active,u,prev=null
  if(idx>=0){
    active=sorted[idx]
    const a=active.at?.[0]??0,b=active.at?.[1]??1
    const rawU=clamp((t-a)/max(1e-6,b-a),0,1)
    const spd=active.speed??1
    u=(active.clip==='idle_ready'||active.clip==='dual_beam_clash_hold')?(rawU*spd)%1:clamp(rawU*spd,0,1)
    if(idx>0)prev=sorted[idx-1]
  }else if(t<(sorted[0].at?.[0]??0)){
    active=sorted[0];u=0
  }else{
    // Either in gap between clips or after last clip
    const beforeIdx=sorted.findLastIndex(m=>(m.at?.[1]??1)<t)
    if(beforeIdx>=0&&beforeIdx<sorted.length-1){
      const m0=sorted[beforeIdx],m1=sorted[beforeIdx+1]
      const gapFrac=smoothstep((t-m0.at[1])/max(1e-6,m1.at[0]-m0.at[1]))
      const p0=solveProceduralClip(m0.clip,1),p1=solveProceduralClip(m1.clip,0)
      applyWeaponAdjustments(p0.bones,weapon,m0.clip)
      applyWeaponAdjustments(p1.bones,weapon,m1.clip)
      const blended=blendPoses(p0,p1,gapFrac)
      const base0=m0.to??m0.from??rootPos,base1=m1.from??m1.to??rootPos
      const yaw0=m0.yaw??rootRot[1],yaw1=m1.yaw??rootRot[1]
      return {
        pos:[lerp(base0[0],base1[0],gapFrac)+blended.offset[0],lerp(base0[1],base1[1],gapFrac)+blended.offset[1],lerp(base0[2],base1[2],gapFrac)+blended.offset[2]],
        rot:[rootRot[0]+blended.rot[0],angleLerp(yaw0,yaw1,gapFrac)+blended.rot[1],rootRot[2]+blended.rot[2]],
        bones:blended.bones,clip:gapFrac<0.5?m0.clip:m1.clip,clipPhase:gapFrac
      }
    }
    active=sorted[sorted.length-1];u=1
  }

  let pose=solveProceduralClip(active.clip,u)
  applyWeaponAdjustments(pose.bones,weapon,active.clip)
  if(prev&&u<0.12){
    const prevPose=solveProceduralClip(prev.clip,1)
    applyWeaponAdjustments(prevPose.bones,weapon,prev.clip)
    pose=blendPoses(prevPose,pose,u/0.12)
  }

  const fromPt=active.from??rootPos
  const toPt=active.to??fromPt
  const moveEase=active.clip==='boot_slide_brake'?(1-(1-u)**2):smoothstep(u)
  const wx=lerp(fromPt[0],toPt[0],moveEase)
  const wy=lerp(fromPt[1],toPt[1],moveEase)
  const wz=lerp(fromPt[2],toPt[2],moveEase)
  let yaw=active.yaw??rootRot[1]
  if(prev&&u<0.12&&prev.yaw!=null&&active.yaw!=null){
    yaw=angleLerp(prev.yaw,active.yaw,smoothstep(u/0.12))
  }
  return {
    pos:[wx+pose.offset[0],wy+pose.offset[1],wz+pose.offset[2]],
    rot:[rootRot[0]+pose.rot[0],yaw+pose.rot[1],rootRot[2]+pose.rot[2]],
    bones:pose.bones,clip:active.clip,clipPhase:u
  }
}

export function solvePose(motions,tNorm=0,rootPos=[0,0,0],rootRot=[0,0,0],scale=1,weapon='sword'){
  const t=clamp(Number.isFinite(tNorm)?tNorm:0,0,1)
  const cur=evalMotionList(motions,t,rootPos,rootRot,weapon)
  // Finite-difference velocity for deterministic cloak trailing
  const dt=0.015
  const tPrev=max(0,t-dt),tNext=min(1,t+dt)
  const span=max(1e-4,tNext-tPrev)
  const pA=evalMotionList(motions,tPrev,rootPos,rootRot,weapon)
  const pB=evalMotionList(motions,tNext,rootPos,rootRot,weapon)
  const vx=(pB.pos[0]-pA.pos[0])/span
  const vy=(pB.pos[1]-pA.pos[1])/span
  const vz=(pB.pos[2]-pA.pos[2])/span
  const speedHoriz=Math.hypot(vx,vz)

  // Local backward velocity relative to facing yaw
  const cy=cos(cur.rot[1]),sy=sin(cur.rot[1])
  const fwdVel=vx*sy+vz*cy
  const sideVel=vx*cy-vz*sy

  // Deterministic 4-segment cloak billow (pure function of t, velocity, and torso pitch)
  const drag=clamp(0.18+0.14*speedHoriz+0.25*max(0,fwdVel),0.08,1.25)
  const chestPitch=cur.bones.chest[0]+cur.bones.spine[0]
  const cloak=[]
  for(let i=0;i<4;i++){
    const phase=t*TAU*2.4-i*0.68
    const wave=sin(phase)*(0.06+0.05*i+0.04*min(2,speedHoriz))
    const sway=cos(phase*0.75+0.4)*(0.04+0.03*i)-sideVel*0.08*(i+1)*0.25
    const pitch=(i===0?0.18:0.12)+drag*(0.24-0.03*i)-chestPitch*0.35+wave
    cloak.push([clamp(pitch,-0.35,1.25),sway,sway*0.45])
  }

  return {
    rootPosition:[cur.pos[0],cur.pos[1],cur.pos[2]],
    rootRotation:[cur.rot[0],cur.rot[1],cur.rot[2]],
    scale,
    clip:cur.clip,
    clipPhase:cur.clipPhase,
    velocity:[vx,vy,vz],
    bones:cur.bones,
    cloak
  }
}
