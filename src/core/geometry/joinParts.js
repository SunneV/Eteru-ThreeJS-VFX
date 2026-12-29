import {BufferAttribute} from 'three'
import {buildGeometry} from './attributes.js'

// Consume freshly made, smooth solids. Keep split normals and tag each solid
// for posing in a single draw. Expanding every triangle here would run the
// same wing or head pose six times for most vertices on a curved surface.
export function joinParts(sources,ids){
  let count=0,corners=0
  for(const g of sources){
    const n=g.attributes.position.count
    count+=n
    corners+=g.index?.count??n
  }
  const position=new Float32Array(count*3),normal=new Float32Array(count*3)
  const part=new Float32Array(count)
  const index=count<65536?new Uint16Array(corners):new Uint32Array(corners)
  let first=0,offset=0
  for(const [i,g] of sources.entries()){
    const n=g.attributes.position.count
    position.set(g.attributes.position.array,3*first)
    normal.set(g.attributes.normal.array,3*first)
    part.fill(ids[i],first,first+n)
    if(g.index){
      const indices=g.index.array
      for(let j=0;j<indices.length;j++)index[offset++]=first+indices[j]
    }else{
      for(let j=0;j<n;j++)index[offset++]=first+j
    }
    first+=n
    g.dispose()
  }
  return buildGeometry({position:new BufferAttribute(position,3),normal:new BufferAttribute(normal,3),
    part:new BufferAttribute(part,1)},index)
}
