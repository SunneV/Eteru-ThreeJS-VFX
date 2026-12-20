import * as T from 'three'
import '../loaders.js'
import {areKindsLoaded,ensureKinds,ensurePack,allKinds,controlsOf} from '../core/registry.js'
import {delivery} from './delivery.js'
import {exportMenu} from './exportMenu.js'
import {paramsContent} from './controls.js'
import {studioVisits} from './visits.js'
import {readVariation,restorePalettes,roseEditor,roseSelection,syncVariation,variationLink} from './variation.js'
import {reactions,readReactions} from '../core/reactionSettings.js'
import {responseExample} from '../combat/responseExamples.js'
import {createRail} from './rail.js'
import {createSpellReview,studies} from './spellReview.js'
import {bindPanels} from './panels.js'
import {createJsIndex} from './jsIndex.js'
import {createTimeline,loopedPosition} from './timeline.js'
import {fitClip,validClipSeconds} from '../core/document/state.js'
import {authoredScore} from '../catalog/score.js'
import {combatToCreativeDoc,createEmptyCreativeDoc,ensureCreativeComposition,presetToCreativeDoc} from '../catalog/creativeConvert.js'
import {standaloneRecipe} from '../api/sceneRecipe.js'
import {displayedCue,inSource,onRoll,sourceSeconds,validTiming} from '../engine/retime.js'
import {cameraCue} from '../engine/cameraClock.js'
import {isFilm} from '../engine/look.js'
import {createMonitor} from './monitor.js'
import {shotList} from '../engine/storyboard.js'
import {bindAim} from './aim.js'
import {createGallery} from './gallery.js'
import {stills} from './frames.js'
import {loadBakedStills} from './thumbs.js'
import {shotControls,shotStatus} from './volley.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {poseRate} from '../engine/clock.js'
import {createFlatStage} from '../engine/flat/stage.js'
import {cameraPanel,cadencePicker,shots,rates} from './camera.js'
import {art} from './art.js'
import {icon,compass,engraving,socialBadge} from './icons.js'
import {byId,categories,categoryKeyOf,effects,durationFor,idOfKey,packKeyOf,timeMarks} from '../catalog/collection.js'
import {buildSoloPartDocument} from '../catalog/breakdown.js'
import {slug} from '../core/slug.js'
import {toDoc} from '../core/document/adapter.js'
import {validate as validateDocument} from '../core/document/validate.js'
import {resolve as resolveDocument} from '../core/document/resolve.js'
import {compileScene as compileSceneCore} from '../core/scene.js'
import {artOfCategory} from './categoryArt.js'
import {names,category,timecode,version} from '../i18n/lang.js'
import {bindPalette,paletteMarkup} from './paletteEditor.js'
import {createLibrary} from './library.js'
import {looks,applyLook,lookKeys,styleOptions,normalizeLooks} from './profiles.js'
import {cards,nextID,variations} from '../catalog/groups.js'
import {registerSections,section,specific} from './inspector.js'
import {createStage,registerSceneProviders} from '../engine/scene.js'
import {createActor,actorSolver} from '../actors/index.js'
import {createActionPreview} from '../actors/preview.js'
import {actionPlan,previewSettings,PREVIEW_MODES,DEFAULT_DISTANCE,scenariosFor} from '../api/actions.js'
import {bindPractice,practiceInput,manualControlEnabled} from './practice.js'
import {equipmentFor,EQUIPMENT_LABELS} from '../catalog/compatibility.js'
import {equipmentIcon} from './equipment.js'
import {actionPicker,compatibleModes,workspaceHome} from './workspaces.js'
import {createStage as createStagePreset} from '../stage/index.js'
import {createCookingVfx} from '../engine/cookingVfx.js'
import {createDebugGizmos} from '../engine/debugGizmos.js'
import {createCreativeGizmos} from '../engine/creativeGizmos.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {workspaceNav,studioLogo,sceneLooks} from './workspaceNav.js'
import {createSceneCatalog} from './sceneCatalog.js'
import {withSceneLoader} from './sceneLoading.js'
import {startCombat} from './combatStudio.js'
import {readCombat} from '../combat/links.js'
import {createSceneEffects,readScene} from './sceneEffects.js'
import {createNodeGraphDrawer} from './nodeGraph.js'
import {createSequencer} from './sequencer.js'
import {createDebugDrawer} from './debug.js'
import {createCreativeStudio} from './creativeStudio.js'
import {presetParts} from './presetParts.js'
import {compositionShot} from '../engine/impactMotion.js'
import {myEffects} from './myEffects.js'
import {createLiveBridge,decodeDocHash,encodeDocHash,localLiveHost} from './liveBridge.js'
import {showLiveSetup} from './liveSetup.js'
registerSceneProviders({previewSettings,createActor,createStage:createStagePreset,actorSolver,planActorBinding:actionPlan,createActionPreview})
import {defaults,defaultState,layerKinds as extra,moods as skies,numberFields,qualities as qualityLabels,rangeFor,restoreNumbers,styles as modes} from '../api/state.js'
import {saveProject,saveDocument,saveFrame,saveModule,saveAtelierBevy,saveSheet,saveOffline,recordClip} from '../export/files.js'

