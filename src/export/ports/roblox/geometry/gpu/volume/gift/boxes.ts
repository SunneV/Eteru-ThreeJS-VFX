import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// Read the rest bounds per authored rigid part. A hinge or launch trajectory
// is evaluated by the same pose() as the source, including for the ribbons.
function bounds({position:p,part}){
  const boxes=[]
  for(let i=0;i<p.count;i++){
    const id=part?part.getX(i):0
    const [lo,hi]=boxes[id]??=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
    for(let k=0;k<3;k++){
      const n=p.getComponent(i,k)
      lo[k]=Math.min(lo[k],n)
      hi[k]=Math.max(hi[k],n)
    }
  }
  return boxes
}

export function boxes(source,parts){
  const ranges=bounds(source.attributes)
  const chest=parts===6,parcel=parts===2,pixels=parts===1
  if(ranges.length!==parts||ranges.includes(undefined))return null
  const p=[],n=[],part=[],uv=[],faces=[]
  for(const [id,[lo,hi]] of ranges.entries()){
    const origin=part.length
    const corner=code=>lo.map((x,k)=>code&(1<<k)?1:-1)
    function add(local,normal,paint=0){
      const index=part.length
      for(let k=0;k<3;k++)p.push((hi[k]+lo[k]+local[k]*(hi[k]-lo[k]))*.5)
      n.push(...normal)
      part.push(id)
      uv.push(paint,0)
      return index
    }
    function quad([a,b,c,d]:readonly number[]){faces.push(a,b,c,c,d,a)}
    for(let i=0;i<8;i++)add(corner(i),corner(i))
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const normal=[0,0,0]
      normal[axis]=sign
      const x=1<<((axis+1)%3),y=1<<((axis+2)%3),z=sign<0?0:1<<axis
      const order=sign<0?[z,z+y,z+x+y,z+x]:[z,z+x,z+x+y,z+y]
      const outer=order.map(i=>origin+i)
      const inset=(paint,scale,lift=0)=>order.map(i=>add(corner(i).map((v,k)=>
        v*(k===axis?1+lift:scale[k])),normal,paint))
      const inner=chest&&(id===0?axis===1&&sign>0:id===5?axis===1&&sign<0:axis===2&&sign<0)
      if(inner||pixels){
        // A distinct rim and a dark centre remain visible from every side.
        const ring=inset(inner?2:1,[.73,.73,.73])
        quad(ring)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          quad([outer[i],outer[j],ring[j],ring[i]])
        }
        continue
      }
      quad(outer)
      const lid=id===ranges.length-1
      if(axis===1&&sign>0&&lid){
        quad(inset(1,[.16,1,1],.018))
        quad(inset(1,[1,1,.16],.023))
      }
      if(parcel&&axis!==1||chest&&id>0&&id<5&&axis===2&&sign>0){
        const scale=[1,1,1]
        scale[axis===2?0:2]=.17
        quad(inset(1,scale,chest?.12:.009))
      }
    }
  }
  const g=source.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  for(const name of ['seat','trait'])g.setAttribute(name,source.attributes[name])
  for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['part',part,1]] as const)
    g.setAttribute(name,new BufferAttribute(new Float32Array(data),size))
  return g.setIndex(faces)
}
