import {smooth} from '../../combat/math.js'

// Shared world-space anchors and the inner edge of the live blade sector.
export const BEAM_SOURCE_Y=1.15
export const BEAM_TARGET_Y=.83
export const WAVE_Y=.7
export const WAVE_INNER=.52

export function waveSpan(w){return Math.min(Math.PI,w.arcRad)*.5}

export function waveTilt(w,across){
  const tilt=Math.min(.12+.016*(w.level||1),.47/across)
  return w.side?w.side*tilt*(.68+.46*Math.sin(w.age/w.life*Math.PI)):tilt*Math.sin(w.age*7+w.angle)
}

export function waveGain(w){
  const fade=w.returning?.94:w.side?.9:.73
  return (.9+.08*Math.sin(w.age*17))*(1-smooth((w.age/w.life-fade)/(1-fade)))
}
