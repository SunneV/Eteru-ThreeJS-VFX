import {clamp,hz} from '../../../shared/meadow/motion.js'
import {barkHeight} from './motion.js'
import {profiles} from './profiles.js'
import {cues} from './scores.js'

export const hornTip=[1.308,1.155,0]
export const chipLength=.723
const {act}=cues.rhinoceros
const {neck}=profiles.rhinoceros
const rest=.357,fracture=.904

// Same horn endpoint and YZX attitude as the articulated mesh. Resolve it
// in the unmirrored frame so either direction transfers the same impulse.
function opening(own,f,pivot){
  const reach=hornTip[0]-neck,high=hornTip[1]*own.arm
  const x=neck+reach*Math.cos(f.jaw)-high*Math.sin(f.jaw)
  const y=reach*Math.sin(f.jaw)+high*Math.cos(f.jaw)
  const forward=x*Math.cos(f.pitch)-y*Math.sin(f.pitch)
  const up=x*Math.sin(f.pitch)+y*Math.cos(f.pitch)
  const along=forward*Math.cos(f.yaw)-up*Math.sin(f.bank)*Math.sin(f.yaw)
  const rise=f.y+f.scale*up*Math.cos(f.bank)-barkHeight(pivot,0,f.stem)
  return Math.atan2(rise,pivot-f.x-f.scale*along)
}

// A shallow peel rests on its crease. The horn enters from below, lifts
// the free face, then tears the hinge once it has folded far enough.
export function leverFor(own,sample){
  const pivot=(hornTip[1]*own.arm+1.412)*own.size
  const start=act-.244,state:{stem?:number}={}
  const at=t=>opening(own,sample(t,state),pivot)
  let previous=at(start),release=act
  for(let i=1;i<=Math.ceil((act-start)*hz);i++){
    const t=start+i/hz,angle=at(t)
    if(angle>=fracture){
      release=t-clamp((angle-fracture)/(angle-previous))/hz
      break
    }
    previous=angle
  }
  const pitch=at(release)
  const height=barkHeight(pivot,0,state.stem)
  const throwSpeed=clamp((pitch-at(release-.018))/.018*.737,3.48,4.91)
  function tilt(t,f){
    if(t<act-.487)return rest
    return t<release?Math.max(rest,opening(own,f,pivot)):pitch
  }
  return {pivot,release,height,pitch,throwSpeed,tilt}
}
