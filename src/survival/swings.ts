import {WEAPONS} from './data.js'
import {sat} from '../combat/math.js'
import {clipPeak} from '../actors/clips.js'
import {smooth} from '../actors/poseCurve.js'

// A fixed aim angle per swing keeps the contact edge on the visible ribbon
// even when the pointer or target moves during the wind-up.
const horizontal='sword_horizontal_slash'
const rise='sword_rising_cut'
const cleave='sword_overhead_cleave'
function pattern(clip,sign,tilt,overhead=false,cross=false){
  return {clip,sign,tilt,overhead,cross}
}
const sequence=[
  pattern(cleave,1,-0.83),pattern(rise,-1,0.69),
  pattern(horizontal,1,0.12),pattern(cleave,-1,-1.23,true),
  pattern(cleave,1,-0.81,false,true),
  pattern(rise,1,0.92),pattern(horizontal,-1,-0.24),
  pattern(rise,-1,0.49),pattern(cleave,1,-1.08,true),
  pattern(rise,-1,0.76,false,true)
]

export function swingPattern(index){
  return sequence[index%sequence.length]
}

export const SWING_HALF_SPAN=0.14

export function swingFraction(swing){
  const peak=clipPeak(swing.pattern.clip)
  return smooth(peak-SWING_HALF_SPAN,peak+SWING_HALF_SPAN,swing.age/swing.profile.swingDuration)
}

export function swingBearing({angle,pattern,profile},fraction){
  return angle+pattern.sign*(fraction-0.5)*profile.arcRad
}

export function bladeLevel(profile){
  return sat((profile.level-1)/(WEAPONS.slash.maxLevel-1))
}

// One curved edge drives the luminous ribbon, the air and its moving light.
export function bladeRise({profile,pattern}){
  const tilt=pattern.tilt
  const lift=Math.min(3,1.78+profile.range*.215+bladeLevel(profile)*.24)
  return Math.sin(tilt)*lift*(.71+.29*smooth(0,1,Math.abs(tilt)*2))
}

export function edgeHeight(swing,rise,f,progress){
  if(swing.pattern.overhead)return .12+1.2*(1-progress)**2+.35*Math.sin(f*Math.PI)
  return Math.max(1.05,Math.abs(rise)+.105)+rise*Math.sin((f-.5)*2.57)/Math.sin(1.285)
}
