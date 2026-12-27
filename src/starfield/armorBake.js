// The shipyard batches consecutive triangle corners, then changes only the
// index to cull tiny parts. Match edges per part, never across moving joints.
function markEdges(p,n,ends,out){
  // At most one entry per corner, with spare capacity for linear probing.
  let capacity=8,start=0
  for(const end of ends){
    while(capacity<2*(end-start))capacity*=2
    start=end
  }
  const mask=capacity-1
  const lower=new Float64Array(capacity),upper=new Float64Array(capacity)
  const owners=new Uint32Array(capacity),corners=new Float64Array(3),hashes=new Int32Array(3)
  start=0
  for(const end of ends){
    for(let i=start;i<end;i+=3){
      for(let j=0;j<3;j++){
        const k=(i+j)*3
        // Quantised coordinates have 17 bits each over the fleet's +/-32 units.
        const x=Math.round(p[k]*2048),y=Math.round(p[k+1]*2048),z=Math.round(p[k+2]*2048)
        corners[j]=(x*131072+y)*131072+z
        hashes[j]=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)
      }
      for(let j=0;j<3;j++){
        const u=(j+1)%3,v=(j+2)%3
        const a=Math.min(corners[u],corners[v]),b=Math.max(corners[u],corners[v])
        if(a===b)continue
        const hash=hashes[u]+hashes[v]
        let slot=(hash^hash>>>16)&mask
        // Owners are 1-based. Entries from earlier components count as empty.
        while(owners[slot]>start&&(lower[slot]!==a||upper[slot]!==b))slot=(slot+1)&mask
        if(owners[slot]<=start){
          lower[slot]=a
          upper[slot]=b
          owners[slot]=i+j+1
        }else if(convex(p,n,i+j,owners[slot]-1)){
          enable(out,i+j)
          enable(out,owners[slot]-1)
        }
      }
    }
    start=end
  }
}

// Flat diagonals, inside creases and degenerate facets should never glint.
function convex(p,n,i,j){
  const a=i*3,b=j*3
  // Compare normals at the same end of the edge, never at the two
  // opposing corners. On a continuous curve those can be far apart.
  const u=a+(i%3===2?-6:3),v=b+(j%3===0?6:-3)
  const dot=n[u]*n[v]+n[u+1]*n[v+1]+n[u+2]*n[v+2]
  if(dot>.82||dot<-.97)return false
  return (p[b]-p[a])*n[u]+(p[b+1]-p[a+1])*n[u+1]+(p[b+2]-p[a+2])*n[u+2]<-.0001
}

// One barycentric component per edge, fixed at 1 for a hidden edge.
function enable(out,index){
  const lane=index%3,base=4*(index-lane)+lane
  out[base+4*((lane+1)%3)]=0
  out[base+4*((lane+2)%3)]=0
}

// Bake six orthographic visibility probes. The depth buffers exist only
// during construction. No runtime shadow map, second pass or texture fetch.
const side=96
function project(p,x,y,z,near,far){
  // Empty cells must stay finite for a face parallel to this probe.
  near.fill(side)
  far.fill(-1)
  for(let i=0;i<p.length;i+=9){
    const ax=p[i+x],ay=p[i+y],az=p[i+z]
    const bx=p[i+x+3],by=p[i+y+3],cx=p[i+x+6],cy=p[i+y+6]
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay
    const det=ux*vy-uy*vx
    if(Math.abs(det)<.01)continue
    const left=Math.ceil(Math.min(ax,bx,cx)),right=Math.max(ax,bx,cx)
    const bottom=Math.ceil(Math.min(ay,by,cy)),top=Math.max(ay,by,cy)
    const du=(p[i+z+3]-az)/det,dv=(p[i+z+6]-az)/det
    for(let row=bottom;row<=top;row++){
      const dy=row-ay
      for(let col=left;col<=right;col++){
        const dx=col-ax
        const u=dx*vy-dy*vx,v=dy*ux-dx*uy
        if(det>0?u<0||v<0||u+v>det:u>0||v>0||u+v<det)continue
        const cell=row*side+col,depth=az+u*du+v*dv
        if(depth<near[cell])near[cell]=depth
        if(depth>far[cell])far[cell]=depth
      }
    }
  }
}

function visibility(p,n,out){
  const near=new Float32Array(side*side),far=new Float32Array(side*side)
  const grid=new Float32Array(p.length)
  let extent=0
  for(let i=0;i<p.length;i++)extent=Math.max(extent,Math.abs(p[i]))
  const scale=(side-2)*.5/Math.max(.001,extent)
  for(let i=0;i<p.length;i++)grid[i]=p[i]*scale+(side-1)*.5
  for(let z=0;z<3;z++){
    const x=(z+1)%3,y=(z+2)%3
    project(grid,x,y,z,near,far)
    for(let i=0,j=3;i<grid.length;i+=3,j+=4){
      const facing=n[i+z]
      if(Math.abs(facing)<.04)continue
      const cell=Math.round(grid[i+x])+side*Math.round(grid[i+y])
      const delta=facing>0?far[cell]-grid[i+z]:grid[i+z]-near[cell]
      // Bias in the surface normal direction prevents grazing self-shadow.
      const blocked=Math.min(1,Math.max(0,(delta*Math.abs(facing)-.72)*.57))
      out[j]=Math.max(0,out[j]-Math.round(255*blocked*facing*facing))
    }
  }
}

export function bakeArmor({geometry,ends}){
  const {position,normal}=geometry.attributes
  const bytes=new Uint8Array(4*position.count).fill(255)
  markEdges(position.array,normal.array,ends,bytes)
  visibility(position.array,normal.array,bytes)
  return bytes
}
