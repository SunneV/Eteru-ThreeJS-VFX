import {discContact,wallContact} from '../arena.js'
import {hurtRadius} from '../enemyWard.js'
import {strikeArea} from '../damage.js'

export const shadeFade=.39
const arm=.12
const fuse=.105
export const MAX_SHADES=12

export function activeShades(run){
  let count=0
  for(const s of run.shades)if(s.retire===Infinity)count++
  return count
}

// A projectile bonus does not bypass the shade limit. Replace an old
// armed position, but never cancel a bow that is still drawing.
export function leaveShade(run,arrow){
  const {p,launch,target,x,z}=arrow
  if(run.shades.length>=MAX_SHADES)return
  if(p.traps&&activeShades(run)>=p.traps){
    const first=run.shades.find(s=>s.retire===Infinity&&s.age>=s.launch)
    if(!first)return
    first.retire=first.age
  }
  const yaw=Math.atan2(target.x-x,target.z-z)
  run.shades.push({p,x,z,yaw,launch,age:0,retire:p.traps?Infinity:launch,
    life:p.linger||0,triggered:false,detonated:false})
}

function entered(run,s){
  for(const e of run.enemies){
    if(e.hp<=0||e.lift>1.3)continue
    const radius=s.p.trip+hurtRadius(e)
    if(discContact(e.prevX??e.x,e.prevZ??e.z,e.x,e.z,s.x,s.z,radius)>1)continue
    if(wallContact(run.walls,s.x,.67,s.z,e.x,.67,e.z,.04)>1)return true
  }
  return false
}

export function shadePhase(s){
  if(s.age<s.retire)return .24*Math.min(1,s.age/Math.min(.54,s.launch+.1))
  return .87+.13*Math.min(1,(s.age-s.retire)/shadeFade)
}

export function advanceShades(run,dt){
  for(let i=run.shades.length-1;i>=0;i--){
    const s=run.shades[i]
    s.age+=dt
    const {x,z,p}=s
    if(s.retire===Infinity&&s.age>=s.launch+arm){
      if(s.age>=s.launch+s.life)s.retire=s.age
      else if(entered(run,s)){
        s.triggered=true
        s.retire=s.age
        run.mist?.emitField(x,z,p.blast,-1.96,2.1,.42)
      }
    }
    const elapsed=s.age-s.retire
    if(s.triggered&&!s.detonated&&elapsed>=fuse){
      s.detonated=true
      strikeArea(run,'moonstep',x,z,p.blast,p.trapDamage,1.34)
      run.fx?.shadeBlast?.(x,z,p.blast)
      run.mist?.emitImpulse(x,z,0,0,p.blast*1.23,1.56,0,-2.36,.32)
    }
    if(elapsed>=shadeFade)run.shades.splice(i,1)
  }
}
