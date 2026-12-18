import '../loaders.js'
import {areKindsLoaded,ensureKinds,allKinds,controlsOf} from '../core/registry.js'
import {delivery} from './delivery.js'
import {paramsContent} from './controls.js'
import {createRail} from './rail.js'
import {bindPanels} from './panels.js'
import {createJsIndex} from './jsIndex.js'
import {createTimeline,loopedPosition} from './timeline.js'
import {authoredScore} from '../catalog/score.js'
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
import {hueOf,harmonize,colorWheel} from './color.js'
import {createLibrary} from './library.js'
import {looks,applyLook,lookKeys,styleOptions,normalizeLooks} from './profiles.js'
import {cards,nextID,variations} from '../catalog/groups.js'
import {registerSections,section,specific} from './inspector.js'
import {createStage,registerSceneProviders} from '../engine/scene.js'
import {createActor,actorSolver,planActorBinding} from '../actors/index.js'
import {createStage as createStagePreset} from '../stage/index.js'
import {createCookingVfx} from '../engine/cookingVfx.js'
import {createDebugGizmos} from '../engine/debugGizmos.js'
import {SCENES,SCENE_BY_ID} from '../catalog/scenes.js'
import {createSceneCatalog} from './sceneCatalog.js'
import {createNodeGraphDrawer} from './nodeGraph.js'
import {createSequencer} from './sequencer.js'
import {createDebugDrawer} from './debug.js'
import {createLiveBridge,decodeDocHash,encodeDocHash} from './liveBridge.js'
registerSceneProviders({createActor,createStage:createStagePreset,actorSolver,planActorBinding})
import {defaults,defaultState,layerKinds as extra,moods as skies,numberFields,qualities as qualityLabels,styles as modes} from '../api/state.js'
import {saveProject,saveFrame,saveModule,saveSheet,saveOffline,recordClip} from '../export/files.js'

