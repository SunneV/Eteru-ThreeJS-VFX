import {classes} from '../combat/space/classes.js'
import {launchRail} from '../combat/space/carrier.js'
import {eclipseRail} from '../combat/space/eclipse.js'
import {clamp} from './tactics.js'

export const sortieDuration=5.5
export const launchDelay=slot=>slot*.105

// Follow the paired runway lights on purpose-built carriers. A retrofit
// uses two short launch cradles either side of the engineering spine.
export function launchBays(key){
  const [radius,rise,width]=classes[key].radii
  let x=radius*.16,y=rise*.36,z=width*.27,speed=5
  if(key==='aerie'){
    x=-.72;y=launchRail[1]+.19;z=launchRail[2];speed=8.2
  }else if(key==='eclipse'){
    [x,y,z]=eclipseRail
    speed=9.6
  }else if(key==='meridian'){
    x=2.94;y=-.08;z=1.23;speed=6.9
  }else if(key==='monolith'){
    x=-.29;y=0;z=2.28;speed=6.6
  }
  return [-1,1].map(side=>({x,y,z:z*side,speed}))
}

// One flight path drives flak targeting, torpedo release and hull motion.
// The return blend starts on the last known course if the target dies.
export function returnTime(departure,deadAt=Infinity){
  if(deadAt<=departure)return departure
  const age=deadAt-departure
  return age<sortieDuration*.5?deadAt+1.36+1.18*Math.sin(Math.PI*age/sortieDuration):departure+sortieDuration
}

function smooth(t){
  const u=clamp(t,0,1)
  return u*u*(3-2*u)
}

export function sortieArc(out,i,time,bay,end,target,departure,arrival){
  const {start,offset,rail}=bay
  const age=time-departure
  const t=clamp(age/sortieDuration,0,1)*Math.PI
  const k=Math.sin(t),a=.9*k*k,swing=Math.sin(2*t)
  const side=i%2?1:-1,lane=i%5
  const lateral=side*(.75+.11*lane)*swing
  out.x=start.x+(end.x-start.x)*a+offset.x*lateral
  out.y=start.y+(end.y-start.y)*a+swing*(1.3+.32*lane)+.35*lane*k
  out.z=start.z+(end.z-start.z)*a+offset.z*lateral
  // Hold a straight exit long enough to clear the flight deck before
  // rolling onto the intercept, even when the target is off the stern.
  if(age<1.04){
    const blend=1-smooth((age-.37)/.67)
    out.x+=(start.x+rail.x*age-out.x)*blend
    out.y+=(start.y+rail.y*age-out.y)*blend
    out.z+=(start.z+rail.z*age-out.z)*blend
  }
  const u=age/sortieDuration
  if(u>.34&&u<.72){
    const pass=smooth((u-.34)/.16)*(1-smooth((u-.5)/.22))
    out.y+=((1-a)*end.y-side*((target.rise??2)+.92+.55*lane)-.35*lane)*pass
  }
  if(arrival>=departure+sortieDuration||time<=target.deadAt)return
  const r=clamp((time-target.deadAt)/(arrival-target.deadAt),0,1)
  const mix=smooth(r),bank=side*13*r*r*(1-r)*(1-r)
  out.x+=(start.x-out.x)*mix+offset.x*bank
  out.y+=(start.y-out.y)*mix
  out.z+=(start.z-out.z)*mix+offset.z*bank
}

export function sortieOffset(start,end,out){
  const dx=end.x-start.x,dz=end.z-start.z
  const factor=5.3/(Math.hypot(dx,dz)||1)
  out.x=-dz*factor;out.y=0;out.z=dx*factor
}
