import {t,label} from '../i18n/runtime.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {byId} from '../catalog/collection.js'
import {createBlockLayer,presetToCreativeDoc} from '../catalog/creativeConvert.js'
import {compositionShot} from '../engine/impactMotion.js'
import {instanceOfPart,partName} from './partLibrary.js'
import {presetParts} from './presetParts.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))

export function createCreativeInsertion({
  rawDoc,getState,getTime,getDuration,ensureSelection,select,onCommitDoc,onSeek,
  notify,render,isActive,libraryParts,target,collapse
}){
  function dropWindow(doc) {
    const dur = Math.max(0.1, doc?.duration || getDuration?.() || 4)
    const curNorm = clamp((getTime?.() || 0) / dur, 0, 0.98)
    if (target() === 'playhead') {
      return {at: [+curNorm.toFixed(3), +clamp(curNorm + 0.45, 0.08, 1).toFixed(3)], beatAnchor: null}
    }
    if (target() === 'impact') {
      const imp = clamp(compositionShot(doc).at,0,.98)
      const beat=doc.beats?.find(b=>Math.abs(b.at-imp)<.0001)
      return {at:[imp,Math.min(1,imp+.45)],beatAnchor:beat?.id??null}
    }
    return {at: [0, 1], beatAnchor: null}
  }

  function insertion(doc,fraction){
    if(!Number.isFinite(fraction))return dropWindow(doc)
    const start=clamp(fraction,0,.98)
    return {at:[+start.toFixed(4),+Math.min(start+.45,1).toFixed(4)],beatAnchor:null}
  }
  function dropLayer(payload,fraction,index,point){
    if(!isActive())return
    if(payload?.partId)return insertPart(payload.partId,fraction,index,point)
    if(payload?.blockId&&Object.hasOwn(BLOCK_BY_ID,payload.blockId))
      return addBlockToComposition(payload.blockId,fraction,index,point)
    if(byId.has(payload?.presetId))return addPresetLayerById(payload.presetId,fraction,index,point)
  }
  function place(next,layer,index,point){
    if(point){
      layer.transform??={rotation:[0,0,0],scale:1}
      layer.transform.position=[point[0],layer.transform.position?.[1]??0,point[2]]
    }
    next.layers.splice(Number.isInteger(index)?clamp(index,0,next.layers.length):next.layers.length,0,layer)
    select(layer.as)
    if(innerWidth<850)collapse()
  }
  async function insertPart(id,fraction,index,point){
    const part=libraryParts.lookup(id),doc=rawDoc()
    if(!part||!doc)return
    if(doc.layers.length>=64){notify?.(t('creative.layerLimit'));return}
    const next={...doc,layers:doc.layers.slice()},win=insertion(doc,fraction)
    const layer=instanceOfPart(part,next,win)
    place(next,layer,index,point)
    await onCommitDoc(next,doc)
    if(!doc.layers.length)onSeek(next.duration*(win.at[0]+.36*(win.at[1]-win.at[0])))
    notify?.(t('creative.addedPart',{part:partName(part)}))
  }
  async function addBlockToComposition(blockId,fraction,index,point) {
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    if (doc.layers.length >= 64) { notify?.(t('creative.layerLimit')); return }
    const before = doc
    const next = {...doc,layers:doc.layers.slice()}
    const used = new Set(next.layers.map(l => l.as))
    const win = insertion(next,fraction)
    const sel = ensureSelection(next)
    const basePos = sel?.transform?.position ?? [0, 0, 0]
    const layer = createBlockLayer(blockId, {
      usedNames: used,
      at: win.at,
      beatAnchor: win.beatAnchor,
      palette: next.palette,
      duration: next.duration ?? 4,
      seed: ((next.seed ?? 1001) + next.layers.length * 137) >>> 0
    })
    layer.transform.position[0]=basePos[0]
    layer.transform.position[2]=basePos[2]
    place(next,layer,index,point)
    await onCommitDoc?.(next, before)
    if(!before.layers.length)onSeek?.(next.duration*(win.at[0]+.36*(win.at[1]-win.at[0])))
    render()
    notify?.(t('creative.addedBlock',{block:label('creativeBlocks',BLOCK_BY_ID[blockId]?.name)||blockId}))
  }

  async function addPresetLayerById(presetId,fraction,index,point) {
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    const rec = byId.get(Number(presetId))
    if (!rec) { notify?.(t('creative.noPreset',{id:presetId})); return }
    if(doc.layers.length>=64){notify?.(t('creative.layerLimit'));return}
    const before = doc
    const next = {...doc,layers:doc.layers.slice()}
    const win = insertion(next,fraction)
    const data:ReturnType<typeof presetToCreativeDoc> & {cameraTrack?:unknown}=presetToCreativeDoc(rec.id)
    if(!next.layers.length&&!next.beats?.length&&target()==='full'&&!Number.isFinite(fraction)){
      if(next.name==='Untitled')next.name=data.name
      next.beats=data.beats
      next.palette=data.palette
      if(!next.cameraTrack&&data.cameraTrack)next.cameraTrack=data.cameraTrack
    }
    if(data.layers.length+next.layers.length>64){notify?.(t('creative.needTracks'));return}
    const parts=await presetParts(data.layers,getState(),next.layers)
    if(doc!==rawDoc()||!isActive())return
    for(const [i,layer] of parts.entries()){
      layer.at=[...win.at]
      if(win.beatAnchor)layer.beatAnchor=win.beatAnchor
      place(next,layer,Number.isInteger(index)?index+i:undefined,point)
    }
    select(parts[0].as)
    await onCommitDoc?.(next, before)
    if(!before.layers.length)onSeek?.(next.duration*(win.at[0]+.4*(win.at[1]-win.at[0])))
    render()
    notify?.(rec.short+' · '+t('history.tracks',{count:parts.length},parts.length))
  }

  return {dropWindow,dropLayer,addBlockToComposition,addPresetLayerById,insertPart}
}
