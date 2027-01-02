import * as T from 'three'
import {slug} from './slug.js'

// A part owns whole draw objects. Numbered repetitions and objects sharing
// a material stay together so changing their opacity cannot affect siblings.
export function renderParts(group){
  const buckets=new Map(),materials=new Map()
  group.traverse(o=>{
    if(!o.geometry||!o.material)return
    const name=slug((o.userData.renderPart||o.name||o.material.name||o.type).split(/\s+[·•/]\s+/).at(-1))
      .replace(/-\d+$/,'').slice(0,40)||'surface'
    const mats=[].concat(o.material)
    let key=mats.map(m=>materials.get(m)).find(Boolean)??name
    // A multi-material draw can bridge parts that initially appeared separate.
    // Merge those parts before exposing independent controls to the editor.
    if(mats.length>1){
      for(const mat of mats){
        const owner=materials.get(mat)
        if(!owner||owner===key)continue
        const moved=buckets.get(owner)
        for(const node of moved){
          buckets.get(key).push(node)
          for(const shared of [].concat(node.material))materials.set(shared,key)
        }
        buckets.delete(owner)
      }
    }
    if(!buckets.has(key)&&buckets.size>=(buckets.has('details')?12:11))key='details'
    for(const m of mats)materials.set(m,key)
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push(o)
  })
  // Unnamed meshes are common in legacy effects. Keep distinct draws
  // addressable even when their materials have no artist-facing label.
  if(buckets.size===1){
    const [[name,objects]]=buckets
    if(objects.some(o=>Array.isArray(o.material)))return buckets
    const groups=new Map()
    for(const o of objects){
      if(!groups.has(o.material))groups.set(o.material,[])
      groups.get(o.material).push(o)
    }
    if(groups.size>1&&groups.size<=12){
      buckets.clear()
      let i=0
      for(const rows of groups.values())buckets.set(name+'-'+(++i),rows)
    }
  }
  return buckets
}

// One simulation for parts that still have the same local clock. The draw
// proxies retain the original GPU buffers, uniforms and render callbacks.
export function partPool(){
  const sources=new Map()
  return function part(layer,recipe,build){
    const key=JSON.stringify([layer.group,recipe,layer.at,layer.speed,layer.array,layer.motion?layer.as:null])
    let src=sources.get(key)
    if(!src||src.taken.has(layer.part.key)){
      const fx=build()
      src={fx,taken:new Set(),refs:0,version:0,t:-1,parts:renderParts(fx.group)}
      sources.set(key,src)
    }
    src.taken.add(layer.part.key)
    src.refs++
    const {fx}=src,group=new T.Group()
    let objects=[],version=-1,currentLod,disposed=false
    function detach(){
      for(const [,proxy] of objects)if(proxy.isInstancedMesh)proxy.dispose()
      group.clear()
      objects.length=0
    }
    function attach(){
      detach()
      const excluded=layer.part.rest?new Set(layer.part.keys):null
      for(const [name,nodes] of src.parts){
        if(name!==layer.part.key&&(!excluded||excluded.has(name)))continue
        for(const node of nodes){
          const proxy=node.clone(false)
          proxy.matrixAutoUpdate=false
          proxy.onBeforeRender=node.onBeforeRender
          proxy.onAfterRender=node.onAfterRender
          if(node.isInstancedMesh){
            proxy.instanceMatrix=node.instanceMatrix
            proxy.instanceColor=node.instanceColor
          }
          group.add(proxy)
          objects.push([node,proxy])
        }
      }
      version=src.version
      currentLod=fx.lod
    }
    attach()
    function update(t,wind,extra){
      if(disposed)return
      if(version!==src.version)attach()
      if(src.t!==t||src.wind!==wind||src.extra!==extra){
        fx.update(t,wind,extra)
        fx.group.updateMatrixWorld(true)
        src.t=t;src.wind=wind;src.extra=extra
      }
      for(const [node,proxy] of objects){
        proxy.matrix.copy(node.matrixWorld)
        proxy.matrixWorldNeedsUpdate=true
        proxy.visible=true
        for(let p=node;p;p=p.parent)if(!p.visible){proxy.visible=false;break}
        if(node.isInstancedMesh)proxy.count=node.count
        if(node.morphTargetInfluences)proxy.morphTargetInfluences=node.morphTargetInfluences
      }
    }
    function detail(fn,value){
      if(disposed)return
      const lod=fx.lod
      fx[fn](value)
      if(lod!==fx.lod){
        src.version++
        src.t=-1
        src.parts=renderParts(fx.group)
      }
      if(version!==src.version)attach()
    }
    return {
      group,update,duration:fx.duration,repeat:fx.repeat,anchors:fx.anchors,
      get lod(){return currentLod},
      events:layer.part.rest?fx.events:[],
      setLOD:n=>detail('setLOD',n),setDistance:d=>detail('setDistance',d),
      dispose(){
        if(disposed)return
        disposed=true
        detach()
        if(!--src.refs){
          if(sources.get(key)===src)sources.delete(key)
          src.parts.clear()
          src.wind=src.extra=null
          fx.dispose()
        }
      }
    }
  }
}
