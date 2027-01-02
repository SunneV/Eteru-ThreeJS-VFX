import {reduceSurface} from './surface/index.js'
import {budgets} from './measure.js'
import {grid} from './grid.js'
import {primitives} from './primitives.js'
import {core,spark} from './particles.js'

function reduce(a,limit){
  const positions=new Float32Array(3*a.n)
  for(let i=0;i<a.n;i++){
    const j=4*i
    positions[3*i]=a.reference[j]
    positions[3*i+1]=a.reference[j+1]
    positions[3*i+2]=a.reference[j+2]
  }
  const attr=a.geometry.attributes.uv
  const uv=attr?.array?.length===a.n*2?attr.array:null
  return reduceSurface({positions,indices:a.indices,uv,colors:a.tint},limit)
}

function surface(a,limit){
  if(limit>=a.n)return {vertices:Uint32Array.from({length:a.n},(_,i)=>i),indices:a.indices}
  if(a.n<=1500&&limit<=48&&!a.quad&&a.n!==2*Math.max(a.indices[1],a.indices[2])){
    const mesh=reduce(a,limit)
    if(mesh.indices.length)return mesh
  }
  return grid(a,limit)??reduce(a,limit)
}

export function topology(items,limit){
  const layers=[]
  let total=0
  function append(a,chosen,{vertices,indices},dots=false){
    if(!chosen.length||!indices.length)return
    if(indices.length%3||indices.length>59997)throw Error('Invalid 3D surface size')
    const batch=Math.floor(59997/indices.length)
    for(let start=0;start<chosen.length;start+=batch){
      const picks=chosen.slice(start,start+batch)
      const elements=picks.length*vertices.length
      const faces=new Uint16Array(picks.length*indices.length)
      for(let i=0,j=0;i<picks.length;i++)for(const p of indices)faces[j++]=i*vertices.length+p
      layers.push({a,chosen:picks,vertices,faces,elements,first:total,dots})
      total+=elements
    }
  }
  for(const a of budgets(items,limit)){
    const {unit,budget,pool}=a
    if(a.primitives){
      append(a,[pool[0]],primitives(a,budget))
      continue
    }
    if(a.quad&&a.count>1){
      // Preserve the spread of a swarm even when its core is bright.
      const reserve=Math.min(a.pool.length*6,Math.floor(budget*.44))
      const large=Math.min(a.cores,Math.floor((budget-reserve)/26),Math.floor(budget/32))
      const small=Math.floor((budget-large*32)/6)
      append(a,pool.slice(0,large),core,true)
      append(a,pool.slice(large,large+small),spark,true)
      continue
    }
    const min=Math.min(unit,unit<18?unit:unit<80?12:unit<450?16:30)
    const count=Math.min(pool.length,Math.floor(budget/min))
    if(count)append(a,pool.slice(0,count),surface(a,Math.floor(budget/count)))
  }
  if(!total)throw Error('No visible 3D geometry. Check the selected range and active layers.')
  return {layers,total}
}
