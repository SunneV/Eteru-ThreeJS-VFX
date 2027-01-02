import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// Corners alone miss the middle of a spark, gradient or cut-out. Evaluate
// additional points on the same quad, including its centre and mid-edges.
export function quadGrid(src,steps){
  const g=src.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  const side=steps+1,triangles=[]
  const ids=src.index.array
  const shared=[...ids.slice(0,3)].filter(v=>ids.includes(v,3))
  const outer=[0,1,2,3].filter(v=>!shared.includes(v))
  const [tl,tr,bl,br]=shared.length===2?[outer[0],Math.min(...shared),Math.max(...shared),outer[1]]:[0,1,2,3]
  for(const [name,a] of Object.entries(src.attributes)){
    if(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer){
      g.setAttribute(name,a)
      continue
    }
    const size=a.itemSize,values=new Float32Array(side*side*size)
    let k=0
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const u=x/steps,v=y/steps
      for(let j=0;j<size;j++){
        const top=a.getComponent(tl,j)*(1-u)+a.getComponent(tr,j)*u
        const base=a.getComponent(bl,j)*(1-u)+a.getComponent(br,j)*u
        values[k++]=top*(1-v)+base*v
      }
    }
    g.setAttribute(name,new BufferAttribute(values,size))
  }
  for(let y=0;y<steps;y++)for(let x=0;x<steps;x++){
    const i=y*side+x
    triangles.push(i,i+side,i+1,i+side,i+side+1,i+1)
  }
  g.setIndex(triangles)
  if(src.isInstancedBufferGeometry)g.instanceCount=src.instanceCount
  return g
}

// A ribbon with only two edge rows has no samples at its bright centre.
// Re-evaluate the shader along the middle of the original UV strip.
export function ribbonGrid(src){
  const n=src.attributes.position.count,w=n/2,index=src.index?.array
  if(n<6||n%2||!index||index.length!==6*(w-1)||!src.attributes.uv)return src
  if(!index.every((v,i)=>v===Math.floor(i/6)+[0,w,1,w,w+1,1][i%6]))return src
  const g=src.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  for(const [name,a] of Object.entries(src.attributes)){
    if(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer){g.setAttribute(name,a);continue}
    const size=a.itemSize,values=new Float32Array(3*w*size)
    for(let i=0;i<w;i++)for(let j=0;j<size;j++){
      const lo=a.getComponent(i,j),hi=a.getComponent(i+w,j)
      const k=i*size+j
      values[k]=lo
      values[k+w*size]=(lo+hi)*.5
      values[k+2*w*size]=hi
    }
    g.setAttribute(name,new BufferAttribute(values,size))
  }
  g.setIndex([...index,...index.map(v=>v+w)])
  return g
}
