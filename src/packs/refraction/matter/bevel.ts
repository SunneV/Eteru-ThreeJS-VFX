import {buildGeometry} from '../../../core/geometry/index.js'

// Every convex plate keeps its own pivot when assembled into a single draw.
// The integer part selects the finish and the fraction marks the bevel.
export function plates(){
  const position=[],pivot=[],part=[],centres=[]
  function append(outline,{finish=0,z=0,depth=.1,margin=.02,cut=.12,crown=.03}={}){
    const n=outline.length
    const centre=[0,1].map(axis=>outline.reduce((sum,v)=>sum+v[axis],0)/n)
    const hub=[...centre,z]
    centres.push(hub)
    const vertex=(p,band)=>{
      position.push(...p)
      pivot.push(...hub)
      part.push(finish+band)
    }
    const ring=(inset,dz)=>outline.map(([x,y,d=0])=>[
      x+(centre[0]-x)*inset,y+(centre[1]-y)*inset,z+dz+d])
    const lower=ring(margin,-depth),lip=ring(margin,0),face=ring(margin+cut,crown)
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      const strip=(a,b,t)=>{
        vertex(a[i],t);vertex(a[j],t);vertex(b[i],t)
        vertex(b[i],t);vertex(a[j],t);vertex(b[j],t)
      }
      strip(lower,lip,.2)
      strip(lip,face,.5)
      vertex([...centre,z+crown*1.35],.8);vertex(face[i],.8);vertex(face[j],.8)
      if(i>0&&j){vertex(lower[0],.1);vertex(lower[j],.1);vertex(lower[i],.1)}
    }
  }
  function geometry(){
    const g=buildGeometry({position:[position,3],pivot:[pivot,3],part:[part,1]})
    g.computeVertexNormals()
    return g
  }
  return {append,centres,geometry}
}
