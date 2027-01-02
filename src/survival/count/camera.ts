import {angular} from '../../combat/math.js'
import {beat} from '../cinematic.js'
import {roarFrame} from './timing.js'

const {sin,cos,hypot,sqrt,max,min,atan2}=Math

// Orbit the doorway, track the emerging face, then make room for the
// wings just before the downbeat. Keep the hero's saved zoom underneath.
export function approachCamera(c,eye,aim,tmp,aspect,shake){
  const t=c.shot,k=c.blend
  if(k===0)return 34
  const into=beat(t,.56,1.69,1.28)
  const unfold=beat(t,1.64,2.34,.83)
  const brace=beat(t,2.24,2.66,.84)
  const climb=beat(t,2.72,3.8,1.34)
  const sweep=beat(t,.48,2.36,.98)
  const kick=shake?c.roar:0
  const margin=min(3.35,max(1,(1.02+.48*unfold)/aspect))
  const range=(8.52-2.95*into+3.46*unfold+1.29*brace+.83*climb)*margin
  // Crane above the hero as the wings open. Let the hero walk out of
  // frame with the dolly instead of toggling the entire effects group.
  const height=2.84-1.6*into+2.86*unfold+.57*brace+1.17*climb
  // A portrait lens has to stay behind the hero. Orbit on the same
  // side of that line until the gate is clear, then rejoin the wide path.
  const narrow=beat(1.65-aspect,0,.41)
  const bearing=.29-.61*sweep+.16*unfold+.36*climb+narrow*(.72*sweep-.18*unfold-.55*climb)
  const side=.39*sin(sweep*Math.PI)-.2*climb+.061*kick*sin((t-roarFrame)*44)
  const lift=.034*kick*sin((t-roarFrame)*59)
  // Follow the head continuously across the plane instead of snapping
  // from a stationary target to a moving one at the threshold.
  const forward=(c.depth+sqrt(c.depth*c.depth+.35))*.5
  const level=2.38-.16*into+.88*unfold+.22*c.roar-.56*climb
  const dx=eye.x-aim.x,dz=eye.z-aim.z
  const yaw=angular(atan2(dx,dz),c.yaw,k)+bearing*k
  const radius=hypot(dx,dz)*(1-k)+range*k
  tmp.set(c.x+c.dx*forward+c.dz*side,level,c.z+c.dz*forward-c.dx*side)
  aim.lerp(tmp,k)
  eye.set(aim.x+sin(yaw)*radius,eye.y*(1-k)+(height+lift)*k,aim.z+cos(yaw)*radius)
  return 34+(10-4*into+6*unfold+1.4*brace)*k
}

export function approachBank(c){
  return c.blend*(.028-.066*beat(c.shot,.51,1.7)+.038*beat(c.shot,1.7,2.37))
}
