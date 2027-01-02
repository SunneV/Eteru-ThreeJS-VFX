import {difference} from './metric.js'

// A point owns one or more original IDs. Distinct UVs or colors at the
// same position are separate corners of a single geometric vertex.
function point(id,x,y,z){
  return {id,x,y,z,links:new Map(),faces:new Set(),corners:new Set(),boundary:0,
    quad:new Float64Array(10),weight:1,cost:Infinity,slot:-1,next:null}
}

function normalize(positions,active){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<positions.length;i++){
    if(!active[Math.floor(i/3)])continue
    const v=positions[i],j=i%3
    min[j]=Math.min(v,min[j])
    max[j]=Math.max(v,max[j])
  }
  const span=Math.max(...max.map((v,i)=>v-min[i]))||1
  const centre=max.map((v,i)=>(min[i]+v)*.5)
  return i=>(positions[i]-centre[i%3])/span
}

// Faceted, unindexed models often carry a different light sample per
// face. Share the nearest colors at a point before changing its geometry.
// Keep distinct texture coordinates even if their positions coincide.
function groupCorners({uv,colors},points,ids,limit){
  const groups=new Map(),options=[],pigment={colors}
  let count=0
  for(const p of points){
    count+=p.corners.size
    if(p.corners.size===1)continue
    groups.clear()
    for(const i of p.corners){
      const key=uv?uv[i*2]+','+uv[i*2+1]:0
      const candidates=groups.get(key)
      if(!candidates){
        groups.set(key,[i])
        continue
      }
      let best=Infinity,other=-1
      for(const j of candidates){
        const loss=colors?difference(pigment,i,j):0
        if(loss<best){
          best=loss
          other=j
        }
      }
      if(!best){
        ids[i]=other
        count--
      }else{
        options.push({i,other,best})
        // One pole can be shared by thousands of triangles.
        if(candidates.length<12)candidates.push(i)
      }
    }
  }
  options.sort((a,b)=>a.best-b.best)
  for(const {i,other} of options){
    if(count<=limit)break
    ids[i]=other
    count--
  }
  // Each replacement targets a lower source index, so a forward pass
  // resolves every chain to a single original ID.
  for(let i=0;i<ids.length;i++)ids[i]=ids[ids[i]]
}

function edge(a,b,triangle,add){
  let faces=a.links.get(b)
  if(!faces){
    faces=new Set()
    a.links.set(b,faces)
    b.links.set(a,faces)
  }
  const old=faces.size
  if(add)faces.add(triangle)
  else faces.delete(triangle)
  const change=Number(faces.size===1)-Number(old===1)
  a.boundary+=change
  b.boundary+=change
  if(!faces.size){
    a.links.delete(b)
    b.links.delete(a)
  }
}

export function register(mesh,face,add){
  for(let k=0;k<3;k++){
    const p=face.nodes[k],i=face.ids[k]
    if(add){
      p.faces.add(face)
      if(!mesh.used[i]++){
        p.corners.add(i)
        mesh.count++
      }
    }else{
      p.faces.delete(face)
      if(!--mesh.used[i]){
        p.corners.delete(i)
        mesh.count--
      }
    }
    edge(p,face.nodes[(k+1)%3],face,add)
  }
}

// Periodic ends can differ after sin(2*pi) and world-space transforms.
// Match opposite UV banks within 0.005% of the span, never a nearby
// vertex on the same bank. Keep the original samples for playback.
function opposite(uv,i,seams,x,y,z){
  const u=uv[2*i],v=uv[2*i+1]
  if(u!==0&&u!==1&&v!==0&&v!==1)return
  const key=(u===1?0:u)+','+(v===1?0:v)
  const p=seams.get(key)
  if(!p||uv[2*p.id]===u&&uv[2*p.id+1]===v)return {key}
  if((x-p.x)**2+(y-p.y)**2+(z-p.z)**2<=2.5e-9)return {key,p}
  return {key}
}

export function build(input,active,limit){
  const {positions,indices}=input,count=positions.length/3,cell=new Map()
  const seams=new Map()
  const at=normalize(positions,active),points=[],vertices=new Array(count),ids=new Uint32Array(count)
  // Snap only for the lookup. No averaged position or attribute is ever
  // written back. This closes the last ring of periodic Three.js surfaces.
  for(let i=0;i<count;i++){
    if(!active[i])continue
    const x=at(3*i),y=at(3*i+1),z=at(3*i+2)
    const key=Math.round(x*1e8)+','+Math.round(y*1e8)+','+Math.round(z*1e8)
    const seam=input.uv&&opposite(input.uv,i,seams,x,y,z)
    let p=cell.get(key)??seam?.p
    if(!p){
      p=point(i,x,y,z)
      points.push(p)
    }
    cell.set(key,p)
    if(seam)seams.set(seam.key,p)
    ids[i]=i
    p.corners.add(i)
    vertices[i]=p
  }
  groupCorners(input,points,ids,limit)
  for(const p of points)p.corners.clear()
  const mesh={points,faces:[],used:new Uint32Array(count),count:0,...input}
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    const u=vertices[a],v=vertices[b],w=vertices[c]
    if(u===v||v===w||w===u)continue
    const face={nodes:[u,v,w],ids:[ids[a],ids[b],ids[c]]}
    mesh.faces.push(face)
    register(mesh,face,true)
  }
  return mesh
}

export function collapse(mesh,a,b,remap){
  const changed=new Set([...a.links.keys(),...b.links.keys()])
  changed.delete(a)
  for(const face of a.faces){
    register(mesh,face,false)
    if(face.nodes.includes(b)){
      face.ids=null
      continue
    }
    const i=face.nodes.indexOf(a)
    face.nodes[i]=b
    face.ids[i]=remap.get(face.ids[i])
    register(mesh,face,true)
  }
  b.weight+=a.weight
  for(let i=0;i<10;i++)b.quad[i]+=a.quad[i]
  return changed
}

// With only a few vertices a pole can spend half the budget on seam
// samples alone. Keep the shape and prefer the most used original UV
// and tint. The player reads the baked colors, even on a tiny facet.
export function joinSeams(mesh,limit){
  const seams=[]
  for(const p of mesh.points)if(p.corners.size>1){
    let base=-1
    for(const id of p.corners)if(base<0||mesh.used[id]>mesh.used[base])base=id
    for(const id of p.corners)if(id!==base){
      const cost=difference(mesh,id,base)*mesh.used[id]
      seams.push({p,id,base,cost})
    }
  }
  seams.sort((a,b)=>a.cost-b.cost)
  const remap=new Map()
  for(const {p,id,base} of seams){
    if(mesh.count<=limit)break
    remap.set(id,base)
    mesh.used[base]+=mesh.used[id]
    mesh.used[id]=0
    p.corners.delete(id)
    mesh.count--
  }
  if(remap.size)for(const {ids} of mesh.faces)if(ids){
    for(let i=0;i<3;i++)ids[i]=remap.get(ids[i])??ids[i]
  }
}
