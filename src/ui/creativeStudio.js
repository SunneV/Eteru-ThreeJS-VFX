// VFX Studio Creative UI: floating 3D viewport toolbelt, block and preset library,
// and 4-tab direct-manipulation inspector (Layer & Array, Motion & Anim, Smart Color Director,
// Director & Beats). Clean UI layer boundaries with data-driven dispatch.
import {BLOCK_BY_ID, BLOCK_CATALOG} from '../blocks/catalog.js'
import {byId} from '../catalog/collection.js'
import {controlsOf} from '../core/registry.js'
import {
  CREATIVE_BLOCK_GROUPS,
  createBlockLayer,
  presetToCreativeDoc,
  unpackLayerToBlocks
} from '../catalog/creativeConvert.js'
import {
  COLOR_ROLES,
  CREATIVE_THEMES,
  extractDirectorFromPixels,
  generateColorVariations,
  normalizeColorDirector,
  resolveRolePalette,
  stageMoodDirector
} from '../core/creativeColor.js'
import {
  ARRAY_PATTERNS,
  EDGE_STYLES,
  EASE_NAMES,
  ENVELOPE_PRESETS,
  MOTION_MODES,
  translateTrajectory
} from '../core/creativeMotion.js'
import {slug} from '../core/slug.js'
import {icon} from './icons.js'
import {pathPanel} from './creativePath.js'
import {bindCreativeLayout,dockTools,resizeTools} from './creativeLayout.js'
import {bindLayerDrop} from './layerDrop.js'
import {blockPreview} from './blockPreview.js'
import {compositionShot} from '../engine/impactMotion.js'
import {presetList,savedList} from './studioLibrary.js'
import {projectNameDialog} from './myEffects.js'
import {projectHistory} from './projectHistory.js'
import {addMarker,addCue,editCue,editTiming,timingEditor} from './creativeCues.js'
import {duplicateTrack,mergeTracks,splitTrack} from '../core/creativeGroups.js'
import {presetParts} from './presetParts.js'
import {instanceOfPart,partLibrary} from './partLibrary.js'
import {cameraTools,framePanel,syncFrame} from './cameraEditor.js'
import {keyIndex,storeFrame} from '../core/cameraKeys.js'

const esc = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const rad2deg = r => Math.round(((Number(r) || 0) * 180) / Math.PI)
const deg2rad = d => +(((Number(d) || 0) * Math.PI) / 180).toFixed(4)
const TRACK_PALETTE = ['#f59e0b', '#38d9ff', '#a855f7', '#34d399', '#f43f5e', '#eab308', '#2dd4bf', '#fb923c']

const MOTION_PRESETS = {
  forward: {label: 'Forward Dash', spec: p => ({mode: 'linear', from: p, to: [p[0], p[1], p[2] + 4.2], orientToPath: true, ease: 'expoOut', spinDeg: 0})},
  highArc: {label: 'Ballistic Arc', spec: p => ({mode: 'arc', from: [p[0], Math.max(0.8, p[1]), p[2] - 1.5], to: [p[0], 0.25, p[2] + 3.0], arcHeight: 2.2, swerve: 0, orientToPath: true, ease: 'cubicIn'})},
  swerveCut: {label: 'Curved Slash', spec: p => ({mode: 'arc', from: [p[0] - 1.4, Math.max(1.0, p[1]), p[2] - 1.2], to: [p[0] + 1.2, Math.max(0.8, p[1]), p[2] + 2.6], arcHeight: 0.4, swerve: 1.8, orientToPath: true, ease: 'expoOut'})},
  skyfall: {label: 'Skyfall Meteor', spec: p => ({mode: 'linear', from: [p[0] - 1.8, 5.6, p[2] - 1.8], to: [p[0], 0.05, p[2]], orientToPath: true, ease: 'cubicIn', spinDeg: 540})},
  rising: {label: 'Rising Pillar', spec: p => ({mode: 'linear', from: [p[0], 0.02, p[2]], to: [p[0], 3.4, p[2]], orientToPath: false, ease: 'cubicOut', spinDeg: 360})},
  spiralIn: {label: 'Inward Spiral', spec: p => ({mode: 'orbit', to: p, radiusStart: 2.8, radiusEnd: 0.15, turns: 2.25, arcHeight: 0.9, orientToPath: true, ease: 'cubicIn'})}
}

