import {markFlares} from './strips/flares.js'
import {flightReader} from './flight/reuse.js'
import {sculptFade} from './sculpt.js'
import {portalSource} from './portals/index.js'
import {duelVolume} from './duel/index.js'
import {volumeSource} from './gpu/volume/index.js'
import {lightMode,sampleInterior,streakAxes} from './gpu/light.js'
import {AdditiveBlending} from 'three'
import {vertexReader} from './gpu/reader.js'
import {quadGrid,quadPackets} from './gpu/quads.js'
import {luminousGrid,stripLayout,stripGrid} from './strips/grid.js'
import {primitiveSize} from './primitives.js'
import {cpuReader} from './vertices.js'

function instances(object,g){
  if(object.isInstancedMesh)return object.instanceMatrix.count
  if(!g.isInstancedBufferGeometry)return 1
  const attr=Object.values<import('../../../../core/renderNode.js').RenderAttribute>(g.attributes).find(a=>a.isInstancedBufferAttribute)
  return attr?attr.count*attr.meshPerAttribute:g.instanceCount
}

function layer(object,material,group?){
  const src=object.geometry,instancesInDraw=instances(object,src)
  const actor=!group?duelVolume(object,material,instancesInDraw)??portalSource(object,material,instancesInDraw):null
  if(actor){
    const row={object,material,geometry:src,name:String(object.name||material.name||object.type),
      count:1,packets:1,shader:true,volume:actor,additive:!!('additive' in actor&&actor.additive),solid:false,
      weight:new Float64Array(1),radius:new Float64Array(1)}
    actor.select(row,0)
    return row
  }
  const packed=material.isShaderMaterial&&object.isMesh&&!group&&instancesInDraw===1?quadPackets(src,material):0
  // A non-indexed facet shader can hide entire triangles at different
  // moments. Keep identity per face instead of reducing one arbitrary pose.
  const facets=!group&&!src.index&&material.isShaderMaterial&&src.attributes.bary&&
    instancesInDraw===1&&src.attributes.position.count%3===0?src.attributes.position.count/3:0
  const packets=packed||facets||1,requested=instancesInDraw*packets
  if(!Number.isSafeInteger(requested)||requested<=0)return null
  const shader=!!material.isShaderMaterial
  const volume=shader&&!packed&&!facets&&!group&&object.isMesh?volumeSource(object,material,requested):null
  const count=volume?.instances??requested
  const quad=!!packed||shader&&(!volume||volume.spark)&&object.isMesh&&src.attributes.position.count===4&&src.index?.count===6
  const strips=shader&&!volume&&object.isMesh&&material.transparent&&!quad&&!group&&
    !/\bgl_VertexID\b/.test(material.vertexShader)?stripLayout(src)??(material.blending===AdditiveBlending?luminousGrid(src,material):null):null
  const geometry=volume?.geometry??(quad?quadGrid(src,count===1?32:2,packets):strips?stripGrid(src,strips):src)
  if(strips)markFlares(strips,geometry,material)
  const mode=quad&&!packed?lightMode(material,src,count):''
  if(mode==='max')sampleInterior(geometry)
  const streak=mode==='streak'?streakAxes(geometry):null
  const n=geometry.attributes.position.count/packets
  const dynamic=!src.drawRange.count
  const start=Math.max(group?.start??0,dynamic?0:src.drawRange.start)
  const end=Math.min(group?group.start+group.count:Infinity,dynamic?Infinity:src.drawRange.start+src.drawRange.count,
    src.index?.count??src.attributes.position.count)
  if(!n||end<=start)return null
  const indices=geometry!==src?geometry.index.array:src.index?src.index.array.subarray(start,end):
    Uint32Array.from({length:end-start},(_,i)=>start+i)
  const fade=sculptFade(material)
  const name=String(object.name||object.parent?.name||material.name||object.type)
  const primitives=primitiveSize(object,indices)
  if(!primitives&&!object.isMesh)return null
  return {object,material,shader,geometry,n,name,count,indices,quad,primitives,volume,mode,streak,strips,packets,facets,
    additive:!!mode||material.blending===AdditiveBlending,solid:!!fade||!material.transparent,fade,
    weight:new Float64Array(count),radius:new Float64Array(count)}
}

export function sources(roots,{renderer,camera}:{renderer?:import('three').WebGLRenderer,camera?:import('three').Camera}={}){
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
  const shaders=all.filter(a=>a.shader&&!a.volume?.read),cpu=all.filter(a=>!a.shader)
  const gpu=shaders.length?flightReader(renderer,camera,shaders,vertexReader):null
  const software=cpuReader(cpu)
  function read(){
    for(const root of roots)root.updateWorldMatrix(true,true)
    for(const a of all){
      let visible=a.material.visible&&a.object.geometry.drawRange.count>0
      for(let p=a.object;p&&visible;p=p.parent)visible=p.visible
      a.visible=visible
      const {object,geometry}=a
      a.active=visible?Math.min(a.count,object.isInstancedMesh?object.count:object.geometry.instanceCount??1)*a.packets:0
      if(a.quad&&geometry.isInstancedBufferGeometry)geometry.instanceCount=a.active
    }
    const shaded=gpu?.read(),standard=software()
    for(const a of all){
      if(a.volume?.read){
        if(a.active)a.volume.read()
        continue
      }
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
