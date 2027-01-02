import {queue} from './queue.js'
import {build,collapse,joinSeams} from './mesh.js'
import {buildMetrics,price} from './metric.js'
import {allowed} from './legality.js'
import {compact,trim} from './output.js'

function simplify(mesh,limit,relaxed){
  const heap=queue()
  function update(a,verify=false){
    a.cost=Infinity
    a.next=null
    for(const [b,shared] of a.links){
      if(!relaxed&&a.boundary&&shared.size!==1||shared.size>2)continue
      if(!relaxed&&a.corners.size>b.corners.size)continue
      const cost=price(mesh,a,b,shared)
      if(cost>=a.cost||verify&&!allowed(mesh,a,b,relaxed))continue
      a.cost=cost
      a.next=b
    }
    heap.update(a)
  }
  for(const a of mesh.points){
    a.slot=-1
    update(a)
  }
  while(mesh.count>limit&&heap.first()){
    const a=heap.first(),b=a.next
    // At very low budgets a split seam can strand more corner IDs than
    // the whole budget. Relax it before crushing the remaining volume.
    if(!relaxed&&limit<=32&&a.cost>.072)break
    const map=allowed(mesh,a,b,relaxed)
    if(!map){
      // A local fold may invalidate the cheapest edge. Test other edges
      // now, instead of checking all faces on every heap update.
      update(a,true)
      continue
    }
    heap.remove(a)
    for(const node of collapse(mesh,a,b,map))update(node)
  }
}

function validFaces(positions,indices){
  const count=positions.length/3,active=new Uint8Array(count)
  const size=indices?.length??count,kept=[]
  let used=0
  for(let i=0;i+2<size;i+=3){
    const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2
    if(a===b||b===c||a===c)continue
    if(!finite(a)||!finite(b)||!finite(c))continue
    kept.push(a,b,c)
    for(const v of [a,b,c])if(!active[v]){
      active[v]=1
      used++
    }
  }
  return {active,used,indices:kept}

  function finite(i){
    if(!Number.isInteger(i)||i<0||i>=count)throw new RangeError('Surface index out of range')
    return Number.isFinite(positions[3*i]+positions[3*i+1]+positions[3*i+2])
  }
}

// The returned vertex array is a gather map into every original frame.
// Never invent a position, UV or color that the animation cannot reproduce.
export function reduceSurface({positions,indices,uv=undefined,colors=undefined},maxVertices){
  const count=positions.length/3,limit=Math.floor(maxVertices)
  if(!Number.isInteger(count)||uv&&uv.length!==count*2||colors&&colors.length!==count*4)
    throw new RangeError('Surface attribute sizes do not match')
  if(!(limit>=3)||count<3)return {vertices:new Uint32Array(0),indices:new Uint32Array(0)}
  // A shader may hide one primitive with non-finite coordinates. Keep the
  // rest of its layer and exclude the lost corners from the scale estimate.
  const source=validFaces(positions,indices)
  const input={positions,indices:source.indices,uv,colors}
  if(source.used<=limit)return compact(input)
  const mesh=build(input,source.active,limit)
  if(mesh.count>limit){
    trim(mesh,limit)
    buildMetrics(mesh)
    simplify(mesh,limit,false)
    if(limit<=32&&mesh.count>limit)joinSeams(mesh,limit)
    // Dense per-face attribute splits can otherwise lock every endpoint.
    if(mesh.count>limit)simplify(mesh,limit,true)
  }
  return compact(input,mesh,limit)
}
