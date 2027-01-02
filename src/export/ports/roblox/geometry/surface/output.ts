import {cross} from './metric.js'
import {register} from './mesh.js'

// Disjoint triangles and tiny closed shells have a minimum legal size.
// If they cannot all fit, retain whole connected pieces in area order.
function components(mesh){
  const seen=new Set(),visited=new Set(),parts=[]
  for(const first of mesh.faces){
    if(!first.ids||seen.has(first))continue
    const group=[first],ids=new Set()
    const extent=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity,-Infinity]
    let area=0
    seen.add(first)
    for(let i=0;i<group.length;i++){
      const face=group[i]
      const n=cross(...face.nodes as Parameters<typeof cross>)
      area+=Math.hypot(n.x,n.y,n.z)
      for(const id of face.ids)ids.add(id)
      for(const node of face.nodes){
        if(visited.has(node))continue
        visited.add(node)
        const {x,y,z}=node,axes=[x,-x,y,-y,z,-z]
        for(let j=0;j<6;j++)extent[j]=Math.max(extent[j],axes[j])
        for(const other of node.faces)if(!seen.has(other)){
          seen.add(other)
          group.push(other)
        }
      }
    }
    parts.push({group,area,size:ids.size,extent})
  }
  return parts.sort((a,b)=>b.area-a.area)
}

// A single draw can include thousands of detached scales or hairs.
// Reserve the principal shells first. Otherwise a handful of one-face
// details can force every solid down to a tetrahedron before selection.
export function trim(mesh,limit){
  const parts=components(mesh)
  if(parts.length*4<=limit)return
  // A remote antenna or spur can carry the silhouette while adding
  // almost no surface area. Reserve the biggest missing extremity too.
  const bounds=parts[0].extent.slice()
  for(let n=1;n<Math.min(3,parts.length);n++){
    let best=0,at=n
    for(let i=n;i<parts.length;i++){
      const p=parts[i]
      for(let k=0;k<6;k++){
        const reach=(p.extent[k]-bounds[k])*Math.sqrt(p.area)
        if(reach>best){best=reach;at=i}
      }
    }
    if(!best)break
    parts.splice(n,0,parts.splice(at,1)[0])
    for(let k=0;k<6;k++)bounds[k]=Math.max(bounds[k],parts[n].extent[k])
  }
  const sum=parts.reduce((s,p)=>s+p.area,0)
  const keep=new Set()
  let cost=0
  for(const p of parts){
    const floor=Math.min(limit<24?4:8,p.size)
    if(parts[0].area*limit<sum)break
    if(keep.size>1&&(p.area*limit<sum||cost+floor>.76*limit))break
    if(keep.size&&cost+floor>limit)break
    keep.add(p)
    cost+=floor
  }
  const rest=parts.slice(keep.size)
  const room=keep.size?Math.min(limit-cost,limit*.054):limit
  const min=rest.reduce((s,p)=>s+Math.min(p.size,8),0)
  // Sample the remaining pieces evenly. This keeps separated tufts
  // along a plume instead of clipping it to one end.
  const fraction=Math.min(1,room/min)
  let pick=.5
  for(const p of rest){
    pick+=fraction
    if(pick>=1){
      keep.add(p)
      pick-=1
    }
  }
  for(const p of rest)if(!keep.has(p))for(const face of p.group){
    register(mesh,face,false)
    face.ids=null
  }
}

export function compact({positions,indices},mesh?,limit?){
  const table=new Uint32Array(positions.length/3),vertices=[],out=[]
  function append(i,j,k){
    if(i===j||j===k||k===i)return
    for(const id of [i,j,k]){
      if(!table[id])table[id]=vertices.push(id)
      out.push(table[id]-1)
    }
  }
  if(!mesh){
    for(let i=0;i<indices.length;i+=3)append(indices[i],indices[i+1],indices[i+2])
  }else if(mesh.count<=limit){
    for(const face of mesh.faces)if(face.ids)append(...face.ids as Parameters<typeof append>)
  }else{
    const parts=components(mesh)
    for(const {group,size} of parts)if(vertices.length+size<=limit){
      for(const face of group)append(...face.ids as Parameters<typeof append>)
    }
    if(!vertices.length&&parts.length){
      for(const {ids} of parts[0].group){
        let cost=0
        for(const id of ids)if(!table[id])cost++
        if(vertices.length+cost<=limit)append(...ids as Parameters<typeof append>)
      }
    }
  }
  return {vertices:Uint32Array.from(vertices),indices:Uint32Array.from(out)}
}
