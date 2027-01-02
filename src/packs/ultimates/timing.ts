import {sat} from '../../combat/math.js'

export const ULTIMATE_IMPACT=1.15
export const ULTIMATE_DURATION=2.65
export const ULTIMATE_WAVE_TIME=0.42

// Damage, mist and the pressure crest share the same cinematic clock.
export function ultimateWave({age=undefined,impact=ULTIMATE_IMPACT,radius}){
  const u=sat((age-impact)/ULTIMATE_WAVE_TIME)
  return radius*u*(2-u)
}