const $=q=>document.querySelector(q)
const sound=createMonitor()
const hud=$('#hud'),editor=$('#editor'),curtain=$('#curtain'),dialog=$('#dialog'),menu=$('#pop')
let canvas=$('#view')
// The combinations shelf keeps the generic gem on the summary card.
const artFor=e=>categoryKeyOf(e)==='combinations'?'gem':artOfCategory(e)||'gem'
const tools={params:['sliders','Tune','Parameters'],style:['wand','Style'],colors:['palette','Colors'],wind:['wind','Wind'],camera:['film','Camera'],scene:['island','Scene'],layers:['layers','Layers']}
const tech=['gem','LOD','Performance']
const palettes=[['#ee3412','#ff9317','#fff6a1'],['#1259d2','#25c6ff','#deffff'],['#421896','#b556ff','#ffdbfc'],['#086151','#29df88','#fbffae'],['#af4335','#ff7196','#ffe8d9'],['#31343b','#9ca7b5','#fafaff']]
// Saved fields of kinds with their own controls (volley arsenal keys).
const kindKeys=allKinds().flatMap(d=>d.controls?.keys??[])
const stateKey='eteru-threejs-vfx-v3', favKey='eteru-threejs-vfx-fav-v1', sceneFavKey='eteru-threejs-vfx-scene-fav-v1'
const sceneParams=['viewMode','shot','travel','shake','smoothing','cadence','cameraCadence','hz','lod',...lookKeys,'looks','wind','direction','gusts','quality','mood','platform','style']
function parseState(data){
  if(!data||!Number.isInteger(data.id)||!byId.has(data.id))throw new Error('Unrecognized effect ID.')
  const s=defaultState(data.id)
  s.looks=normalizeLooks(data.looks,numberFields)
  if(Object.hasOwn(looks,data.style))Object.assign(s,looks[data.style])
  for(const [key,[,lo,hi,step]] of Object.entries(numberFields)){
    if(key in s&&Number.isFinite(data[key]))s[key]=Math.max(lo,Math.min(hi,step===1?Math.round(data[key]):data[key]))
  }
  for(const [key,allowed] of [['style',modes],['mood',skies],['quality',qualityLabels]])if(Object.hasOwn(allowed,data[key]))s[key]=data[key]
  for(const key of ['platform','main'])if(typeof data[key]==='boolean')s[key]=data[key]
  if(Number.isSafeInteger(data.seed))s.seed=data.seed>>>0
  if(Array.isArray(data.colors)&&data.colors.length===3&&data.colors.every(x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x)))s.colors=data.colors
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
  s.duration=durationFor(s)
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
const pic=k=>'<span class="art">'+(isFilm(state.style)?engraving(k):art(k))+'</span>'
const btn=(a,html,tip,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" '+attrs+'>'+html+'</button>'
const ib=(a,i,tip,cls='flat',attrs='')=>btn(a,icon(i),tip,cls,attrs)
const split='<span class="line"></span>'
const num=(n,d=2)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d})
const pad=id=>String(id).padStart(3,'0')
const tick=(key,val)=>key===val?icon('check'):''
const pressed=x=>'aria-pressed="'+x+'"'
let stack=[],future=[],panel='',pop='',modal='',isPlaying=true,speed=1,t=1.7,stage,dragStart=null,toastTimer,working=false,currentDoc=null
const requestedId=Number(new URLSearchParams(typeof location==='undefined'?'':location.search).get('fx'))
if(Number.isInteger(requestedId)&&byId.has(requestedId))state=defaultState(requestedId)
if(requestedId){
  const params=new URLSearchParams(location.search),mode=params.get('mode')
  const seed=params.get('seed')
  if(/^\d{1,10}$/.test(seed)&&Number(seed)<=4294967295)state.seed=Number(seed)
  if(controlsOf(state).shieldModes?.includes(mode)){
    state.shieldMode=mode;state.loop=state.repeat=!['break','raise'].includes(mode)
  }
  if(params.get('repeat')==='1')state.repeat=true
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
const cookingVfx=createCookingVfx()
const debugGizmos=createDebugGizmos()
let nodeGraph,debugDrawer,liveBridge,previewActorMode='off',soloContext=null
const sequencer=createSequencer({
  onSeek:at=>jumpTo(at),
  onMutateDoc:next=>openDocument(next),
  onToggleStateLayer:()=>handle('main')
})
const timeline=createTimeline({hud,btn,esc,state:()=>state,seek:jumpTo,notify:toast,sequencer,
  retime(phaseTiming,at){
    timeline.clear()
    t=at;isPlaying=false
    edit({phaseTiming})
    stage.invalidate()
  },play:at=>{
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
  onMutateDoc:next=>openDocument(next),
  onToggleStateLayer:()=>handle('main'),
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
liveBridge=createLiveBridge({
  stageEl:$('#stage'),
  onDocument:doc=>openDocument(doc),
  cookingVfx,
  onStatusChange:()=>syncStudioBar(),
  notify:toast
})
const profiles=[
  ['x','X','https://x.com/_SunneV_','@_SunneV_'],
  ['yt','YouTube','https://www.youtube.com/@SunneV','@sunnev'],
  ['github','GitHub','https://github.com/SunneV','SunneV']
]
function creatorLinks(showVersion=false){
  const release=showVersion?'<small class="releaseMark">v'+version+'</small>':''
  return '<strong>SunneV</strong>'+release+profiles.map(([key,site,url,handle])=>{
    return '<a href="'+url+'" target="_blank" rel="noopener noreferrer" title="'+url+'" aria-label="'+site+' · '+handle+'">'+
      socialBadge(key)+'</a>'
  }).join('')
}
function renderHud(){
  canvas.setAttribute('aria-label',stage.flat?'Simplified 2D preview':'3D preview. Drag to orbit and scroll to zoom.')
  document.body.classList.toggle('cinematic',isFilm(state.style))
  oldAngle=null
  const toolButtons=Object.entries(tools).map(([k,[i,label,title]])=>
    btn('panel:'+k,pic(i)+'<span>'+label+'</span>',title||label,'','data-tool="'+k+'" aria-controls="editor" aria-expanded="false"')).join('')
  hud.innerHTML='<div class="toolbar">'+
    '<div class="paper bar libraryBar">'+
    btn('catalog',pic('book')+'<span class="wordmark">Library</span>','Eteru-ThreeJS-VFX · Effect library (K)','book')+split+
    '<div id="now"></div>'+ib('random','dice','Random effect (L)','random')+'</div>'+
    '<nav aria-label="Tools" class="paper bar tools">'+toolButtons+
    '<div class="edits">'+split+ib('undo','undo','Undo (Ctrl+Z)','','id="undo"')+ib('redo','redo','Redo (Ctrl+Y)','','id="redo"')+'</div></nav>'+
    '<div class="paper bar actions">'+
    btn('railToggle',icon('rail')+'<span>Effects</span>','Effect list','','id="railToggle" aria-controls="rail"')+split+
    btn('jsIndex',icon('code')+'<span>JS</span>','JavaScript catalog (J)','codeIndex')+
    ib('help','help','About & shortcuts (?)','help')+ib('full',document.fullscreenElement?'exit':'full','Fullscreen (F)','','id="full"')+
    btn('export',icon('download')+'<span>Export</span>','Export or load a project','green export')+'</div></div>'+
    '<div class="paper bar" id="studioProBar" aria-label="Studio Pro tools">'+
      '<select id="actorPreview" aria-label="Preview actor">'+
        '<option value="off">Actor: Off</option><option value="auto">Actor: Auto</option><option value="swordsman">Actor: Sword</option><option value="mage">Actor: Mage</option><option value="guard">Actor: Guard</option>'+
      '</select>'+split+
      btn('scenes',icon('layers')+'<span>Scenes</span>','Choreography & Scene Catalog (Shift+S)','proScenesBtn','id="btnDemos"')+split+
      btn('drawer:nodes','<span>Nodes</span>','Node Graph Inspector (N)','','id="btnNodes" aria-pressed="false"')+
      btn('nleMode','<span>NLE</span>','Multi-Track NLE Sequencer (T)','','id="btnSequencer" aria-pressed="false"')+
      btn('drawer:debug','<span>Debug</span>','Live Debugger & 3D Gizmos (D)','','id="btnDebug" aria-pressed="false"')+
      btn('liveToggle','<i class="liveDotMini"></i><span>Live</span>','Live MCP Sync (Shift+L)','','id="btnLive" aria-pressed="false"')+
    '</div>'+
    '<div class="paper shieldHealth" id="shieldHealth" hidden></div>'+
    '<div class="paper bar" id="soloBanner" hidden></div>'+
    '<div class="paper bar cameraBar"><div id="viewSwitch" role="group" aria-label="Camera mode"></div>'+split+
    ib('out','minus','Zoom out (−)','')+ib('resetView','focus','Reset camera (0)','')+ib('in','plus','Zoom in (+)','')+'</div>'+
    timeline.template()+
    '<div class="paper bar statusBar">'+
    btn('panel:wind',compass()+'<span id="force"></span>','Wind direction and speed','windReadout')+split+
    btn('quality','<span id="qualityLabel">Auto</span>'+icon('chevron'),'Render quality','','id="quality"')+split+
    btn('panel:tech',icon('pulse')+'<span id="metrics">LOD</span>','Performance and refresh rate','','data-tool="tech" aria-controls="editor"')+'</div>'
  timeline.connect()
  const actorSel=$('#actorPreview')
  if(actorSel){
    actorSel.value=previewActorMode
    actorSel.onchange=e=>{
      previewActorMode=e.target.value
      stage?.setPreviewActor?.(previewActorMode)
      stage?.invalidate?.()
    }
  }
  if(!$('#creatorMark')){
    $('#stage').insertAdjacentHTML('beforeend',
      '<aside id="creatorMark" class="creatorLinks" aria-label="Creator and version">'+creatorLinks(true)+'</aside>')
  }
  syncHud()
}
function syncStudioBar(){
  const bn=$('#btnNodes'),bs=$('#btnSequencer'),bd=$('#btnDebug'),bl=$('#btnLive')
  if(bn)bn.setAttribute('aria-pressed',String(Boolean(nodeGraph?.open)))
  if(bs)bs.setAttribute('aria-pressed',String(Boolean(timeline?.nle&&!timeline?.compact)))
  if(bd)bd.setAttribute('aria-pressed',String(Boolean(debugDrawer?.open)))
  if(bl){
    bl.setAttribute('aria-pressed',String(Boolean(liveBridge?.connected)))
    bl.dataset.liveState=liveBridge?.state||'disconnected'
  }
}
function syncHud(light=false){
  if(!light){
    const s=state,on=fav.has(s.id)
    const sb=$('#soloBanner')
    if(sb){
      sb.hidden=!soloContext
      if(soloContext){
        sb.innerHTML='<span class="soloTag">Solo Part</span><span class="soloName" title="'+esc(soloContext.partLabel)+'">'+esc(soloContext.partLabel)+'</span>'+
          btn('soloBack',icon('left')+'<span>Back to #'+soloContext.parentId+'</span>','Return to full preset','seg')+
          btn('soloGraph','⑂ Graph','Return to Component Graph','seg')
      }else sb.innerHTML=''
    }
    const group=$('#viewSwitch')
    if(group.dataset.key!==s.viewMode){
      group.dataset.key=s.viewMode
      group.innerHTML=[['normal','eye','Normal'],['cinema','film','Cinematic']].map(([k,symbol,title])=>
        btn('view:'+k,icon(symbol)+'<span>'+title+'</span>',title+' (C)',s.viewMode===k?'green':'',pressed(s.viewMode===k))).join('')
    }
    const [label,desc]=currentDoc?[currentDoc.raw.name||'Scene',currentDoc.raw.description||currentDoc.raw.level]:names(s)
    const current=currentDoc?label:controlsOf(s).count?label.replace(/\s*×\d+$/,'')+' ×'+s.count:label
    const playback=currentDoc?currentDoc.raw.level:(s.shieldMode==='still'?'Static':s.loop?'Loop':'One-shot')
    const info=currentDoc?playback:'#'+pad(s.id)+' · '+playback
    $('#now').innerHTML=btn('catalog','<span class="words"><b>'+esc(current)+'</b><small>'+info+'</small></span>',current+' · '+info+' — '+desc,'summary')+
    btn('fav',icon('star',on),on?'Remove from favorites':'Add to favorites','fav',pressed(on))
    rail.sync()
    $('#shieldHealth').hidden=!controlsOf(s).active?.(s)||s.main===false
    $('#qualityLabel').textContent=qualityLabels[s.quality]
    $('#speed').innerHTML=num(speed)+'×'+icon('chevron')
    const toggle=$('#toggle')
    const replay=!s.repeat&&!isPlaying&&t>=lengthOf()
    const action=isPlaying?'Pause (Space)':replay?'Replay (Space)':'Play (Space)'
    toggle.title=action;toggle.setAttribute('aria-label',action)
    toggle.innerHTML=icon(isPlaying?'pause':replay?'restart':'play')
    $('#undo').disabled=!stack.length;$('#redo').disabled=!future.length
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
  persist(stateKey,state)
}
function refresh(keep=false){
  dirty=false
  if(currentDoc){
    stage.configureDoc?.(currentDoc.resolved,state)
    syncHud()
    if(panel&&!keep)renderPanel()
    return
  }
  state.duration=durationFor(state)
  if(state.shieldMode==='still'){isPlaying=false;t=0}
  if(!state.repeat&&t>=lengthOf()){t=0;isPlaying=true}
  stage.configure(state)
  if(document.body.classList.contains('cinematic')!==isFilm(state.style))renderHud()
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
async function openDocument(doc,{localLibrary,startSec=0}={}){
  const check=validateDocument(doc)
  if(!check.ok){toast('Invalid document: '+check.errors[0].path+' '+check.errors[0].message);return false}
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
  const schedule=resolved.level==='scene'?compileSceneCore(resolved):null
  currentDoc={raw:structuredClone(doc),resolved,schedule}
  state={...state,short:resolved.name||'Scene',name:resolved.description||resolved.name||'Scene',
    duration:resolved.duration??6,loop:Boolean(resolved.loop),repeat:Boolean(resolved.loop),
    colors:resolved.palette??state.colors,viewMode:resolved.level==='scene'?'cinema':state.viewMode}
  stage.configureDoc?.(resolved,state)
  debugGizmos.setDocument(resolved,schedule,state)
  sequencer.setData({doc:currentDoc,schedule,state,duration:lengthOf()})
  if(resolved.level==='scene'||resolved.level==='composition')timeline.setNle(true)

  const wantsPrewarm=resolved.level==='scene'&&stage?.prewarm&&typeof stage.getRendererInfo==='function'
  if(wantsPrewarm){
    isPlaying=false
    const loader=$('#loader')
    if(loader){
      loader.hidden=false
      loader.innerHTML='<i></i><b>'+esc(resolved.name||'Scene')+'</b><span>Buffering shaders & GPU effects…</span><progress id="prewarmBar" max="100" value="8"></progress>'
    }
    await stage.prewarm(pct=>{
      const bar=$('#prewarmBar')
      if(bar)bar.value=Math.max(5,Math.min(100,Math.round(pct*100)))
    })
    if(loader)loader.hidden=true
  }

  t=startSec>0?Math.min(lengthOf()-.000015,startSec):0
  isPlaying=true;now=0
  stage.invalidate?.()
  syncHud();renderPanel()
  nodeGraph.refresh();debugDrawer.refresh()
  return true
}
function edit(patch,keep=false){
  const before=state
  state=patch.id?patch:{...state,...patch}
  state.duration=durationFor(state)
  if(state.phaseTiming&&!validTiming(state.phaseTiming,authoredScore(state)))state.phaseTiming=null
  saveChange(before);refresh(keep)
}
let pickSeq=0
function applySelected(id,keepVariant=false,fromRail=false){
  currentDoc=null
  timeline.clear()
  const next=defaultState(id)
  sceneParams.forEach(k=>next[k]=state[k])
  if(keepVariant){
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
  debugGizmos.setDocument(null,null,state)
  sequencer.setData({doc:null,schedule:null,state,duration:lengthOf()})
  nodeGraph.refresh();debugDrawer.refresh()
}
function selectEffect(id,keepVariant=false,fromRail=false){
  const seq=++pickSeq
  const rec=byId.get(id)
  const needed=rec?[rec.kind,...(rec.mods||[]),'classic']:['classic']
  if(areKindsLoaded(needed)){applySelected(id,keepVariant,fromRail);return}
  toast('Loading '+rec.kind+'…')
  ensureKinds(needed).then(()=>{if(seq===pickSeq)applySelected(id,keepVariant,fromRail)}).catch(e=>toast('Failed to load effect: '+e.message))
}
function undo(redo=false){
  const from=redo?future:stack,to=redo?stack:future
  if(!from.length)return
  to.push(state);state=from.pop()
  persist(stateKey,state);refresh()
}
function display(key){
  const v=state[key],unit=numberFields[key][4]
  return num(unit==='%'?v*100:v,key==='interval'?3:2)+unit
}
function range(key,custom){
  const [label,min,max,step]=numberFields[key]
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
  if(panel==='params')body=specific(s,{range,optionsList,volleyOptions})+
    paramsContent(s,{range,optionsList,btn,icon,esc,undoRedo:[ib('undo','undo','Undo','flat',stack.length?'':'disabled'),ib('redo','redo','Redo','flat',future.length?'':'disabled')]})
  if(panel==='style')body=styleOptions(s,{btn,icon,range,choose,modes,section,pic,cadence:cadencePicker(s,optionsList)})
  if(panel==='colors')body=colorControls()+'<div class="swatches">'+s.colors.map((c,i)=>'<label><input type="color" data-color="'+i+'" value="'+c+'">'+['Shadow','Midtone','Highlight'][i]+'</label>').join('')+'</div><p>Preset palettes</p><div class="grid">'+palettes.map((p,i)=>btn('palette:'+i,p.map(c=>'<span style="background:'+c+'"></span>').join(''),['Fire','Ice','Arcane','Nature','Rose','Ash'][i],'palette-choice')).join('')+'</div>'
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
  let fields={camera:['viewMode','shot','travel','shake','smoothing','cadence','cameraCadence'],tech:['hz','lod','quality'],params:[...kindKeys,'cadence',...(state.shieldMode?['shieldMode','repeat','loop']:[]),'realm','aperture','depth','force','damage','finish','branches','voltage','width','shockRadius','spall','impactX','impactY','interval','count','pattern',...Object.keys(defaults).filter(k=>k!=='main'),'seed'],style:['style','exposure','heat','lightingPower','bloom'],colors:['colors'],wind:['wind','direction','gusts'],scene:['mood','platform'],layers:['main','mods']}[panel]
  if(panel==='params')fields.push(...controlsOf(state).extraKeys??[])
  edit(Object.fromEntries(fields.filter(k=>k in initial||k==='impactZ').map(k=>[k,initial[k]])))
}
function closePop(){pop='';menu.replaceChildren()}
function showPhases(){
  if(pop==='phases'){closePop();return}
  pop='phases'
  const span=lengthOf(),marks=activeMarks,takes=shotList(state)
  menu.innerHTML='<div class="paper menu phases"><div class="phaseHead"><b>Timeline</b><span>'+timecode(span)+'</span></div>'+
    marks.map(([v,label],i)=>btn('jump:'+i,'<span>'+esc(label)+'</span><b>'+markTime(span*v)+' – '+timecode(span*(marks[i+1]?.[0]??1))+'</b>',label,'flat'+(i===lastPhase?' on':''))).join('')+
    (takes.length?'<div class="phaseHead"><b>Shots</b></div>'+takes.map(([a,label],i)=>btn('take:'+i,'<span>'+esc(label)+'</span><b>'+timecode(onRoll(state,cameraCue(state,a))*span)+'</b>',label,'flat')).join(''):'')+
    (contacts(state).length?'<div class="hitList">'+contacts(state).map((e,i)=>btn('contact:'+i,'<span>'+eventLabel(e)+'</span><b>'+timecode(displayedCue(state,e.at,poseRate(state))*span)+'</b>',eventLabel(e),'flat')).join('')+'</div>':'')+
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
  const current=name==='speed'?speed:state.quality
  menu.innerHTML='<div class="menu paper">'+options.map(([k,label])=>btn('pick:'+name+':'+k,label+tick(k,current),label,'flat'+(k===current?' on':''),pressed(k===current))).join('')+'</div>'
  const el=menu.firstElementChild,rect=$('#'+name).getBoundingClientRect()
  el.style.left=Math.min(window.innerWidth-el.offsetWidth-12,Math.max(12,rect.x+rect.width/2-el.offsetWidth/2))+'px'
  el.style.top=Math.max(7,rect.top-el.offsetHeight-9)+'px'
}
function showModal(type,title,image,html){
  sound.stop()
  if(!modal)previousFocus=document.activeElement
  closePop()
  modal=type
  curtain.hidden=false
  dialog.className='paper '+type
  dialog.innerHTML='<header>'+pic(image)+'<h2 id="modalName">'+title+'</h2>'+(type==='catalog'?'<span class="count"></span>':'')+ib('close','close','Close')+'</header>'+html
  dialog.scrollTop=0
  $('#dialog button')?.focus({preventScroll:true})
}
function closeModal(){
  if(!modal||working)return
  modal='';curtain.hidden=true;dialog.innerHTML=''
  previousFocus?.focus?.({preventScroll:true})
}
registerSections(editor)
const getCurrent=()=>({state,fav,recent})
const rail=createRail({root:$('#rail'),getCurrent,esc,btn,select:id=>selectEffect(id,false,true),icon})
const media=delivery({btn,icon,esc,showModal,dialog})
const jsIndex=createJsIndex({dialog,btn,showModal,getCurrent,esc,icon,toast})
const frames3d=createGallery({dialog,btn,showModal,esc})
const library=createLibrary({dialog,btn,showModal,getCurrent:()=>({state,fav,recent}),esc,artFor})
const markTime=x=>Number(x).toFixed(2)
const frameStep=()=>Number(state.cadence)>0?1/(Number(state.cadence)*state.rate*state.energy):state.cadence==='auto'&&state.style==='toon'?1/(15*state.rate*state.energy):1/(state.hz||60)
const lengthOf=(s=state)=>s.duration/(s.energy*s.rate)
const positionInCycle=()=>state.repeat?t%lengthOf():Math.min(lengthOf(),t)
let activeMarks=[],lastReadout=0,lastPhase=-1,frames=0,elapsedMS=0,shownFPS=0
function rebuildTrack(){
  activeMarks=timeline.rebuild(state,lengthOf())
  sequencer.setData({doc:currentDoc,schedule:currentDoc?.schedule,state,duration:lengthOf()})
  debugGizmos.setDocument(currentDoc?.resolved??currentDoc?.raw,currentDoc?.schedule,state)
  updateTrack()
}
function updateTrack(){
  const current=positionInCycle(),span=lengthOf()
  if(controlsOf(state).status)shotStatus(state,sourceSeconds(state,current),$('#shieldHealth'))
  lastPhase=activeMarks.findLastIndex(([p])=>p<=current/span)
  timeline.sync(state,current,span,isPlaying)
  nodeGraph.sync()
  debugDrawer.sync()
}
function jumpTo(seconds){
  isPlaying=false
  t=Math.min(lengthOf()-.000015,Math.max(0,seconds))
  stage.invalidate();syncHud()
}
function optionsList(map,selected){
  return Object.entries(map).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(selected)===v?'selected':'')+'>'+esc(n)+'</option>').join('')
}
function volleyOptions(){
  if(!controlsOf(state).panel)return ''
  return shotControls(state,{range,optionsList,btn,icon,span:lengthOf()})
}
let harmony='analog'
const harmonies={analog:'Analogous',complement:'Complementary',triad:'Triad',split:'Split complementary',mono:'Monochromatic'}
function wheelPins(){
  return state.colors.map((c,i)=>'<i style="--spin:'+hueOf(c)+'deg;--shade:'+c+';--radius:'+(i===0?36:i===1?52:24)+'px"></i>').join('')
}
function applyHue(angle){
  if(!dragStart)dragStart=state
  state={...state,colors:harmonize(angle,harmony)}
  $('#pins').innerHTML=wheelPins()
  $('#angle').value=angle
  $('#angleText').textContent=angle+'°'
  $('.gradientLine').style.background='linear-gradient(to right,'+state.colors.join(',')+')'
  editor.querySelectorAll('[data-color]').forEach((el,i)=>el.value=state.colors[i])
  dirty=true
}
function colorControls(){
  const angle=hueOf(state.colors[1])
  return '<div class="harmony"><div id="wheel" style="background:'+colorWheel+'"><div id="pins">'+wheelPins()+'</div></div>'+
    '<div class="stack"><b>Harmony</b><select id="chord" aria-label="Harmony">'+optionsList(harmonies,harmony)+'</select>'+
    '<label class="row between" for="angle">Hue<output id="angleText">'+angle+'°</output></label><input id="angle" type="range" min="0" max="359" value="'+angle+'"></div></div>'+
    '<div class="gradientLine" style="background:linear-gradient(to right,'+state.colors.join(',')+')"></div>'
}
let wheelPointer=-1
function wheelEvent(e){
  const bounds=$('#wheel').getBoundingClientRect()
  const x=e.clientX-bounds.x-bounds.width/2,y=e.clientY-bounds.y-bounds.height/2
  applyHue(Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360)
}
editor.addEventListener('pointerdown',e=>{
  const wheel=e.target.closest('#wheel')
  if(!wheel)return
  e.preventDefault();wheel.setPointerCapture(e.pointerId)
  wheelPointer=e.pointerId;wheelEvent(e)
})
editor.addEventListener('pointermove',e=>{if(e.pointerId===wheelPointer)wheelEvent(e)})
for(const event of ['pointerup','pointercancel','lostpointercapture'])editor.addEventListener(event,e=>{
  if(e.pointerId!==wheelPointer)return
  wheelPointer=-1
  if(dragStart){saveChange(dragStart);dragStart=null;refresh(true)}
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
          '<h3>Eteru-ThreeJS-VFX <span class="aboutVer">v'+version+'</span></h3>'+
          '<p>Procedural VFX generator for Three.js r180 and WebGL 2. Choose from 4,804 presets across 59 categories and 14 elemental schools.</p>'+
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
const formats=()=>({
  ports:['code','Engine shaders','Bevy · Godot · Unity URP · Unreal Engine'],
  gif:['film','Animated GIF','Full cycle or A–B selection'],
  js:['code','Three.js module','Ready-to-use .mjs effect with an update() method'],
  json:['file','JSON project','Save parameters, layers and scene look'],
  png:['image','PNG still','Current preview frame at viewport resolution'],
  alpha:['layers','Transparent PNG','Effect only with alpha channel, 1536 × 1536 px'],
  sheet:['grid','Sprite sheet','16 frames across the full cycle, 4 × 4'],
  clip:['film','WebM recording',sound.enabled&&contacts(state).length?'Full cycle with sound effects':'Full cycle without audio'],
  offline:['zip','Full generator ZIP','Source code, assets and offline scripts']
})
function exporting(){
  const canRecord=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported('video/webm')&&!!canvas.captureStream
  showModal('exports','Export','layers','<div class="stack">'+(stage.flat?'<p class="hint">2D preview. PNG and WebM capture this approximation. The Three.js module keeps the 3D effect.</p>':'')+Object.entries(formats()).filter(([k])=>k!=='clip'||canRecord).map(([k,[i,label,note]])=>btn('save:'+k,icon(i)+'<span>'+label+'<small class="small">'+note+'</small></span>',label,'choice option')).join('')+
    '<div class="divider"></div>'+btn('import',icon('upload')+'Load JSON project','Open project file','action')+'</div>')
}
async function exportFile(k){
  if(working)return
  if(k==='ports'||k==='gif'){media.setup(k,state,timeline.selection,stage.flat);return}
  working=true
  const wasPlaying=isPlaying,wasTime=t,wasSpeed=speed
  try{
    dialog.querySelectorAll('button').forEach(b=>b.disabled=true)
    const update=msg=>$('#modalName').textContent=msg
    update('Preparing file…')
    if(k==='json')saveProject(state)
    if(k==='js')await saveModule(state)
    if(k==='offline')await saveOffline(state)
    if(k==='png'||k==='alpha')await saveFrame(state,stage,(!state.repeat&&t>=lengthOf())?lengthOf()*.46:t,k==='alpha')
    if(k==='sheet'){isPlaying=false;await saveSheet(state,stage,t,update)}
    if(k==='clip'){t=0;speed=1;isPlaying=true;now=0;stage.draw(t,0,true);await recordClip(state,canvas,update,sound)}
    working=false;closeModal();toast('File ready to download')
  }catch(err){
    console.error(err);working=false;exporting();toast('Export failed. '+err.message)
  }finally{isPlaying=wasPlaying;t=wasTime;speed=wasSpeed;stage.invalidate();working=false;syncHud()}
}
$('#import').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>500000)throw Error('File is too large.')
    const project=JSON.parse(await file.text())
    if(project.format==='eteru-vfx/1'){
      closeModal()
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
const sceneCatalog=createSceneCatalog({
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
async function playCatalogScene(sceneId,startSec=0,toolAction=null){
  const entry=SCENE_BY_ID[sceneId]??SCENES[0]
  if(!entry)return
  try{
    soloContext=null
    closeModal()
    const alreadyOpen=currentDoc?.resolved?.level==='scene'&&currentDoc.raw?.name===entry.name
    const seekAt=Number(startSec)||0
    if(!alreadyOpen){
      const res=await fetch('./'+entry.file,{cache:'no-store'})
      if(!res.ok)throw Error('HTTP '+res.status)
      const doc=await res.json()
      await openDocument(doc,{startSec:seekAt})
    }else if(seekAt>0){
      t=Math.min(lengthOf()-.000015,seekAt)
      stage.invalidate();syncHud()
    }
    isPlaying=true;now=0
    if(toolAction==='nodes'){nodeGraph.setOpen(true);debugDrawer.setOpen(false)}
    if(toolAction==='nle'){timeline.setNle(true)}
    syncStudioBar()
    toast(seekAt>0?`${entry.name} @ ${seekAt.toFixed(1)}s`:`Loaded ${entry.name}`)
  }catch(err){
    toast('Could not load scene '+entry.name+': '+(err?.message||'error'))
  }
}
function handle(action){
  if(working)return
  const parts=action.split(':')
  const a=parts[0],k=parts[1],v=parts.slice(2).join(':'),rest=parts.slice(1).join(':')
  if(pop&&!['speed','quality','phases','frameBack','frameNext','demos'].includes(a))closePop()
  if(state.shieldMode==='still'&&(a==='toggle'||a==='restart')){
    t=0;isPlaying=true
    edit({shieldMode:controlsOf(state).shieldModes?'powered':'active',loop:true,repeat:true})
    return
  }
  switch(a){
    case 'zoomMore':case 'zoomLess':case 'zoomAll':case 'foldTime':case 'nleMode':case 'markIn':case 'markOut':case 'rangeClear':case 'rangeLoop':
      timeline.action(a);stage.invalidate();syncStudioBar();break
    case 'scenes':case 'demos':openSceneCatalog();break
    case 'scCat':case 'scSelect':case 'scFav':case 'scReset':sceneCatalog.action(a,k);break
    case 'playScene':playCatalogScene(k,Number(v||0));break
    case 'sceneTool':playCatalogScene(k,0,v);break
    case 'shareDoc':closeModal();closePop();shareCurrentDoc();break
    case 'livePop':closeModal();closePop();liveBridge.openPopover(true);break
    case 'liveToggle':{
      const on=liveBridge.toggle()
      syncStudioBar()
      toast(on?'Live MCP Sync connected':'Live MCP Sync disconnected')
      break
    }
    case 'drawer':{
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
    case 'view':{
      const mode=k||(state.viewMode==='normal'?'cinema':'normal')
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
    case 'catalog':library.catalog();break
    case 'jsIndex':jsIndex.open();break
    case 'railToggle':
      rail.toggle()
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
      edit({...partial,count:state.count===1?8:state.count,interval:state.interval||.126,seed:Math.floor(Math.random()*999999)+1})
      break
    }
    case 'contact':{
      const event=contacts(state)[+k],rate=poseRate(state)
      if(!event)break
      jumpTo(displayedCue(state,event.at,rate)*lengthOf()+.00001);break
    }
    case 'random':selectEffect(nextID(state.id,1+Math.floor(Math.random()*(cards.length-1))));break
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
      const cue=inSource(state,activeMarks[+k][0])
      jumpTo(displayedCue(state,cue,poseRate(state))*lengthOf()+.000001);break
    }
    case 'repeat':timeline.clear();t=positionInCycle();edit({repeat:!state.repeat});break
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
      selectEffect(+k);break
    }
    case 'fav':
      if(fav.has(state.id))fav.delete(state.id);else fav.add(state.id)
      persist(favKey,[...fav]);syncHud();break
    case 'toggle':timeline.follow();if(!state.repeat&&t>=lengthOf())t=0;isPlaying=!isPlaying;stage.invalidate();syncHud();break
    case 'restart':timeline.follow();t=(timeline.range?.[0]??0)*lengthOf();isPlaying=true;stage.invalidate();syncHud();break
    case 'speed':case 'quality':openPop(a);break
    case 'pick':if(k==='speed'){speed=+v;syncHud()}else edit({quality:v});break
    case 'help':help();break
    case 'licenses':licenses();break
    case 'full':fullscreen();break
    case 'export':exporting();break
    case 'import':$('#import').click();break
    case 'save':exportFile(k);break
    case 'bake':{
      working=true
      media.bake(state,stage).then(saved=>{
        working=false;closeModal();now=0
        toast(saved?'Export ready':'Export cancelled')
      }).catch(e=>{working=false;console.error(e);exporting();toast('Export error · '+e.message)})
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
    case 'set':edit(k==='style'?applyLook(state,v):k==='shot'?{shot:v,viewMode:v==='fixed'?'normal':'cinema'}:{[k]:v});break
    case 'seed':t=0;isPlaying=true;edit({seed:Math.floor(Math.random()*999999)+1});break
    case 'air':edit({wind:+k});break
    case 'palette':edit({colors:[...palettes[+k]]});break
    case 'platform':edit({platform:!state.platform});break
    case 'main':if(state.mods.length)edit({main:!state.main});else toast('Add a second layer before hiding the main layer.');break
    case 'remove':edit({mods:state.mods.filter(m=>m!==k),main:state.mods.length===1||state.main});break
    case 'add':edit({mods:[...state.mods,$('#extra').value]});break
    case 'hide':toggleHUD();break
  }
}
document.addEventListener('click',e=>{
  if(e.target===curtain){closeModal();return}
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
  const el=e.target,{key,color}=el.dataset
  if(controlsOf(state).options?.[el.id]?.includes?.(el.value)){
    const patch={[el.id]:el.value}
    if(el.id==='target'&&el.value!=='none'&&state.aim==='formation')patch.aim='focus'
    if(el.id==='arrow'&&el.value!=='native'&&state.pattern==='line'&&state.count===1)patch.pattern='bow'
    edit(patch);return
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
  if(el.id==='formation'){edit({pattern:el.value});return}
  if(el.id==='angle'||el.id==='chord'){
    if(el.id==='chord')harmony=el.value
    applyHue(Number($('#angle').value));return
  }
  if(!key&&color===undefined)return
  if(!dragStart)dragStart=state
  if(key){
    const value=Number(el.value)
    state={...state,[key]:value};if(key==='impactX'||key==='impactY')delete state.impactZ;state.duration=durationFor(state)
    if(state.phaseTiming&&!validTiming(state.phaseTiming,authoredScore(state)))state.phaseTiming=null
    $('#o-'+key).textContent=display(key)
    el.style.setProperty('--pct',(value-Number(el.min))/(Number(el.max)-Number(el.min))*100+'%')
    if(key==='wind')editor.querySelectorAll('.seg').forEach(b=>b.classList.toggle('active',Number(b.dataset.act.split(':')[1])===value))
    if(key==='rate'&&state.cine)editor.querySelectorAll('[data-cue]').forEach(n=>n.textContent=timecode(lengthOf()*onRoll(state,state.cine[n.dataset.cue])))
    if($('.volleyBox .between span'))$('.volleyBox .between span').textContent=timecode(lengthOf())
    syncHud(true)
  }else{
    const colors=state.colors.slice();colors[color]=el.value;state={...state,colors}
    $('#pins').innerHTML=wheelPins()
    $('.gradientLine').style.background='linear-gradient(to right,'+state.colors.join(',')+')'
    $('#angle').value=hueOf(colors[1]);$('#angleText').textContent=$('#angle').value+'°'
  }
  dirty=true
})
editor.addEventListener('change',e=>{
  if(e.target.id==='docBarrierStrength'&&currentDoc){
    const val=Number(e.target.value),bName=currentDoc.raw.outcome?.barrier
    const next=structuredClone(currentDoc.raw),actor=next.actors?.find(a=>a.as===bName)
    if(actor){
      if(actor.effect){actor.effect.render.params??={};actor.effect.render.params.strength=val}
      else{actor.with??={};actor.with.strength=val}
      openDocument(next)
    }
    return
  }
  if(e.target.id==='variationSeed'){
    const seed=Number(e.target.value)
    if(e.target.value===''||!Number.isInteger(seed)||seed<0||seed>4294967295){
      e.target.value=state.seed
      toast('Use a whole number from 0 to 4294967295.')
    }else if(seed!==state.seed){
      t=0;isPlaying=true;edit({seed})
    }
    return
  }
  if(dragStart){
    const refold=(dragStart.volume===0)!==(state.volume===0)
    saveChange(dragStart);dragStart=null;refresh(!refold)
    const local=editor.querySelector('[data-act="undo"]')
    if(local){local.disabled=!stack.length;editor.querySelector('[data-act="redo"]').disabled=!future.length}
  }
})
document.addEventListener('keydown',e=>{
  if(working){if(e.key==='Escape')media.cancel();return}
  if(e.key==='Escape'){
    if(modal)closeModal()
    else if(pop)closePop()
    else if(nodeGraph?.open){nodeGraph.setOpen(false);syncStudioBar()}
    else if(debugDrawer?.open){debugDrawer.setOpen(false);syncStudioBar()}
    else if(hud.hidden)toggleHUD()
    else{panel='';renderPanel()}
    return
  }
  if(modal){
    if(e.key==='Enter'&&e.target.id==='query')$('.listRow')?.click()
    if(e.key==='Tab'){
      const els=[...dialog.querySelectorAll('button:not(:disabled), select, input, [tabindex="0"]')]
      if(e.shiftKey&&e.target===els[0]){e.preventDefault();els.at(-1)?.focus()}
      else if(!e.shiftKey&&e.target===els.at(-1)){e.preventDefault();els[0]?.focus()}
    }
    return
  }
  if(e.target.matches('input,select,textarea')&&!(e.target.type==='range'&&e.key===' '))return
  const key=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
    if(['z','y'].includes(key)){e.preventDefault();undo(key==='y'||e.shiftKey)}
    return
  }
  if(e.altKey)return
  if(e.shiftKey&&key==='l'){e.preventDefault();handle('liveToggle');return}
  if(e.shiftKey&&key==='s'){e.preventDefault();handle('scenes');return}
  if(key===','||key==='.'){e.preventDefault();jumpTo(positionInCycle()+(key==='.'?1:-1)*frameStep());return}
  if(key==='arrowleft'||key==='arrowright'){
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
  if(modal&&(!working||modal==='progressOut')){now=0;return}
  const tick=state.hz&&!working?1000/state.hz:0
  if(tick&&ms+.6<nextDraw&&!dirty)return
  nextDraw=tick?Math.max(ms-tick,nextDraw)+tick:ms
  const elapsed=now?Math.max(0,(ms-now)/1000):0
  const dt=Math.min(.24,elapsed);now=ms
  let reached=false
  if(isPlaying){
    t+=dt*speed
    if(!working&&timeline.range)t=lengthOf()*loopedPosition(t/lengthOf(),timeline.range)
    if(!state.repeat&&t>=lengthOf()){t=lengthOf();isPlaying=false;stage.invalidate();reached=true}
    if(elapsed>0){frames++;elapsedMS+=elapsed}
  }
  if(dirty){stage.configure(state);dirty=false}
  if(cookingVfx.state!=='idle')stage.invalidate()
  stage.draw(t,dt,isPlaying)
  sound.sync(state,t,speed,isPlaying&&!working&&!modal&&!dragStart&&!document.hidden)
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
  renderHud();renderPanel()
  stage.setCookingOverlay?.(cookingVfx)
  stage.setDebugOverlay?.(debugGizmos)
  debugGizmos.setDocument(currentDoc?.resolved??currentDoc?.raw,currentDoc?.schedule,state)
  bindAim(canvas,()=>state,(x,y)=>stage.pickShield(x,y,t),(patch,at)=>{
    if(working||modal)return
    isPlaying=true;t=lengthOf()*at
    edit(patch)
    now=0
  })
  stage.draw(t,0,true)
  $('#loader').hidden=true
  requestAnimationFrame(animate)
  loadBakedStills().then(()=>{
    if(rail.visible)rail.refresh()
    if(modal==='catalog')library.refresh()
    if(modal==='gallery')frames3d.gallery(true)
  }).catch(()=>{})
  schedulePrefetch()
  const hashDoc=decodeDocHash(typeof location==='undefined'?'':location.hash)
  if(hashDoc?.format==='eteru-vfx/1'){
    openDocument(hashDoc).catch(()=>{})
  }else if(hashDoc?.format==='eteru-threejs-vfx-v1'&&hashDoc.settings){
    try{const next=parseState(hashDoc.settings);ensureKinds([next.kind,...(next.mods||[]),'classic']).then(()=>edit(next)).catch(()=>{})}catch{}
  }
  const qParams=new URLSearchParams(typeof location==='undefined'?'':location.search)
  const urlSceneId=qParams.get('scene')
  const urlScene=qParams.get('sceneDoc')
  const urlT=Number(qParams.get('t'))
  if(urlSceneId&&SCENE_BY_ID[urlSceneId])playCatalogScene(urlSceneId,Number.isFinite(urlT)?urlT:0)
  else if(urlScene)fetch(urlScene).then(r=>r.ok?r.json():null).then(doc=>{if(doc?.format==='eteru-vfx/1')openDocument(doc)}).catch(()=>{})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('Rendering interrupted. Waiting for graphics context recovery…')})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
}catch(err){fail(err)}
}
const bootKinds=[state.kind,...(state.mods||[]),'classic']
if(areKindsLoaded(bootKinds))startApp()
else ensureKinds(bootKinds).then(startApp,fail)
