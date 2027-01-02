import {cross,difference} from './metric.js'

function faceCorner(face,p){
  return face.ids[face.nodes.indexOf(p)]
}

// Endpoints across a texture seam have several independent attribute IDs.
// Move every copy together, matching the bank on shared faces first.
function corners(mesh,a,b,shared,relaxed){
  const map=new Map()
  for(const face of shared){
    const i=faceCorner(face,a),j=faceCorner(face,b)
    if(map.has(i)&&map.get(i)!==j&&!relaxed)return
    map.set(i,j)
  }
  if(map.size===a.corners.size)return map
  if(!relaxed)return
  for(const i of a.corners){
    if(map.has(i))continue
    let best=Infinity
    for(const j of b.corners){
      const cost=difference(mesh,i,j)
      if(cost<best){
        best=cost
        map.set(i,j)
      }
    }
  }
  return map
}

function orientation(uv,i,j,k){
  return (uv[2*i]-uv[2*k])*(uv[2*j+1]-uv[2*k+1])-(uv[2*i+1]-uv[2*k+1])*(uv[2*j]-uv[2*k])
}

function dist(a,b){
  return (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
}

function flips(a,b,c,d,relaxed){
  const old=cross(c,d,a),next=cross(c,d,b)
  const dot=old.x*next.x+old.y*next.y+old.z*next.z
  const area=old.x*old.x+old.y*old.y+old.z*old.z
  if(!area)return false
  const after=next.x*next.x+next.y*next.y+next.z*next.z
  // A collapsing angle next to a bend can twist a sliver almost edge-on.
  // Allow long flat triangles and existing thin fins to straighten out.
  if(!relaxed&&dot*dot<.969*area*after){
    const edge=dist(c,d),longest=Math.max(edge,dist(b,c),dist(b,d))
    if(after<.03*longest*longest){
      const original=Math.max(edge,dist(a,c),dist(a,d))
      if(after*original*original<area*longest*longest)return true
    }
  }
  return dot<=0||after<area*1e-10||dot*dot<(relaxed ? .0025 : .58)*area*after
}

export function allowed(mesh,a,b,relaxed){
  const shared=a.links.get(b)
  if(!shared||shared.size>2||!relaxed&&a.boundary&&shared.size!==1)return
  if(a.faces.size===1&&b.faces.size===1)return
  if(!relaxed&&a.boundary>2)return
  let common=0
  for(const node of a.links.keys())if(b.links.has(node))common++
  if(common!==shared.size)return
  const map=corners(mesh,a,b,shared,relaxed)
  if(!map)return
  for(const face of a.faces){
    if(shared.has(face))continue
    const i=face.nodes.indexOf(a),j=(i+1)%3,k=(i+2)%3
    const c=face.nodes[j],d=face.nodes[k]
    if(flips(a,b,c,d,relaxed))return
    if(b.links.has(c)&&b.links.has(d)){
      // The vertex link alone misses the last edge of a tetrahedron.
      for(const other of c.links.get(d))if(other.nodes.includes(b))return
    }
    if(mesh.uv&&!relaxed){
      const left=face.ids[j],right=face.ids[k],old=face.ids[i]
      const sign=orientation(mesh.uv,old,left,right)
      if(Math.abs(sign)>1e-12&&sign*orientation(mesh.uv,map.get(old),left,right)<=.018*sign*sign)return
    }
  }
  return map
}
