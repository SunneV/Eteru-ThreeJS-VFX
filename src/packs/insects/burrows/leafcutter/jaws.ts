import {clamp,smooth,mix} from '../../../../shared/meadow/motion.js'
import {edge,top,at} from './blade.js'

// The leading tooth is fixed while its partner slices inward. Tilt the
// neck before rotating the thorax in the same YZX order as the leg rig.
export function tooth(f){
  const x=.316+.762*Math.cos(f.head)+.148*Math.sin(f.head)
  const y=.762*Math.sin(f.head)-.148*Math.cos(f.head)
  const up=y*Math.cos(f.bank),side=y*Math.sin(f.bank)
  const front=x*Math.cos(f.pitch)-up*Math.sin(f.pitch)
  f.dx=f.scale*(front*Math.cos(f.yaw)-side*Math.sin(f.yaw))
  f.dy=f.scale*(x*Math.sin(f.pitch)+up*Math.cos(f.pitch))
  f.dz=f.scale*(front*Math.sin(f.yaw)+side*Math.cos(f.yaw))
}

export function approach(p,walk,f){
  const q=clamp((walk-1)/p.cuts),x=at(p,q),z=edge(p,x)
  f.yaw=1.112+q*1.028
  f.x=x-.981*p.size*Math.cos(f.yaw)
  f.z=z-.981*p.size*Math.sin(f.yaw)-.377*clamp(1-walk)
}

export function march(p,walk,f){
  const w=walk-1-p.cuts
  if(w<=0)return approach(p,walk,f)
  const turn=clamp(w/5),step=clamp((w-5)/p.strides)
  const yaw=2.14,depth=edge(p,p.radius)-.981*p.size*Math.sin(yaw)
  const start=p.radius-.981*p.size*Math.cos(yaw)
  f.yaw=mix(yaw,3.063,turn)+.129*Math.sin(6.283*step)
  f.x=start+.194*Math.sin(turn*Math.PI)-4.116*step*p.path
  f.z=mix(depth,-.397,turn)-.121*Math.sin(step*4.12)
}

export function neck(p,f,raised){
  const shut=smooth(.74,1,f.walk)
  const x=at(p,f.cut),z=edge(p,x),y=top(x,z,f.sag)
  const grip=shut*(1-raised)
  tooth(f)
  f.x=mix(f.x,x-f.dx,grip)
  f.z=mix(f.z,z-f.dz,grip)
  const height=top(f.x,f.z,f.sag)+.412*f.scale+f.bob
  f.y=mix(height,y-f.dy,grip)
  f.haulX=f.cut<1?p.radius:f.x+f.dx
  f.haulZ=f.cut<1?edge(p,p.radius):f.z+f.dz
  f.haulY=f.cut<1?top(f.haulX,f.haulZ,f.sag):f.y+f.dy
}
