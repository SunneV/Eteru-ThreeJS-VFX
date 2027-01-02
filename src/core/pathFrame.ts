import {Euler,Quaternion,Vector3} from 'three'

const z=new Vector3(0,0,1)
const frames=new WeakMap()
export const axes=['+Z','-Z','+X','-X','+Y','-Y']
export function frontAxis(axis='+Z'){
  const v=new Vector3()
  v[axis[1].toLowerCase()]=axis[0]==='-'?-1:1
  return v
}

export function tangentAt(point,t){
  const u=Math.min(1,Math.max(0,t))
  // Widen the difference only at duplicate knots or stationary endpoints.
  for(const delta of [.00005,.002,.025,.1,.25,.5,1]){
    const a=point(Math.max(0,u-delta)),b=point(Math.min(1,u+delta))
    const v=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    if(v.lengthSq()>1e-16)return v.normalize()
  }
  return z.clone()
}

function facing(v){
  return new Quaternion().setFromEuler(new Euler(-Math.asin(Math.max(-1,Math.min(1,v.y))),Math.atan2(v.x,v.z),0,'YXZ'))
}

// Transport the normal along the curve instead of choosing a new world up
// at each sample. This avoids roll flips through vertical tangents and gives
// exactly the same result when seeking backwards or skipping frames.
function transported(points,point,s,tangent){
  let cache=frames.get(points)
  if(!cache||cache.coords.length!==points.length||points.some((p,i)=>p.some((n,k)=>n!==cache.coords[i][k]))){
    const steps=(points.length-1)*12
    const basis=[]
    let previous,rotation
    for(let i=0;i<=steps;i++){
      const direction=tangentAt(point,i/steps)
      rotation=previous?new Quaternion().setFromUnitVectors(previous,direction).multiply(rotation):facing(direction)
      basis.push({direction,rotation})
      previous=direction
    }
    cache={basis,coords:points.map(p=>p.slice()),steps}
    frames.set(points,cache)
  }
  const ref=cache.basis[Math.floor(Math.max(0,Math.min(1,s))*cache.steps)]
  return new Quaternion().setFromUnitVectors(ref.direction,tangent).multiply(ref.rotation)
}

export function pathRotation(motion,point,s,tangent,roll){
  const aligned=motion.mode==='spline'&&motion.points?.length>1
    ?transported(motion.points,point,s,tangent):facing(tangent)
  if(roll)aligned.multiply(new Quaternion().setFromAxisAngle(z,roll))
  if(motion.frontAxis&&motion.frontAxis!=='+Z')
    aligned.multiply(new Quaternion().setFromUnitVectors(frontAxis(motion.frontAxis),z))
  return new Euler().setFromQuaternion(aligned).toArray().slice(0,3) as [number,number,number]
}
