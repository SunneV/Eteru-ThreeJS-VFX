import {AdditiveBlending} from 'three'
import {vertexReader} from './gpu/reader.js'
import {quadGrid,ribbonGrid} from './gpu/quads.js'
import {primitiveSize} from './primitives.js'
import {cpuReader} from './vertices.js'

function instances(object,g){
  if(object.isInstancedMesh)return object.instanceMatrix.count
  if(!g.isInstancedBufferGeometry)return 1
  const attr=Object.values(g.attributes).find(a=>a.isInstancedBufferAttribute)
  return attr?attr.count*attr.meshPerAttribute:g.instanceCount
}

function layer(object,material,group){
  const src=object.geometry,count=instances(object,src)
  if(!Number.isSafeInteger(count)||count<=0)return null
  const shader=!!material.isShaderMaterial
  const quad=shader&&object.isMesh&&src.attributes.position.count===4&&src.index?.count===6
  const geometry=quad?quadGrid(src,count===1?32:2):shader&&!group?ribbonGrid(src):src
  const n=geometry.attributes.position.count
  const dynamic=!src.drawRange.count
  const start=Math.max(group?.start??0,dynamic?0:src.drawRange.start)
  const end=Math.min(group?group.start+group.count:Infinity,dynamic?Infinity:src.drawRange.start+src.drawRange.count,
    src.index?.count??src.attributes.position.count)
  if(!n||end<=start)return null
  const indices=geometry!==src?geometry.index.array:src.index?src.index.array.subarray(start,end):
    Uint32Array.from({length:end-start},(_,i)=>start+i)
  const name=String(object.name||object.parent?.name||material.name||object.type)
  const primitives=primitiveSize(object,indices)
  if(!primitives&&!object.isMesh)return null
  return {object,material,shader,geometry,n,name,count,indices,quad,primitives,
    additive:material.blending===AdditiveBlending,solid:!material.transparent,
    weight:new Float64Array(count),radius:new Float64Array(count)}
}

export function sources(roots,{renderer,camera}={}){
  const items=[],seen=new Set()
  for(const root of roots)root.traverse(object=>{
    if(seen.has(object)||!object.geometry?.attributes.position||!object.material)return
    seen.add(object)
    if(Array.isArray(object.material)){
      for(const group of object.geometry.groups){
        const m=object.material[group.materialIndex]
        if(m)items.push(layer(object,m,group))
      }
    }else items.push(layer(object,object.material))
  })
  const all=items.filter(Boolean)
  const shaders=all.filter(a=>a.shader),cpu=all.filter(a=>!a.shader)
  const gpu=shaders.length?vertexReader(renderer,camera,shaders):null
  const software=cpuReader(cpu)
  function read(){
    for(const root of roots)root.updateWorldMatrix(true,true)
    for(const a of all){
      let visible=a.material.visible&&a.object.geometry.drawRange.count>0
      for(let p=a.object;p&&visible;p=p.parent)visible=p.visible
      a.visible=visible
      const {object,geometry}=a
      a.active=visible?Math.min(a.count,object.isInstancedMesh?object.count:object.geometry.instanceCount??1):0
      if(a.quad&&geometry.isInstancedBufferGeometry)geometry.instanceCount=a.active
    }
    const shaded=gpu?.read(),standard=software()
    for(const a of all){
      const data=a.shader?shaded:standard
      a.world=data.world
      a.colors=data.colors
    }
    return all
  }
  return {items:all,read,dispose(){
    gpu?.dispose()
    for(const a of all)if(a.geometry!==a.object.geometry){
      const attrs=a.geometry.attributes
      for(const key in attrs)if(attrs[key]===a.object.geometry.attributes[key])a.geometry.deleteAttribute(key)
      a.geometry.dispose()
    }
  }}
}
