import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {vertex,fragment} from './sparkShader.js'

// One quad and one ring of burst records for the whole encounter. Upload
// only new records. The GPU reconstructs position and tangents from time.
export function sparkStream(parent,limit=1536){
  const stride=20
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(limit*stride),stride)
  stream.setUsage(T.DynamicDrawUsage)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  for(const [i,name] of ['start','radiusA','radiusB','drift','pigment'].entries()){
    geo.setAttribute(name,new T.InterleavedBufferAttribute(stream,4,i*4))
  }
  geo.instanceCount=0
  const viewport=new T.Vector2(1,1),time={value:0}
  const material=fxMaterial({vertex,fragment,uniforms:{time,viewport:{value:viewport}},
    transparent:true,blending:T.AdditiveBlending,colorspace:false,depthWrite:false})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Ion spray and incandescent fragments'
  mesh.frustumCulled=mesh.visible=false
  mesh.onBeforeRender=renderer=>renderer.getDrawingBufferSize(viewport)
  mesh.renderOrder=19
  parent.add(mesh)
  let written=0,uploaded=0,end=-Infinity
  function add(center,at,a,life,b,turn,drift,release,color,width){
    const data=stream.array,i=(written++%limit)*stride
    center.toArray(data,i)
    data[i+3]=at
    a.toArray(data,i+4)
    data[i+7]=life
    b.toArray(data,i+8)
    data[i+11]=turn
    drift.toArray(data,i+12)
    data[i+15]=release
    color.toArray(data,i+16)
    data[i+19]=width
    end=Math.max(end,at+life)
  }
  function draw(clock){
    time.value=clock
    mesh.visible=clock<end
    if(!mesh.visible){
      geo.instanceCount=written=uploaded=0
      return
    }
    if(written===uploaded)return
    const first=uploaded%limit,changed=written-uploaded
    if(changed>=limit)stream.addUpdateRange(0,limit*stride)
    else{
      stream.addUpdateRange(first*stride,Math.min(limit-first,changed)*stride)
      if(first+changed>limit)stream.addUpdateRange(0,(first+changed-limit)*stride)
    }
    stream.needsUpdate=true
    uploaded=written
    geo.instanceCount=Math.min(limit,written)
  }
  return {add,draw}
}