const $=q=>document.querySelector(q)
const sound=createMonitor()
const hud=$('#hud'),editor=$('#editor'),curtain=$('#curtain'),dialog=$('#dialog'),menu=$('#pop')
let canvas=$('#view')
// The combinations shelf keeps the generic gem on the summary card.
const artFor=e=>categoryKeyOf(e)==='combinations'?'gem':artOfCategory(e)||'gem'
const tools={params:['sliders','Tune','Parameters'],style:['wand','Style'],colors:['palette','Colors'],wind:['wind','Wind'],camera:['film','Camera'],scene:['island','Scene'],layers:['layers','Layers']}
const tech=['gem','LOD','Performance']
// Saved fields of kinds with their own controls (volley arsenal keys).
const kindKeys=allKinds().flatMap(d=>d.controls?.keys??[])
const stateKey='eteru-threejs-vfx-v3', favKey='eteru-threejs-vfx-fav-v1', sceneFavKey='eteru-threejs-vfx-scene-fav-v1'
const sceneParams=['viewMode','shot','travel','shake','smoothing','cadence','cameraCadence','hz','lod',...lookKeys,'looks','wind','direction','gusts','quality','mood','platform','style']
function updateDuration(s){
  s.duration=durationFor(s)
  fitClip(s)
}
function parseState(data){
  if(!data||!Number.isInteger(data.id)||!byId.has(data.id))throw new Error('Unrecognized effect ID.')
  const s=defaultState(data.id)
  if(s.surfaceResponse)Object.assign(s,readReactions(data,reactions[s.surfaceResponse].defaults))
  s.looks=normalizeLooks(data.looks,numberFields)
  if(Object.hasOwn(looks,data.style))Object.assign(s,looks[data.style])
  restoreNumbers(s,data)
  for(const [key,allowed] of [['style',modes],['mood',skies],['quality',qualityLabels]])if(Object.hasOwn(allowed,data[key]))s[key]=data[key]
  for(const key of ['platform','main'])if(typeof data[key]==='boolean')s[key]=data[key]
  if(Number.isSafeInteger(data.seed))s.seed=data.seed>>>0
  restorePalettes(s,data)
  if(Array.isArray(data.mods))s.mods=Array.from(new Set(data.mods.filter(m=>typeof m==='string'&&Object.hasOwn(extra,m)&&m!==s.kind))).slice(0,6)
  if(!s.mods.length)s.main=true
  if(typeof data.repeat==='boolean')s.repeat=data.repeat
  if([0,15,24,30,60,90,120,144,165,240].includes(data.hz))s.hz=data.hz
  if(['auto','0','1','2','3'].includes(data.lod))s.lod=data.lod
  const own=controlsOf(s)
  if(!own.shieldModes&&s.shieldMode&&data.shieldMode==='active')s.shieldMode='active'
  if(own.shieldModes)own.parse(s,data)
  if(['effect',...rates.slice(1)].includes(data.cameraCadence))s.cameraCadence=data.cameraCadence
  if(rates.includes(data.cadence))s.cadence=data.cadence
  if(Object.hasOwn(shots,data.shot))s.shot=data.shot
  if(['normal','cinema'].includes(data.viewMode))s.viewMode=data.viewMode
  else if(data.shot==='fixed')s.viewMode='normal'
  if(own.panel)own.parse(s,data)
  if(validClipSeconds(data.clipSeconds))s.clipSeconds=data.clipSeconds
  updateDuration(s)
  if(data.phaseTiming&&validTiming(data.phaseTiming,authoredScore(s)))s.phaseTiming=data.phaseTiming
  return s
}
const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const persist=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
let state={...defaultState(),repeat:true},fav=new Set(),sceneFav=new Set()
try{state=parseState(load(stateKey,state));fav=new Set(load(favKey,[]));sceneFav=new Set(load(sceneFavKey,[]))}catch{}
let recent=load('eteru-threejs-vfx-recent',[])
if(!Array.isArray(recent))recent=[]
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const themeKey='eteru-vfx-follow-look'
const actorKey='eteru-vfx-actors'
const distanceKey='eteru-vfx-range-v2'
let linkedTheme=load(themeKey,true)
const filmUI=()=>linkedTheme?isFilm(state.style):true
const pic=k=>'<span class="art">'+(filmUI()?engraving(k):art(k))+'</span>'
const btn=(a,html,tip,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" '+attrs+'>'+html+'</button>'
const ib=(a,i,tip,cls='flat',attrs='')=>btn(a,icon(i),tip,cls,attrs)
const split='<span class="line"></span>'
const num=(n,d=2)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d})
const pad=id=>String(id).padStart(3,'0')
const tick=(key,val)=>key===val?icon('check'):''
const pressed=x=>'aria-pressed="'+x+'"'
let stack=[],future=[],docStack=[],docFuture=[],creativeMode=false,panel='',pop='',modal='',isPlaying=true,speed=1,t=1.7,stage,dragStart=null,toastTimer,working=false,currentDoc=null
const query=new URLSearchParams(typeof location==='undefined'?'':location.search)
const reviewing=query.get('review')==='legends'
const requestedId=Number(query.get('fx'))||(reviewing?studies[0].id:0)
if(Number.isInteger(requestedId)&&byId.has(requestedId))state=defaultState(requestedId)
if(requestedId){
  const params=new URLSearchParams(location.search),mode=params.get('mode')
  if(state.surfaceResponse)Object.assign(state,readReactions(Object.fromEntries(params),reactions[state.surfaceResponse].defaults))
  if(['auto','0','1','2','3'].includes(params.get('lod')))state.lod=params.get('lod')
  readVariation(state,params)
  if(controlsOf(state).shieldModes?.includes(mode)){
    state.shieldMode=mode;state.loop=state.repeat=!['break','raise'].includes(mode)
  }
  if(params.get('repeat')==='0')state.repeat=false
  if(params.get('repeat')==='1'||reviewing)state.repeat=true
  if(Object.hasOwn(looks,params.get('style')))Object.assign(state,applyLook(state,params.get('style')),{duration:durationFor({...state,style:params.get('style')})})
  if(['cinema','normal'].includes(params.get('view')))state.viewMode=params.get('view')
  if(Object.hasOwn(skies,params.get('scene')))state.mood=params.get('scene')
}
if(!state.loop)t=state.repeat&&!requestedId?(state.previewAt??0):0
if(state.shieldMode==='still'){t=0;isPlaying=false}
let previousFocus,dirty=false
function toast(message){
  const n=$('#notice')
  n.hidden=false;n.textContent=message
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,2500)
}
const cookingVfx=localLiveHost(globalThis.location,document)?createCookingVfx():null
const debugGizmos=createDebugGizmos()
let creativeGizmos=null,creativeStudio=null
const combinedDebugOverlay={
  group:new T.Group(),
  update(inst,tCur){
    debugGizmos.update(inst,tCur)
    creativeGizmos?.update(inst,tCur)
  }
}
combinedDebugOverlay.group.add(debugGizmos.group)
const requestedActor=new URLSearchParams(typeof location==='undefined'?'':location.search).get('actor')
let nodeGraph,debugDrawer,liveBridge,soloContext=null
let actorsEnabled=requestedActor?requestedActor!=='off':load(actorKey,false)
const actorParams=new URLSearchParams(typeof location==='undefined'?'':location.search)
let selectedWeapon=equipmentFor(state).compatible.find(k=>k===actorParams.get('weapon'))||null
let encounter=scenariosFor(state).find(k=>k===actorParams.get('scenario'))||'auto'
let combat=null,lastCombat=null
let practice=null
let previewActorMode=Object.hasOwn(PREVIEW_MODES,requestedActor)&&requestedActor!=='off'?requestedActor:'auto'
let actorDistance=Math.max(4,Math.min(24,Number(actorParams.get('distance')||load(distanceKey,DEFAULT_DISTANCE))||DEFAULT_DISTANCE))
function applyPreviewMode(){
  stage?.setPreviewActor?.(actorsEnabled?previewActorMode:'off',actorDistance,selectedWeapon,practice?'solo':encounter)
  if($('#score'))rebuildTrack()
  nodeGraph?.refresh()
  syncStudioBar()
  stage?.invalidate?.()
}
let previewDraft=null,draggingLayer=false,editVersion=0
const projects=myEffects(toast,()=>creativeStudio?.refreshProjects())
function onDragging(value){
  draggingLayer=value
  now=0
  stage?.invalidate()
}
function selectCreativeLayer(as){
  if(!as||!creativeMode)return
  creativeStudio.selectLayer(as)
  sequencer.render()
  const layer=currentDoc?.raw.layers?.find(l=>l.as===as)
  if(!layer||isPlaying)return
  const [a,b]=layer.at??[0,1],p=positionInCycle()/lengthOf()
  if(p<=a||p>=b)jumpTo(lengthOf()*(a+(b-a)*.4))
}
async function editDocument(next){
  if(creativeMode&&next.level==='composition'){
    const version=++editVersion
    const ok=await installDocument(next,{editing:version})
    if(version!==editVersion)return false
    previewDraft=null
    if(!ok)stage.getSceneInstance?.()?.previewLayers?.(currentDoc.raw.layers)
    if(ok)projects.save(currentDoc.raw)
    creativeStudio.refresh()
    stage.invalidate()
    return ok
  }
  const wasPlaying=isPlaying
  await openDocument(next,{startSec:positionInCycle(),sceneId:currentSceneId()})
  isPlaying=wasPlaying
  stage.invalidate()
  syncHud()
  creativeStudio?.refresh()
}
async function commitCreativeDoc(next,before=currentDoc?.raw){
  if(!await editDocument(next))return false
  if(before&&JSON.stringify(before)!==JSON.stringify(next)){
    docStack.push(structuredClone(before))
    if(docStack.length>48)docStack.shift()
    docFuture=[]
    $('#undo').disabled=false
    $('#redo').disabled=true
  }
  return true
}
function previewCreativeDoc(draft){
  if(!creativeMode||draft.level!=='composition')return
  previewDraft=draft
  const instance=stage.getSceneInstance?.()
  instance?.previewLayers?.(draft.layers,draft)
  if(draft.colorDirector&&draft.colorDirector.enabled!==currentDoc.raw.colorDirector?.enabled)
    instance?.recolorLive?.(draft.colorDirector)
  stage.invalidate()
}
const sequencer=createSequencer({
  onSeek:at=>jumpTo(at),
  onPreviewDoc:draft=>previewCreativeDoc(draft),
  onMutateDoc:(next,before)=>creativeMode?commitCreativeDoc(next,before):editDocument(next),
  onToggleStateLayer:(name,isMod)=>handle(isMod?'remove:'+name:'main'),
  onSelectLayer:selectCreativeLayer,
  onDragging,
  onDropLayer:(payload,fraction,index)=>creativeStudio.dropLayer(payload,fraction,index),
  onHoverLayer:as=>creativeGizmos?.setHoveredLayer(as),
  onAddLayer:()=>creativeStudio?.openShelf(true),
  getSelectedLayer:()=>creativeStudio?.selectedLayer
})
const timeline=createTimeline({hud,btn,esc,state:()=>combat?.state??state,seek:at=>combat?combat.seek(at):jumpTo(at),notify:toast,sequencer,
  change(patch){
    if(creativeMode&&currentDoc?.raw?.level==='composition'){
      const next=structuredClone(currentDoc.raw)
      if('clipSeconds' in patch)next.duration=patch.clipSeconds??next.duration
      else if('viewMode' in patch){handle('view:cinema');return}
      else next.cameraTrack={...compositionShot(next),...patch}
      commitCreativeDoc(next)
      return
    }
    if(combat||currentDoc)return
    edit(patch)
    stage.invalidate()
  },
  retime(phaseTiming,at){
    timeline.clear()
    t=at;isPlaying=false
    edit({phaseTiming})
    stage.invalidate()
  },play:at=>{
  if(combat){combat.seek(at,true);return}
  t=at;now=0;isPlaying=true;stage.invalidate();syncHud()
}})
window.addEventListener('resize',()=>timeline.resize())
const raisePanel=bindPanels($('#panels'))
nodeGraph=createNodeGraphDrawer({
  stageEl:$('#stage'),
  getDoc:()=>currentDoc,
  getState:()=>state,
  getSchedule:()=>currentDoc?.schedule,
  getTime:()=>positionInCycle(),
  getDuration:()=>lengthOf(),
  onSeek:at=>jumpTo(at),
  getPreviewBinding:()=>stage?.getPreviewBinding?.(),
  onMutateDoc:editDocument,
  onToggleStateLayer:(name,isMod)=>handle(isMod?'remove:'+name:'main'),
  onClose:()=>syncStudioBar()
})
debugDrawer=createDebugDrawer({
  stageEl:$('#stage'),
  getStage:()=>stage,
  getDoc:()=>currentDoc,
  getState:()=>state,
  getTime:()=>positionInCycle(),
  getDuration:()=>lengthOf(),
  getFps:()=>shownFPS,
  debugGizmos,
  onClose:()=>syncStudioBar()
})
const reviewStages=new WeakMap()
liveBridge=createLiveBridge({
  projects,
  stageEl:$('#stage'),
  snapshot:()=>({
    mode:creativeMode?'creative':'viewer',doc:currentDoc?.raw,
    selectedLayer:creativeMode?creativeStudio?.selectedLayer??null:null,
    playhead:+positionInCycle().toFixed(3),playing:isPlaying
  }),
  onPlayback:({action,time})=>{
    if(!creativeMode||warming||previewDraft||draggingLayer)return
    if(action==='seek'&&Number.isFinite(time))return jumpTo(time)
    if(action==='restart')return handle('restart')
    if((action==='play'&&!isPlaying)||(action==='pause'&&isPlaying))handle('toggle')
  },
  preview:async(canvas,doc,active)=>{
    const source=doc.level==='effect'?ensureCreativeComposition(doc):doc
    const resolved=await prepareDocument(source)
    if(!active())return
    const config={...state,rate:1,energy:1,clipSeconds:undefined,phaseTiming:null,duration:resolved.duration??3,
      quality:'eco',colors:resolved.palette??state.colors,viewMode:'cinema'}
    if(!reviewStages.has(canvas))reviewStages.set(canvas,createStage(canvas,config))
    const reviewStage=reviewStages.get(canvas)
    reviewStage.configureDoc(resolved,config)
    let last=-1
    return at=>{
      if(last===-1)reviewStage.resize()
      if(last!==at)reviewStage.draw(at,.04,true)
      last=at
    }
  },
  onDocument:async doc=>{
    if(warming||previewDraft||draggingLayer)return false
    if(creativeMode&&doc.level!=='scene'){
      const next=doc.level==='effect'?ensureCreativeComposition(doc):doc
      const start=!currentDoc?.raw.layers?.length&&next.layers?.length
      const applied=await commitCreativeDoc(next)
      if(applied&&start){
        t=0;isPlaying=true
        stage.reset();stage.resumeShot?.();stage.invalidate();syncHud()
      }
      return applied
    }
    if(doc.level!=='scene'){
      await enterCreative(ensureCreativeComposition(doc))
      return creativeMode
    }
    if(creativeMode)leaveCreative()
    return openDocument(doc)
  },
  cookingVfx,
  onStatusChange:()=>syncStudioBar(),
  notify:toast
})
creativeGizmos=createCreativeGizmos({
  canvas,
  overlayHost:$('#stage'),
  getStage:()=>stage,
  getDoc:()=>previewDraft?{...currentDoc,raw:previewDraft}:currentDoc,
  getSelectedLayer:()=>creativeStudio?.selectedLayer,
  getDuration:()=>lengthOf(),
  onSelectLayer:selectCreativeLayer,
  onPathChange:()=>creativeStudio?.refresh(),
  onDragging,
  notify:toast,
  onToggleSolo:as=>{
    if(!currentDoc?.raw?.layers)return
    const before=structuredClone(currentDoc.raw),next=structuredClone(currentDoc.raw)
    const target=next.layers.find(l=>l.as===as)
    if(target){target.solo=!target.solo;commitCreativeDoc(next,before)}
  },
  onSeek:at=>jumpTo(at),
  onMutateLayer:(as,mutator,opts={})=>{
    if(!currentDoc?.raw?.layers)return
    if(opts.cancelFrom){previewCreativeDoc(opts.cancelFrom);previewDraft=null;return}
    if(opts.commitFrom){
      return commitCreativeDoc(structuredClone(previewDraft??currentDoc.raw),opts.commitFrom)
    }
    const next=structuredClone(currentDoc.raw)
    const target=next.layers.find(l=>l.as===as)
    if(!target)return
    mutator?.(target)
    if(opts.preview)previewCreativeDoc(next)
    else return commitCreativeDoc(next,currentDoc.raw)
  }
})
combinedDebugOverlay.group.add(creativeGizmos.group)
creativeStudio=createCreativeStudio({
  projects,
  prepareDocument,
  pauseCamera:()=>{if(isPlaying){isPlaying=false;syncHud()}},
  previewCamera:()=>{if(state.viewMode!=='cinema')handle('view:cinema')},
  openProject:(doc,id)=>doc?enterCreative(doc,id):newCreativeProject(),
  stageEl:$('#stage'),
  getStage:()=>stage,
  getDoc:()=>currentDoc,
  getState:()=>state,
  getTime:()=>positionInCycle(),
  getDuration:()=>lengthOf(),
  gizmos:creativeGizmos,
  onDragging,
  onSelectLayer:selectCreativeLayer,
  onCommitDoc:(next,before)=>commitCreativeDoc(next,before),
  onPreviewDoc:draft=>previewCreativeDoc(draft),
  onLiveRecolor:directorSpec=>{
    stage?.getSceneInstance?.()?.recolorLive?.(directorSpec)
    stage?.invalidate?.()
  },
  onSeek:at=>jumpTo(at),
  notify:toast
})
const profiles=[
  ['x','X','https://x.com/_SunneV_','@_SunneV_'],
  ['yt','YouTube','https://www.youtube.com/@SunneV','@sunnev'],
  ['github','GitHub','https://github.com/SunneV','SunneV']
]
const repository='https://github.com/SunneV/Eteru-ThreeJS-VFX'
function releaseLink(cls='releaseMark'){
  return '<a class="'+cls+'" href="'+repository+'" target="_blank" rel="noopener noreferrer" title="Open the Eteru-ThreeJS-VFX repository">v'+version+'</a>'
}
function creatorLinks(showVersion=false){
  return (showVersion?releaseLink():'')+'<strong>SunneV</strong>'+profiles.map(([key,site,url,handle])=>{
    return '<a href="'+url+'" target="_blank" rel="noopener noreferrer" title="'+url+'" aria-label="'+site+' · '+handle+'">'+
      socialBadge(key)+'</a>'
  }).join('')
}
function renderHud(){
  canvas.setAttribute('aria-label',stage.flat?'Simplified 2D preview':'3D preview. Drag to orbit and scroll to zoom.')
  document.body.classList.toggle('cinematic',filmUI())
  oldAngle=null
  const toolButtons=Object.entries(tools).map(([k,[i,label,title]])=>
    btn('panel:'+k,pic(i)+'<span>'+label+'</span>',title||label,'','data-tool="'+k+'" aria-controls="editor" aria-expanded="false"')).join('')
  hud.innerHTML='<div class="toolbar">'+
    '<div class="wsSlot">'+workspaceNav(inScene()?'scenes':'effects')+'</div>'+sceneLooks()+
    '<nav aria-label="Tools" class="paper bar tools">'+toolButtons+
    '<div class="edits">'+split+ib('undo','undo','Undo (Ctrl+Z)','','id="undo"')+ib('redo','redo','Redo (Ctrl+Y)','','id="redo"')+'</div></nav>'+
    '<div class="paper bar actions">'+
    btn('railToggle',icon('rail')+'<span>Effects</span>','Effect list','','id="railToggle" aria-controls="rail"')+split+
    btn('jsIndex',icon('code')+'<span>JS</span>','JavaScript catalog (J)','codeIndex')+
    ib('help','help','About & shortcuts (?)','help')+ib('full',document.fullscreenElement?'exit':'full','Fullscreen (F)','','id="full"')+
    btn('export',icon('download')+'<span>Export</span>','Export or load a project','green export','aria-haspopup="dialog"')+'</div></div>'+
    '<div class="paper bar" id="studioProBar" aria-label="Studio Pro tools">'+
      btn('crTrack:effect',icon('layers')+'<span>Effect</span>','Effect tracks','crTrackTab','id="crEffectTab"')+
      btn('crTrack:camera',icon('film')+'<span>Camera</span>','Camera timeline','crTrackTab','id="crCameraTab"')+
      btn('toggleActor','Actors','Preview choreography','','id="actorToggle" aria-pressed="true"')+
      btn('context','Context','Choose equipment and motion','','id="actorPreview"')+
      (manualControlEnabled?btn('practice','Play · WASD','Control the actor with WASD','','id="practiceToggle"'):'')+split+
      btn('drawer:nodes','<span>Nodes</span>','Node Graph Inspector (N)','','id="btnNodes" aria-pressed="false"')+
      btn('nleMode','<span>NLE</span>','Multi-Track NLE Sequencer (T)','','id="btnSequencer" aria-pressed="false"')+
      btn('drawer:debug','<span>Debug</span>','Live Debugger & 3D Gizmos (D)','','id="btnDebug" aria-pressed="false"')+
      btn('openCreativeCurrent',icon('wand')+'<span>Creative</span>','Open in VFX Studio Creative (Shift+C)','','id="btnCreativeOpen" aria-pressed="false"')+
      btn('spellReview','<span>Review 9</span>','Review the nine Arcane Forms','','aria-controls="spellReview"')+
      (liveBridge.available?btn('liveToggle','<i class="liveDotMini"></i><span>Live</span>','Live MCP Sync (Shift+L)','','id="btnLive" aria-pressed="false"')+
        btn('liveHelp','?','Connect an AI assistant via MCP','','id="btnLiveHelp" aria-label="Connect an AI assistant via MCP"'):'')+
    '</div>'+
    '<div class="paper shieldHealth" id="shieldHealth" hidden></div>'+
    '<div class="paper bar" id="soloBanner" hidden></div>'+
    '<div class="paper bar cameraBar">'+
      '<div class="paper bar seedBar" role="group" aria-label="Effect variation">'+
      '<label>Seed <input class="inp" id="quickSeed" type="number" inputmode="numeric" min="0" max="4294967295" step="1"></label>'+
      btn('seed',icon('dice')+'<span>Roll</span>','New seed and replay','green')+
      ib('variationLink','link','Copy variation link')+'</div>'+
      '<div id="viewSwitch" role="group" aria-label="Camera mode"></div>'+split+
    ib('out','minus','Zoom out (−)','')+ib('resetView','focus','Reset camera (0)','')+ib('in','plus','Zoom in (+)','')+'</div>'+
    (manualControlEnabled?'<div id="practiceHud" class="paper bar" hidden><b>WASD</b> Move · <b>Click</b> Attack · <b>Hold</b> Charge <span id="practiceStatus"></span>'+
    btn('practice','Exit · Esc','Exit practice','action')+'</div>':'')+
    timeline.template()+
    '<div class="paper bar statusBar">'+
    btn('panel:wind',compass()+'<span id="force"></span>','Wind direction and speed','windReadout')+split+
    btn('quality','<span id="qualityLabel">Auto</span>'+icon('chevron'),'Render quality','','id="quality"')+split+
    btn('panel:tech',icon('pulse')+'<span id="metrics">LOD</span>','Performance and refresh rate','','data-tool="tech" aria-controls="editor"')+'</div>'
  timeline.connect()
  if(!$('#creatorMark')){
    $('#stage').insertAdjacentHTML('beforeend',
      '<aside id="creatorMark" class="creatorLinks" aria-label="Creator and version">'+creatorLinks(true)+'</aside>')
  }
  syncHud()
}
function syncStudioBar(){
  const bn=$('#btnNodes'),bs=$('#btnSequencer'),bd=$('#btnDebug'),bl=$('#btnLive')
  const actorSelect=$('#actorPreview')
  const practiceButton=$('#practiceToggle')
  if(practiceButton){
    const type=stage.getPreviewBinding?.()?.profile.action
    practiceButton.hidden=!!currentDoc||!['melee','archery','cast','summon','throw','ground','movement'].includes(type)
    practiceButton.setAttribute('aria-pressed',String(!!practice))
    $('#practiceHud').hidden=!practice
  }
  const actorToggle=$('#actorToggle')
  if(actorToggle){
    actorToggle.hidden=!!currentDoc||stage.flat===true
    actorToggle.setAttribute('aria-pressed',String(actorsEnabled))
    actorToggle.textContent='Actors '+(actorsEnabled?'ON':'OFF')
  }
  if(actorSelect){
    actorSelect.hidden=!!currentDoc||stage.flat===true
    const plan=stage?.getPreviewBinding?.()
    const label=plan?(previewActorMode==='auto'?plan.profile.label:PREVIEW_MODES[previewActorMode]):'Context'
    const weapon=plan?.rig.weapon
    actorSelect.innerHTML=(weapon?equipmentIcon(weapon):icon('layers'))+'<span>'+esc(label)+'</span>'
    actorSelect.title=weapon?EQUIPMENT_LABELS[weapon]+' · Choose equipment and motion':'Try with an actor'
  }
  if(bn)bn.setAttribute('aria-pressed',String(Boolean(nodeGraph?.open)))
  if(bs)bs.setAttribute('aria-pressed',String(Boolean(timeline?.nle&&!timeline?.compact)))
  if(bd)bd.setAttribute('aria-pressed',String(Boolean(debugDrawer?.open)))
  const bcr=$('#btnCreativeOpen')
  if(bcr)bcr.setAttribute('aria-pressed',String(Boolean(creativeMode)))
  if(bl){
    bl.setAttribute('aria-pressed',String(Boolean(liveBridge?.popOpen)))
    bl.dataset.liveState=liveBridge?.state||'disconnected'
    const count=liveBridge?.pending||0
    bl.querySelector('span').textContent=count?'Live · '+count:liveBridge?.state==='cooking'?'AI working':'Live'
  }
  const drawer=!!(nodeGraph?.open||debugDrawer?.open||liveBridge?.popOpen)
  $('#crEffectTab')?.setAttribute('aria-pressed',String(!drawer&&timeline.nle))
  $('#crCameraTab')?.setAttribute('aria-pressed',String(!drawer&&!timeline.nle))
  document.body.classList.toggle('crAux',creativeMode&&drawer)
}
function syncHud(light=false){
  review.sync(currentDoc?null:state.id)
  document.body.classList.toggle('cinematic',filmUI())
  document.body.dataset.look=linkedTheme?state.style:'cinematic'
  document.body.classList.toggle('documentView',!!currentDoc)
  document.body.classList.toggle('sceneView',inScene())
  if(!light){
    const s=state,on=fav.has(s.id)
    const sb=$('#soloBanner')
    if(sb){
      sb.hidden=!soloContext
      if(soloContext?.scene){
        const {scene,start,partLabel}=soloContext
        sb.innerHTML='<span class="soloTag">Solo</span><span class="soloName">'+esc(partLabel)+'</span>'+
          btn('sceneEffectsBack',icon('left')+' Scene effects','Return to the list','seg')+
          btn('playScene:'+scene+':'+start,icon('play')+' In scene','Play with all effects and actors','seg')
      }else if(soloContext){
        sb.innerHTML='<span class="soloTag">Solo Part</span><span class="soloName" title="'+esc(soloContext.partLabel)+'">'+esc(soloContext.partLabel)+'</span>'+
          btn('soloBack',icon('left')+'<span>Back to #'+soloContext.parentId+'</span>','Return to full preset','seg')+
          btn('soloGraph','⑂ Graph','Return to Component Graph','seg')
      }else sb.innerHTML=''
    }
    const group=$('#viewSwitch')
    const sceneView=inScene()
    const mode=creativeMode?'creative':sceneView?'scenes':'effects'
    document.body.dataset.workspace=mode
    if($('#hud .wsDock').dataset.mode!==mode)$('#hud .wsSlot').innerHTML=workspaceNav(mode)
    for(const choice of hud.querySelectorAll('[data-scene-look]'))choice.setAttribute('aria-pressed',String(choice.dataset.sceneLook===s.style))
    const scene=sceneView?stage?.getSceneInstance?.():null
    const mist=hud.querySelector('.sceneMist')
    mist.hidden=scene?.mistEnabled===undefined
    mist.setAttribute('aria-pressed',String(!!scene?.mistEnabled))
    const classic=scene?.classicActors
    const outfits=hud.querySelector('.actorLooks')
    outfits.hidden=classic===undefined
    if(!outfits.hidden)for(const button of outfits.querySelectorAll('[data-costume]')){
      button.setAttribute('aria-pressed',String((button.dataset.costume==='classic')===classic))
    }
    const quickSeed=$('#quickSeed')
    if(quickSeed&&document.activeElement!==quickSeed)quickSeed.value=s.seed
    const viewKey=s.viewMode+'-'+sceneView
    if(group.dataset.key!==viewKey){
      group.dataset.key=viewKey
      group.innerHTML=[['normal','eye',sceneView?'Side view':'Normal'],['cinema','film','Cinematic']].map(([k,symbol,title])=>
        btn('view:'+k,icon(symbol)+'<span>'+title+'</span>',title+' (C)',s.viewMode===k?'green':'',pressed(s.viewMode===k))).join('')
    }
    const [label,desc]=currentDoc?[currentDoc.raw.name||'Scene',currentDoc.raw.description||currentDoc.raw.level]:names(s)
    const current=currentDoc?label:controlsOf(s).count?label.replace(/\s*×\d+$/,'')+' ×'+s.count:label
    const playback=currentDoc?currentDoc.raw.level:(s.shieldMode==='still'?'Static':s.loop?'Loop':'One-shot')
    const info=currentDoc?playback:'#'+pad(s.id)+' · '+playback
    $('#now').innerHTML=creativeMode?btn('renameProject','<span class="words"><b>'+esc(current)+'</b></span>'+icon('pencil'),'Rename project · '+current,'summary'):
    btn(sceneView?'scenes':'catalog','<span class="words"><b>'+esc(current)+'</b><small>'+info+'</small></span>',current+' · '+info+' — '+desc,'summary')+
    btn('fav',icon('star',on),on?'Remove from favorites':'Add to favorites','fav',pressed(on))
    rail.sync()
    $('#shieldHealth').hidden=!!currentDoc||!controlsOf(s).active?.(s)||s.main===false||['passive','crowd'].includes(stage.getPreviewBinding?.()?.scenario)
    $('#qualityLabel').textContent=qualityLabels[s.quality]
    $('#speed').innerHTML=num(speed)+'×'+icon('chevron')
    const toggle=$('#toggle')
    const replay=!s.repeat&&!isPlaying&&t>=lengthOf()
    const action=isPlaying?'Pause (Space)':replay?'Replay (Space)':'Play (Space)'
    toggle.title=action;toggle.setAttribute('aria-label',action)
    toggle.innerHTML=icon(isPlaying?'pause':replay?'restart':'play')
    $('#undo').disabled=creativeMode?!docStack.length:!stack.length;$('#redo').disabled=creativeMode?!docFuture.length:!future.length
  }
  $('#force').textContent=num(state.wind,1)+' m/s'
  updateCompass()
  rebuildTrack();stats();syncStudioBar()
}
let oldAngle=null
function updateCompass(){
  const angle=(stage?.azimuth()||0)*(180/Math.PI)
  if(oldAngle===angle+'-'+state.direction)return
  oldAngle=angle+'-'+state.direction
  $('#rose').style.transform='rotate('+angle+'deg)'
  $('#needle').style.transform='rotate('+(state.direction+angle)+'deg)'
}
function saveChange(before){
  if(JSON.stringify(before)===JSON.stringify(state))return
  stack.push(before);if(stack.length>64)stack.shift();future=[]
  if(!inScene())persist(stateKey,state)
}
function refresh(keep=false){
  dirty=false
  if(currentDoc){
    const instance=stage.configureDoc?.(currentDoc.resolved,state,null,true)
    if(soloContext?.scene)instance?.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
    now=0
    if(document.body.classList.contains('cinematic')!==filmUI())renderHud()
    else syncHud()
    if(panel&&!keep)renderPanel()
    return
  }
  if(!creativeMode&&!combat)syncVariation(state)
  updateDuration(state)
  if(state.shieldMode==='still'){isPlaying=false;t=0}
  if(!state.repeat&&t>=lengthOf()){t=0;isPlaying=true}
  stage.configure(state)
  if(document.body.classList.contains('cinematic')!==filmUI())renderHud()
  else syncHud()
  if(panel&&!keep)renderPanel()
}
function collectDocKinds(node,out=new Set(['classic'])){
  if(!node||typeof node!=='object')return out
  if(node.render?.kind)out.add(node.render.kind)
  for(const x of [...(node.layers??[]),...(node.actors??[])]){
    if(x.effect)collectDocKinds(x.effect,out)
    if(x.composition)collectDocKinds(x.composition,out)
  }
  for(const lk of node.links??[])if(lk.spawn?.effect)collectDocKinds(lk.spawn.effect,out)
  return out
}
async function openDocument(doc,options={}){
  if(warming)return false
  const {entry}=options
  if(!entry&&doc.level!=='scene')return installDocument(doc,options)
  warming=true
  sound.stop()
  try{
    const name=entry?.name??doc?.name
    return await withSceneLoader($('#loader'),{name,entry},async progress=>{
      const source=entry?await readScene(entry):doc
      return installDocument(source,options,progress)
    })
  }finally{
    warming=false
    now=0
  }
}
async function prepareDocument(doc,localLibrary){
  const check=validateDocument(doc)
  if(!check.ok)throw Error('Invalid document: '+check.errors[0].path+' '+check.errors[0].message)
  const loadRef=async ref=>{
    const m=String(ref).match(/^(fx:|key:|comp:|scene:|draft:)?(.+)$/)
    if(!m)return null
    if(m[1]==='fx:'||/^\d+$/.test(ref)){
      const rec=byId.get(Number(m[2]))
      return rec?toDoc(rec,{key:packKeyOf(rec)+':'+slug(rec.short)}):null
    }
    if(m[1]==='key:'){
      const id=idOfKey(m[2]),rec=id?byId.get(id):null
      return rec?toDoc(rec,{key:m[2]}):null
    }
    if(localLibrary){
      const d=await localLibrary.get(ref)
      if(d)return d
    }
    const ext=m[1]==='scene:'?'.scene.json':'.composition.json'
    const folder=m[1]==='scene:'?'scenes':'examples'
    const res=await fetch('./'+folder+'/'+m[2]+ext)
    return res.ok?res.json():null
  }
  const resolved=await resolveDocument(doc,loadRef,{look:state.style})
  await ensureKinds([...collectDocKinds(resolved)])
  return resolved
}
async function installDocument(doc,{localLibrary,startSec=0,entry,sceneId=entry?.id,editing=0},progress){
  let resolved
  try{resolved=await prepareDocument(doc,localLibrary)}
  catch(error){toast(error.message);return false}
  if(editing&&(!creativeMode||editing!==editVersion))return false
  if(!editing)liveBridge?.projectChanged()
  const isScene=resolved.level==='scene'
  if(practice)endPractice()
  if(isScene){
    if(!inScene()){
      effectSession=snapshot()
      panel=''
      nodeGraph.setOpen(false);debugDrawer.setOpen(false)
    }
    if(currentDoc?.raw.name!==doc.name){stack=[];future=[]}
    soloContext=null
  }
  if((!currentDoc||isScene)&&rail.visible)rail.toggle(false)
  const progressBefore=editing?positionInCycle()/lengthOf():0
  currentDoc={raw:structuredClone(doc),resolved,sceneId}
  state={...state,rate:1,energy:1,clipSeconds:undefined,phaseTiming:null,short:resolved.name||'Scene',name:resolved.description||resolved.name||'Scene',
    duration:resolved.duration??6,loop:Boolean(resolved.loop),
    repeat:creativeMode&&!isScene?(!editing||state.repeat):Boolean(resolved.loop),
    colors:resolved.palette??state.colors,viewMode:isScene?(['normal','side'].includes(actorParams.get('view'))?'normal':'cinema'):state.viewMode}
  const instance=stage.configureDoc?.(resolved,state,null,creativeMode||!!editing)
  if(creativeMode&&!editing&&doc.cameraTrack?.eye)stage.setShot?.(compositionShot(doc),true)
  // Reuse the renderer's schedule, including its actor and socket solver.
  currentDoc.schedule=isScene?instance?.schedule??compileSceneCore(resolved):null
  if(editing){
    t=Math.min(lengthOf()-.000015,progressBefore*lengthOf())
    stage.invalidate()
    syncHud()
    return true
  }
  if(isScene||resolved.level==='composition')timeline.setNle(true)
  timeline.clear()
  t=startSec>0?Math.min(lengthOf()-.000015,startSec):0
  if(isScene)await stage.prewarm?.(progress,t)
  isPlaying=true;now=0
  stage.invalidate?.()
  syncHud();renderPanel()
  nodeGraph.refresh();debugDrawer.refresh()
  return true
}
function restoreClipPosition(before,progress){
  if(before.id===state.id&&before.clipSeconds!==state.clipSeconds){
    t=Math.min(progress,1-1e-8)*lengthOf(state)
    now=0
  }
}
function edit(patch,keep=false){
  const before=state
  const progress=positionInCycle()/lengthOf()
  state=patch.id?patch:{...state,...patch}
  if(currentDoc)state.duration=currentDoc.resolved.duration
  else{
    updateDuration(state)
    restoreClipPosition(before,progress)
  }
  if(state.phaseTiming&&!validTiming(state.phaseTiming,authoredScore(state)))state.phaseTiming=null
  saveChange(before);refresh(keep)
}
let pickSeq=0,warming=false
function applySelected(id,keepVariant=false,fromRail=false,reviewingSpell=false){
  if(practice)endPractice()
  if(inScene()&&effectSession){
    sceneSession=snapshot()
    ;({state,stack,future}=effectSession)
    timeline.setNle(effectSession.nle)
    effectSession=null
  }
  const lastMode=previewActorMode
  currentDoc=null
  timeline.clear()
  if(id!==state.id){
    if(!scenariosFor(byId.get(id)).includes(encounter))encounter='auto'
    if(!(previewActorMode==='sumi'&&id===idOfKey('classic:katana-draw'))&&!compatibleModes(byId.get(id)).includes(previewActorMode))previewActorMode='auto'
    if(!equipmentFor(byId.get(id)).compatible.includes(selectedWeapon))selectedWeapon=null
    stage.setPreviewActor?.('off')
  }
  const next=selectionState(id,reviewingSpell)
  if(keepVariant){
    if(state.clipSeconds)next.clipSeconds=state.clipSeconds
    for(const key of [...kindKeys,'density','rate','turbulence','scale','height','repeat','count','interval','pattern','realm','depth','aperture']){
      if(key in next&&key in state&&(key!=='repeat'||state.loop===next.loop))next[key]=state[key]
    }
  }
  soloContext=null
  closeModal()
  t=0;isPlaying=true
  recent=[id,...recent.filter(n=>n!==id)].slice(0,40);persist('eteru-threejs-vfx-recent',recent)
  if(panel==='params'&&state.kind!==next.kind&&innerWidth<720&&!keepVariant)panel=''
  if(!fromRail&&(controlsOf(next).panel||next.shieldMode||keepVariant))panel='params'
  if(next.shieldMode==='still')isPlaying=false
  edit(next);stage.invalidate()
  if(actorsEnabled||lastMode!==previewActorMode)applyPreviewMode()
  debugGizmos.setDocument(null,null,state)
  sequencer.setData({doc:null,schedule:null,state,duration:lengthOf()})
  nodeGraph.refresh();debugDrawer.refresh()
  if(reviewingSpell)review.open(id)
}
function selectionState(id,reviewingSpell){
  const next=defaultState(id)
  sceneParams.forEach(k=>next[k]=state[k])
  if(reviewingSpell)next.repeat=true
  updateDuration(next)
  return next
}
let previewTicket=0
function anticipate(id,study=false){
  const ticket=++previewTicket
  const rec=byId.get(id)
  if(!rec||working||currentDoc||combat||state.id===id)return
  setTimeout(async()=>{
    if(ticket!==previewTicket)return
    try{
      await ensureKinds([rec.kind,...(rec.mods||[])])
      if(ticket===previewTicket&&!working&&!currentDoc&&!combat&&!actorsEnabled)
        stage.preparePreview?.(selectionState(id,study))
    }catch{ /* A real selection retries and surfaces the loading error. */ }
  },80)
}
function selectEffect(id,keepVariant=false,fromRail=false,reviewingSpell=false){
  previewTicket++
  const seq=++pickSeq
  const rec=byId.get(id)
  const needed=rec?[rec.kind,...(rec.mods||[]),'classic']:['classic']
  if(areKindsLoaded(needed)){applySelected(id,keepVariant,fromRail,reviewingSpell);return}
  toast('Loading '+rec.kind+'…')
  ensureKinds(needed).then(()=>{if(seq===pickSeq)applySelected(id,keepVariant,fromRail,reviewingSpell)}).catch(e=>toast('Failed to load effect: '+e.message))
}
function undo(redo=false){
  if(creativeMode&&currentDoc?.raw){
    const from=redo?docFuture:docStack,to=redo?docStack:docFuture
    if(!from.length)return
    to.push(structuredClone(currentDoc.raw))
    const target=from.pop()
    editDocument(target)
    return
  }
  const from=redo?future:stack,to=redo?stack:future
  if(!from.length)return
  const before=state,progress=positionInCycle()/lengthOf()
  to.push(state);state=from.pop()
  if(!currentDoc)restoreClipPosition(before,progress)
  if(!inScene())persist(stateKey,state)
  refresh()
}
function display(key){
  const v=state[key],unit=rangeFor(state,key)[4]
  return num(unit==='%'?v*100:v,key==='interval'?3:2)+unit
}
function range(key,custom){
  let [label,min,max,step]=rangeFor(state,key)
  if(key==='rate'&&state.clipSeconds){
    min=Math.min(min,state.rate)
    max=Math.max(max,state.rate)
    step='any'
  }
  return '<div class="field"><div class="row"><label for="f-'+key+'">'+(typeof custom==='string'?custom:label)+'</label><output id="o-'+key+'">'+display(key)+'</output></div><input id="f-'+key+'" data-key="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'" style="--pct:'+((state[key]-min)/(max-min)*100)+'%"></div>'
}
function choose(field,map){
  return '<div class="stack">'+Object.entries(map).map(([k,[name,i]])=>btn('set:'+field+':'+k,pic(i)+name+tick(k,state[field]),name,'choice'+(k===state[field]?' selected':''),pressed(k===state[field]))).join('')+'</div>'
}
function segments(field,map){
  return '<div class="row" style="gap:6px">'+Object.entries(map).map(([k,v])=>btn('set:'+field+':'+k,v,v,'seg'+(state[field]===k?' active':''),pressed(state[field]===k))).join('')+'</div>'
}
function layer(label,i,on,act){
  return btn(act,pic(i)+'<b>'+esc(label)+'</b>'+icon(on?'eye':'off'),(on?'Hide · ':'Show · ')+label,'layer'+(on?'':' muted'),pressed(on))
}
function renderPanel(){
  const s=state
  editor.hidden=!panel
  document.body.classList.toggle('editing',!!panel)
  document.querySelectorAll('[data-tool]').forEach(el=>{
    el.setAttribute('aria-expanded',el.dataset.tool===panel?'true':'false')
  })
  if(!panel){editor.innerHTML='';return}
  const [image,label,title]=panel==='tech'?tech:tools[panel]
  let body=''
  if(panel==='tech')body=performancePanel()
  if(panel==='camera')body=cameraPanel(s,{range,optionsList,btn,icon,audio:sound.enabled})
  if(panel==='params')body=(!currentDoc&&actorsEnabled&&stage.getPreviewBinding?.()?
    section('choreography','Choreography',actionPicker(s,previewActorMode,selectedWeapon,actorDistance,esc,encounter,true)):'')+
    specific(s,{range,optionsList,volleyOptions})+
    paramsContent(s,{range,optionsList,btn,icon,esc,segments,undoRedo:[ib('undo','undo','Undo','flat',stack.length?'':'disabled'),ib('redo','redo','Redo','flat',future.length?'':'disabled')]})
  if(panel==='style')body=btn('linkTheme','Match interface to style · '+(linkedTheme?'ON':'OFF'),'Match interface to style','action themeSwitch',pressed(linkedTheme))+
    styleOptions(s,{btn,icon,range,choose,modes,section,pic,cadence:cadencePicker(s,optionsList)})
  if(panel==='colors')body=roseEditor(s,btn,paletteMarkup(s.colors,undefined,editorPalette.mode))
  if(panel==='wind')body=['wind','direction','gusts'].map(range).join('')+'<div class="grid">'+Object.entries({'0':'Calm','2.4':'Breeze','7':'Gale','15':'Storm'}).sort((a,b)=>a[0]-b[0]).map(([k,v])=>btn('air:'+k,v,v,'seg'+(s.wind===+k?' active':''))).join('')+'</div>'
  if(panel==='scene')body=section('sky','Background and lighting',choose('mood',skies)+(s.mood!=='none'?layer('Ground platform','stones',s.platform,'platform'):''))+
    btn('panel:tech',icon('grid')+'Performance · LOD · Hz','LOD','action')+btn('hide',icon('eye')+'Hide interface','Hide interface (H)','action')
  if(panel==='layers'){
    if(currentDoc){
      const d=currentDoc.resolved,list=d.level==='scene'?d.actors:d.layers
      const sched=currentDoc.schedule
      const barrierName=d.outcome?.barrier
      const barrierActor=barrierName?d.actors?.find(a=>a.as===barrierName):null
      const strengthVal=barrierActor?.effect?.render?.params?.strength??barrierActor?.composition?.inputs?.strength?.value??1.0
      body='<div class="stack">'+list.map(x=>'<div class="layer"><b>'+esc(x.as)+'</b><small>'+(x.at?x.at.map(n=>n.toFixed(2)).join('–'):'0–1')+(x.spawn?' · ×'+x.spawn.count:'')+'</small></div>').join('')+'</div>'+
        (sched?.outcome?.rule==='integrity'&&barrierActor?
          '<div class="field"><div class="row"><label for="docBarrierStrength">Barrier strength ('+esc(barrierName)+')</label><output id="o-barrierStrength">'+strengthVal.toFixed(2)+'</output></div>'+
          '<input id="docBarrierStrength" type="range" min="0.3" max="3.0" step="0.05" value="'+strengthVal+'"></div>'+
          '<p class="hint">Outcome: <b>'+esc(sched.outcome.result.toUpperCase())+'</b>'+(sched.outcome.breakAt!=null?' (breaks at '+sched.outcome.breakAt.toFixed(2)+' s)':' (holds · dmg '+sched.outcome.maxDamage+')')+'</p>':
          '<p class="hint">Document level: '+esc(d.level)+' · '+list.length+' entries.</p>')
    }else{
      let list=Object.entries(extra).filter(([k])=>k!==s.kind&&!s.mods.includes(k))
      body='<div class="stack">'+layer(names(s)[0],artFor(s),s.main,'main')+s.mods.map(k=>layer(extra[k][0],extra[k][1],true,'remove:'+k)).join('')+'</div>'+
      (s.mods.length<6?'<div class="row" style="gap:8px"><select id="extra" aria-label="Additional layer">'+list.map(([k,[v]])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+btn('add',icon('plus')+'Add','Add layer','action green')+'</div>':'')+'<p class="hint">Combine up to six additional layers. Click an added layer to remove it.</p>'
    }
  }
  const previous=editor.dataset.panel===panel?editor.scrollTop:0
  editor.dataset.panel=panel
  editor.innerHTML='<header title="Drag to move · Double-click to reset">'+icon('grip')+pic(image)+'<h2>'+(title||label)+'</h2>'+ib('resetPanel','restart','Reset section settings')+ib('closePanel','close','Close panel')+'</header><div class="content">'+body+'</div>'
  editor.scrollTop=previous;stats()
}
function resetPanel(){
  if(panel==='style'){edit(looks[state.style]);return}
  if(panel==='params'&&state.shieldMode){isPlaying=!!controlsOf(state).shieldModes;t=0}
  const initial=defaultState(state.id)
  let fields={camera:['viewMode','shot','travel','shake','smoothing','cadence','cameraCadence'],tech:['hz','lod','quality'],params:[...kindKeys,'cadence',...(state.shieldMode?['shieldMode','repeat','loop']:[]),'realm','aperture','depth','force','damage','finish','branches','voltage','width','shockRadius','spall','impactX','impactY','interval','count','pattern',...Object.keys(defaults).filter(k=>k!=='main'),'seed'],style:['style','exposure','heat','lightingPower','bloom'],colors:['colors','leafPalette','auraPalette','roseIce'],wind:['wind','direction','gusts'],scene:['mood','platform'],layers:['main','mods']}[panel]
  if(panel==='camera')fields.push('impactBlur','holdMs')
  if(panel==='params')fields.push(...controlsOf(state).extraKeys??[],'clipSeconds')
  edit(Object.fromEntries(fields.filter(k=>k in initial||k==='impactZ'||k==='clipSeconds').map(k=>[k,initial[k]])))
}
function closePop(){pop='';menu.replaceChildren()}
function showPhases(){
  if(pop==='phases'){closePop();return}
  pop='phases'
  const span=lengthOf(),marks=activeMarks,takes=currentDoc?[]:shotList(state)
  menu.innerHTML='<div class="paper menu phases"><div class="phaseHead"><b>Timeline</b><span>'+timecode(span)+'</span></div>'+
    marks.map(([v,label],i)=>btn('jump:'+i,'<span>'+esc(label)+'</span><b>'+markTime(span*v)+' – '+timecode(span*(marks[i+1]?.[0]??1))+'</b>',label,'flat'+(i===lastPhase?' on':''))).join('')+
    (takes.length?'<div class="phaseHead"><b>Shots</b></div>'+takes.map(([a,label],i)=>btn('take:'+i,'<span>'+esc(label)+'</span><b>'+timecode(onRoll(state,cameraCue(state,a))*span)+'</b>',label,'flat')).join(''):'')+
    (!currentDoc&&contacts(state).length?'<div class="hitList">'+contacts(state).map((e,i)=>btn('contact:'+i,'<span>'+eventLabel(e)+'</span><b>'+timecode(displayedCue(state,e.at,poseRate(state))*span)+'</b>',eventLabel(e),'flat')).join('')+'</div>':'')+
    '<div class="row">'+btn('frameBack',icon('left')+'Frame','Previous frame','flat')+btn('frameNext','Frame'+icon('right'),'Next frame','flat')+'</div></div>'
  const el=menu.firstElementChild,box=$('#phaseName').getBoundingClientRect()
  el.style.left=Math.max(9,Math.min(innerWidth-el.offsetWidth-9,box.x+box.width/2-el.offsetWidth/2))+'px'
  el.style.top=Math.max(7,Math.min(innerHeight-el.offsetHeight-7,box.y<innerHeight/2?box.bottom+15:box.y-el.offsetHeight-10))+'px'
}
function openPop(name){
  if(pop===name){closePop();return}
  pop=name
  const speedOptions=[.1,.25,.5,1,1.5,2].map(n=>[n,num(n)+'×'])
  const options=name==='speed'?speedOptions:Object.entries(qualityLabels)
  const current=name==='speed'?(combat?.speed??speed):state.quality
  menu.innerHTML='<div class="menu paper">'+options.map(([k,label])=>btn('pick:'+name+':'+k,label+tick(k,current),label,'flat'+(k===current?' on':''),pressed(k===current))).join('')+'</div>'
  const el=menu.firstElementChild,rect=$('#'+name).getBoundingClientRect()
  el.style.left=Math.min(window.innerWidth-el.offsetWidth-12,Math.max(12,rect.x+rect.width/2-el.offsetWidth/2))+'px'
  el.style.top=Math.max(7,rect.top-el.offsetHeight-9)+'px'
}
function showModal(type,title,image,html,footer=''){
  if(modal==='sceneFx')sceneEffects.close()
  sound.stop()
  $('#notice').hidden=true
  if(!modal)previousFocus=document.activeElement
  closePop()
  modal=type
  curtain.hidden=false
  dialog.className='paper '+type
  const badge=type==='workspaces'?'':type==='exports'||type==='delivery'?icon(image):pic(image)
  const content='<header>'+badge+'<h2 id="modalName">'+title+'</h2>'+(type==='catalog'?'<span class="count"></span>':'')+ib('close','close','Close')+'</header>'+html
  dialog.innerHTML=footer?'<div class="paper workspaceWindow">'+content+'</div>'+footer:content
  dialog.scrollTop=0
  $('#dialog button')?.focus({preventScroll:true})
}
function closeModal(){
  if(!modal||working)return
  if(modal==='sceneFx')sceneEffects.close()
  modal='';curtain.hidden=true;dialog.innerHTML=''
  previousFocus?.focus?.({preventScroll:true})
}
registerSections(editor)
const getCurrent=()=>({state:currentDoc?{...state,id:null}:state,fav,recent})
const rail=createRail({root:$('#rail'),getCurrent,esc,btn,anticipate,select:(id,gear)=>gear?startContext(id,true,'auto',gear):selectEffect(id,false,true),icon})
for(const name of ['pointerover','focusin'])$('#panels').addEventListener(name,e=>{
  const row=e.target.closest('[data-rail-id],[data-study]')
  if(!row||row.contains(e.relatedTarget))return
  const study=row.dataset.study
  if(study!==undefined)anticipate(studies[+study].id,true)
  else anticipate(+row.dataset.railId)
})
const review=createSpellReview({root:$('#spellReview'),notify:toast,choose:id=>selectEffect(id,false,true,true),
  seek:phase=>jumpTo(onRoll(state,phase)*lengthOf()),replay:()=>handle('restart')})
const media=delivery({btn,icon,esc,showModal,dialog})
const jsIndex=createJsIndex({dialog,btn,showModal,getCurrent,esc,icon,toast})
const frames3d=createGallery({dialog,btn,showModal,esc})
const library=createLibrary({dialog,btn,showModal,getCurrent:()=>({state,fav,recent}),esc,artFor})
const sceneEffects=createSceneEffects({dialog,showModal,esc})
const markTime=x=>Number(x).toFixed(2)
const frameStep=()=>Number(state.cadence)>0?1/(Number(state.cadence)*state.rate*state.energy):state.cadence==='auto'&&state.style==='toon'?1/(15*state.rate*state.energy):1/(state.hz||60)
const lengthOf=(s=state)=>s.clipSeconds??(s===state&&!currentDoc&&actorsEnabled?stage?.getPreviewBinding?.()?.previewDuration??s.duration:s.duration)/(s.energy*s.rate)
const positionInCycle=()=>state.repeat?t%lengthOf():Math.min(lengthOf(),t)
let activeMarks=[],lastReadout=0,lastPhase=-1,frames=0,elapsedMS=0,shownFPS=0
function rebuildTrack(){
  activeMarks=timeline.rebuild(state,lengthOf(),currentDoc?.raw)
  sequencer.setData({doc:currentDoc,schedule:currentDoc?.schedule,state,duration:lengthOf()})
  debugGizmos.setDocument(currentDoc?.resolved??currentDoc?.raw,currentDoc?.schedule,state)
  updateTrack()
}
function updateTrack(){
  const current=positionInCycle(),span=lengthOf()
  if(creativeMode)creativeStudio.updateWindow?.()
  if(controlsOf(state).status&&!$('#shieldHealth').hidden)shotStatus(state,sourceSeconds(state,current),$('#shieldHealth'))
  lastPhase=activeMarks.findLastIndex(([p])=>p<=current/span)
  timeline.sync(state,current,span,isPlaying)
  nodeGraph.sync()
  debugDrawer.sync()
}
function jumpTo(seconds){
  isPlaying=false
  if(creativeMode)stage.resumeShot?.()
  t=Math.min(lengthOf()-.000015,Math.max(0,seconds))
  stage.invalidate();syncHud()
}
function optionsList(map,selected){
  return Object.entries(map).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(selected)===v?'selected':'')+'>'+esc(n)+'</option>').join('')
}
function volleyOptions(){
  if(!controlsOf(state).panel)return ''
  return shotControls(state,{range,btn,span:lengthOf(),encounter:actorsEnabled&&!currentDoc?encounter:'solo'})
}
const editorPalette=bindPalette(editor,{
  read:()=>state.colors,
  preview(colors){state={...state,colors};dirty=true},
  commit(colors){saveChange({...state,colors});refresh(true)}
})
function stats(){
  const d=stage.stats?.()
  if(!d)return
  const summary=(isPlaying?(shownFPS||'…')+' FPS':'Paused')+' · '+(stage.flat?'2D':'LOD '+d.lod)
  const txt=summary+(state.hz?' · '+state.hz+' Hz':'')
  $('#metrics').textContent=summary
  if(stage.flat&&$('#statistics')){
    $('#statistics').innerHTML='<b>'+txt+'</b><br>Simplified 2D preview. Enable WebGL 2 and reload for the full simulation.'
    return
  }
  if($('#statistics')){
    const pool=d.cache?'<br>Cache · '+d.cache.entries+' FX · ~'+num(d.cache.bytes/1048576,1)+' MiB · '+d.cache.hits+' hits':''
    $('#statistics').innerHTML='<b>'+txt+'</b><br>'+num(d.distance,1)+' m · '+d.instances.toLocaleString('en-US')+' instances and objects'+pool
  }
}
function performancePanel(){
  const set={'auto':'Auto',0:'0',1:'1',2:'2',3:'3'}
  return '<div class="monitor" id="statistics"></div><b>Effect detail</b>'+segments('lod',set)+
    '<p class="hint">Auto switches LOD with camera distance. LOD 0 preserves full detail. LOD 3 reduces particles and sampling.</p>'+
    '<b>Refresh limit</b><div class="rateGrid">'+[0,15,24,30,60,90,120,144,165,240].map(v=>btn('hz:'+v,v?v+' Hz':'Auto',v?v+' Hz':'Auto','seg'+(state.hz===v?' active':''))).join('')+'</div>'+
    '<p class="hint">This limits preview updates. Actual FPS depends on your hardware and display.</p><b>Render quality</b>'+segments('quality',qualityLabels)+
    (stage.clearCache?btn('clearPool',icon('restart')+'Clear preview cache','Clear cache','action'):'')+
    btn('compareLOD',icon('grid')+'Compare LOD','Compare LOD','action')
}
async function compare(lodOnly){
  const modesList=lodOnly?['0','1','2','3']:Object.keys(modes)
  const at=t>=lengthOf()&&!state.repeat?lengthOf()*.42:t
  const content=modesList.map((k,i)=>btn((lodOnly?'applyLod:':'applyStyle:')+k,'<span class="still" id="still'+i+'"></span><b>'+(lodOnly?'LOD '+k:modes[k][0])+'</b>',lodOnly?'LOD '+k:modes[k][0],'comparison')).join('')
  showModal('compare',lodOnly?'LOD comparison':'Style comparison','layers','<div class="fourViews">'+content+'</div><p class="small">Frame '+timecode(at%lengthOf())+' · Choose a version to apply it.</p>')
  const host=$('.fourViews')
  for(const [i,k] of modesList.entries()){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(!host.isConnected)return
    const settings=lodOnly?{...state,lod:k}:{...state,...applyLook(state,k)}
    try{
      stage.configure(settings)
      const frame=stage.capture(at,540,332,false)
      $('#still'+i).append(frame)
    }finally{
      stage.configure(state)
      stage.invalidate()
    }
  }
}
function help(){
  const features=[
    ['Choose an effect','Search the library by name or #ID. Roll the dice for a random preset.'],
    ['Generate a variation','Use Tune to adjust scale and motion. Try a new palette, wind direction or render style.'],
    ['Export','Save a Three.js module, a shader atlas, an image or a video. Save a JSON project to reuse the settings.']
  ]
  const shortcutGroups=[
    ['Playback & Timeline',[['Space','Play / pause'],['R','Replay from start'],[', / .','Step frame'],['I / O','Set A–B points'],['P','Loop phase or range'],['T','Show / hide tracks'],['Drag divider','Retime effect phases']]],
    ['Library & Navigation',[['K','Effect library'],['J','JavaScript catalog'],['G','3D stills gallery'],['L','Random effect'],['←  →','Previous / next effect']]],
    ['Studio Pro & Camera',[['Shift+S','Scene Catalog'],['N','Node Graph Inspector'],['D','Live Debugger & Gizmos'],['Shift+L','Live MCP Sync'],['0 / C','Reset camera / View'],['M','Preview sound']]],
    ['Workspace',[['Ctrl Z / Y','Undo / Redo'],['H','Hide / show HUD'],['F','Fullscreen'],['?','About & shortcuts'],['Drag header','Move panel'],['Double-click header','Reset panel position']]]
  ]
  showModal('help','About & Shortcuts','book',
    '<div class="about">'+
      '<div class="aboutHero">'+
        '<div class="aboutBrand">'+
          '<h3>Eteru-ThreeJS-VFX '+releaseLink('aboutVer')+'</h3>'+
          '<p>Procedural VFX generator for Three.js r187 and WebGL 2. Open Combat Studio to build attacks or browse the effect library by use.</p>'+
        '</div>'+
        '<div class="creatorLinks">'+creatorLinks()+'</div>'+
      '</div>'+
      '<div class="aboutCards">'+features.map(([t,d])=>'<div class="aboutCard"><b>'+t+'</b><p>'+d+'</p></div>').join('')+'</div>'+
      '<div class="aboutSectionTitle">Keyboard Shortcuts</div>'+
      '<div class="shortcutGrid">'+shortcutGroups.map(([title,rows])=>
        '<div class="shortcutGroup"><h4>'+title+'</h4>'+
        rows.map(([k,label])=>'<div class="shortcutRow"><span>'+label+'</span><kbd>'+k+'</kbd></div>').join('')+
        '</div>').join('')+
      '</div>'+
      '<div class="aboutFoot">'+
        '<span class="aboutCredit">Apache-2.0 · <a href="https://github.com/SunneV/Eteru-ThreeJS-VFX" target="_blank" rel="noopener noreferrer">Source code</a></span>'+
        btn('licenses',icon('file')+'Licenses & Notices','View Apache-2.0 and third-party licenses','action')+
      '</div>'+
    '</div>')
}
async function licenses(){
  let text=$('#licenses')?.textContent
  if(!text)try{
    const r=await fetch('./licenses.txt')
    if(r.ok)text=await r.text()
  }catch{}
  if(!text)try{
    text=(await Promise.all(['LICENSE','NOTICE','THIRD_PARTY.md',...['three','bree-serif','nunito'].map(k=>'vendor/'+k+'.LICENSE.txt')].map(async name=>(await fetch('./'+name)).text()))).join('\n\n')
  }catch{text='LICENSE · NOTICE · THIRD_PARTY.md'}
  showModal('license','Licenses','book','<pre>'+esc(text)+'</pre>')
}
function activeCapture(){
  if(combat)return combat.capture
  if(!currentDoc)return null
  const name=currentDoc.raw.name||'Composition'
  return {name,slug:slug(name).slice(0,70)||'document',time:positionInCycle()}
}
function exporting(){
  const capture=activeCapture(),s=combat?.state??state
  const mode=combat?'combat':(creativeMode||currentDoc?.resolved?.level==='composition')?'creative':currentDoc?'document':'preset'
  const back=modal==='delivery'?media.format:null
  const canRecord=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported?.('video/webm')&&!!canvas.captureStream
  showModal('exports','Export','download',exportMenu({
    btn,esc,mode,name:capture?.name??('#'+state.id+' · '+names(state)[0]),
    time:capture?.time??positionInCycle(),selection:timeline.selection,duration:s.duration/(s.energy*s.rate),
    canRecord,audio:!capture&&sound.enabled&&contacts(state).length,flat:stage.flat
  }))
  dialog.querySelector('[data-act="save:'+(back||'gif')+'"]')?.focus()
}
async function exportFile(k){
  if(working)return
  const capture=activeCapture()
  if(k==='ports'||k==='gif'){
    media.setup(k,combat?.state??state,timeline.selection,stage.flat,capture,currentDoc)
    return
  }
  working=true
  const wasPlaying=isPlaying,wasTime=t,wasSpeed=speed
  try{
    dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
    const update=msg=>$('#modalName').textContent=msg
    update('Preparing file…')
    if(k==='json'){
      if(currentDoc)saveDocument(currentDoc.raw,capture.slug)
      else saveProject(state)
    }
    if(k==='js'){
      if(currentDoc?.resolved)await saveModule(state,currentDoc.resolved,[...collectDocKinds(currentDoc.resolved)])
      else await saveModule(state)
    }
    if(k==='atelier')saveAtelierBevy(state,currentDoc?.resolved??currentDoc?.raw??null)
    if(k==='offline')await saveOffline(state,currentDoc?.raw??null)
    if(k==='png'||k==='alpha')await saveFrame(state,stage,capture?.time??positionInCycle(),k==='alpha',capture)
    if(k==='sheet'){isPlaying=false;await saveSheet(state,stage,t,update)}
    if(k==='clip'){t=0;speed=1;isPlaying=true;now=0;stage.draw(t,0,true);await recordClip(state,canvas,update,sound)}
    working=false;closeModal();toast('File ready to download')
  }catch(err){
    console.error(err);working=false;exporting();toast('Export failed. '+err.message)
  }finally{
    isPlaying=wasPlaying;t=wasTime;speed=wasSpeed;now=0;working=false
    stage.invalidate()
    if(!combat)syncHud()
  }
}
$('#import').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>500000)throw Error('File is too large.')
    const project=JSON.parse(await file.text())
    if(project.format==='eteru-vfx/1'){
      closeModal()
      if(project.level==='composition'){await enterCreative(project);return}
      if(await openDocument(project))toast('Document loaded: '+(project.name||project.level))
      return
    }
    if(project.format!=='eteru-threejs-vfx-v1')throw Error('Unrecognized project file format.')
    const next=parseState(project.settings)
    const needed=[next.kind,...(next.mods||[]),'classic']
    if(!areKindsLoaded(needed))await ensureKinds(needed)
    closeModal();t=0;isPlaying=true;edit(next);toast('Project loaded')
  }catch(e){toast('Could not read the JSON project file.')}
}
function toggleHUD(){
  hud.hidden=!hud.hidden;$('#recover').hidden=!hud.hidden
  document.body.classList.toggle('noHud',hud.hidden)
  closePop();panel='';renderPanel()
}
$('#recover').onclick=toggleHUD
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else throw Error()
  }catch{toast('Fullscreen mode is unavailable in this view.')}
}
document.addEventListener('fullscreenchange',()=>$('#full').innerHTML=icon(document.fullscreenElement?'exit':'full'))
const inScene=()=>currentDoc?.resolved?.level==='scene'
const currentSceneId=()=>inScene()?currentDoc.sceneId:null
let effectSession=null,sceneSession=null,combatLook=null