export function createCreativeStudio({
  projects,openProject,prepareDocument,
  stageEl,
  getStage,
  getDoc,
  getState,
  getTime,
  pauseCamera,previewCamera,
  getDuration,
  gizmos,
  onCommitDoc,
  onPreviewDoc,
  onLiveRecolor,
  onSelectLayer,
  onDragging,
  onSeek,
  notify
} = {}) {
  let active = false
  let cameraMode=false
  let tool='orbit',guides=false,orbitTimer
  const selectedTracks=new Set()
  let selectedLayer = null
  let activeTab = 'layer' // 'layer' | 'motion' | 'color' | 'director'
  let shelfOpen = true
  let shelfMode = 'presets'
  let partSource=null
  const libraryParts=partLibrary(getState)
  const historyView=projectHistory({projects,openProject,prepareDocument,getState,notify})
  let layout,sample
  let shelfCategory = 'all'
  let shelfSearch = ''
  let dropTarget = 'full' // 'full' | 'playhead' | 'impact'
  let inspectorCollapsed = false
  let compareSnapshot = null
  let sliderTransactionDoc = null

  const root = typeof document !== 'undefined' ? document.createElement('div') : null
  const imageInput = typeof document !== 'undefined' ? document.createElement('input') : null

  if (root && stageEl) {
    root.id = 'creativeStudioUI'
    root.className = 'crRoot'
    root.hidden = true
    root.innerHTML = `
      <div id="creativeToolbelt" class="paper crToolbelt" role="toolbar" aria-label="Creative 3D Tools"></div>
      <div class="crPaneArea">
        <section id="creativeShelf" class="paper crShelf" aria-label="Effect library"></section>
        <aside id="creativeInspector" class="paper crInspector" aria-label="Creative Layer & Color Inspector"></aside>
      </div>
    `
    stageEl.appendChild(root)

    imageInput.type = 'file'
    imageInput.accept = 'image/*'
    imageInput.hidden = true
    root.appendChild(imageInput)
    layout=bindCreativeLayout(root)
    sample=blockPreview(root.querySelector('#creativeShelf'),()=>rawDoc()?.palette,libraryParts.lookup)
    bindLayerDrop(root,stageEl.querySelector('#view'),getStage,dropLayer)

    root.addEventListener('click', handleClick)
    root.addEventListener('input', handleInput)
    root.addEventListener('change', handleChange)
    root.addEventListener('keydown',e=>{
      if(e.target.matches('[data-precise],[data-path-axis],input[data-cr-field]:not([type=range]):not([type=color])')){
        if(e.key==='Escape'){e.stopPropagation();e.target.value=e.target.defaultValue;e.target.blur()}
        if(e.key==='Enter'){e.preventDefault();e.target.blur()}
      }
    })
    root.addEventListener('pointerdown', e => {
      if(cameraMode&&e.target.closest('#creativeInspector input,#creativeInspector select')){
        pauseCamera?.()
        previewCamera?.()
      }
      if(e.target.matches('input[type="range"]'))onDragging?.(true)
      if (e.target.closest('[data-cr="abCompare"]')) startAbCompare()
    })
    for(const name of ['pointerup','pointercancel'])root.addEventListener(name,()=>{
      onDragging?.(false)
      stopAbCompare()
    })
    root.addEventListener('pointerleave', e => {
      if (compareSnapshot && e.target === root) stopAbCompare()
    })
    imageInput.addEventListener('change', handleImageUpload)
  }

  const find = sel => root?.querySelector(sel)
  const rawDoc = () => getDoc?.()?.raw

  function ensureSelection(doc = rawDoc()) {
    if (!doc?.layers?.length) {
      selectedLayer = null
      return null
    }
    if (!selectedLayer || !doc.layers.some(l => l.as === selectedLayer)) {
      selectedLayer = doc.layers[0].as
    }
    return doc.layers.find(l => l.as === selectedLayer) || doc.layers[0]
  }

  function startAbCompare() {
    const doc = rawDoc()
    if (!doc || compareSnapshot) return
    compareSnapshot = structuredClone(doc)
    const clean = structuredClone(doc)
    if (clean.colorDirector) clean.colorDirector.enabled = false
    onPreviewDoc?.(clean)
  }

  function stopAbCompare() {
    if (!compareSnapshot) return
    const restore = compareSnapshot
    compareSnapshot = null
    onLiveRecolor?.(restore.colorDirector)
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || typeof createImageBitmap === 'undefined') return
    try {
      const bmp = await createImageBitmap(file)
      const c = document.createElement('canvas')
      c.width = 96; c.height = 96
      const ctx = c.getContext('2d', {willReadFrequently: true})
      ctx.drawImage(bmp, 0, 0, 96, 96)
      const pixels = ctx.getImageData(0, 0, 96, 96).data
      const extracted = extractDirectorFromPixels(pixels, 96, 96)
      bmp.close?.()
      const doc = rawDoc()
      if (!doc) return
      const before = structuredClone(doc)
      const next = structuredClone(doc)
      next.colorDirector = {...extracted.director, enabled: true, theme: 'image-extract'}
      next.palette = extracted.palette
      await onCommitDoc?.(next, before)
      render()
      notify?.('Extracted 5-role OKLCH palette from reference image')
    } catch (err) {
      notify?.('Could not extract palette: ' + (err?.message || 'image error'))
    }
  }

  function dropWindow(doc) {
    const dur = Math.max(0.1, doc?.duration || getDuration?.() || 4)
    const curNorm = clamp((getTime?.() || 0) / dur, 0, 0.98)
    if (dropTarget === 'playhead') {
      return {at: [+curNorm.toFixed(3), +clamp(curNorm + 0.45, 0.08, 1).toFixed(3)], beatAnchor: null}
    }
    if (dropTarget === 'impact') {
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
    if(!active)return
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
    selectedTracks.clear()
    selectedLayer=layer.as
    if(innerWidth<850)shelfOpen=false
  }
  async function insertPart(id,fraction,index,point){
    const part=libraryParts.lookup(id),doc=rawDoc()
    if(!part||!doc)return
    if(doc.layers.length>=64){notify?.('Maximum 64 layers reached');return}
    const next=structuredClone(doc),win=insertion(next,fraction)
    const layer=instanceOfPart(part,next,win)
    place(next,layer,index,point)
    await onCommitDoc(next,doc)
    if(!doc.layers.length)onSeek(next.duration*(win.at[0]+.36*(win.at[1]-win.at[0])))
    notify?.('Added '+part.name)
  }
  async function addBlockToComposition(blockId,fraction,index,point) {
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    if (doc.layers.length >= 64) { notify?.('Maximum 64 layers reached'); return }
    const before = structuredClone(doc)
    const next = structuredClone(doc)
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
    notify?.(`Added block: ${BLOCK_BY_ID[blockId]?.name || blockId}`)
  }

  async function addPresetLayerById(presetId,fraction,index,point) {
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    const rec = byId.get(Number(presetId))
    if (!rec) { notify?.(`No preset #${presetId}`); return }
    if(doc.layers.length>=64){notify?.('Maximum 64 layers reached');return}
    const before = structuredClone(doc)
    const next = structuredClone(doc)
    const win = insertion(next,fraction)
    const data=presetToCreativeDoc(rec.id)
    if(!next.layers.length&&!next.beats?.length&&dropTarget==='full'&&!Number.isFinite(fraction)){
      if(next.name==='Untitled')next.name=data.name
      next.beats=data.beats
      next.palette=data.palette
      if(!next.cameraTrack&&data.cameraTrack)next.cameraTrack=data.cameraTrack
    }
    if(data.layers.length+next.layers.length>64){notify?.('This preset needs more free tracks');return}
    const parts=await presetParts(data.layers,getState(),next.layers)
    if(doc!==rawDoc()||!active)return
    for(const [i,layer] of parts.entries()){
      layer.at=[...win.at]
      if(win.beatAnchor)layer.beatAnchor=win.beatAnchor
      place(next,layer,Number.isInteger(index)?index+i:undefined,point)
    }
    selectedLayer=parts[0].as
    await onCommitDoc?.(next, before)
    if(!before.layers.length)onSeek?.(next.duration*(win.at[0]+.4*(win.at[1]-win.at[0])))
    render()
    notify?.(`${rec.short} · ${parts.length} tracks`)
  }

  const fraction=()=>clamp(getTime()/rawDoc().duration,0,1)
  function readFrame(){
    return getStage().cameraFrame(fraction())
  }
  function syncCamera(){
    if(!cameraMode||!active||!rawDoc()||sliderTransactionDoc)return
    syncFrame(root,readFrame(),compositionShot(rawDoc()),fraction(),rawDoc().duration)
  }
  function orbitChanged(){
    pauseCamera?.()
    clearTimeout(orbitTimer)
    const doc=rawDoc()
    orbitTimer=setTimeout(()=>{
      if(!active||!cameraMode||doc!==rawDoc()||getState().viewMode!=='cinema')return
      const cameraTrack=storeFrame(compositionShot(doc),fraction(),readFrame())
      onCommitDoc({...doc,cameraTrack},doc)
    },180)
  }
  function setToolMode(){
    getStage()?.cameraTool?.(cameraMode?tool:null,cameraMode?orbitChanged:null)
    root.classList.toggle('crGuides',cameraMode&&guides)
  }
  async function nameProject(id=null,rename=true){
    try{
      const other=id&&id!==projects.active
      const doc=other?(await projects.read(id))?.doc:rawDoc()
      if(!doc)return
      const name=await projectNameDialog(doc.name,rename)
      if(!name||!active)return
      if(other){await projects.rename(id,name);return}
      const before=rawDoc()
      if(name===before.name)await projects.save(before)
      else await onCommitDoc({...before,name},before)
    }catch{notify?.('Could not update My FX. Export your project as JSON.')}
  }
  async function handleClick(e) {
    const btn = e.target.closest('[data-cr]')
    if (!btn) return
    const rawAct = btn.dataset.cr
    const [act, arg, arg2] = rawAct.split(':')
    const doc = rawDoc()
    if(act==='pathAction'){gizmos?.pathAction(arg,arg2);render();return}
    if(act==='shelfMode'||act==='partsOf'){
      partSource=act==='partsOf'&&byId.has(+arg)?+arg:null
      shelfMode=act==='partsOf'?'parts':arg;shelfSearch='';shelfCategory='all'
      delete find('#creativeShelf').dataset.content
      renderShelf();return
    }
    if(act==='addPart'){await insertPart(arg);return}
    if(act==='addPreset'){await addPresetLayerById(+arg);return}
    if(act==='saveProject'){await nameProject(null,false);return}
    if(act==='history'){await historyView.open(arg);return}
    if(act==='renameProject'){await nameProject(arg);return}
    if(act==='removeProject'){
      try{await projects.remove(arg)}catch{notify?.('Could not delete the project. Its history is unchanged.')}
      return
    }
    if(act==='loadProject'||act==='copyProject'){
      const row=await projects.read(arg)
      if(!row){notify?.('This project has been removed.');return}
      if(act==='loadProject')await openProject(row.doc,arg)
      else await projects.save(row.doc,true)
      return
    }

    if (act === 'xray') {
      gizmos?.setXray(!gizmos.xray)
      renderToolbelt()
      return
    }
    if (act === 'tool') {
      gizmos?.setTool(arg)
      if(arg!=='select'&&!gizmos?.xray)gizmos?.setXray(true)
      if(arg==='path'){activeTab='motion';inspectorCollapsed=false;renderInspector()}
      renderToolbelt()
      return
    }
    if (act === 'snap') {
      gizmos?.setGridSnap(!gizmos.gridSnap)
      renderToolbelt()
      return
    }
    if (act === 'dummy') {
      gizmos?.setShowDummy(!gizmos.showDummy)
      renderToolbelt()
      return
    }
    if (act === 'shelf') {
      shelfOpen = !shelfOpen
      renderToolbelt()
      renderShelf()
      return
    }
    if (act === 'dropAt') {
      dropTarget = arg
      renderShelf()
      return
    }
    if (act === 'addBlock') {
      await addBlockToComposition(arg)
      return
    }
    if (act === 'newBlank') {
      selectedLayer=null;activeTab='layer';shelfMode='presets';shelfSearch='';dropTarget='full'
      await openProject()
      return
    }
    if (act === 'unpackLayer') {
      if (!doc) return
      const sel = ensureSelection(doc)
      if (!sel) return
      if(sel.part){notify?.('This track is already an original render part');return}
      const saved=doc.layers.indexOf(sel)
      const others=doc.layers.filter(l=>l!==sel)
      const parts=sel.effect?.origin?.startsWith('fx:')?await presetParts([sel],getState(),others):[]
      if(doc!==rawDoc())return
      const unpacked=parts.length>1?structuredClone(doc):unpackLayerToBlocks(doc, sel.as)
      if(parts.length>1)unpacked.layers.splice(saved,1,...parts)
      if (unpacked === doc) {
        notify?.('This layer is already a native block')
        return
      }
      const before = structuredClone(doc)
      selectedLayer = unpacked.layers[saved]?.as ?? null
      await onCommitDoc?.(unpacked, before)
      render()
      notify?.(parts.length>1?'Separated the original render parts':'Rebuilt with editable block approximations')
      return
    }
    if (act === 'collapse') {
      inspectorCollapsed = !inspectorCollapsed
      renderInspector()
      return
    }
    if (act === 'tab') {
      activeTab = arg
      if(arg==='motion'){gizmos?.setTool('path');gizmos?.setXray(true);renderToolbelt()}
      renderInspector()
      return
    }
    if (act === 'selectLayer') {
      if(e.ctrlKey||e.metaKey||e.shiftKey){
        if(selectedLayer)selectedTracks.add(selectedLayer)
        if(selectedTracks.has(arg))selectedTracks.delete(arg)
        else selectedTracks.add(arg)
        renderInspector()
        return
      }
      selectedTracks.clear()
      onSelectLayer(rawAct.slice('selectLayer:'.length))
      renderInspector()
      return
    }
    if (!doc || doc.level !== 'composition') return

    const before = structuredClone(doc)
    const next = structuredClone(doc)
    const layerIdx = next.layers.findIndex(l => l.as === (ensureSelection(next)?.as))
    const layer = next.layers[layerIdx]
    if(act==='merge'||act==='split'){
      const names=selectedTracks.size>1?selectedTracks:new Set(next.layers.filter(l=>arg==='all'||l.group===layer?.group).map(l=>l.as))
      if(act==='split'&&(layer.motion||layer.array||layer.envelope)&&!confirm('Split into individual tracks? Child settings are kept. Group motion, copies and fades will be removed.'))return
      const result=act==='split'?splitTrack(next,layer.as):mergeTracks(next,names)
      if(!result){notify?.('Select two or more tracks, up to 64 per composition.');return}
      selectedTracks.clear()
      selectedLayer=result.select
      await onCommitDoc?.(result.doc,before)
      return
    }
    if(act==='camera'){
      const shot=compositionShot(doc)
      const p=fraction(),keys=shot.keys??[],idx=keyIndex(keys,p)
      if(['orbit','pan','zoom','grid'].includes(arg)){
        if(arg==='grid')guides=!guides
        else tool=arg
        previewCamera?.()
        setToolMode();renderToolbelt();return
      }
      if(arg==='prev'||arg==='next'){
        const key=arg==='prev'?keys.findLast(k=>k.at<p-.0001):keys.find(k=>k.at>p+.0001)
        if(key)onSeek(key.at*doc.duration)
        return
      }
      if(arg==='seek'){onSeek(shot.at*doc.duration);return}
      if(arg==='recall'){getStage().setShot(shot,true);return}
      previewCamera?.()
      pauseCamera?.()
      clearTimeout(orbitTimer)
      const pose=readFrame()
      if(arg==='set')shot.at=clamp(getTime()/doc.duration,.01,.99)
      if(arg==='delete'){
        if(idx<0)return
        shot.keys=keys.filter((_,i)=>i!==idx)
        if(!shot.keys.length)Object.assign(shot,pose)
      }
      if(arg==='reset'){delete next.cameraTrack;getStage().reset()}
      else if(['front','top','side','center','store','key'].includes(arg)){
        if(arg==='key'&&idx<0&&keys.length>=64){notify?.('Maximum 64 camera keys reached');return}
        const direction={front:[0,.12,1],side:[1,.12,0],top:[0,1,.005]}[arg]
        if(direction){
          const d=Math.hypot(...pose.eye.map((x,i)=>x-pose.aim[i]))
          pose.eye=pose.aim.map((x,i)=>x+d*direction[i]/Math.hypot(...direction))
        }
        if(arg==='center')pose.aim=[0,1,0]
        next.cameraTrack=storeFrame(shot,p,pose,arg==='key')
      }
      else next.cameraTrack=shot
      await onCommitDoc?.(next,before)
      return
    }

    if(act==='groupSolo'&&layer?.group){
      const solo=!next.layers.filter(l=>l.group===layer.group).every(l=>l.solo)
      for(const l of next.layers)l.solo=solo&&l.group===layer.group
      await onCommitDoc?.(next,before)
      return
    }
    if(act==='groupMute'&&layer?.group){
      const linked=next.layers.filter(l=>l.group===layer.group)
      const mute=linked.some(l=>!l.mute)
      for(const l of linked)l.mute=mute
      await onCommitDoc?.(next,before);render();return
    }
    if(act==='copyEdges'&&layer){
      for(const other of next.layers){
        if(other===layer||arg==='group'&&other.group!==layer.group)continue
        other.envelope??={}
        for(const name of ['fadeIn','fadeOut','inStyle','outStyle']){
          if(layer.envelope?.[name]===undefined)delete other.envelope[name]
          else other.envelope[name]=layer.envelope[name]
        }
      }
      await onCommitDoc?.(next,before)
      return
    }

    if (act === 'muteLayer' && layer) {
      layer.mute = !layer.mute
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'soloLayer' && layer) {
      layer.solo = !layer.solo
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'dupLayer' && layer) {
      const copy=duplicateTrack(doc,layerIdx)
      if(!copy){notify?.('Maximum 64 layers reached');return}
      selectedTracks.clear()
      selectedLayer=copy.layers[layerIdx+1].as
      await onCommitDoc?.(copy,before);render();return
    }
    if (act === 'delLayer' && layer) {
      next.layers.splice(layerIdx, 1)
      selectedLayer = next.layers[Math.max(0, layerIdx - 1)]?.as ?? null
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'moveOrder' && layer) {
      const dir = arg === 'up' ? -1 : 1
      const targetIdx = layerIdx + dir
      if (targetIdx < 0 || targetIdx >= next.layers.length) return
      const [item] = next.layers.splice(layerIdx, 1)
      next.layers.splice(targetIdx, 0, item)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'dropGround' && layer) {
      layer.transform ??= {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      translateTrajectory(layer,layer,[0,.02-layer.transform.position[1],0])
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'resetTransform' && layer) {
      layer.transform = {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'quickCount' && layer) {
      const n = Number(arg) || 1
      layer.array ??= {count: n, pattern: n > 1 ? 'fan' : 'single', radius: 1.8, arcDeg: 90, step: 1.1, stagger: 0.06}
      layer.array.count = n
      if (n > 1 && (!layer.array.pattern || layer.array.pattern === 'single')) layer.array.pattern = 'fan'
      if (n === 1) layer.array.pattern = 'single'
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'arrayPattern' && layer) {
      layer.array ??= {count: 3, pattern: arg, radius: 1.8, arcDeg: arg === 'ring' ? 360 : 90, step: 1.1, stagger: 0.06}
      layer.array.pattern = arg
      if (arg !== 'single' && (layer.array.count ?? 1) < 2) layer.array.count = arg === 'ring' ? 6 : 3
      if (arg === 'ring' && (layer.array.arcDeg ?? 90) < 180) layer.array.arcDeg = 360
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'motionMode' && layer) {
      const p = layer.transform?.position ?? [0, 1.0, 0]
      layer.motion ??= {mode: arg, from: p.slice(), to: [p[0], p[1], p[2] + 3.5], arcHeight: 1.4, orientToPath: true, ease: 'smooth'}
      layer.motion.mode = arg
      if (arg === 'spline' && !Array.isArray(layer.motion.points)) {
        layer.motion.points = [p.slice(), [p[0] + 1.4, p[1] + 1.2, p[2] + 1.8], [p[0], p[1], p[2] + 3.8]]
      }
      if (arg !== 'static') gizmos?.setTool('path')
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'motionPreset' && layer) {
      const p = layer.transform?.position ?? [0, 1.0, 0]
      const maker = MOTION_PRESETS[arg]
      if (!maker) return
      layer.motion = maker.spec(p)
      gizmos?.setTool('path')
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'envPreset' && layer) {
      layer.envelope ??= {fadeIn: 0.04, fadeOut: 0.12, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0}
      if (arg === 'scale') layer.envelope.scalePreset = arg2
      else layer.envelope.intensityPreset = arg2
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'directorToggle') {
      next.colorDirector = normalizeColorDirector(next.colorDirector, next.palette)
      next.colorDirector.enabled = !(doc.colorDirector?.enabled !== false && Boolean(doc.colorDirector?.enabled))
      if (next.colorDirector.enabled) next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'directorMode') {
      next.colorDirector = {...normalizeColorDirector(next.colorDirector, next.palette), enabled: true, mode: arg}
      next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'directorHarmony') {
      next.colorDirector = {...normalizeColorDirector(next.colorDirector, next.palette), enabled: true, mode: 'harmony', harmony: arg}
      next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'colorRole' && layer) {
      layer.colorRole = arg
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'theme') {
      const th = CREATIVE_THEMES.find(t => t.key === arg)
      if (!th) return
      next.colorDirector = normalizeColorDirector({
        enabled: true,
        mode: th.mode,
        harmony: th.harmony || 'analog',
        primaryHue: th.primaryHue,
        accentHue: th.accentHue,
        temperature: th.temperature,
        contrast: th.contrast,
        saturation: 1.08,
        theme: th.key
      }, th.palette)
      next.palette = resolveRolePalette(next.colorDirector, 'body', th.palette)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'variation') {
      const vars = generateColorVariations(next.colorDirector, next.palette)
      const chosen = vars[Number(arg)]
      if (!chosen) return
      next.colorDirector = {...chosen.director, enabled: true}
      next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
      await onCommitDoc?.(next, before); render(); return
    }
    if (act === 'matchStage') {
      const mood = getState?.()?.mood || 'night'
      const matched = stageMoodDirector(mood)
      next.colorDirector = {...matched.director, enabled: true, theme: 'stage-' + mood}
      next.palette = matched.palette
      await onCommitDoc?.(next, before); render()
      notify?.(`Matched Smart Color contrast to "${mood}" stage lighting`)
      return
    }
    if (act === 'extractImg') {
      imageInput?.click()
      return
    }
    if(act==='addBeat'){
      const marker=addMarker(next,getTime()/next.duration)
      if(!marker){notify?.('Maximum 32 markers reached');return}
      await onCommitDoc(next,before)
      find('[data-cr-field="beat:'+marker.id+':label"]')?.select()
      return
    }
    if(act==='delBeat'){
      next.beats=next.beats.filter(b=>b.id!==arg)
      for(const l of next.layers)if(l.beatAnchor===arg)delete l.beatAnchor
      await onCommitDoc(next,before)
      return
    }
    if(act==='feelCue'){
      const at=next.cameraTrack||next.beats?.some(b=>b.id==='impact')?compositionShot(next).at:getTime()/next.duration
      const cue=addCue(next,arg,at)
      if(!cue){notify?.('Maximum 32 clips of this type reached');return}
      await onCommitDoc(next,before)
      const id=cue.key+':'+cue.index
      find('[data-cr="seekCue:'+id+'"]')?.closest('.crCueRow').scrollIntoView({block:'nearest'})
      document.querySelector('[data-row-id="cue:'+id+'"] .nleClip')?.scrollIntoView({block:'nearest',inline:'nearest'})
      return
    }
    if(act==='seekCue'){
      const [a,b]=next[arg][+arg2].at
      onSeek(next.duration*(a+b)/2)
      return
    }
    if(['muteCue','dupCue','delCue'].includes(act)){
      if(editCue(next,arg,+arg2,act.slice(0,-3)))await onCommitDoc(next,before)
      else notify?.('Maximum 32 clips of this type reached')
      return
    }
    if (act === 'rerollSeed') {
      const freshSeed = Math.floor(Math.random() * 900000) + 1000
      next.seed = freshSeed
      next.layers.forEach((l, i) => {
        if (l.effect) l.effect.seed = (freshSeed + i * 137) >>> 0
      })
      await onCommitDoc?.(next, before); render(); return
    }
  }

  function applyFieldToDoc(next, layer, field, rawVal) {
    const numVal = Number(rawVal)
    if(field.startsWith('frame:')){
      const [,key,i]=field.split(':'),pose=readFrame()
      if(i!=null)pose[key][+i]=numVal
      else pose[key]=key==='ease'?rawVal:numVal
      next.cameraTrack=storeFrame(compositionShot(next),fraction(),pose)
    }else if(field.startsWith('beat:')||field.startsWith('cue:'))editTiming(next,field,rawVal)
    else if(field.startsWith('shot:')){
      const key=field.slice(5)
      const shot=compositionShot(next)
      if(key==='at')shot.at=clamp(numVal/next.duration,.01,.99)
      else shot[key]=key==='fov'?numVal:key==='holdMs'?Math.round(numVal):numVal/100
      next.cameraTrack=shot
    }else if (field.startsWith('pos:')) {
      const axis = Number(field.split(':')[1])
      layer.transform ??= {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      const shift=[0,0,0]
      shift[axis]=+numVal.toFixed(3)-(layer.transform.position?.[axis]??0)
      translateTrajectory(layer,layer,shift)
    } else if (field.startsWith('rot:')) {
      const axis = Number(field.split(':')[1])
      layer.transform ??= {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      layer.transform.rotation[axis] = deg2rad(numVal)
    } else if (field === 'scale') {
      layer.transform ??= {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      layer.transform.scale = +clamp(numVal, 0.05, 8).toFixed(3)
    } else if (field === 'winStart') {
      const dur = Math.max(0.1, next.duration || 4)
      const end = layer.at?.[1] ?? 1
      layer.at = [+clamp(numVal / dur, 0, end - 0.02).toFixed(4), end]
    } else if (field === 'winEnd') {
      const dur = Math.max(0.1, next.duration || 4)
      const start = layer.at?.[0] ?? 0
      layer.at = [start, +clamp(numVal / dur, start + 0.02, 1).toFixed(4)]
    } else if (field === 'speed') {
      layer.speed = +clamp(numVal, 0.1, 8).toFixed(2)
    } else if (field === 'beatAnchor') {
      if (!rawVal) delete layer.beatAnchor
      else layer.beatAnchor = String(rawVal)
    } else if (field === 'anchorSocket') {
      if (!rawVal) delete layer.anchor
      else layer.anchor = String(rawVal)
    } else if (field.startsWith('arr:')) {
      const key = field.slice(4)
      layer.array ??= {count: 2, pattern: 'fan', radius: 1.8, arcDeg: 90, step: 1.1, stagger: 0.06}
      layer.array[key] = key === 'count' ? Math.round(clamp(numVal, 1, 24)) : +numVal.toFixed(3)
      if (key === 'count' && layer.array.count > 1 && layer.array.pattern === 'single') layer.array.pattern = 'fan'
    } else if (field.startsWith('mot:')) {
      const key = field.slice(4)
      const p = layer.transform?.position ?? [0, 1, 0]
      layer.motion ??= {mode: 'linear', from: p.slice(), to: [p[0], p[1], p[2] + 3], arcHeight: 1.4, orientToPath: true, ease: 'smooth'}
      if (key === 'ease'||key==='frontAxis') layer.motion[key] = String(rawVal)
      else if (key === 'orientToPath'||key==='bend') layer.motion[key] = Boolean(rawVal)
      else if (key.startsWith('to:')) {
        layer.motion.to ??= [p[0], p[1], p[2] + 3]
        layer.motion.to[Number(key.split(':')[1])] = +numVal.toFixed(3)
      } else if (key.startsWith('from:')) {
        layer.motion.from ??= p.slice()
        layer.motion.from[Number(key.split(':')[1])] = +numVal.toFixed(3)
      } else {
        layer.motion[key] = +numVal.toFixed(3)
      }
    } else if (field.startsWith('edge:')) {
      const [,edge,attr]=field.split(':')
      const [a,b]=layer.at??[0,1]
      const span=(b-a)*next.duration
      const key=edge==='in'?'fadeIn':'fadeOut'
      const env=layer.envelope??={}
      if(attr==='style'){
        env[edge+'Style']=rawVal==='off'?'smooth':rawVal
        env[key]=rawVal==='off'?0:env[key]||.15
      }else env[key]=+clamp(numVal/span,0,.95).toFixed(6)
    } else if (field.startsWith('env:')) {
      const key = field.slice(4)
      layer.envelope ??= {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0}
      layer.envelope[key] = +numVal.toFixed(3)
    } else if (field.startsWith('blkParam:')) {
      const key = field.slice(9)
      if (layer.effect?.render) {
        layer.effect.render.params ??= {}
        const spec = BLOCK_BY_ID[layer.effect.render.kind]?.params?.[key]
        if (spec?.type === 'boolean') layer.effect.render.params[key] = Boolean(rawVal)
        else if (spec?.type === 'string') layer.effect.render.params[key] = String(rawVal)
        else if (spec?.type === 'integer') layer.effect.render.params[key] = Math.round(numVal)
        else layer.effect.render.params[key] = +numVal.toFixed(3)
      }
    } else if (field.startsWith('dir:')) {
      const key = field.slice(4)
      next.colorDirector = {...normalizeColorDirector(next.colorDirector, next.palette), enabled: true}
      next.colorDirector[key] = +numVal.toFixed(3)
      next.palette = resolveRolePalette(next.colorDirector, 'body', next.palette)
    } else if (field.startsWith('layerColor:') && layer?.effect) {
      const idx = Number(field.split(':')[1])
      layer.colorRole = 'locked'
      layer.effect.palette ??= [...(next.palette || ['#201438', '#ff7722', '#fff4d0'])]
      layer.effect.palette[idx] = String(rawVal)
    } else if (field === 'docName') {
      next.name = String(rawVal).trim().slice(0,120) || next.name
    } else if (field === 'docDuration') {
      next.duration = +clamp(numVal, 0.1, 120).toFixed(2)
    } else if (field === 'docLoop') {
      next.loop = Boolean(rawVal)
    }
  }

  function handleInput(e) {
    const el = e.target
    if (el.id === 'crShelfQuery') {
      shelfSearch = el.value
      renderShelfGrid()
      return
    }
    const field = el.dataset?.crField
    if (!field) return
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    sliderTransactionDoc ??= structuredClone(doc)

    if (el.type === 'range') {
      const min = Number(el.min) || 0, max = Number(el.max) || 1
      const pct = (((Number(el.value) - min) / Math.max(1e-6, max - min)) * 100).toFixed(1) + '%'
      el.style.setProperty('--pct', pct)
    }
    const outEl = el.closest('.crSliderRow')?.querySelector('[data-precise]')
    if(outEl)outEl.value=el.value

    const next = structuredClone(doc)
    const layer = next.layers.find(l => l.as === (ensureSelection(next)?.as))
    const val = el.type === 'checkbox' ? el.checked : el.value
    applyFieldToDoc(next, layer, field, val)

    if(field.startsWith('shot:')||field.startsWith('frame:')){
      getStage()?.setShot?.(next.cameraTrack)
      return
    }
    if (field.startsWith('dir:') && onLiveRecolor) {
      onLiveRecolor(next.colorDirector, next)
      const grad = find('.crMasterGradient')
      if (grad) grad.style.background = `linear-gradient(90deg, ${next.palette.join(', ')})`
      return
    }
    onPreviewDoc?.(next)
  }

  async function handleChange(e) {
    const el = e.target
    if(el.id==='crInsert'){
      dropTarget=el.value
      updateWindow()
      return
    }
    if(el.matches('[data-path-axis]')){
      if(el.value!==''&&el.validity.valid)gizmos?.pathAction('coord',[Number(el.dataset.pathAxis),Number(el.value)])
      render();return
    }
    const field = el.dataset?.crField??el.dataset?.precise
    if (!field) return
    if(el.hasAttribute('data-precise')){
      if(el.value===''||!Number.isFinite(+el.value)){el.value=el.defaultValue;return}
      el.value=clamp(+el.value,+el.min,+el.max)
    }
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') return
    const before = sliderTransactionDoc ?? structuredClone(doc)
    sliderTransactionDoc = null
    const next = structuredClone(doc)
    const layer = next.layers.find(l => l.as === (ensureSelection(next)?.as))
    const val = el.type === 'checkbox' ? el.checked : el.value
    applyFieldToDoc(next, layer, field, val)
    await onCommitDoc?.(next, before)
    renderInspector()
  }

  function slider(field, label, val, min, max, step = 0.05, unit = '') {
    const v = Number.isFinite(Number(val)) ? Number(val) : min
    const pct = clamp(((v - min) / Math.max(1e-6, max - min)) * 100, 0, 100).toFixed(1) + '%'
    return `<div class="crSliderRow"><span title="${esc(label)}">${esc(label)}</span>` +
      `<input type="range" aria-label="${esc(label)}" style="--pct:${pct}" data-cr-field="${esc(field)}" min="${min}" max="${max}" step="${step}" value="${v}">` +
      `<label class="crNumber"><input type="number" step="${step}" data-precise="${esc(field)}" min="${min}" max="${max}" value="${+v.toFixed(3)}" aria-label="${esc(label+unit)} value"><small>${esc(unit)}</small></label></div>`
  }

  function renderToolbelt() {
    const belt = find('#creativeToolbelt')
    if (!belt) return
    const curTool = gizmos?.tool || 'move'
    const isXray = Boolean(gizmos?.xray)
    const isSnap = Boolean(gizmos?.gridSnap)
    const isDummy = Boolean(gizmos?.showDummy)
    const toolBtn = (id, label, key) =>
      `<button type="button" class="crBeltBtn ${curTool === id ? 'active' : ''}" data-cr="tool:${id}" aria-label="${label}" aria-pressed="${curTool === id}" title="${label} (${key})">${icon(id)}<kbd>${key}</kbd></button>`

    belt.innerHTML = (cameraMode?cameraTools(tool,guides):
      `<button type="button" class="crBeltBtn crXrayBtn ${isXray ? 'active' : ''}" data-cr="xray" aria-label="X-Ray" aria-pressed="${isXray}" title="Toggle 3D X-Ray Layers (X)">${icon(isXray?'eye':'hiddenEye')}<kbd>X</kbd></button>` +
      `<span class="crSep"></span>` +
      `<div class="crToolGroup" role="group" aria-label="3D Gizmo Mode">` +
        toolBtn('select', 'Select', '1') +
        toolBtn('move', 'Move', '2') +
        toolBtn('rotate', 'Angle', '3') +
        toolBtn('scale', 'Scale', '4') +
        toolBtn('path', 'Path', 'P') +
      `</div>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn ${isSnap ? 'active' : ''}" data-cr="snap" aria-pressed="${isSnap}" title="Snap to 0.25 m and 15° (Shift)" aria-label="Grid snap">${icon('grid')}</button>` +
      `<button type="button" class="crBeltBtn ${isDummy ? 'active' : ''}" data-cr="dummy" aria-pressed="${isDummy}" title="Caster and target dummies" aria-label="Dummies">${icon('mannequin')}</button>` +
      `<span class="crSep"></span>` +
      `<button type="button" class="crBeltBtn" data-cr="unpackLayer" aria-label="Unpack" title="Unpack into editable blocks">${icon('layers')}</button>`) +
      `<button type="button" class="crBeltBtn" data-cr="newBlank" aria-label="New composition" title="New empty project">${icon('file')}<span>New</span></button>` +
      `<button type="button" class="crBeltBtn" data-cr="saveProject" aria-label="Save to My FX" title="Save to My FX (Ctrl+S)">${icon('save')}<span data-save-status>${projects?.status??'Save'}</span></button>`+
      `<button type="button" class="crBeltBtn" data-layout-reset title="Reset panel positions and timeline height" aria-label="Reset workspace layout">${icon('focus')}</button>`
  }

  function updateWindow(){
    if(cameraMode)syncCamera()
    const label=find('#crWindow')
    if(!label||!rawDoc())return
    const {at}=dropWindow(rawDoc())
    const text=at.map(p=>(p*rawDoc().duration).toFixed(2)).join(' – ')+' s'
    if(label.textContent!==text)label.textContent=text
  }
  function renderShelfGrid() {
    const grid = find('#crShelfGrid')
    if (!grid) return
    const q = shelfSearch.trim().toLowerCase()
    const count=find('.crLibraryCount')
    if(shelfMode==='mine'){savedList(grid,projects,q);return}
    if(shelfMode==='parts'||shelfMode==='minis'){
      libraryParts.show(grid,count,sample,partSource,q,esc,shelfMode==='minis')
      return
    }
    if(shelfMode==='presets'){
      const filter=q.replace(/^#/,'')
      const rows=Array.from(byId.values()).filter(e=>!filter||String(e.id)===filter||
        (e.short+' '+e.element+' '+e.kind+' '+(e.keywords??'')).toLowerCase().includes(filter))
      if(!filter)rows.reverse()
      count.textContent=rows.length+' / '+byId.size
      presetList(grid,rows,sample)
      return
    }
    const allowedIds = shelfCategory === 'all'
      ? null
      : new Set(CREATIVE_BLOCK_GROUPS.find(g => g.key === shelfCategory)?.blocks ?? [])

    const blocks = BLOCK_CATALOG.filter(b => {
      if (allowedIds && !allowedIds.has(b.id)) return false
      if (!q) return true
      return `${b.id} ${b.name} ${b.description} ${b.element} ${b.type}`.toLowerCase().includes(q)
    })

    count.textContent=blocks.length+' / '+BLOCK_CATALOG.length
    grid.innerHTML = blocks.map(b => `
      <button type="button" draggable="true" class="crBlockCard" data-cr="addBlock:${esc(b.id)}" title="${esc(b.description)}">
        <span class="crCardGrip">⠿</span><b>${esc(b.name)}</b><small>${esc(b.element)}</small>
      </button>
    `).join('') || `<p class="crEmpty">No blocks match "${esc(shelfSearch)}".</p>`
    sample?.mount()
  }

  function focusLibrary(){
    shelfOpen=true
    renderShelf()
    find('#crShelfQuery')?.select()
  }
  function renderShelf() {
    const shelf = find('#creativeShelf')
    if (!shelf) return
    shelf.classList.toggle('collapsed',!shelfOpen)
    layout?.update()
    if (!shelfOpen) {
      sample?.release()
      delete shelf.dataset.content
      shelf.innerHTML=`<header class="crHead" title="Drag to dock">${dockTools}<strong>Library</strong>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="false" aria-label="Expand library" title="Expand library (B)">▾</button></header>`
      layout?.update()
      return
    }
    const content=[shelfMode,rawDoc()?.palette].join('|')
    if(shelf.dataset.content===content){updateWindow();return}
    sample?.release()
    const sameMode=shelf.dataset.content?.startsWith(shelfMode+'|')
    shelf.dataset.content=content
    const scroll=sameMode?find('#crShelfGrid')?.scrollTop||0:0
    const cats = [{key: 'all', label: `All (${BLOCK_CATALOG.length})`}, ...CREATIVE_BLOCK_GROUPS]
    shelf.innerHTML = `
      <header class="crHead" title="Drag to float or dock">
        ${dockTools}<strong>Library</strong><small class="crLibraryCount"></small>
        <button type="button" class="flat" data-cr="shelf" aria-expanded="true" aria-label="Fold library" title="Fold library">▴</button>
      </header>
      <div class="crShelfModes">
        ${[['presets','Presets'],['blocks','Blocks'],['parts','Parts'],['minis','Minis'],['mine','My FX']].map(([k,label])=>`<button data-cr="shelfMode:${k}" aria-pressed="${shelfMode===k}">${label}</button>`).join('')}
      </div>
      <div class="crShelfBar">
        ${shelfMode==='parts'&&partSource?`<button class="crPartSource" data-cr="shelfMode:parts" title="Return to basic parts">← #${partSource} · ${esc(byId.get(partSource).short)}</button>`:''}
        <input id="crShelfQuery" class="inp" type="search" aria-label="Filter library" placeholder="${shelfMode==='blocks'?'Find a block':shelfMode==='minis'?'Find a mini by effect or material':shelfMode==='parts'?'Find a part or source':shelfMode==='mine'?'Find a project':'Find a preset or #ID'}" value="${esc(shelfSearch)}">
        ${shelfMode==='blocks'?`<select aria-label="Block category" id="crGroup">${cats.map(c=>`<option value="${c.key}" ${shelfCategory===c.key?'selected':''}>${esc(c.label)}</option>`).join('')}</select>`:''}
      </div>
      ${shelfMode==='mine'?`<label class="crProjectName">Project name<input maxlength="120" data-cr-field="docName" value="${esc(rawDoc()?.name)}"></label>`:
        `<label class="crInsert">Insert<select id="crInsert">${[['full','Entire timeline'],['playhead','From playhead'],['impact','At impact']].map(([k,label])=>
          `<option value="${k}" ${dropTarget===k?'selected':''}>${label}</option>`).join('')}</select><small id="crWindow"></small></label>
         <div class="crSample"><div><b></b><span></span></div></div>`}
      <div id="crShelfGrid" class="crShelfGrid"></div>
      <footer>${shelfMode==='mine'?'Saved in this browser':shelfMode==='presets'?'Click to add · '+icon('layers')+' Browse parts':'Drag to the scene or timeline'}</footer>${resizeTools}
    `
    const group=find('#crGroup')
    if(group)group.onchange=()=>{shelfCategory=group.value;renderShelfGrid()}
    renderShelfGrid()
    updateWindow()
    find('#crShelfGrid').scrollTop=scroll
  }

  function transitions(doc,layer,span){
    const env=layer.envelope??{}
    const edges=[['in','In','fadeIn'],['out','Out','fadeOut']]
    const labels={off:'Off',smooth:'Fade',linear:'Linear',scale:'Scale',pop:'Pop',spiral:'Spiral',rise:'Rise'}
    return `<div class="crSection crTransitions">
      <div class="crRowHead"><h4>Transitions</h4><div class="crMiniActs">
        ${layer.group?'<button class="seg" data-cr="copyEdges:group" title="Copy transitions to this group">Group</button>':''}
        ${doc.layers.length>1?'<button class="seg" data-cr="copyEdges:all" title="Copy transitions to all tracks">All</button>':''}
      </div></div>
      ${edges.map(([edge,label,key])=>{
        const style=env[key]?env[edge+'Style']||'smooth':'off'
        return `<label class="crEdge"><span>${label}</span>
          <select aria-label="${label} transition" data-cr-field="edge:${edge}:style">
          ${['off',...EDGE_STYLES].map(s=>`<option value="${s}" ${style===s?'selected':''}>${labels[s]}</option>`).join('')}</select>
          <input type="number" aria-label="${label} seconds" data-precise="edge:${edge}:seconds" value="${+((env[key]||0)*span).toFixed(3)}" min="0" max="${span*.95}" step=".01"><small>s</small></label>`
      }).join('')}
    </div>`
  }
  function renderLayerTab(doc, layer) {
    const dur = Math.max(0.1, doc.duration || 4)
    const pos = layer.transform?.position ?? [0, 0, 0]
    const rot = layer.transform?.rotation ?? [0, 0, 0]
    const scl = typeof layer.transform?.scale === 'number' ? layer.transform.scale : (layer.transform?.scale?.[0] ?? 1)
    const [a0, a1] = layer.at ?? [0, 1]
    const arr = layer.array ?? {count: 1, pattern: 'single', radius: 1.8, arcDeg: 90, step: 1.1, tiltDeg: 0, stagger: 0.06, scaleStep: 0}
    const beats = doc.beats ?? []

    return `
      <div class="crSection">
        <div class="crRowHead">
          <h4>Transform</h4>
          <div class="crMiniActs">
            <button type="button" class="seg" data-cr="dropGround" title="Snap Y to floor">Floor</button>
            <button type="button" class="seg" data-cr="resetTransform" title="Reset transform">Reset</button>
          </div>
        </div>
        ${slider('pos:0', 'X · Horizontal', pos[0], -12, 12, 0.05, ' m')}
        ${slider('pos:1', 'Y · Height', pos[1], -3, 12, 0.05, ' m')}
        ${slider('pos:2', 'Z · Depth', pos[2], -12, 12, 0.05, ' m')}
        ${slider('rot:0', 'Tilt / Pitch X', rad2deg(rot[0]), -180, 180, 1, '°')}
        ${slider('rot:1', 'Heading / Yaw Y', rad2deg(rot[1]), -180, 180, 1, '°')}
        ${slider('rot:2', 'Roll Z', rad2deg(rot[2]), -180, 180, 1, '°')}
        ${slider('scale', 'Layer Scale', scl, 0.1, 4.5, 0.05, '×')}
      </div>

      <div class="crSection">
        <h4>Timing</h4>
        ${slider('winStart', 'Start Time', +(a0 * dur).toFixed(2), 0, +(dur - 0.01).toFixed(2), 0.01, ' s')}
        ${slider('winEnd', 'End Time', +(a1 * dur).toFixed(2), 0.01, +dur.toFixed(2), 0.01, ' s')}
        ${slider('speed', 'Playback Speed', layer.speed ?? 1, 0.15, 4.0, 0.05, '×')}
        <label class="crSelectRow"><span>Lock to Beat</span>
          <select data-cr-field="beatAnchor">
            <option value="">Free (Unanchored)</option>
            ${beats.map(b => `<option value="${esc(b.id)}" ${layer.beatAnchor === b.id ? 'selected' : ''}>⚓ ${esc(b.label || b.id)} (${(b.at * dur).toFixed(2)}s)</option>`).join('')}
          </select>
        </label>
      </div>

      ${transitions(doc,layer,(a1-a0)*doc.duration)}
      <div class="crSection">
        <div class="crRowHead">
          <h4>Copies</h4>
          <div class="crMiniActs">
            ${[1, 3, 5, 8, 12].map(n => `<button type="button" class="seg ${(arr.count ?? 1) === n ? 'active' : ''}" data-cr="quickCount:${n}">×${n}</button>`).join('')}
          </div>
        </div>
        <div class="crPills">
          ${ARRAY_PATTERNS.map(p => `<button type="button" class="seg ${(arr.pattern || 'single') === p ? 'active' : ''}" data-cr="arrayPattern:${p}">${p[0].toUpperCase() + p.slice(1)}</button>`).join('')}
        </div>
        ${slider('arr:count', 'Instance Count', arr.count ?? 1, 1, 24, 1, '×')}
        ${(arr.count ?? 1) > 1 || (arr.pattern && arr.pattern !== 'single') ? `
          ${slider('arr:arcDeg', 'Spread / Fan Angle', arr.arcDeg ?? 90, 0, 360, 5, '°')}
          ${slider('arr:radius', 'Ring / Fan Radius', arr.radius ?? 1.8, 0, 12, 0.1, ' m')}
          ${arr.pattern === 'line' ? slider('arr:step', 'Wave Step Distance', arr.step ?? 1.1, 0.1, 6, 0.1, ' m') : ''}
          ${slider('arr:tiltDeg', 'Clone Tilt', arr.tiltDeg ?? 0, -90, 90, 2, '°')}
          ${slider('arr:stagger', 'Cascade Delay (Wave)', arr.stagger ?? 0, 0, 0.65, 0.01, '')}
          ${slider('arr:scaleStep', 'Scale Crescendo / Decay', arr.scaleStep ?? 0, -0.8, 1.2, 0.05, '')}
        ` : ''}
      </div>
    `
  }

  function renderMotionTab(doc, layer) {
    const pos = layer.transform?.position ?? [0, 0, 0]
    const mot = layer.motion ?? {mode: 'static', from: pos, to: [pos[0], pos[1], pos[2] + 3], arcHeight: 1.4, swerve: 0, radiusStart: 2.2, radiusEnd: 0.4, turns: 1.5, orientToPath: true, spinDeg: 0, ease: 'smooth'}
    const env = layer.envelope ?? {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0}
    const kind = layer.effect?.render?.kind || ''
    const blockDef = BLOCK_BY_ID[kind]
    const blockParams = layer.effect?.render?.params ?? {}
    const {dynamics,physicsHint}=controlsOf({kind})
    const physics=dynamics?Object.entries(dynamics).map(([key,[label,min,max,step,unit,initial]])=>
      slider('blkParam:'+key,label,blockParams[key]??initial,min,max,step,unit)).join(''):''

    const blockFieldsHtml = blockDef ? Object.entries(blockDef.params || {}).map(([pk, spec]) => {
      const cur = blockParams[pk] ?? spec.default
      if (spec.type === 'boolean') {
        return `<label class="crCheckRow"><input type="checkbox" data-cr-field="blkParam:${esc(pk)}" ${cur ? 'checked' : ''}><span>${esc(spec.label || pk)}</span></label>`
      }
      if (spec.enum) {
        return `<label class="crSelectRow"><span>${esc(spec.label || pk)}</span><select data-cr-field="blkParam:${esc(pk)}">${spec.enum.map(v => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`
      }
      const min = spec.minimum ?? 0
      const max = spec.maximum ?? (typeof cur === 'number' && cur > 10 ? cur * 2 : 10)
      const step = spec.type === 'integer' ? 1 : +((max - min) / 100).toFixed(3) || 0.05
      return slider(`blkParam:${pk}`, spec.label || pk, cur ?? min, min, max, step)
    }).join('') : ''

    const pTo = mot.to ?? [pos[0], pos[1], pos[2] + 3]

    return `
      <div class="crSection">
        ${blockFieldsHtml ? `<h4>${esc(blockDef.name)}</h4>${blockFieldsHtml}</div><div class="crSection">` : ''}
        ${physics ? `<h4>Physics and shape</h4>${physics}<p class="hint">${esc(physicsHint)}</p></div><div class="crSection">` : ''}
        <h4>Motion path</h4>
        <div class="crPills">
          ${MOTION_MODES.map(m => `<button type="button" class="seg ${(mot.mode || 'static') === m ? 'active' : ''}" data-cr="motionMode:${m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}
        </div>
        <div class="crPresetChips">
          ${Object.entries(MOTION_PRESETS).map(([k, p]) => `<button type="button" class="crChip" data-cr="motionPreset:${k}">${esc(p.label)}</button>`).join('')}
        </div>
        ${pathPanel(layer,gizmos)}
        ${mot.mode && mot.mode !== 'static' ? `
          ${mot.mode !== 'orbit' && mot.mode !== 'spline' ? `
            ${slider('mot:to:0', 'Target X', pTo[0], -12, 12, 0.1, ' m')}
            ${slider('mot:to:1', 'Target Y', pTo[1], -2, 12, 0.1, ' m')}
            ${slider('mot:to:2', 'Target Z', pTo[2], -12, 12, 0.1, ' m')}
          ` : ''}
          ${mot.mode === 'arc' ? `
            ${slider('mot:arcHeight', 'Arc Apex Height', mot.arcHeight ?? 1.4, -6, 10, 0.1, ' m')}
            ${slider('mot:swerve', 'Side Swerve Curve', mot.swerve ?? 0, -8, 8, 0.1, ' m')}
          ` : ''}
          ${mot.mode === 'orbit' ? `
            ${slider('mot:radiusStart', 'Start Orbit Radius', mot.radiusStart ?? 2.2, 0, 10, 0.1, ' m')}
            ${slider('mot:radiusEnd', 'End Orbit Radius', mot.radiusEnd ?? 0.4, 0, 10, 0.1, ' m')}
            ${slider('mot:turns', 'Spiral Turns', mot.turns ?? 1.5, -6, 6, 0.25, '')}
            ${slider('mot:arcHeight', 'Vertical Climb', mot.arcHeight ?? 0, -6, 8, 0.1, ' m')}
          ` : ''}
          <label class="crSelectRow"><span>Speed Curve (Ease)</span>
            <select data-cr-field="mot:ease">
              ${EASE_NAMES.map(en => `<option value="${en}" ${(mot.ease || 'smooth') === en ? 'selected' : ''}>${en}</option>`).join('')}
            </select>
          </label>
        ` : ''}
        ${slider('mot:spinDeg', 'Axial Spin / Drill', mot.spinDeg ?? 0, -1440, 1440, 15, '°')}
      </div>

      <div class="crSection">
        <h4>Animation Envelopes (Scale &amp; Fade)</h4>
        <div class="crSubLabel">Scale Profile</div>
        <div class="crPills">
          ${ENVELOPE_PRESETS.filter(p => p !== 'custom').map(p => `<button type="button" class="seg ${(env.scalePreset || 'constant') === p ? 'active' : ''}" data-cr="envPreset:scale:${p}">${p}</button>`).join('')}
        </div>
        <div class="crSubLabel">Intensity Profile</div>
        <div class="crPills">
          ${ENVELOPE_PRESETS.filter(p => p !== 'custom').map(p => `<button type="button" class="seg ${(env.intensityPreset || 'constant') === p ? 'active' : ''}" data-cr="envPreset:intensity:${p}">${p}</button>`).join('')}
        </div>
      </div>

    `
  }

  function renderColorTab(doc, layer) {
    const dir = normalizeColorDirector(doc.colorDirector, doc.palette)
    const dirOn = Boolean(doc.colorDirector && doc.colorDirector.enabled !== false)
    const masterPal = dirOn ? resolveRolePalette(dir, 'body', doc.palette) : (doc.palette || ['#201438', '#ff7722', '#fff4d0'])
    const layerRole = layer.colorRole || 'auto'
    const layerPal = dirOn && layerRole !== 'locked'
      ? resolveRolePalette(dir, layerRole, layer.effect?.palette ?? masterPal, layer.effect?.render?.kind ?? '', layer.as)
      : (layer.effect?.palette ?? masterPal)
    const variations = generateColorVariations(dir, masterPal)
    const decay = layer.envelope?.decayShift ?? 0

    return `
      <div class="crSection">
        <div class="crRowHead">
          <h4>Smart Color Director (OKLCH)</h4>
          <div class="crMiniActs">
            <button type="button" class="seg" data-cr="abCompare" title="Hold to compare raw original colors vs Smart Color Director">Hold A/B</button>
            <button type="button" class="seg ${dirOn ? 'active' : ''}" data-cr="directorToggle">${dirOn ? 'ON' : 'OFF'}</button>
          </div>
        </div>
        <div class="crMasterGradient" style="background:linear-gradient(90deg, ${masterPal.join(', ')})"></div>
        <div class="crPills">
          ${[['harmony', 'Harmony'], ['duotone', 'Anime Dual-Tone'], ['blackbody', 'Blackbody Heat'], ['void', 'Void / Eclipse']].map(([k, lbl]) =>
            `<button type="button" class="seg ${dir.mode === k ? 'active' : ''}" data-cr="directorMode:${k}">${lbl}</button>`).join('')}
        </div>
        ${dir.mode === 'harmony' ? `<div class="crPills">
          ${[['analog', 'Analog'], ['complement', 'Complement'], ['triad', 'Triad'], ['split', 'Split'], ['mono', 'Mono']].map(([k, lbl]) =>
            `<button type="button" class="seg ${dir.harmony === k ? 'active' : ''}" data-cr="directorHarmony:${k}">${lbl}</button>`).join('')}
        </div>` : ''}
        ${slider('dir:primaryHue', 'Primary Element Hue', dir.primaryHue, 0, 359, 1, '°')}
        ${dir.mode === 'duotone' || dir.mode === 'void' ? slider('dir:accentHue', 'Counter-Accent Hue', dir.accentHue, 0, 359, 1, '°') : ''}
        ${slider('dir:temperature', 'Kelvin Temperature', dir.temperature, -1, 1, 0.05, '')}
        ${slider('dir:saturation', 'Chroma Saturation', dir.saturation, 0.2, 1.5, 0.05, '×')}
        ${slider('dir:contrast', 'Luminance Contrast', dir.contrast, 0.65, 1.45, 0.05, '×')}

        <div class="crSmartToolsRow">
          <button type="button" class="seg" data-cr="matchStage" title="Optimize contrast & palette for active stage lighting">${icon('wand')} Match Stage</button>
          <button type="button" class="seg" data-cr="extractImg" title="Extract 5-role OKLCH palette from any reference image">${icon('image')} From Image…</button>
        </div>
      </div>

      <div class="crSection">
        <h4>Layer Semantic Role (${esc(layer.as)})</h4>
        <div class="crPills">
          ${COLOR_ROLES.map(r => `<button type="button" class="seg ${layerRole === r ? 'active' : ''}" data-cr="colorRole:${r}">${r === 'locked' ? '🔒 Locked' : r[0].toUpperCase() + r.slice(1)}</button>`).join('')}
        </div>
        <div class="crSwatchesRow">
          ${['Shadow', 'Midtone', 'Highlight'].map((lbl, idx) =>
            `<label class="crSwatchPick"><input type="color" data-cr-field="layerColor:${idx}" value="${esc(layerPal[idx] || '#ffffff')}"><span>${lbl}</span></label>`
          ).join('')}
        </div>
        ${slider('env:decayShift', 'Color-over-Time Cooling', decay, -1, 1, 0.05, '')}
      </div>

      <div class="crSection">
        <h4>✨ 6 Smart Variations</h4>
        <div class="crVarGrid">
          ${variations.map((v, idx) => `
            <button type="button" class="crVarCard" data-cr="variation:${idx}" title="Apply ${esc(v.label)}">
              <span class="crVarBar">${v.swatches.map(c => `<i style="background:${c}"></i>`).join('')}</span>
              <b>${esc(v.label)}</b>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="crSection">
        <h4>Curated Elemental Themes (${CREATIVE_THEMES.length})</h4>
        <div class="crThemeGrid">
          ${CREATIVE_THEMES.map(th => `
            <button type="button" class="crThemeBtn ${dir.theme === th.key ? 'active' : ''}" data-cr="theme:${th.key}" title="${esc(th.name)} (${esc(th.element)})">
              <span class="crVarBar">${th.palette.map(c => `<i style="background:${c}"></i>`).join('')}</span>
              <small>${esc(th.name)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    `
  }

  function renderDirectorTab(doc) {
    const dur = doc.duration || 4
    return `
      <div class="crSection">
        <h4>Composition Timing &amp; Identity</h4>
        <label class="crTextRow"><span>Title</span><input class="inp" type="text" data-cr-field="docName" value="${esc(doc.name || 'Creative VFX')}"></label>
        ${slider('docDuration', 'Duration', dur, 0.1, 120, 0.1, ' s')}
        <label class="crCheckRow"><input type="checkbox" data-cr-field="docLoop" ${doc.loop ? 'checked' : ''}><span>Loop exported composition</span></label>
        <div class="crRowHead">
          <span>Master Seed: <code>${doc.seed ?? 1}</code></span>
          <button type="button" class="seg" data-cr="rerollSeed">${icon('dice')} Reroll All Seeds</button>
        </div>
      </div>

      ${timingEditor(doc,esc,icon)}
    `
  }

  function cameraPanel(doc){
    const s=compositionShot(doc)
    return `<header class="crHead" title="Drag to dock">${dockTools}<strong>Camera</strong>
      <button data-cr="camera:reset" title="Reset camera settings">${icon('restart')}</button></header>
      <div class="crBody">
        ${framePanel(readFrame(),slider)}
        <div class="crSection"><h4>Contact</h4>
          ${slider('shot:at','Impact time',s.at*doc.duration,.01*doc.duration,.99*doc.duration,.001,'s')}
          ${slider('shot:holdMs','Hit stop',s.holdMs,0,500,1,' ms')}
          <div class="crCameraActions"><button data-cr="camera:set">Use playhead</button>
          <button data-cr="camera:seek">Go to impact</button></div>
        </div>
        <div class="crSection"><h4>Camera motion</h4>
          ${slider('shot:travel','Lens angle',s.travel*100,0,150,1,'%')}
          ${slider('shot:shake','Camera shift',s.shake*100,0,150,1,'%')}
          ${slider('shot:impactBlur','Impact blur',s.impactBlur*100,0,100,1,'%')}
        </div>
      </div>${resizeTools}`
  }
  function renderInspector() {
    const insp = find('#creativeInspector')
    if (!insp) return
    const key=cameraMode?'camera':selectedLayer+'/'+activeTab
    const scroll=insp.dataset.content===key?find('.crBody')?.scrollTop:0
    insp.dataset.content=key
    const doc = rawDoc()
    if (!doc || doc.level !== 'composition') {
      insp.innerHTML = `<header class="crHead"><strong>Creative Studio</strong></header><div class="crBody"><p class="crEmpty">Select any preset or click <b>New</b> to build a multi-layer effect.</p></div>`
      return
    }
    const layer = ensureSelection(doc)
    if(cameraMode){
      insp.classList.remove('collapsed')
      insp.innerHTML=cameraPanel(doc)
      syncCamera()
      find('.crBody').scrollTop=scroll||0
      layout?.update()
      return
    }
    if(!layer){
      insp.classList.remove('collapsed')
      insp.innerHTML=`<header class="crHead">${dockTools}<strong>Inspector</strong></header>
        <div class="crBody"><div class="crSection"><label class="crTextRow">Project name<input class="inp" data-cr-field="docName" value="${esc(doc.name)}"></label></div>
          <p class="crEmpty">Drag a preset, block or part onto the grid.</p>${timingEditor(doc,esc,icon)}</div>${resizeTools}`
      layout?.update()
      return
    }
    if (inspectorCollapsed) {
      insp.classList.add('collapsed')
      insp.innerHTML = `<header class="crHead" title="Drag to move">${dockTools}<strong>${esc(layer?.as || 'Inspector')}</strong><button type="button" class="flat" data-cr="collapse" title="Expand inspector">▾</button></header>`
      layout?.update()
      return
    }
    insp.classList.remove('collapsed')

    const layerPills = doc.layers.map((l, idx) => {
      const col = TRACK_PALETTE[idx % TRACK_PALETTE.length]
      const isSel = l.as === layer?.as||selectedTracks.has(l.as)
      return `<button type="button" class="crLayerPill ${isSel?'selected':''} ${l.mute?'muted':''}" data-cr="selectLayer:${esc(l.as)}" style="--l-col:${col}" aria-label="${esc(l.as)}" aria-pressed="${isSel}" title="${idx+1} · ${esc(l.as)} · Ctrl-click to select multiple"><i></i></button>`
    }).join('')

    let tabBody = ''
    if (activeTab === 'layer' && layer) tabBody = renderLayerTab(doc, layer)
    else if (activeTab === 'motion' && layer) tabBody = renderMotionTab(doc, layer)
    else if (activeTab === 'color' && layer) tabBody = renderColorTab(doc, layer)
    else tabBody = renderDirectorTab(doc)

    insp.innerHTML = `
      <header class="crHead" title="Drag header to move · Double-click to reset">
        ${dockTools}<strong>Inspector</strong>
        <span class="crCountBadge">${doc.layers.length} layer${doc.layers.length === 1 ? '' : 's'}</span>
        <button type="button" class="flat" data-cr="collapse" title="Fold inspector">▴</button>
      </header>
      ${layer?.group?`<div class="crGroupHead">${icon('layers')}<b>${esc(layer.group)}</b>
        <button data-cr="groupSolo" title="Solo this effect" aria-label="Solo this effect" aria-pressed="${doc.layers.filter(l=>l.group===layer.group).every(l=>l.solo)}">${icon('solo')}</button>
        <button data-cr="groupMute" title="Toggle entire group" aria-label="Toggle entire group">${icon(doc.layers.some(l=>l.group===layer.group&&!l.mute)?'eye':'hiddenEye')}</button></div>`:''}
      <div class="crLayerStrip">${layerPills}</div>
      <div class="crMergeRow">
        ${layer.composition?'<button data-cr="split">Split group</button>':''}
        ${selectedTracks.size>1?`<button data-cr="merge">Merge selected (${selectedTracks.size})</button>`:
          (layer.group&&doc.layers.filter(l=>l.group===layer.group).length>1?'<button data-cr="merge" title="Merge this effect into one editable clip">Merge group</button>':'')+
          (doc.layers.length>1&&doc.layers.some(l=>!layer.group||l.group!==layer.group)?'<button data-cr="merge:all" title="Ctrl-click layer names to merge a selection">Merge all</button>':'')}
      </div>
      ${layer ? `<div class="crLayerActions">
        ${[['muteLayer',layer.mute?'hiddenEye':'eye',layer.mute?'Show track':'Hide track',layer.mute],['soloLayer','solo','Solo track',layer.solo],
          ['dupLayer','copy','Clone this track only (Ctrl+D)'],['moveOrder:up','up','Move layer earlier'],
          ['moveOrder:down','down','Move layer later'],['delLayer','trash','Delete layer']].map(([key,glyph,label,on])=>
          `<button type="button" class="seg ${on?'active':''} ${key==='delLayer'?'crDanger':''}" data-cr="${key}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`).join('')}
      </div>` : ''}
      <nav class="crTabs" role="tablist" aria-label="Creative Inspector Sections">
        <button type="button" role="tab" aria-selected="${activeTab === 'layer'}" class="${activeTab === 'layer' ? 'active' : ''}" data-cr="tab:layer">Layer</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'motion'}" class="${activeTab === 'motion' ? 'active' : ''}" data-cr="tab:motion">Motion</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'color'}" class="${activeTab === 'color' ? 'active' : ''}" data-cr="tab:color">Color</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'director'}" class="${activeTab === 'director' ? 'active' : ''}" data-cr="tab:director">Beats</button>
      </nav>
      <div class="crBody">${tabBody}</div>${resizeTools}
    `
    find('.crBody').scrollTop=scroll||0
    const strip=find('.crLayerStrip'),pill=Array.from(strip.children).find(b=>b.dataset.cr==='selectLayer:'+layer.as)
    if(pill)strip.scrollLeft=Math.max(0,pill.offsetLeft-strip.offsetLeft-strip.clientWidth/2)
    layout?.update()
  }

  function render() {
    if (!root || !active) return
    ensureSelection()
    renderToolbelt()
    renderShelf()
    renderInspector()
  }

  function handleKey(e) {
    if (!active) return false
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
      e.preventDefault();nameProject(null,false);return true
    }
    if (e.target.matches?.('input,select,textarea')) return false
    if(cameraMode&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      const action=e.shiftKey&&e.key.toLowerCase()==='k'?'key':{1:'orbit',2:'pan',3:'zoom',4:'grid',Delete:'delete'}[e.key]
      if(action){e.preventDefault();find('[data-cr="camera:'+action+'"]')?.click();return true}
    }
    if(gizmos?.handleKey?.(e)){render();return true}
    const k = e.key.toLowerCase()
    if (k === 'x'&&!e.ctrlKey&&!e.metaKey&&!e.altKey) {
      gizmos?.setXray(!gizmos.xray)
      renderToolbelt()
      return true
    }
    if ((e.ctrlKey || e.metaKey) && k === 'd') {
      e.preventDefault()
      find('[data-cr="dupLayer"]')?.click()
      return true
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const tool={1:'select',2:'move',3:'rotate',4:'scale',q:'select',e:'rotate',p:'path'}[k]
      if (tool&&!e.shiftKey||e.shiftKey&&(k==='p'||k==='r')) {
        e.preventDefault()
        find('[data-cr="tool:'+(tool||'scale')+'"]')?.click()
        return true
      }
      if (k === 'b'||k==='k') { e.preventDefault();focusLibrary();return true }
      if (e.key === 'Delete') { find('[data-cr="delLayer"]')?.click(); return true }
    }
    return false
  }

  return {
    dropLayer,
    nameProject,
    focusLibrary,
    refreshProjects(){
      if(active&&shelfOpen&&shelfMode==='mine'){
        const field=find('#creativeShelf [data-cr-field="docName"]')
        if(field&&document.activeElement!==field)field.value=rawDoc()?.name
        renderShelfGrid()
      }
    },
    setCameraMode(value){
      clearTimeout(orbitTimer)
      cameraMode=value
      setToolMode()
      document.body.classList.toggle('crCamera',value)
      gizmos?.setEnabled(active&&!value)
      if(active){renderToolbelt();renderInspector()}
    },
    updateWindow,
    get active() { return active },
    get selectedLayer() { return selectedLayer },
    setActive(next) {
      active = Boolean(next)
      selectedTracks.clear()
      if(active&&find('#creativeShelf'))delete find('#creativeShelf').dataset.content
      if(active){selectedLayer=null;activeTab='layer';inspectorCollapsed=false}
      if(!active){clearTimeout(orbitTimer);cameraMode=false;setToolMode();document.body.classList.remove('crCamera')}
      if (root) root.hidden = !active
      document.body.classList.toggle('creativeActive', active)
      gizmos?.setEnabled(active)
      if (active) {
        ensureSelection()
        render()
      } else {
        shelfOpen = true
        historyView.close()
        sample?.release()
        stopAbCompare()
      }
    },
    selectLayer(as) {
      if (!as||as===selectedLayer) return
      selectedTracks.clear()
      selectedLayer = as
      if (active) renderInspector()
      getStage?.()?.invalidate?.()
    },
    openShelf(open = true) {
      shelfOpen = Boolean(open)
      if (active) { renderToolbelt(); renderShelf() }
    },
    refresh() {
      if (active) render()
    },
    handleKey,
    dispose() {
      historyView.close()
      sample?.dispose()
      layout?.dispose()
      root?.remove()
    }
  }
}
