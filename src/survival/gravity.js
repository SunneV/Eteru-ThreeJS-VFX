import {smooth} from '../combat/math.js'
import {wallContact} from './arena.js'

// A fixed amount of radial travel per interval keeps the pull independent
// of the render rate. A wall intercepts the pull before contact.
export function gatherEnemies(run,c,previous){
  const k=c.impact*.8
  const delta=smooth(c.age/k)-smooth(previous/k)
  if(delta<=0)return
  const strength=c.radius*(.44+.035*(c.level-1))*delta
  for(const e of run.enemies){
    if(e.hp<=0||e.isBoss||e.isElite||e.ward>0||e.commanded||e.lift>0||e.airborne>0)continue
    const dx=c.x-e.x,dz=c.z-e.z
    const d=Math.hypot(dx,dz)
    if(d>c.radius||d<1.17)continue
    const f=Math.min(d-1.16,strength)/d
    const x=e.x+dx*f,z=e.z+dz*f
    const u=Math.min(1,wallContact(run.walls,e.x,0,e.z,x,0,z,e.radius*.65))
    if(u<=0)continue
    e.x+=(x-e.x)*u
    e.z+=(z-e.z)*u
    e.windup=e.lungeTimer=e.kx=e.kz=0
    e.stun=Math.max(.27,e.stun)
  }
}
