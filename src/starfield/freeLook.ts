import {clamp,wrap} from './tactics.js'

const {atan2,cos,hypot,sin}=Math

// Orbit the actual rendered hull, not the current helm order. The stern
// rig keeps integrating underneath so release never restores a stale pose.
export function freeLook(camera){
  let held=false,yaw=0,tilt=0,center=0
  let dx=0,dy=0,remaining=0,duration=0,bias=0
  function hold(ship){
    const eye=camera.position
    yaw=atan2(eye.x-ship.x,eye.z-ship.z)
    tilt=atan2(eye.y-ship.y,hypot(eye.x-ship.x,eye.z-ship.z))
    held=true
    remaining=dx=dy=0
  }
  function drag(x,y){
    if(!held)return
    yaw=wrap(yaw-x*.0065)
    tilt=clamp(tilt+y*.005,.065,1.43)
  }
  function release(){
    if(!held)return
    held=false
    bias=center
    remaining=duration=.34+.19*hypot(dx,dy)
  }
  function reset(){
    held=false
    center=remaining=0
  }
  function apply(ship,focus,dt){
    if(!held&&!remaining)return
    const eye=camera.position
    const x=eye.x-ship.x,y=eye.y-ship.y,z=eye.z-ship.z
    const direction=atan2(x,z),slope=atan2(y,hypot(x,z))
    let blend=1
    if(held){
      dx=wrap(yaw-direction)
      dy=tilt-slope
      center+=(1-center)*(1-Math.exp(-dt*13))
    }else{
      // Keep the side of the shortest arc fixed even across north.
      remaining=Math.max(0,remaining-dt)
      const t=remaining/duration
      blend=t*t*(3-2*t)
      center=bias*blend
    }
    const a=direction+dx*blend,b=clamp(slope+dy*blend,.055,1.46)
    const distance=hypot(x,y,z),arm=cos(b)*distance
    eye.set(ship.x+sin(a)*arm,ship.y+sin(b)*distance,ship.z+cos(a)*arm)
    focus.lerp(ship,center)
  }
  return {hold,drag,release,apply,reset,get held(){return held}}
}
