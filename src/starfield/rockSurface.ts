import * as T from 'three'
import {baseStone,cutDistance} from './rockSdf.js'

// Surface nets place one vertex in each cell crossed by the boundary.
// The low three bits of each edge mask are the outgoing X/Y/Z edges.
// They own the quad between this cell and three already visited cells.
const edges=[0,1, 0,2, 0,4, 2,3, 4,5, 6,7, 1,3, 4,6, 5,7, 1,5, 2,6, 3,7]
const masks=new Uint16Array(256)
for(let i=1;i<255;i++){
  for(let j=0;j<12;j++){
    if(((i>>edges[j*2])^(i>>edges[j*2+1]))&1)masks[i]|=1<<j
  }
}

// A one-cell border keeps all six faces of the lattice outside the solid.
function samples(rock,n){
  const step=2/n,s=n+3,field=new Float32Array(s**3)
  const axis=Float64Array.from({length:s},(_,i)=>(i-1-n/2)*step)
  const inner=(.64-2*step)**2,outer=(1+1.74*step)**2
  let i=0
  for(const z of axis)for(const y of axis)for(const x of axis){
    const r2=x*x+y*y+z*z
    // A clamped distance away from the boundary cannot affect an edge
    // crossing. Avoid evaluating the rocky relief deep inside the core.
    field[i++]=r2>outer?2*step:r2<inner?-2*step:baseStone(rock,x,y,z)
  }
  return {field,axis,step,s,version:0}
}

// Removing a capsule is a CSG maximum. No cells beyond the support of
// the new cut (plus an interpolation halo) need their samples updated.
function carve(cache,cut){
  const {s,field,axis,step}=cache,margin=cut.r+2*step
  const low=(a,b)=>Math.max(0,Math.floor((Math.min(a,b)-margin-axis[0])/step))
  const high=(a,b)=>Math.min(s-1,Math.ceil((Math.max(a,b)+margin-axis[0])/step))
  const x0=low(cut.ax,cut.bx),y0=low(cut.ay,cut.by),z0=low(cut.az,cut.bz)
  const x1=high(cut.ax,cut.bx),y1=high(cut.ay,cut.by),z1=high(cut.az,cut.bz)
  for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
    let i=(z*s+y)*s+x0
    for(let x=x0;x<=x1;x++,i++){
      field[i]=Math.max(field[i],-cutDistance(cut,axis[x],axis[y],axis[z]))
    }
  }
}

function thermal(rock,x,y,z,out,i){
  let nearest,dist=Infinity
  for(const cut of rock.cuts){
    const d=cutDistance(cut,x,y,z)
    if(d<dist){dist=d;nearest=cut}
  }
  out[i]=Math.min(2,dist/nearest.r)
  out[i+1]=dist<nearest.r?-baseStone(rock,x,y,z)/nearest.r:0
  out[i+2]=nearest.time
  out[i+3]=0
  return dist
}

// One scratch grid serves every body of this resolution. Only the
// compact vertex/index ranges survive in a finished GPU mesh.
function extractor(s){
  const cells=s**3,corner=[0,1,s,s+1,s*s,s*s+1,s*s+s,s*s+s+1]
  const stride=[1,s,s*s,1,s]
  const ids=new Uint16Array(cells),positions=new Float32Array(cells*3)
  const normals=new Float32Array(cells*3),scorch=new Float32Array(cells*4)
  const triangles=new Uint16Array(cells*18)
  function alignment(i,j){
    i*=3;j*=3
    return normals[i]*normals[j]+normals[i+1]*normals[j+1]+normals[i+2]*normals[j+2]
  }
  return function extract(rock,{field,axis,step}){
    let vertices=0,tail=0
    for(let z=0;z<s-1;z++)for(let y=0;y<s-1;y++)for(let x=0;x<s-1;x++){
      const i=(z*s+y)*s+x
      const a=field[i],b=field[i+1],c=field[i+s],d=field[i+s+1]
      const e=field[i+s*s],f=field[i+s*s+1],g=field[i+s*s+s],h=field[i+s*s+s+1]
      const signs=+(a<0)|(+(b<0)<<1)|(+(c<0)<<2)|(+(d<0)<<3)|(+(e<0)<<4)|(+(f<0)<<5)|(+(g<0)<<6)|(+(h<0)<<7)
      const mask=masks[signs]
      if(!mask)continue
      let tx=0,ty=0,tz=0,count=0
      for(let bits=mask;bits;bits&=bits-1){
        const edge=31-Math.clz32(bits&-bits)
        const p=edges[edge*2],q=edges[edge*2+1],dir=q-p
        const u=field[i+corner[p]],v=field[i+corner[q]],t=u/(u-v)
        tx+=dir===1?t:p&1
        ty+=dir===2?t:(p>>1)&1
        tz+=dir===4?t:(p>>2)&1
        count++
      }
      const at=vertices*3
      const vx=positions[at]=axis[x]+step*tx/count
      const vy=positions[at+1]=axis[y]+step*ty/count
      const vz=positions[at+2]=axis[z]+step*tz/count
      // The trilinear gradient at the cell centre also points into a bore.
      const nx=b+d+f+h-a-c-e-g,ny=c+d+g+h-a-b-e-f,nz=e+f+g+h-a-b-c-d
      const scale=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
      normals[at]=nx*scale
      normals[at+1]=ny*scale
      normals[at+2]=nz*scale
      // Averaging crossings on the concave side of a tunnel puts the
      // vertex inside the empty volume. Reproject along the SDF gradient
      // to preserve its radius, limiting travel at intersecting cuts.
      const gap=thermal(rock,vx,vy,vz,scorch,vertices*4)
      if(gap<0){
        const shift=Math.max(gap,-.42*step)
        positions[at]+=shift*normals[at]
        positions[at+1]+=shift*normals[at+1]
        positions[at+2]+=shift*normals[at+2]
      }
      ids[i]=vertices
      for(let j=0;j<3;j++){
        if(!(mask&(1<<j)))continue
        const u=stride[j+1],v=stride[j+2]
        const side=ids[i-(a<0?u:v)],opposite=ids[i-u-v],other=ids[i-(a<0?v:u)]
        // Prefer the diagonal that follows a wall, not one that bridges
        // the lumen of a narrow, oblique bore in the coarse grid.
        const flip=alignment(vertices,opposite)<alignment(side,other)
        triangles[tail++]=vertices;triangles[tail++]=side;triangles[tail++]=flip?other:opposite
        triangles[tail++]=flip?side:vertices;triangles[tail++]=opposite;triangles[tail++]=other
      }
      vertices++
    }
    const mesh=new T.BufferGeometry()
    mesh.setAttribute('position',new T.BufferAttribute(positions.slice(0,vertices*3),3))
    mesh.setAttribute('normal',new T.BufferAttribute(normals.slice(0,vertices*3),3))
    mesh.setAttribute('scorch',new T.BufferAttribute(scorch.slice(0,vertices*4),4))
    mesh.setIndex(new T.BufferAttribute(triangles.slice(0,tail),1))
    return mesh
  }
}

export function rockSurface(){
  const kernels=new Map()
  return function rebuild(rock,cache,compact){
    const n=compact?18:26
    if(!cache.grid||cache.grid.version>rock.cuts.length)cache.grid=samples(rock,n)
    const grid=cache.grid
    if(grid.version===rock.cuts.length)return null
    while(grid.version<rock.cuts.length)carve(grid,rock.cuts[grid.version++])
    if(!kernels.has(grid.s))kernels.set(grid.s,extractor(grid.s))
    return kernels.get(grid.s)(rock,grid)
  }
}
