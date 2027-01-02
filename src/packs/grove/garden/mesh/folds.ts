import {Vector3} from 'three'

// Central differences across each ring and along its neighbours capture the
// carved relief. Wrap across the UV seam and keep the two cap normals apart.
// Retain part of the collar normal so abrupt forks still share their light.
export function folds(geometry,strips){
  const {position,normal}=geometry.attributes
  const p=new Vector3(),u=new Vector3(),v=new Vector3(),smooth=new Vector3()
  for(const [head,sides,steps] of strips){
    const stride=sides+1
    for(let i=0;i<=steps;i++){
      const row=head+i*stride
      for(let j=0;j<=sides;j++){
        const id=row+j
        u.fromBufferAttribute(position,row+(j+1)%sides)
          .sub(p.fromBufferAttribute(position,row+(j+sides-1)%sides))
        v.fromBufferAttribute(position,id+(i===steps?0:stride))
          .sub(p.fromBufferAttribute(position,id-(i?stride:0)))
        // samplePath uses face = cross × axis. Run along the branch first
        // so the normal points out of the tube on the increasing-U side.
        v.cross(u).normalize()
        smooth.fromBufferAttribute(normal,id)
        const cosine=smooth.dot(v)
        if(cosine<.12)continue
        smooth.lerp(v,.61).normalize()
        normal.setXYZ(id,smooth.x,smooth.y,smooth.z)
      }
    }
  }
  return geometry
}
