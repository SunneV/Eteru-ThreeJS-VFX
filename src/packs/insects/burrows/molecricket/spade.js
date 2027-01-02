import {clamp,smooth,stepPhase} from '../../../../shared/meadow/motion.js'
import {floor} from './score.js'

export const length=.646

// The two broad palms sweep outward almost together. Solve the lower
// tooth against the sloping floor in the thorax frame, then let the
// three shorter teeth rake the wall above it.
export function shovels(p,f,i,bones,back){
  const k=i*5,s=i?1:-1
  const rest=1-smooth(1.62,1.96,f.t)+smooth(11.71,12.12,f.t)
  const step=stepPhase(f.walk,0,s)
  const thrust=f.reach*(1+s*p.offset)
  const open=f.open*(1-s*p.offset)
  const walk=rest*(step+Math.floor(f.walk)-f.walk)
  const hip=bones[k].set(.338,-.062,s*.237)
  const a=.856-.543*thrust+.452*open-.611*walk
  const u=-.182-.087*thrust+.116*f.drive
  const elbow=bones[k+1].set(Math.cos(a)*Math.cos(u),Math.sin(u),s*Math.sin(a)*Math.cos(u))
  elbow.multiplyScalar(.446).add(hip)
  const yaw=.069-.393*thrust+1.12*open*p.rake-.411*walk
  const c=Math.cos(yaw),d=s*Math.sin(yaw)
  const m=back.elements
  const slope=c*m[3]+d*m[5],vertical=m[4],gain=Math.hypot(slope,vertical)
  const bias=Math.atan2(slope,vertical)
  const y=elbow.x*m[3]+elbow.y*m[4]+elbow.z*m[5]
  const rise=.113*f.drive+.102*rest*Math.sin(Math.PI*step)
  const tip=bones[k+4]
  let pitch=-.253
  for(let n=0;n<5;n++){
    tip.set(c*Math.cos(pitch),Math.sin(pitch),d*Math.cos(pitch)).multiplyScalar(length).add(elbow)
    const x=f.x+f.scale*(tip.x*m[0]+tip.y*m[1]+tip.z*m[2])
    const z=f.z+f.scale*(tip.x*m[6]+tip.y*m[7]+tip.z*m[8])
    const level=floor(x,z)
    const to=((level+rise-f.y)/f.scale-y)/(length*gain)
    pitch=Math.asin(clamp(to,-.917,.917))-bias
  }
  bones[k+2].copy(elbow).lerp(tip,.499)
  bones[k+3].copy(elbow).lerp(tip,.837)
}
