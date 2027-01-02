import {Vector3} from 'three'
import {stepPhase} from '../../../../shared/meadow/motion.js'
import {skeleton,solve} from '../../armature.js'
import {contacts} from '../../contact.js'
import {bark,cycles} from './motion.js'

interface SpinnerPose {
  scale?:number
  stroke?:number
  bend?:number
  wave?:number
  turn?:number
  look?:number
  reel?:number
  air?:number
  sweep?:number
  anchor?:number
  sag?:number
  pulse?:number
  bank?:number
  x?:number
}


export const radius=.93
export const rise=.773

// A cast starts at the bark, passes alongside the head and ends over
// the dorsum. The other foot starts its own return a fraction earlier.
export function cast(p,f,side,to){
  const k=f.stroke,phase=k*2*Math.PI
  const bias=side>0?0:1.482*Math.sin(Math.PI*(k/p.count))
  const sweep=.5-.5*Math.cos(phase+bias)
  const stroke=Math.sin(1.719*k+p.pattern+.861*side)
  const angle=sweep*(1.696+.094*Math.sin(phase*.5+p.bark)+.072*stroke)
  const span=p.path*((.218+.129*Math.sin(k*1.829+p.bark))*Math.sin(phase+bias)-(.294+.122*stroke)*sweep)
  const x=f.x+.697*p.size+span+.081*Math.sin(phase*.68+1.66*side)
  const opening=1+.088*Math.sin(5.41*x+p.bark)+side*.037*Math.cos(8.13*x)
  const z=side*radius*Math.cos(angle)*p.size*opening
  const y=bark(x,z,p)+.089+rise*p.roof*Math.sin(angle)*(1+.067*Math.sin(6.43*x+p.bark))
  return to.set(x,y,z)
}

function walking(p,i,f,chain,back,bend,axis){
  const k=i*5,s=i%2?1:-1,row=i>>1,hind=row===2
  const hip=chain[k],knee=chain[k+1],heel=chain[k+2],pad=chain[k+3],tip=chain[k+4]
  const step=stepPhase(f.walk,row,s),h=Math.sin(Math.PI*step)
  const x=-1.482+.45*(Math.floor(f.walk)+step)+p.size*(hind?-.79:.116)
  const z=s*(hind?.677:.712)*p.size
  hip.set(hind?-.246:.106,-.068,s*.139)
  tip.set(x-f.x,bark(x,z,p)+.009+.117*h-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/f.scale)
  heel.copy(tip)
  heel.x+=hind?.173:-.091
  heel.y+=.087+.024*h
  heel.z-=s*(hind?.063:.129)
  bend.set(hind?-.738:.247,1.,.844*s)
  solve(hip,knee,heel,bend,axis,hind?.563:.461,hind?.594:.461)
  pad.lerpVectors(heel,tip,.587)
  pad.y+=.018*h
}

export function rig(p,at){
  const chain=skeleton(p.direction),uniforms=chain.uniforms,shadows=contacts(uniforms)
  const foot=new Vector3(),placed=new Vector3(),f:SpinnerPose={scale:p.size}
  const stamps=[new Vector3(),new Vector3()]
  uniforms.uSpinners={value:stamps}
  function locate(i,f,bones,back,bend,axis){
    if(i>1){
      walking(p,i,f,bones,back,bend,axis)
      return
    }
    const s=i?1:-1,k=5*i
    const base=bones[k],elbow=bones[k+1],wrist=bones[k+2],palm=bones[k+3],tip=bones[k+4]
    const step=stepPhase(f.walk,0,s)
    const x=-1.482+.45*(Math.floor(f.walk)+step)+p.size*.996,z=s*.487*p.size
    const y=bark(x,z,p)+.094+.12*Math.sin(step*Math.PI)
    placed.set(x,y,z)
    cast(p,f,s,foot)
    if(f.anchor<1)foot.lerpVectors(placed,foot,f.anchor)
    foot.y=Math.max(foot.y,bark(foot.x,foot.z,p)+.089)
    stamps[i].copy(foot)
    stamps[i].x*=p.direction
    palm.set(foot.x-f.x,foot.y-f.y,foot.z-f.z).applyMatrix3(back).multiplyScalar(1/f.scale)
    base.set(.426,-.039,.109*s)
    wrist.copy(palm)
    const up=Math.sin(f.stroke*Math.PI)**2*f.anchor
    wrist.x-=.113+.062*up
    wrist.z-=s*(.113-.178*up)
    wrist.y+=.096-.187*up
    // Carry a bend direction into the wrist plane through a shortest-arc
    // rotation. A fixed pole can line up with the wrist in mid-cast.
    axis.subVectors(wrist,base).normalize()
    const angle=1.047-1.748*(wrist.y-base.y+.136)
    const ordinate=Math.SQRT1_2*Math.sin(angle)
    bend.set(-Math.cos(angle),ordinate,-s*ordinate)
    const kappa=-bend.dot(axis)/(1+Math.SQRT1_2*(axis.y+s*axis.z))
    bend.addScaledVector(axis,kappa)
    bend.y+=Math.SQRT1_2*kappa
    bend.z+=s*Math.SQRT1_2*kappa
    solve(base,elbow,wrist,bend,axis,.513,.542)
    tip.copy(palm).sub(wrist).multiplyScalar(.591).add(palm)
    tip.y+=.043+.041*up
  }
  function pose(t){
    at(t,f)
    f.stroke=cycles(p,t)
    chain.pose(f,locate)
    shadows()
    chain.joints.set(f.bend,f.wave,f.turn,f.look)
    chain.tools.set(f.reel,f.air,f.sweep,f.anchor)
    chain.effort.set(f.sag,f.pulse,f.stroke,f.bank)
    return f
  }
  return {pose,uniforms}
}
