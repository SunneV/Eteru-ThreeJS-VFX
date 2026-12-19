import {InstancedBufferAttribute} from 'three'

// Partition the original instance rows. Keep all attributes in lockstep,
// including the original serial, so both bands follow the authored motion.
export function instanceBands(mesh,attribute,low,high){
  const source=mesh.geometry,n=source.instanceCount
  if(n<2)return
  const indices=Array.from({length:n},(_,i)=>i)
  const value=i=>source.getAttribute(attribute).getX(i)
  indices.sort((a,b)=>value(a)-value(b))
  const lower=new Set(indices.slice(0,Math.floor(n/2)))
  const upper=mesh.clone(false)
  upper.geometry=source.clone()
  upper.material=mesh.material.clone()
  upper.material.uniforms={...mesh.material.uniforms}
  mesh.name=low
  upper.name=high
  for(const [name,attr] of Object.entries(source.attributes)){
    if(!attr.isInstancedBufferAttribute)continue
    for(const obj of [mesh,upper]){
      const rows=indices.filter(i=>lower.has(i)===(obj===mesh)).sort((a,b)=>a-b)
      const stride=attr.itemSize
      const data=new attr.array.constructor(rows.length*stride)
      rows.forEach((i,j)=>data.set(attr.array.subarray(i*stride,(i+1)*stride),j*stride))
      obj.geometry.setAttribute(name,new InstancedBufferAttribute(data,stride,attr.normalized))
      obj.geometry.instanceCount=rows.length
    }
  }
  mesh.parent.add(upper)
}
