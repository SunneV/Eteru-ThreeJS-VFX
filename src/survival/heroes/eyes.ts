import * as T from 'three'
import {headRadius} from '../../actors/dummyFace.js'

// Keep the rim and the luminous lid on concentric spheres. Scaling the
// eye mesh would also flatten the angle and bury its ends under the face.
function eyelid(mesh,side,rim,friendly){
  const r=headRadius+(rim?.003:.006)
  const geometry=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(19*6),3)
  const index=[],samples=[]
  for(let i=0;i<=18;i++){
    const u=i/9-1
    const a=.391*side+u*(rim?.284:.249)
    samples.push({x:Math.sin(a),z:Math.cos(a),
      rest:-.018+(friendly?.009-.029*u*u:.02*u*side),
      glare:-.035+.044*u*side+.008*u*u,
      taper:(1-u*u)**.64})
    const k=i*2
    if(i)index.push(k-2,k,k+1,k-2,k+1,k-1)
  }
  geometry.setAttribute('position',position.setUsage(T.DynamicDrawUsage))
  geometry.setIndex(index)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(),r)
  mesh.geometry.dispose()
  mesh.geometry=geometry
  const rest=friendly?.017:.024
  function update(narrow,blink){
    const half=(T.MathUtils.lerp(rest,.009,narrow)+(rim?.007:0))*(1-.88*blink)
    let k=0
    for(const s of samples){
      const center=T.MathUtils.lerp(s.rest,s.glare,narrow)
      for(let j=-1;j<=1;j+=2){
        const y=center+j*half*s.taper
        const row=Math.sqrt(r*r-y*y)
        position.setXYZ(k++,row*s.x,y,row*s.z)
      }
    }
    position.needsUpdate=true
    geometry.computeVertexNormals()
  }
  return update
}

export function fitEyes({head,id}){
  const friendly=['mage','ranger','weaver','binder','beekeeper'].includes(id)
  const lids=[]
  for(const name of ['L','R']){
    for(const surface of ['rim','glow']){
      const mesh=head.getObjectByName('eye_'+name+'_'+surface)
      lids.push(eyelid(mesh,name==='L'?1:-1,surface==='rim',friendly))
    }
  }
  let lastNarrow,lastBlink
  function pose(narrow,blink){
    if(narrow===lastNarrow&&blink===lastBlink)return
    for(const update of lids)update(narrow,blink)
    lastNarrow=narrow
    lastBlink=blink
  }
  pose(0,0)
  return (elapsed,entry)=>{
    const blink=entry?entry.blink:1-T.MathUtils.smoothstep(Math.abs(elapsed%4.77-3.15),.005,.074)
    pose(entry?.narrow??0,blink??0)
  }
}