function snapshot(){
  return {state,currentDoc,t,isPlaying,stack,future,soloContext,nle:timeline.nle,range:timeline.range,rail:rail.visible,panel}
}
function restoreSession(session){
  ;({state,currentDoc,t,isPlaying,stack,future,soloContext,panel}=session)
  now=0
  timeline.clear()
  if(currentDoc){
    const instance=stage.configureDoc(currentDoc.resolved,state)
    if(soloContext?.scene){
      const region=instance?.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
      if(region)timeline.loopWindow(region)
    }
  }else{
    stage.configure(state)
    applyPreviewMode()
  }
  if(rail.visible!==session.rail)rail.toggle(session.rail)
  if(session.range)timeline.loopWindow(session.range)
  timeline.setNle(session.nle)
  stage.invalidate()
  if(document.body.classList.contains('cinematic')!==filmUI())renderHud()
  else syncHud()
  renderPanel()
  nodeGraph.refresh();debugDrawer.refresh()
}
let beforeCreative=null
async function newCreativeProject(){
  if(warming)return
  await enterCreative(createEmptyCreativeDoc())
  if(creativeMode&&!currentDoc.raw.layers.length&&!projects.active)
    history.replaceState(history.state,'','?creative=new')
}
async function enterCreative(sourceDoc=null,projectId=null){
  if(warming)return
  if(creativeMode&&!sourceDoc)return
  editVersion++;previewDraft=null;draggingLayer=false
  review.close()
  closeModal();closePop()
  if(practice)endPractice()
  nodeGraph.setOpen(false);debugDrawer.setOpen(false)
  panel='';renderPanel()
  if(rail.visible)rail.toggle(false)
  let doc=sourceDoc
  if(!doc){
    if(currentDoc?.raw&&currentDoc.raw.level!=='scene'){
      doc=ensureCreativeComposition(currentDoc.raw)
    }else if(inScene()&&currentDoc?.resolved?.actors){
      const firstFx=currentDoc.resolved.actors.find(a=>!a.rig&&(a.effect||a.composition))
      doc=firstFx?ensureCreativeComposition(standaloneRecipe(firstFx)):presetToCreativeDoc(state,{mode:'exact'})
    }else{
      doc=presetToCreativeDoc(state,{mode:'exact'})
    }
  }
  await Promise.all([ensureKinds([...collectDocKinds(doc)]),ensurePack('blocks')])
  if(!projectId&&doc.layers.length&&(sourceDoc||!currentDoc)&&doc.origin?.startsWith('fx:')&&doc.layers.every(l=>!l.part&&l.effect)){
    doc={...doc,layers:await presetParts(doc.layers,state)}
  }
  if(!creativeMode){
    const {viewMode,mood,platform}=state
    beforeCreative={viewMode,mood,platform}
    state={...state,viewMode:'normal',mood:'studio',platform:false}
  }
  if(!doc.layers.length&&!projectId)state={...state,viewMode:'normal',mood:'studio',platform:false}
  creativeMode=true
  docStack=[];docFuture=[]
  if(!await openDocument(doc))return
  projects.select(projectId)
  nodeGraph.setOpen(false);debugDrawer.setOpen(false);liveBridge.openPopover(false)
  creativeStudio.setCameraMode(false)
  creativeStudio.setActive(true)
  if(!doc.layers.length){isPlaying=false;t=0;stage.reset();creativeStudio.openShelf(true)}
  timeline.setNle(true,{expand:true})
  sequencer.render()
  syncHud()
}
function leaveCreative(){
  if(!creativeMode)return
  liveBridge.projectChanged()
  editVersion++;previewDraft=null;draggingLayer=false
  creativeMode=false
  projects.select(null)
  stage.navigation?.clear()
  state={...state,...beforeCreative}
  nodeGraph.setOpen(false);debugDrawer.setOpen(false);liveBridge.openPopover(false)
  document.body.classList.remove('crAux')
  beforeCreative=null
  docStack=[];docFuture=[]
  creativeStudio?.setActive(false)
}
async function openPresetInCreative(presetId,mode='exact'){
  const id=Number(presetId)
  const rec=byId.get(id)
  if(!rec)return
  await ensureKinds([rec.kind,...(rec.mods||[]),'classic'])
  const src=(!currentDoc&&state.id===id)?state:rec.id
  const doc=presetToCreativeDoc(src,{mode})
  await enterCreative(doc)
  toast(`Opened #${rec.id} in Creative Studio`)
}
async function openSceneActorInCreative(sceneId,actorName){
  const entry=SCENE_BY_ID[sceneId]
  if(!entry)return
  try{
    closeModal()
    const rawScene=await readScene(entry)
    const actor=rawScene.actors?.find(a=>!a.rig&&a.as===actorName)
    if(!actor){toast('Unknown scene effect '+actorName);return}
    const loadRef=async ref=>{
      const m=String(ref).match(/^(fx:|key:)?(.+)$/)
      if(!m)return null
      if(m[1]==='fx:'||/^\d+$/.test(ref)){const r=byId.get(Number(m[2]));return r?toDoc(r,{key:packKeyOf(r)+':'+slug(r.short)}):null}
      if(m[1]==='key:'){const i=idOfKey(m[2]),r=i?byId.get(i):null;return r?toDoc(r,{key:m[2]}):null}
      return null
    }
    const resolvedScene=await resolveDocument(rawScene,loadRef,{look:state.style})
    const resolvedActor=resolvedScene.actors.find(a=>!a.rig&&a.as===actorName)
    const extracted=standaloneRecipe(resolvedActor)
    await enterCreative(ensureCreativeComposition(extracted))
    toast(`Opened "${actorName}" in Creative Studio`)
  }catch(err){
    toast('Could not convert scene effect: '+(err?.message||'error'))
  }
}
function switchWorkspace(key,home=false){
  if(warming)return
  $('#notice').hidden=true
  if(combat){
    if(key!=='context')combat.close(key)
    return
  }
  closeModal();closePop()
  if(key==='creative'){
    if(home)newCreativeProject()
    else enterCreative()
    return
  }
  if(creativeMode&&key!=='creative'){
    leaveCreative()
    if(key==='effects'){
      const originMatch=/^fx:(\d+)$/.exec(currentDoc?.raw?.origin||'')
      const targetId=originMatch?Number(originMatch[1]):state.id
      selectEffect(byId.has(targetId)?targetId:4767)
      if(home&&innerWidth>=1050)rail.toggle(true)
      return
    }
  }
  if(key==='context'){launchCombat();return}
  nodeGraph.setOpen(false);debugDrawer.setOpen(false)
  if(key==='scenes'){
    if(home||(!inScene()&&!sceneSession)){openSceneCatalog();return}
    if(!inScene()){effectSession=snapshot();restoreSession(sceneSession)}
    return
  }
  if(inScene()&&effectSession){
    sceneSession=snapshot()
    restoreSession(effectSession)
    effectSession=null
  }else if(home&&!currentDoc){
    if(actorsEnabled)activateContext(false)
    if(innerWidth>=1050)rail.toggle(true)
  }
}
const sceneCatalog=createSceneCatalog({
  current:currentSceneId,play:playCatalogScene,
  dialog,
  showModal,
  esc,
  getFavorites:()=>sceneFav,
  onToggleFavorite:id=>{
    if(!SCENE_BY_ID[id])return
    if(sceneFav.has(id))sceneFav.delete(id);else sceneFav.add(id)
    persist(sceneFavKey,[...sceneFav])
  }
})
function openSceneCatalog(){
  closePop()
  sceneCatalog.open()
}
function shareCurrentDoc(){
  const doc=currentDoc?.raw??toDoc(state,{key:packKeyOf(byId.get(state.id))+':'+slug(state.short)})
  const hash=encodeDocHash(doc)
  if(typeof history!=='undefined'&&history.replaceState){
    try{history.replaceState(null,'',hash)}catch{}
  }
  const full=typeof location!=='undefined'?location.href.split('#')[0]+hash:hash
  if(typeof navigator!=='undefined'&&navigator.clipboard?.writeText){
    navigator.clipboard.writeText(full).then(()=>toast('Copied #doc= Share URL')).catch(()=>toast('Updated URL #doc= hash'))
  }else{
    toast('Updated URL #doc= hash')
  }
}
async function inspectSoloPart(presetId,partId){
  const rec=byId.get(Number(presetId))
  if(!rec)return
  const built=buildSoloPartDocument(rec,partId)
  if(!built)return
  if(built.mode==='preset-layer'){
    const needed=[rec.kind,...(rec.mods||[]),'classic']
    if(!areKindsLoaded(needed))await ensureKinds(needed)
    soloContext={parentId:rec.id,parentTitle:names(rec)[0],partId,partLabel:built.label}
    currentDoc=null
    timeline.clear()
    const next={...defaultState(rec.id)}
    sceneParams.forEach(k=>next[k]=state[k])
    next.main=built.main
    next.mods=[...built.mods]
    closeModal();t=0;isPlaying=true
    edit(next);stage.invalidate()
    debugGizmos.setDocument(null,null,state)
    sequencer.setData({doc:null,schedule:null,state,duration:lengthOf()})
    nodeGraph.refresh();debugDrawer.refresh();syncHud()
    toast('Solo component: '+built.label)
    return
  }
  soloContext={parentId:rec.id,parentTitle:names(rec)[0],partId,partLabel:built.label}
  closeModal()
  await openDocument(built.doc)
  toast('Solo component: '+built.label)
}
async function playCatalogScene(sceneId,startSec=0,toolAction=null,solo=null){
  const entry=SCENE_BY_ID[sceneId]
  if(!entry)return
  try{
    closeModal()
    if(currentSceneId()!==sceneId&&!await openDocument(null,{entry,startSec}))return
    const instance=stage.getSceneInstance?.()
    const at=instance?.isolate?.(solo)
    const seekAt=at?at[0]*lengthOf():Number(startSec)||0
    const previousView=soloContext?.previousView??state.viewMode
    if(at||soloContext?.scene){
      state={...state,viewMode:at?'cinema':soloContext?.previousView??'cinema'}
      stage.setSceneView?.(state.viewMode)
    }
    soloContext=at?{scene:sceneId,partLabel:solo.replaceAll('_',' '),start:seekAt,previousView}:null
    timeline.clear()
    if(at)timeline.loopWindow(at)
    t=Math.min(lengthOf()-.000015,seekAt)
    isPlaying=true;now=0
    stage.invalidate();syncHud()
    if(toolAction==='nodes'){nodeGraph.setOpen(true);debugDrawer.setOpen(false)}
    if(toolAction==='nle')timeline.setNle(true)
    syncStudioBar()
  }catch(err){
    toast('Could not load scene '+entry.name+': '+(err?.message||'error'))
  }
}
function launchCombat(initial=lastCombat){
  if(!stage?.configureCombat){toast('Combat studio requires WebGL 2');return}
  if(combat)return
  closeModal()
  closePop()
  if(practice)endPractice()
  nodeGraph.setOpen(false)
  debugDrawer.setOpen(false)
  sound.stop()
  combat=startCombat({stage,base:combatLook??state,initial,toast,timeline,fullscreen,linkedTheme,onClose(config,destination,look){
    closePop()
    lastCombat=config;combatLook=look;combat=null;now=0
    if(destination==='creative-combat'){
      enterCreative(combatToCreativeDoc({...config,colors:config.colors}))
      toast('Converted combat attack into Creative Studio')
      return
    }
    if(destination==='creative'){
      enterCreative()
      return
    }
    if((destination==='effects'&&inScene()&&effectSession)||(destination==='scenes'&&!inScene()&&sceneSession)){
      switchWorkspace(destination)
      return
    }
    if(currentDoc){
      const instance=stage.configureDoc(currentDoc.resolved,state)
      if(soloContext?.scene)instance.isolate?.(soloContext.partLabel.replaceAll(' ','_'))
    }else stage.configure(state)
    stage.invalidate()
    syncHud()
    if(destination)switchWorkspace(destination)
    else openWorkspaces()
  }})
}
const visits=studioVisits()
function openWorkspaces(){
  const socials='<nav class="creatorLinks homeProfiles" aria-label="Creator and version">'+creatorLinks(true)+'</nav>'
  const counter='<div class="studioVisits" hidden>'+icon('eye')+'<span>Studio visits</span><strong></strong></div>'
  const footer='<footer class="homeFooter">'+socials+counter+'</footer>'
  showModal('workspaces',studioLogo(),'layers',workspaceHome(),footer)
  visits.display(dialog.querySelector('.studioVisits'))
  dialog.querySelector('.workspaceCard')?.focus?.({preventScroll:true})
}
function openContext(){
  showModal('context','Context + VFX','layers',actionPicker(state,previewActorMode,selectedWeapon,actorDistance,esc,encounter))
}
function activateContext(enabled){
  actorsEnabled=enabled
  persist(actorKey,enabled)
  applyPreviewMode()
}
function startContext(id,enabled,mode='auto',weapon=null){
  encounter='auto'
  closeModal()
  actorsEnabled=enabled
  persist(actorKey,enabled)
  selectedWeapon=weapon
  previewActorMode=mode
  if(!enabled)stage.setPreviewActor?.('off')
  selectEffect(id,false,true)
}
function endPractice(){
  if(!practice)return
  const {railVisible,priorTime,priorPlaying,priorActors}=practice
  practice.cancel()
  practice=null
  document.body.classList.remove('practicing')
  stage.setPractice(null)
  actorsEnabled=priorActors
  applyPreviewMode()
  rail.toggle(railVisible)
  t=priorTime;isPlaying=priorPlaying;now=0
  syncHud()
}
function startPractice(){
  if(!manualControlEnabled||currentDoc||!stage.setPractice)return
  closeModal()
  practice=Object.assign(practiceInput(),{railVisible:rail.visible,priorTime:t,priorPlaying:isPlaying,priorActors:actorsEnabled})
  actorsEnabled=true
  applyPreviewMode()
  if(!stage.getPreviewBinding()){endPractice();return}
  rail.toggle(false);panel='';renderPanel()
  document.body.classList.add('practicing')
  stage.setPractice(practice.frame)
  t=0;now=0;isPlaying=false
  syncHud()
}
function handle(action){
  if(working||warming)return
  if(action.startsWith('switch:')){switchWorkspace(action.split(':')[1]);return}
  const parts=action.split(':')
  const a=parts[0],k=parts[1],v=parts.slice(2).join(':'),rest=parts.slice(1).join(':')
  if(combat&&!modal&&a!=='export'){
    if(a==='speed'){openPop(a);return}
    closePop()
    combat.action(a,k,v)
    return
  }
  if(practice&&a!=='practice')endPractice()
  if(a==='practice'){if(practice)endPractice();else startPractice();return}
  if(pop&&!['speed','quality','phases','frameBack','frameNext','demos'].includes(a))closePop()
  if(state.shieldMode==='still'&&(a==='toggle'||a==='restart')){
    t=0;isPlaying=true
    edit({shieldMode:controlsOf(state).shieldModes?'powered':'active',loop:true,repeat:true})
    return
  }
  switch(a){
    case 'renameProject':if(creativeMode)creativeStudio.nameProject();break
    case 'shotSeek':jumpTo(lengthOf()*timeline.shotAt(+k));break
    case 'crTrack':{
      if(!creativeMode)break
      nodeGraph.setOpen(false);debugDrawer.setOpen(false);liveBridge.openPopover(false)
      const camera=k==='camera'
      timeline.setNle(!camera,{expand:true})
      creativeStudio.setCameraMode(camera)
      if(camera&&state.viewMode!=='cinema')handle('view:cinema')
      stage.invalidate();syncHud()
      break
    }
    case 'zoomMore':case 'zoomLess':case 'zoomAll':case 'foldTime':case 'nleMode':case 'markIn':case 'markOut':case 'rangeClear':case 'rangeLoop':
      timeline.action(a);stage.invalidate();syncStudioBar();break
    case 'scenes':case 'demos':openSceneCatalog();break
    case 'scCat':case 'scTheme':case 'scPage':case 'scSaved':case 'scRandom':case 'scSelect':case 'scFav':case 'scReset':sceneCatalog.action(a,k);break
    case 'playScene':playCatalogScene(k,Number(v||0));break
    case 'sceneTool':playCatalogScene(k,0,v);break
    case 'sceneEffects':sceneEffects.open(k||'',modal==='scenes'?'':modal==='catalog'?$('#query')?.value:$('#railQuery')?.value);break
    case 'sceneEffectsBack':sceneEffects.open();break
    case 'sceneSolo':playCatalogScene(k,0,null,v);break
    case 'sceneCreative':openSceneActorInCreative(k,v);break
    case 'openCreative':openPresetInCreative(k,'exact');break
    case 'openCreativeBlocks':openPresetInCreative(k,'blocks');break
    case 'openCreativeCurrent':if(creativeMode)switchWorkspace('effects');else enterCreative();break
    case 'shareDoc':closeModal();closePop();shareCurrentDoc();break
    case 'livePop':if(liveBridge.available){closeModal();closePop();liveBridge.openPopover(true)}break
    case 'liveHelp':if(liveBridge.available)showLiveSetup(showModal,dialog);break
    case 'combat':launchCombat();break
    case 'testResponse':if(state.surfaceResponse)launchCombat(responseExample(state));break
    case 'home':openWorkspaces();break
    case 'workspace':switchWorkspace(k,true);break
    case 'context':openContext();break
    case 'tryFx':startContext(+k,v!=='off','auto',v==='off'?null:v);break
    case 'motion':case 'equip':case 'encounter':case 'distance':{
      if(a==='motion'){
        if(!Object.hasOwn(PREVIEW_MODES,k))break
        if(k==='sumi')selectedWeapon='katana'
        if(k==='actor')encounter='solo'
        previewActorMode=k==='off'?'auto':k
      }else if(a==='encounter'){
        if(!scenariosFor(state).includes(k))break
        encounter=k
        if(previewActorMode==='actor'&&k!=='solo')previewActorMode='auto'
      }else if(a==='equip'){
        if(!equipmentFor(state).compatible.includes(k))break
        selectedWeapon=k
        if(previewActorMode==='sumi')previewActorMode='auto'
      }else{
        actorDistance=Number(k)
        persist(distanceKey,actorDistance)
      }
      closeModal()
      activateContext(k!=='off')
      if(panel==='params')renderPanel()
      t=0;now=0;isPlaying=true
      syncHud()
      break
    }
    case 'volley':{
      const controls=controlsOf(state)
      if(k==='pattern'?!Object.hasOwn(controls.patterns??{},v):!controls.options?.[k]?.includes(v))break
      const patch={[k]:v}
      const barrier=k==='target'&&v!=='none'
      if(barrier&&state.aim==='formation')patch.aim='focus'
      if(k==='arrow'&&v!=='native'&&state.pattern==='line'&&state.count===1)patch.pattern='bow'
      const next={...state,...patch}
      const solo=barrier&&(encounter==='crowd'||encounter==='passive')
      if(solo)encounter='solo'
      const weaponChanged=selectedWeapon&&!equipmentFor(next).compatible.includes(selectedWeapon)
      const modeChanged=!compatibleModes(next).includes(previewActorMode)
      if(weaponChanged)selectedWeapon=null
      if(modeChanged)previewActorMode='auto'
      if(solo||weaponChanged||modeChanged)applyPreviewMode()
      edit(patch)
      editor.querySelector('[data-act="'+action+'"]')?.focus({preventScroll:true})
      break
    }
    case 'payload':edit({payload:k});break
    case 'toggleActor':
      activateContext(!actorsEnabled)
      if(panel==='params')renderPanel()
      break
    case 'linkTheme':
      linkedTheme=!linkedTheme
      persist(themeKey,linkedTheme)
      renderHud()
      renderPanel()
      break
    case 'liveToggle':{
      if(!liveBridge.available)break
      nodeGraph.setOpen(false);debugDrawer.setOpen(false)
      liveBridge.openPopover()
      syncStudioBar()
      break
    }
    case 'drawer':{
      if(creativeMode)liveBridge.openPopover(false)
      if(k==='nodes'){nodeGraph.toggle();if(nodeGraph.open)debugDrawer.setOpen(false)}
      if(k==='debug'){debugDrawer.toggle();if(debugDrawer.open)nodeGraph.setOpen(false)}
      syncStudioBar();break
    }
    case 'resetTiming':timeline.clear();edit({phaseTiming:null});break
    case 'sound':{
      sound.toggle().then(enabled=>{
        if(panel==='camera')renderPanel()
        toast(enabled?'Impact sounds enabled':'Preview muted')
      }).catch(()=>toast('Sound is unavailable in this view.'))
      break
    }
    case 'sceneMist':{
      const scene=stage.getSceneInstance?.()
      if(!inScene()||scene?.mistEnabled===undefined)break
      const enabled=!scene.mistEnabled
      scene.setMist(enabled)
      for(const doc of [currentDoc.raw,currentDoc.resolved]){
        doc.stage.params??={}
        doc.stage.params.mist=enabled
      }
      stage.invalidate()
      syncHud()
      break
    }
    case 'actorCostume':{
      const scene=stage.getSceneInstance?.()
      if(scene?.classicActors===undefined||!inScene())break
      const classic=k==='classic'
      scene.setClassicActors(classic)
      for(const doc of [currentDoc.raw,currentDoc.resolved])doc.stage.params.classicActors=classic
      stage.invalidate()
      syncHud()
      break
    }
    case 'view':{
      const mode=k||(state.viewMode==='normal'?'cinema':'normal')
      if((creativeMode||currentDoc?.resolved?.level==='scene')&&stage.setSceneView){
        if(mode===state.viewMode)break
        state={...state,viewMode:mode}
        stage.setSceneView(mode)
        syncHud()
        if(panel==='camera')renderPanel()
        break
      }
      if(mode!==state.viewMode){
        if(!state.repeat&&t>=lengthOf()){t=0;isPlaying=true}
        edit({viewMode:mode,...(mode==='cinema'&&state.shot==='fixed'?{shot:'auto'}:{})})
        stage.invalidate()
      }
      break
    }
    case 'cue':{
      const fps=poseRate(state),event=state.cine?.[k]
      if(Number.isFinite(event)){
        jumpTo(displayedCue(state,event,fps)*lengthOf()+.000001)
      }
      break
    }
    case 'take':{
      const take=shotList(state)[+k]
      if(take){
        jumpTo(onRoll(state,cameraCue(state,take[0]))*lengthOf()+.00001)
      }
      break
    }
    case 'catalog':
      if(creativeMode)creativeStudio.focusLibrary()
      else if(inScene())openSceneCatalog()
      else library.catalog()
      break
    case 'jsIndex':jsIndex.open();break
    case 'spellReview':
      if(!$('#spellReview').hidden)review.close()
      else{if(innerWidth<850){panel='';renderPanel()}review.open(currentDoc?null:state.id)}
      break
    case 'railToggle':
      if(creativeMode){creativeStudio.focusLibrary();break}
      if(!$('#spellReview').hidden){review.close();rail.toggle(true)}
      else rail.toggle()
      if(rail.visible){
        if(innerWidth<1050){panel='';renderPanel()}
        raisePanel($('#rail'))
      }
      break
    case 'stills':frames3d.gallery(k==='back',k==='review');break
    case 'still':frames3d.show(+k);break
    case 'seekStill':if(stills[k]){selectEffect(+k);jumpTo(stills[k][0])}break
    case 'salvo':{
      const partial=k==='focus'?{pattern:'barrage',aim:'focus',cadenceMode:'jitter'}:k==='scatter'?{pattern:'barrage',aim:'scatter',cadenceMode:'jitter'}:{pattern:'pincer',aim:'cluster',cadenceMode:'salvos'}
      t=0;isPlaying=true
      edit({...partial,count:state.count===1?8:state.count,interval:state.interval||.126,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
      break
    }
    case 'contact':{
      const event=contacts(state)[+k],rate=poseRate(state)
      if(!event)break
      jumpTo(displayedCue(state,event.at,rate)*lengthOf()+.00001);break
    }
    case 'random':
      if(inScene())sceneCatalog.random()
      else if(creativeMode)openPresetInCreative(nextID(state.id||4767,1+Math.floor(Math.random()*(cards.length-1))),'exact')
      else selectEffect(nextID(state.id,1+Math.floor(Math.random()*(cards.length-1))))
      break
    case 'browse':case 'life':case 'series':case 'clearFilters':case 'filters':
    case 'libView':case 'libExpandFam':case 'libExpandPart':case 'libExpandVars':case 'libFocus':case 'libMore':
      library.action(a,k,v,rest);break
    case 'openGraph':library.openGraphFor(k);break
    case 'inspectPart':inspectSoloPart(k,v);break
    case 'soloBack':{const pid=soloContext?.parentId;soloContext=null;if(pid)selectEffect(pid);else syncHud();break}
    case 'soloGraph':{const pid=soloContext?.parentId;if(pid)library.openGraphFor(pid);break}
    case 'phases':showPhases();break
    case 'frameNext':case 'frameBack':jumpTo(positionInCycle()+(a==='frameNext'?1:-1)*frameStep());break
    case 'jump':{
      if(currentDoc){jumpTo(activeMarks[+k][0]*lengthOf());break}
      const cue=inSource(state,activeMarks[+k][0])
      jumpTo(displayedCue(state,cue,poseRate(state))*lengthOf()+.000001);break
    }
    case 'repeat':
      if(creativeMode&&currentDoc){
        t=positionInCycle();state={...state,repeat:!state.repeat}
        timeline.clear();syncHud();stage.invalidate();break
      }
      timeline.clear();t=positionInCycle();edit({repeat:!state.repeat});break
    case 'clearPool':stage.clearCache?.();stats();toast('Preview cache cleared');break
    case 'hz':edit({hz:Number(k)});break
    case 'compare':compare(false);break
    case 'compareLOD':compare(true);break
    case 'applyStyle':closeModal();edit(applyLook(state,k));break
    case 'applyLod':closeModal();edit({lod:k});break
    case 'id':{
      if(modal==='catalog'){
        const results=library.currentResults()
        if(results.length>1&&results.length<cards.length)rail.setCollection(results)
        else if(results.length===cards.length)rail.setCollection([])
      }
      if(creativeMode){openPresetInCreative(+k,'exact');break}
      selectEffect(+k);break
    }
    case 'fav':
      if(fav.has(state.id))fav.delete(state.id);else fav.add(state.id)
      persist(favKey,[...fav]);syncHud();break
    case 'toggle':timeline.follow();if(!state.repeat&&t>=lengthOf())t=0;isPlaying=!isPlaying;if(creativeMode&&isPlaying)stage.resumeShot?.();stage.invalidate();syncHud();break
    case 'restart':timeline.follow();t=(timeline.range?.[0]??0)*lengthOf();isPlaying=true;stage.invalidate();syncHud();break
    case 'speed':case 'quality':openPop(a);break
    case 'pick':if(k==='speed'){speed=+v;syncHud()}else edit({quality:v});break
    case 'help':help();break
    case 'licenses':licenses();break
    case 'full':fullscreen();break
    case 'export':exporting();break
    case 'copyFight':closeModal();combat?.copyLink();break
    case 'import':$('#import').click();break
    case 'save':exportFile(k);break
    case 'bake':{
      working=true
      media.bake(combat?.state??state,stage).then(saved=>{
        working=false;closeModal();now=0
        toast(saved?'Export ready':'Export cancelled')
      }).catch(e=>{working=false;console.error(e);closeModal();toast('Export error · '+e.message)})
      break
    }
    case 'close':closeModal();break
    case 'panel':
      panel=panel===k?'':k
      if(panel&&innerWidth<1050&&rail.visible)rail.toggle()
      renderPanel()
      if(panel)raisePanel(editor)
      break
    case 'closePanel':panel='';renderPanel();break
    case 'resetPanel':resetPanel();break
    case 'undo':undo();break
    case 'redo':undo(true);break
    case 'resetView':stage.reset();break
    case 'in':stage.magnify(.84);break
    case 'out':stage.magnify(1/.84);break
    case 'set':
      if(k==='style'&&v===state.style)break
      edit(k==='style'?applyLook(state,v):k==='shot'?{shot:v,viewMode:v==='fixed'?'normal':'cinema'}:{[k]:v})
      break
    case 'roseTheme':
    case 'rosePart':
    case 'roseFlame':{
      const patch=roseSelection(state,a,k,v)
      if(patch){t=0;isPlaying=true;edit(patch)}
      break
    }
    case 'variationLink':{
      const link=variationLink(state,location.href)
      const fallback=()=>window.prompt('Copy variation link',link)
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(link).then(()=>toast('Variation link copied'),fallback)
      else fallback()
      break
    }
    case 'seed':t=0;isPlaying=true;edit({seed:crypto.getRandomValues(new Uint32Array(1))[0]});break
    case 'air':edit({wind:+k});break
    case 'platform':edit({platform:!state.platform});break
    case 'main':if(state.mods.length)edit({main:!state.main});else toast('Add a second layer before hiding the main layer.');break
    case 'remove':edit({mods:state.mods.filter(m=>m!==k),main:state.mods.length===1||state.main});break
    case 'add':edit({mods:[...state.mods,$('#extra').value]});break
    case 'hide':toggleHUD();break
  }
}
document.addEventListener('click',e=>{
  if(e.target===curtain){closeModal();return}
  const openCr=e.target.closest?.('[data-open-creative]')
  if(openCr){e.preventDefault();e.stopPropagation();handle('openCreative:'+openCr.dataset.openCreative);return}
  const expandGraph=e.target.closest?.('[data-expand-graph]')
  if(expandGraph){handle('openGraph:'+expandGraph.dataset.expandGraph);return}
  const action=e.target.closest('[data-act]')?.dataset.act
  if(action)handle(action)
  else if(!menu.contains(e.target))closePop()
})
document.addEventListener('pointerdown',e=>{
  if(!menu.contains(e.target)&&!e.target.closest('#quality,#speed,#phaseName,#btnDemos'))closePop()
})
editor.addEventListener('input',e=>{
  const el=e.target,{key}=el.dataset
  if(el.dataset.rose){
    const channel=el.dataset.rose
    if(!dragStart)dragStart=state
    const next=[...state[channel]]
    next[Number(el.dataset.index)]=el.value
    state={...state,[channel]:next};dirty=true
    return
  }
  if(el.id==='shieldMode'){
    timeline.clear()
    const mode=el.value
    t=0;isPlaying=mode!=='still'
    const loop=!['break','raise'].includes(mode)
    edit({shieldMode:mode,loop,repeat:loop})
    return
  }
  if(el.id==='shot'){edit({shot:el.value,viewMode:el.value==='fixed'?'normal':'cinema'});return}
  if(el.id==='cadence'||el.id==='cameraCadence'){edit({[el.id]:el.value});return}
  if(el.id==='electricID'){const id=+el.value;if(byId.get(id)?.kind===state.kind)selectEffect(id,true);return}
  if(el.id==='studyClip'||el.id==='studyClipID'){
    const id=Number(el.value)
    if(byId.has(id)&&controlsOf(byId.get(id)).clip)selectEffect(id,true)
    return
  }
  if(el.id==='sequenceGroup'||el.id==='sequenceID'){
    const id=Number(el.value)
    if(state.cine&&byId.get(id)?.kind===state.kind)selectEffect(id,true)
    return
  }
  if(el.id==='weapon'){selectEffect(1000+Number(el.value)*10+Math.min(10,state.count),true);return}
  if(el.id==='variant'&&variations(state).some(e=>e.id===Number(el.value))){selectEffect(Number(el.value),true);return}
  if(el.id==='finish'||el.id==='realm'){edit({[el.id]:Number(el.value)});return}
  if(!key)return
  if(!dragStart)dragStart=state
  if(key){
    const value=Number(el.value)
    state={...state,[key]:value}
    if(key==='impactX'||key==='impactY')delete state.impactZ
    if(key==='rate'){
      const [,min,max]=numberFields.rate
      // The thumb can start outside the usual slider limits after a long or
      // short take. Keep a portable duration until it enters the standard range.
      if(value<min||value>max)state.clipSeconds=state.duration/(value*state.energy)
      else delete state.clipSeconds
    }
    updateDuration(state)
    if(state.phaseTiming&&!validTiming(state.phaseTiming,authoredScore(state)))state.phaseTiming=null
    $('#o-'+key).textContent=display(key)
    el.style.setProperty('--pct',(value-Number(el.min))/(Number(el.max)-Number(el.min))*100+'%')
    if(key==='wind')editor.querySelectorAll('.seg').forEach(b=>b.classList.toggle('active',Number(b.dataset.act.split(':')[1])===value))
    if(key==='rate'&&state.cine)editor.querySelectorAll('[data-cue]').forEach(n=>n.textContent=timecode(lengthOf()*onRoll(state,state.cine[n.dataset.cue])))
    if($('.volleyBox .between span'))$('.volleyBox .between span').textContent=timecode(lengthOf())
    syncHud(true)
  }
  dirty=true
})
function applySeed(input){
  const seed=Number(input.value)
  if(input.value===''||!Number.isInteger(seed)||seed<0||seed>4294967295){
    input.value=state.seed
    toast('Use a whole number from 0 to 4294967295.')
  }else if(seed!==state.seed){
    t=0;isPlaying=true;edit({seed})
  }
}
hud.addEventListener('change',e=>{
  if(e.target.id==='quickSeed')applySeed(e.target)
})
hud.addEventListener('keydown',e=>{
  if(e.target.id==='quickSeed'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
})
editor.addEventListener('change',e=>{
  if(e.target.id==='docBarrierStrength'&&currentDoc){
    const val=Number(e.target.value),bName=currentDoc.raw.outcome?.barrier
    const next=structuredClone(currentDoc.raw),actor=next.actors?.find(a=>a.as===bName)
    if(actor){
      if(actor.effect){actor.effect.render.params??={};actor.effect.render.params.strength=val}
      else{actor.with??={};actor.with.strength=val}
      openDocument(next,{sceneId:currentSceneId()})
    }
    return
  }
  if(e.target.id==='variationSeed')return applySeed(e.target)
  if(dragStart){
    const refold=!!e.target.dataset.rose||(dragStart.volume===0)!==(state.volume===0)
    saveChange(dragStart);dragStart=null;refresh(!refold)
    const local=editor.querySelector('[data-act="undo"]')
    if(local){local.disabled=!stack.length;editor.querySelector('[data-act="redo"]').disabled=!future.length}
  }
})
document.addEventListener('keydown',e=>{
  if(warming)return
  if((creativeMode||combat&&!combat.player)&&!working&&!modal&&!pop&&!practice&&stage.navigation?.key(e))return
  if(combat&&!modal&&!working){combat.key(e);return}
  if(practice){
    if(e.key==='Escape'){endPractice();return}
    if(practice.key(e.code,true))e.preventDefault()
    return
  }
  if(working){if(e.key==='Escape')media.cancel();return}
  if(!modal&&!pop&&creativeStudio?.handleKey(e))return
  if(e.key==='Escape'){
    if(modal)closeModal()
    else if(pop)closePop()
    else if(!$('#spellReview').hidden)review.close()
    else if(nodeGraph?.open){nodeGraph.setOpen(false);syncStudioBar()}
    else if(debugDrawer?.open){debugDrawer.setOpen(false);syncStudioBar()}
    else if(hud.hidden)toggleHUD()
    else{panel='';renderPanel()}
    return
  }
  if(modal){
    if(e.key==='Enter'&&e.target.id==='query')$('.listRow')?.click()
    if(e.key==='Tab'){
      const els=[...dialog.querySelectorAll('button:not(:disabled), a[href], select, input, [tabindex="0"]')]
      if(e.shiftKey&&e.target===els[0]){e.preventDefault();els.at(-1)?.focus()}
      else if(!e.shiftKey&&e.target===els.at(-1)){e.preventDefault();els[0]?.focus()}
    }
    return
  }
  if(e.target.matches('input,select,textarea')&&!(e.target.type==='range'&&e.key===' '))return
  const key=e.key.toLowerCase()
  if(e.shiftKey&&key==='c'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();handle('openCreativeCurrent');return}
  if(e.ctrlKey||e.metaKey){
    if(['z','y'].includes(key)){e.preventDefault();undo(key==='y'||e.shiftKey)}
    return
  }
  if(e.altKey)return
  if(liveBridge.available&&e.shiftKey&&key==='l'){e.preventDefault();handle('liveToggle');return}
  if(e.shiftKey&&key==='s'){e.preventDefault();handle('scenes');return}
  if(key===','||key==='.'){e.preventDefault();jumpTo(positionInCycle()+(key==='.'?1:-1)*frameStep());return}
  if(key==='arrowleft'||key==='arrowright'){
    if(creativeMode){e.preventDefault();jumpTo(positionInCycle()+(key==='arrowleft'?-1:1)*frameStep());return}
    if(inScene()){e.preventDefault();jumpTo(positionInCycle()+(key==='arrowleft'?-1:1));return}
    e.preventDefault();const step=key==='arrowleft'?-1:1;if(!rail.step(step))selectEffect(nextID(state.id,step));return
  }
  const action={'i':'markIn','o':'markOut','p':'rangeLoop','t':'foldTime','j':'jsIndex','n':'drawer:nodes','d':'drawer:debug',' ':'toggle','r':'restart','l':'random','k':'catalog','g':'stills','c':'view','m':'sound','?':'help','0':'resetView','+':'in','=':'in','-':'out','f':'full','h':'hide'}[key]
  if(action){e.preventDefault();if(!e.repeat||action==='in'||action==='out')handle(action)}
})
let now=0,nextDraw=0
document.addEventListener('visibilitychange',()=>{
  now=nextDraw=elapsedMS=frames=shownFPS=0
  sound.stop()
})
function animate(ms){
  requestAnimationFrame(animate)
  if(combat){combat.frame(ms,!!modal||working);return}
  if(warming||modal&&(!working||modal==='progressOut')){now=0;return}
  const tick=state.hz&&!working?1000/state.hz:0
  if(tick&&ms+.6<nextDraw&&!dirty)return
  nextDraw=tick?Math.max(ms-tick,nextDraw)+tick:ms
  const elapsed=now?Math.max(0,(ms-now)/1000):0
  const dt=Math.min(.24,elapsed);now=ms
  if(practice){
    const binding=stage.getPreviewBinding()
    const frame=practice.advance(dt,lengthOf(),Math.min(.38,(binding.events?.[0]??.36)*.9))
    t=frame.time
    stage.draw(t,dt,true)
    const label=frame.charge?'Charge '+Math.round(frame.charge*100)+'%':frame.active?'Attack '+frame.hits:'Ready'
    if($('#practiceStatus').textContent!==label)$('#practiceStatus').textContent=label
    return
  }
  let reached=false
  if(isPlaying&&!draggingLayer){
    t+=dt*speed
    if(!working&&timeline.range)t=lengthOf()*loopedPosition(t/lengthOf(),timeline.range)
    if(creativeMode&&state.repeat&&t>=lengthOf())t%=lengthOf()
    if(!state.repeat&&t>=lengthOf()){t=lengthOf();isPlaying=false;stage.invalidate();reached=true}
    if(elapsed>0){frames++;elapsedMS+=elapsed}
  }
  if(dirty){stage.configure(state);dirty=false}
  if(cookingVfx&&cookingVfx.state!=='idle')stage.invalidate()
  stage.draw(t,dt,isPlaying&&!draggingLayer)
  sound.sync(state,t,speed,isPlaying&&!draggingLayer&&!working&&!modal&&!dragStart&&!document.hidden)
  if(reached)syncHud()
  if(elapsedMS>.72){
    shownFPS=Math.round(frames/elapsedMS);elapsedMS=0;frames=0;stats()
  }
  if(isPlaying&&!hud.hidden&&ms-lastReadout>=15){lastReadout=ms;updateTrack()}
  updateCompass()
}
function fail(err){
  console.error(err)
  $('#loader').hidden=false
  $('#loader').innerHTML='<b>Eteru-ThreeJS-VFX</b><p>The 3D preview requires WebGL 2. Enable hardware acceleration and open this page in a modern browser.</p><button class="action green" id="retry">Try again</button><button class="action" id="pack">Download source ZIP</button>'
  $('#retry').onclick=()=>location.reload()
  $('#pack').onclick=()=>saveOffline(state)
}
function schedulePrefetch(){
  const queue=[nextID(state.id,-1),nextID(state.id,1)]
  const kinds=new Set()
  for(const id of queue){const rec=byId.get(id);if(rec){kinds.add(rec.kind);for(const m of rec.mods||[])kinds.add(m)}}
  for(const k of ['babylon','vault','kiln','electric','current','bastion','volley'])kinds.add(k)
  const pending=[...kinds].filter(k=>!areKindsLoaded([k]))
  if(!pending.length)return
  const run=()=>ensureKinds(pending).catch(()=>{})
  if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1500})
  else setTimeout(run,300)
}
function startApp(){
try{
  document.documentElement.lang='en'
  try{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
    if(gl)stage=createStage(canvas,state)
  }catch(e){console.warn('3D preview unavailable',e)}
  if(!stage){
    const fresh=canvas.cloneNode(false)
    canvas.replaceWith(fresh);canvas=fresh
    stage=createFlatStage(canvas,state)
    canvas.setAttribute('aria-label','Simplified 2D preview')
  }
  if(!compatibleModes(state).includes(previewActorMode))previewActorMode='auto'
  stage.setPreviewActor?.(actorsEnabled?previewActorMode:'off',actorDistance,selectedWeapon,encounter)
  if(manualControlEnabled)bindPractice(canvas,()=>combat?.player??practice)
  renderHud();renderPanel()
  if(cookingVfx)stage.setCookingOverlay?.(cookingVfx)
  stage.setDebugOverlay?.(combinedDebugOverlay)
  debugGizmos.setDocument(currentDoc?.resolved??currentDoc?.raw,currentDoc?.schedule,state)
  bindAim(canvas,()=>combat?null:state,(x,y)=>stage.pickShield(x,y,t),(patch,at)=>{
    if(working||modal)return
    isPlaying=true;t=lengthOf()*at
    edit(patch)
    now=0
  })
  const qParams=actorParams
  const urlSceneId=qParams.get('scene')
  const sceneStart=Object.hasOwn(SCENE_BY_ID,urlSceneId)||qParams.get('library')==='scenes'||qParams.get('library')==='scene-effects'
  if(requestedId&&!sceneStart&&!query.has('seed'))syncVariation(state)
  if(!sceneStart)stage.draw(t,0,true)
  $('#loader').hidden=true
  requestAnimationFrame(animate)
  loadBakedStills().then(()=>{
    if(rail.visible)rail.refresh()
    if(modal==='catalog')library.refresh()
    if(modal==='gallery')frames3d.gallery(true)
  }).catch(()=>{})
  if(!sceneStart)schedulePrefetch()
  if(document.prerendering)document.addEventListener('prerenderingchange',visits.record,{once:true})
  else visits.record()
  const hashDoc=decodeDocHash(typeof location==='undefined'?'':location.hash)
  if(hashDoc?.format==='eteru-vfx/1'){
    openDocument(hashDoc).catch(()=>{})
  }else if(hashDoc?.format==='eteru-threejs-vfx-v1'&&hashDoc.settings){
    try{const next=parseState(hashDoc.settings);ensureKinds([next.kind,...(next.mods||[]),'classic']).then(()=>edit(next)).catch(()=>{})}catch{}
  }
  const urlScene=qParams.get('sceneDoc')
  const urlT=Number(qParams.get('t'))
  if(!hashDoc&&!qParams.size&&typeof location!=='undefined'&&!location.hash)openWorkspaces()
  if(qParams.get('project')&&!hashDoc){
    projects.read(qParams.get('project')).then(row=>{
      if(row)return enterCreative(row.doc,row.id)
      toast('This local project is unavailable.');openWorkspaces()
    }).catch(()=>{toast('Could not open this browser project.');openWorkspaces()})
  }
  else if(!hashDoc&&(qParams.has('combat')||qParams.get('library')==='attacks')){
    launchCombat(qParams.has('combat')?{...readCombat(qParams),shuffle:qParams.get('shuffle')==='1'}:undefined)
    if(qParams.get('library')==='attacks')combat?.browse()
  }
  else if(Object.hasOwn(SCENE_BY_ID,urlSceneId))playCatalogScene(urlSceneId,Number.isFinite(urlT)?urlT:0,null,qParams.get('solo'))
  else if(qParams.get('library')==='scenes')openSceneCatalog()
  else if(qParams.get('library')==='scene-effects')sceneEffects.open('',qParams.get('q'))
  else if(qParams.get('library')==='vfx')library.catalog()
  else if(qParams.has('creative')){
    const cid=Number(qParams.get('creative'))
    if(qParams.get('creative')==='new')newCreativeProject()
    else if(qParams.get('creative')==='angelic')enterCreative(combatToCreativeDoc({
      type:'special',power:qParams.get('power')||'ultimate',wingMotion:qParams.get('wingMotion')||'falcon',seed:733
    }))
    else if(Number.isInteger(cid)&&byId.has(cid))openPresetInCreative(cid,'exact').then(()=>{
      if(!creativeMode||qParams.get('tracks')!=='camera')return
      handle('crTrack:camera')
      if(qParams.get('keyframe')==='impact')jumpTo(compositionShot(currentDoc.raw).at*lengthOf())
    })
    else enterCreative()
  }
  else if(reviewing&&!hashDoc){
    review.open(state.id)
    if(qParams.get('tracks')==='impact'){
      timeline.setNle(false,{expand:true})
      review.cue()
    }
  }
  else if(urlScene)fetch(urlScene).then(r=>r.ok?r.json():null).then(doc=>{if(doc?.format==='eteru-vfx/1')openDocument(doc)}).catch(()=>{})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('Rendering interrupted. Waiting for graphics context recovery…')})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
}catch(err){fail(err)}
}
const bootKinds=[state.kind,...(state.mods||[]),'classic']
if(areKindsLoaded(bootKinds))startApp()
else ensureKinds(bootKinds).then(startApp,fail)
