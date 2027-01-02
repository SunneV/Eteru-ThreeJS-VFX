import {Euler,Vector3} from 'three'
import {mix,smooth} from '../../src/shared/meadow/motion.js'
import {wingMotion} from './wing-motion.js'

// Follow the line joining the two wing roots, in the same YZX order as
// the thorax. A symmetric shutter damps bob without lag or playback state.
function mount(sample,shot,sign){
  const attitude=new Euler(),point=new Vector3(),target=new Vector3(),f:Partial<Record<'bank'|'yaw'|'pitch'|'scale'|'x'|'y'|'z',number>>={}
  function at(t,weight){
    sample(t,f)
    attitude.set(f.bank,-f.yaw,f.pitch,'YZX')
    point.set(shot.x,shot.y,0).applyEuler(attitude).multiplyScalar(f.scale)
    point.x=(point.x+f.x)*sign
    point.y+=f.y
    point.z+=f.z
    target.addScaledVector(point,weight)
  }
  return t=>{
    target.set(0,0,0)
    at(t-.044,.24)
    at(t,.52)
    at(t+.044,.24)
    return target
  }
}

// The inspection lens travels with the insect but does not roll with it.
// Both panels share the midpoint and the same lens, preserving any delay
// under load. Build the motion tracks only when this shot is requested.
export function wingView(record,plan,loads){
  const shot=wingMotion(record.form,plan)
  const {open,cue:{land,lift}}=shot
  const screen={eye:[0,0,0],aim:[0,0,0],fitLens:1.425,lens:0}
  const {aim,eye}=screen
  const centre=new Vector3(),point=new Vector3().fromArray(record.point)
  let paths
  function frame(t){
    paths??=loads.map(power=>mount(shot.follow(power),shot,plan.direction))
    const a=paths[0](t),b=paths[1]?.(t)??a
    centre.lerpVectors(a,b,.5)
    const unfolding=smooth(open-.06,Math.min(open+.771,lift+.291),t)
    const air=1-smooth(land-.662,land+.23,t)+smooth(lift-.15,lift+.697,t)
    const departure=smooth(record.duration-1.435,record.duration-.259,t)
    const approach=1-smooth(.15,.992,t)
    const change=approach+departure
    const az=plan.direction*(shot.azimuth+.373*unfolding+.25*air)
    const up=mix(shot.elevation-.126*unfolding,1.248,air)
    const half=plan.size*(shot.half+.227*unfolding+.449*air)+.673*a.distanceTo(b)
    // Let the insect enter and leave the shot rather than following it
    // out to the distant endpoints of the authored path.
    centre.lerp(point,change)
    centre.y+=plan.size*(.109*unfolding+.047*air)
    const radius=3.12+change*3.1
    centre.toArray(aim)
    eye[0]=aim[0]+radius*Math.sin(az)*Math.cos(up)
    eye[1]=aim[1]+radius*Math.sin(up)
    eye[2]=aim[2]+radius*Math.cos(az)*Math.cos(up)
    screen.lens=360/Math.PI*Math.atan(mix(half,2.52,change)/radius)
    return screen
  }
  return {at:open-.147,frame}
}
