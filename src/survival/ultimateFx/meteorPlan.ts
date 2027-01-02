import {sat} from '../../combat/math.js'
import {ULTIMATE_WAVE_TIME} from './timing.js'

// Ordinary hazards describe the blast, whereas the mantle shader expects
// the radius of the falling stone. Hostile rocks retain their warning size.
export function meteorRadius(h){
  return h.radius*(h.hostile?.22:h.evolved?.21:.18)
}

export function meteorLandingHeight(h){
  return .85*meteorRadius(h)
}

export const leadingRadius=power=>1.21+.34*power

// Stage-local trajectory, sampled by both the mantle and the sky camera.
export function planDescent(e,size,arrival=0,i=0){
  const p=e.landing
  p.y=.85*size
  const drift=i?1/Math.hypot(p.x,p.z):0
  e.strike=arrival
  e.launch=arrival-(i?.72+.24*((i*.64)%1):1.55)
  e.origin.set(p.x-4.1-1.6*p.x*drift,i?10.85+1.27*p.z*drift:15.8,p.z-1.4)
}

// Emit world-space positions, physical radii and seconds since central impact.
// The authored azimuth faces the diagonal survival camera. The renderer
// converts positions to stage space, so rotating the rig cannot move a crater.
export function forEachMeteor(cast,visit){
  const power=sat((cast.level-1)*.25)
  const count=5+Math.round(power*4)
  const bearing=cast.seed*.13-Math.PI/4
  const scale=cast.radius/8
  for(let i=0;i<count;i++){
    const a=i*2.39996+bearing
    const spread=i?.38+.42*((i*.417)%1):0
    const distance=cast.radius*spread
    const radius=scale*(i?.4+.26*((i*.63)%1)+.09*power:leadingRadius(power))
    // Invert the quadratic easing of the pressure front at this landing.
    const arrival=ULTIMATE_WAVE_TIME*(1-Math.sqrt(1-spread))
    visit(cast.x+Math.cos(a)*distance,cast.z+Math.sin(a)*distance,radius,arrival,i)
  }
  return count
}
