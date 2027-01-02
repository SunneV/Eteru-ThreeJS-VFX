import {Vector3} from 'three'
import {skeleton,solve} from '../armature.js'
import {smooth,stepPhase} from '../../../shared/meadow/motion.js'

export const stepAt=(t,land,lift,row)=>{
  const at=land-.032*(2-row)
  return smooth(at-.208,at,t)*(1-smooth(lift+.027*row,lift+.211+.017*row,t))
}

// Feet are in world space while carried by the substrate. During a stride
// only one tripod changes its targets. The heel picks up the remaining flex.
export function walker(p,pose,ground,free){
  const at=new Vector3()
  const {land,lift,width,height,hip,step,offset,spread,reach,leg,centerZ=0}=pose
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5
    const base=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    base.set(hip[row],height,width*side)
    free(toe,f,row,side)
    const hold=stepAt(f.time,land,lift,row)
    const scale=Math.max(.31,f.scale)
    if(hold>0){
      const swing=stepPhase(f.walk,row,side)
      const x=offset+step*(Math.floor(f.walk)+swing)+reach[row]*p.size
      const z=centerZ+spread[row]*p.size*side
      const y=ground(x,z,f)+.079*Math.sin(swing*Math.PI)
      at.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
      toe.lerp(at,hold)
    }
    if(f.time>land-.54&&f.time<lift+.56){
      at.copy(toe)
      const e=back.elements
      const x=f.x+scale*(e[0]*at.x+e[1]*at.y+e[2]*at.z)
      const z=f.z+scale*(e[6]*at.x+e[7]*at.y+e[8]*at.z)
      const y=f.y+scale*(e[3]*at.x+e[4]*at.y+e[5]*at.z)
      const limit=ground(x,z,f)+.028*(1-hold)
      if(y<limit)toe.add(at.set(0,(limit-y)/scale,0).applyMatrix3(back))
    }
    articulate(bones,k,row,side,leg[row],bend,axis)
  }
}

export function articulate(bones,k,row,side,length,bend,axis){
  const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
  const d=axis.subVectors(hip,toe).length()
  axis.normalize()
  const extend=smooth(1.973*length,2.52*length,d)
  heel.set((row-1)*.653,1,-.221*side).normalize().lerp(axis,extend)
  heel.setLength(length*(.531+.144*extend)).add(toe)
  const v=axis.subVectors(heel,hip).normalize()
  const dx=.596-.586*row
  const proj=(v.x*dx+v.z*side)/Math.max(.376,1-v.y)
  bend.set(dx-v.x*proj,v.x*dx+v.z*side,side-v.z*proj)
  solve(hip,knee,heel,bend,axis,length,1.139*length)
  pad.copy(heel).lerp(toe,.633)
  pad.z+=side*length*.097
  pad.x+=length*(.137-.144*row)
}

export function rig(p,sample,place){
  const skin=skeleton(p.direction),f:Partial<Record<'draw'|'x'|'y'|'z'|'time'|'head'|'look'|'antenna'|'tail'|'phase'|'power'|'flex'|'bank'|'plant'|'walk'|'sway'|'leg'|'stem'|'slopeX'|'slopeZ'|'scale'|'feed',number>>={}
  function pose(t){
    sample(t,f)
    f.time=t
    skin.pose(f,place)
    skin.joints.set(f.head,f.look,f.antenna,f.tail)
    skin.effort.set(f.phase,f.power,f.flex,f.bank)
    skin.tools.set(f.plant,f.walk,f.sway,f.leg)
    return f
  }
  return {...skin,pose}
}
