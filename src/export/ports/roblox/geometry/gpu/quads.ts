import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// Some emitters use a single buffer of independent quad faces instead of
// instancing. Only split a complete, unshared stream with authored attributes.
export function quadPackets(src,material){
  const n=src.attributes.position.count,idx=src.index?.array
  if(n<8||n%4||idx?.length!==n/4*6||src.attributes.normal||src.attributes.skinWeight||
    src.isInstancedBufferGeometry||src.drawRange.start||src.drawRange.count<idx.length||
    /\bgl_VertexID\b/.test(material.vertexShader))return 0
  for(let i=0,k=0;i<n;i+=4,k+=6){
    let mask=0
    for(let j=k;j<k+6;j++){
      const v=idx[j]-i
      if(v<0||v>3)return 0
      mask|=1<<v
    }
    if(mask!==15||idx[k]===idx[k+1]||idx[k]===idx[k+2]||idx[k+1]===idx[k+2]||
      idx[k+3]===idx[k+4]||idx[k+3]===idx[k+5]||idx[k+4]===idx[k+5])return 0
  }
  return n/4
}

// Corners alone miss the middle of a spark, gradient or cut-out. Evaluate
// additional points on the same quad, including its centre and mid-edges.
export function quadGrid(src,steps,packets=1){
  const g:BufferGeometry & Partial<Pick<InstancedBufferGeometry,'instanceCount'|'isInstancedBufferGeometry'>>=src.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  const side=steps+1,triangles=[]
  const ids=src.index.array,corners=new Uint32Array(4*packets)
  for(let b=0;b<packets;b++){
    const off=b*4,k=b*6
    let edge=off+1,outer=off
    for(let i=off;i<off+4;i++){
      let hits=0
      for(let j=k;j<k+6;j++)if(ids[j]===i)hits++
      if(hits===2)corners[edge++]=i
      else if(hits===1){corners[outer]=i;outer+=3}
    }
    if(edge!==off+3||outer!==off+6)for(let j=off;j<off+4;j++)corners[j]=j
    for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
      const i=b*side*side+y*side+x
      triangles.push(i,i+side,i+1,i+side,i+side+1,i+1)
    }
  }
  for(const [name,a] of Object.entries<import('../../../../../core/renderNode.js').RenderAttribute>(src.attributes)){
    if(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer){
      g.setAttribute(name,a)
      continue
    }
    const size=a.itemSize,values=new Float32Array(packets*side*side*size)
    let k=0
    for(let off=0;off<corners.length;off+=4){
      const tl=corners[off],tr=corners[off+1],bl=corners[off+2],br=corners[off+3]
      for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        const u=x/steps,v=y/steps
        for(let j=0;j<size;j++){
          const top=a.getComponent(tl,j)*(1-u)+a.getComponent(tr,j)*u
          const base=a.getComponent(bl,j)*(1-u)+a.getComponent(br,j)*u
          values[k++]=top*(1-v)+base*v
        }
      }
    }
    g.setAttribute(name,new BufferAttribute(values,size))
  }
  g.setIndex(triangles)
  if(src.isInstancedBufferGeometry)g.instanceCount=src.instanceCount
  return g
}
