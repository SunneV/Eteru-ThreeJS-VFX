// Composition runtime for legacy renderers, creative layers and nested effects.
import * as T from 'three'
import {disposeTree} from './dispose.js'
import {resolveRolePalette} from './creativeColor.js'
import {sampleMotionCurve} from './creativeMotion.js'
import {singleInstance} from './singleInstance.js'
import {compositionLayers} from './compositionLayers.js'
import {layerPlayback} from './layerPlayback.js'

export {buildLegacyConfig} from './singleInstance.js'
export {buildCompWarp} from './layerPlayback.js'

const compositionFactory:import('./capabilities.js').VariantFactory<typeof createComposition>=createComposition
export {compositionFactory as createComposition}
function createComposition(doc,opts={}){
  const leaf=singleInstance(doc,opts)
  if(leaf)return leaf
  const layers=compositionLayers(doc,opts,createComposition)
  const {group,entries,events,anchors,duration,repeat}=layers
  let playback=layerPlayback(doc,opts,layers)
  playback.update(0)

  const lightPosition=new T.Vector3()
  function getLights(){
    const lights=[]
    for(const e of entries){
      if(e.muted||!e.active)continue
      for(const c of e.clones){
        if(!c.node.visible||!c.child.getLights)continue
        for(const l of c.child.getLights()??[]){
          if(l.position)lightPosition.fromArray(l.position)
          else lightPosition.set(0,0,0)
          const position=lightPosition.multiply(c.node.scale).applyQuaternion(c.node.quaternion).add(c.node.position).toArray()
          lights.push({...l,position,intensity:(l.intensity??4)*c.alpha})
        }
      }
    }
    return lights
  }
  function detail(method,value){
    if(!playback)return false
    let changed=false
    for(const e of entries)for(const c of e.clones){
      const previous=c.child.lod
      const nested=c.child[method](value)
      if(!nested&&previous===c.child.lod)continue
      changed=true
      c.envBinder?.refresh(e.palette)
      c.curve?.refresh()
    }
    return changed
  }
  return {
    group,
    duration,
    repeat,
    events,
    anchors,
    get layers(){return entries.map(e=>({as:e.as,kind:e.kind,at:e.at,u:e.u,active:e.active,muted:e.muted,solo:e.solo,colorRole:e.colorRole,palette:e.palette,position:e.livePos,basePosition:e.basePos,rotation:e.liveRot}))},
    previewLayers:(layers,draft?)=>playback?.previewLayers(layers,draft)??false,
    getLayerStates({motionCurves=true}={}){
      return entries.map(e=>({
        as:e.as,
        index:e.index,
        kind:e.kind,
        at:e.at,
        u:e.u,
        active:e.active,
        muted:e.muted,
        solo:e.solo,
        colorRole:e.colorRole,
        palette:e.palette,
        basePosition:e.basePos.slice(),
        anchorOffset:e.anchorOffset?.slice()??[0,0,0],
        livePosition:e.livePos.slice(),
        baseRotation:e.baseRot.slice(),
        liveRotation:e.liveRot.slice(),
        baseScale:e.baseScl.slice(),
        clonePositions:e.clones.map(c=>[c.node.position.x,c.node.position.y,c.node.position.z]),
        motionCurve:motionCurves?sampleMotionCurve(e.motion,e.basePos,e.baseRot,28,10):undefined
      }))
    },
    getLights,
    getPostFx:():import('./frameTypes.js').FilmFrame=>playback?.getPostFx()??{whiteout:0,bloomSpike:0,exposureBoost:1,impactInk:0,fadeBlack:0,rush:0,impact:0},
    recolorLive(directorSpec){
      for(const e of entries){
        if(e.rawRole==='locked')continue
        e.palette=resolveRolePalette(directorSpec,e.rawRole,e.palette,e.kind,e.as)
        for(const c of e.clones)c.envBinder?.setPalette(e.palette)
      }
    },
    update:(time:number,wind?:number[],extra?:object)=>playback?.update(time,wind,extra),
    setLOD:n=>detail('setLOD',n),
    setDistance:d=>detail('setDistance',d),
    setTransform:(scale=1,height=0)=>{if(playback){group.scale.setScalar(scale);group.position.y=height}},
    dispose(){
      if(!playback)return
      playback=null
      for(const e of entries)for(const c of e.clones){
        c.envBinder?.dispose()
        c.curve?.dispose()
        c.child.dispose()
      }
      disposeTree(group)
      group.clear()
      entries.length=0
    }
  }
}
