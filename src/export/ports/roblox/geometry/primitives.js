import {Vector3} from 'three'
import {spark} from './particles.js'

// Three points and lines have no triangle topology to transfer. Give each
// point a closed octahedron and each line segment a capped triangular tube.
const tube=[0,2,1,3,4,5,0,1,4,0,4,3,1,2,5,1,5,4,2,0,3,2,3,5]
const axis=new Vector3(),u=new Vector3(),v=new Vector3(),start=new Vector3(),end=new Vector3()
const right=new Vector3(1,0,0),up=new Vector3(0,1,0)

export function primitiveSize(o,ids){
  if(o.isSprite)return 1
  if(o.isPoints||o.isLineLoop)return ids.length
  if(o.isLineSegments)return Math.floor(ids.length/2)
  if(o.isLine)return Math.max(0,ids.length-1)
  return 0
}

export function primitives(a,budget){
  const count=Math.min(a.primitives,Math.floor(budget/6)),vertices=[],indices=[]
  const o=a.object,shape=o.isLine?tube:spark.indices
  for(let i=0;i<count;i++){
    const j=Math.floor(i*a.primitives/count)*(o.isLineSegments?2:1)
    const p=a.indices[j],q=a.indices[(j+1)%a.indices.length]
    for(let n=0;n<6;n++)vertices.push(n<3||!o.isLine?p:q)
    for(const n of shape)indices.push(i*6+n)
  }
  return {vertices,indices}
}

export function emitPrimitives(a,base,vertices,positions,rgba,out,paint){
  const {world:w,colors:c,object:o,material:m}=a
  const size=o.isSprite?.5*o.matrixWorld.getMaxScaleOnAxis():o.isLine?.006*(m.linewidth??1):.5*(m.size??.05)
  for(let i=0;i<vertices.length;i+=6,out+=6){
    const first=base+vertices[i]*4,last=base+vertices[i+5]*4
    if(!w[first+3]||!w[last+3])continue
    start.fromArray(w,first)
    if(o.isSprite)start.setFromMatrixPosition(o.matrixWorld)
    if(o.isLine){
      end.fromArray(w,last)
      axis.subVectors(end,start)
      if(axis.lengthSq()<1e-14)continue
      axis.normalize()
      u.crossVectors(axis,Math.abs(axis.y)>.9?right:up).normalize().multiplyScalar(size)
      v.crossVectors(axis,u)
    }
    for(let j=0;j<6;j++){
      const n=out+j,anchor=o.isLine&&j>=3?end:start
      paint(c,base+vertices[i+j]*4,rgba,n*4,1)
      anchor.toArray(positions,n*3)
      if(o.isLine){
        const x=j%3?-.5:1,y=j%3===0?0:j%3===1?.8660254:-.8660254
        positions[3*n]+=u.x*x+v.x*y
        positions[3*n+1]+=u.y*x+v.y*y
        positions[3*n+2]+=u.z*x+v.z*y
      }else{
        positions[3*n+(j<4?1-j%2:2)]+=j===0||j===3||j===5?-size:size
      }
    }
  }
}
