import * as T from 'three'
import {mulberry32} from '../../core/rng.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {point,profiles} from './surfaces.js'

export function shell(shape,lod){
  const {count,columns,rows}=profiles[shape],mesh=new T.BufferGeometry()
  const detail=[1,.72,.48,.29][lod]||1
  const nu=Math.max(6,Math.ceil(detail*columns))
  const nv=Math.max(4,Math.ceil(detail*rows))
  const vertices=count*(nu+1)*(nv+1)
  const positions=new T.Float32BufferAttribute(vertices*3,3)
  const texcoords=new T.Float32BufferAttribute(vertices*2,2)
  const parts=new T.Float32BufferAttribute(vertices,1)
  const Index=vertices>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  const index=new Index(6*count*nu*nv,1)
  const pos=positions.array,uv=texcoords.array,cells=parts.array,indices=index.array
  let n=0,cursor=0
  for(let i=0;i<count;i++){
    for(let j=0;j<=nv;j++)for(let k=0;k<=nu;k++,n++){
      const u=k/nu,v=j/nv,p=point(shape,u,v,i)
      pos[n*3]=p[0];pos[n*3+1]=p[1];pos[n*3+2]=p[2]
      uv[n*2]=u;uv[n*2+1]=v;cells[n]=i
      if(!j||!k)continue
      indices[cursor++]=n-1;indices[cursor++]=n-nu-2;indices[cursor++]=n
      indices[cursor++]=n;indices[cursor++]=n-nu-2;indices[cursor++]=n-nu-1
    }
  }
  mesh.setAttribute('position',positions)
  mesh.setAttribute('uv',texcoords)
  mesh.setAttribute('part',parts)
  mesh.setIndex(index)
  return mesh
}

// Edge pins and detached pieces share one instanced draw. Anchors are
// sampled once from the same analytic patch used by the shell.
export function anchors(r,{form,simple,attack,wrap}){
  const {count,closed}=profiles[form],density=Math.max(.15,r.density??1)
  const next=mulberry32(r.seed??r.id??1)
  const pins=Math.max(9,Math.floor((simple?34:88)*density*(.84+.32*next())))
  const fragments=attack?Math.floor((simple?46:149)*density*(r.spall??1)):0
  const n=pins+fragments,positions=new Float32Array(n*4)
  const fract=x=>x-Math.floor(x)
  for(let i=0;i<n;i++){
    const u=fract(next()*.24+i*.61803398875),v=fract(next()*.21+i*.754877666)
    const edge=i%4
    const a=point(form,i<pins&&!wrap&&edge===0?0:u,i<pins&&edge===1&&closed?1:v,i%count)
    const pos=4*i
    positions[pos]=a[0];positions[pos+1]=a[1];positions[pos+2]=a[2]
    positions[pos+3]=i<pins?-i-1:i+1
  }
  return instancedPlane({width:1,height:1,count:n,attributes:{anchor:[positions,4]}})
}

export function approach(simple){
  const count=simple?3:7
  const keys=Float32Array.from({length:count},(_,i)=>i)
  return instancedPlane({count,segX:simple?24:72,attributes:{instanceKey:[keys,1]}})
}

export function casing(){
  return instancedPlane({width:1,height:1,segX:44,segY:18,count:4,attributes:{layerIndex:[[0,1,2,3],1]}})
}
