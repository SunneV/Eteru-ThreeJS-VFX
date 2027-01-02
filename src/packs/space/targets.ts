import * as T from 'three'
import {mulberry32} from '../../core/rng.js'
import {spaceWeapons} from './catalog.js'
import {patternOf} from './timing.js'

// Preallocate every slot. Uniform references survive orbit changes, camera
// cuts and reverse seeks. The first shot retains the selected point.
export const maxShots=Math.max(...spaceWeapons.map(row=>patternOf(row.variant)[0]))
export const slotValues=(rows,fallback)=>Array.from({length:maxShots},(_,i)=>rows?.[i]??fallback)

export function createSpaceTargets(options){
  const {id,seed=id,point,from,normal,center,radii,to=point}=options
  const recipe=spaceWeapons.find(entry=>entry.id===id)
  if(!recipe)throw new RangeError('Unknown Space Game weapon '+id)
  const [count,delay]=patternOf(recipe.variant)
  const spread=T.MathUtils.clamp(options.spread??recipe.spread??0,0,1)
  const rng=mulberry32(seed),phase=rng()*Math.PI*2
  const offsets=Array.from({length:count},(_,i)=>{
    const a=phase+(i-1)*Math.PI*2/Math.max(1,count-1)+.19*(rng()-.5)
    const size=i?spread*(.76+.25*rng()):0
    return {x:Math.cos(a),y:Math.sin(a),distance:size}
  })
  const vectors=()=>offsets.map(()=>new T.Vector3())
  const points=vectors(),normals=vectors(),destinations=vectors()
  const axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  function update(){
    // Project on the true protective ellipsoid. In a projectile-only
    // preview, the same spread lives on a plane facing the muzzle.
    if(center&&radii)axis.subVectors(point,center).divide(radii).normalize()
    else if(normal)axis.copy(normal).normalize()
    else axis.subVectors(from,point).normalize()
    if(Math.abs(axis.y)>.94)right.set(1,0,0)
    else right.set(0,1,0)
    right.cross(axis).normalize()
    up.crossVectors(axis,right)
    for(let i=0;i<count;i++){
      const {x,y,distance}=offsets[i]
      const p=points[i],n=normals[i]
      p.copy(right).multiplyScalar(x).addScaledVector(up,y)
      if(center&&radii){
        p.multiplyScalar(Math.sin(distance)).addScaledVector(axis,Math.cos(distance))
        n.copy(p).divide(radii).normalize()
        p.multiply(radii).add(center)
      }else{
        p.multiplyScalar(distance*2.52).add(point)
        n.copy(axis)
      }
      if(distance===0)p.copy(point)
      if(normal&&distance===0)n.copy(normal)
      if(to===point)destinations[i].copy(p)
      else destinations[i].subVectors(p,point).multiplyScalar(.37).add(to)
    }
  }
  update()
  return {points,normals,destinations,count,delay,update,weaponId:id}
}
