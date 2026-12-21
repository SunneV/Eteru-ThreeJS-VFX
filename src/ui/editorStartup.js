import {byId} from '../catalog/collection.js'
import {nextID} from '../catalog/groups.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {readCombat} from '../combat/links.js'
import {areKindsLoaded,ensureKinds} from '../core/registry.js'
import {createFlatStage} from '../engine/flat/stage.js'
import {createPreviewStage} from './previewRenderer.js'
import {decodeDocHash} from './liveProtocol.js'

export function createPreview(canvas,state,createStage){
  try{
    const stage=createPreviewStage(canvas,state,createStage)
    if(stage)return {canvas,stage}
  }catch(error){console.warn('3D preview unavailable',error)}
  // A canvas which already acquired WebGL cannot acquire a 2D context.
  const fresh=canvas.cloneNode(false)
  canvas.replaceWith(fresh)
  const stage=createFlatStage(fresh,state)
  fresh.setAttribute('aria-label','Simplified 2D preview')
  return {canvas:fresh,stage}
}

export function schedulePrefetch(currentId){
  const kinds=new Set()
  for(const id of [nextID(currentId,-1),nextID(currentId,1)]){
    const rec=byId.get(id)
    if(!rec)continue
    kinds.add(rec.kind)
    for(const mod of rec.mods||[])kinds.add(mod)
  }
  for(const k of ['babylon','vault','kiln','electric','current','bastion','volley'])kinds.add(k)
  const pending=[...kinds].filter(k=>!areKindsLoaded([k]))
  if(!pending.length)return
  let cancelled=false
  const run=()=>{
    if(!cancelled)ensureKinds(pending).catch(()=>{ /* The picker retries and reports import failures. */ })
  }
  if(typeof globalThis.requestIdleCallback==='function'){
    const id=globalThis.requestIdleCallback(run,{timeout:1500})
    return ()=>{cancelled=true;globalThis.cancelIdleCallback?.(id)}
  }
  const id=setTimeout(run,300)
  return ()=>{cancelled=true;clearTimeout(id)}
}

const wantsCombat=query=>query.has('combat')||query.get('library')==='attacks'

// Resolve direct attack links alongside the initial effect. The loader
// stays visible until both are ready. Shared documents have priority.
export function prepareEditor(query,kinds,warmCombat,hash=globalThis.location?.hash){
  const effects=areKindsLoaded(kinds)?undefined:ensureKinds(kinds)
  if(!wantsCombat(query)||query.get('project')||decodeDocHash(hash))return effects
  const combat=warmCombat()
  return effects?Promise.all([effects,combat]):combat
}

export function startsInScene(query){
  const library=query.get('library')
  return Object.hasOwn(SCENE_BY_ID,query.get('scene'))||library==='scenes'||library==='scene-effects'
}

// A shared document suppresses stored projects, combat and review. Library
// and camera parameters can still direct the user to a specific panel.
export function startupRoute(query,{hashDoc,reviewing,home}){
  const library=query.get('library')
  if(!hashDoc&&!query.size&&home)return {type:'home'}
  if(!hashDoc&&query.has('survival'))return {type:'survival'}
  if(!hashDoc&&query.get('project'))return {type:'project',id:query.get('project')}
  if(!hashDoc&&wantsCombat(query)){
    const config=query.has('combat')?{...readCombat(query),shuffle:query.get('shuffle')==='1'}:undefined
    return {type:'combat',config,browse:library==='attacks'}
  }
  const id=query.get('scene')
  if(Object.hasOwn(SCENE_BY_ID,id)){
    const at=Number(query.get('t'))
    return {type:'scene',id,at:Number.isFinite(at)?at:0,solo:query.get('solo')}
  }
  if(library==='scenes'||library==='vfx')return {type:library}
  if(library==='scene-effects')return {type:library,search:query.get('q')}
  if(query.has('creative')){
    const key=query.get('creative'),preset=Number(key)
    if(key==='new')return {type:'new'}
    if(key==='angelic')return {type:key,config:{
      type:'special',power:query.get('power')||'ultimate',wingMotion:query.get('wingMotion')||'falcon',seed:733
    }}
    if(Number.isInteger(preset)&&byId.has(preset))return {
      type:'preset',id:preset,camera:query.get('tracks')==='camera',impact:query.get('keyframe')==='impact'
    }
    return {type:'creative'}
  }
  if(reviewing&&!hashDoc)return {type:'review',impact:query.get('tracks')==='impact'}
  if(query.get('sceneDoc'))return {type:'sceneDoc',url:query.get('sceneDoc')}
  return {type:'preview'}
}

export function createEditorStatus(notice,loader){
  let closed=false,timer
  function toast(message){
    if(closed)return
    notice.hidden=false
    notice.textContent=message
    clearTimeout(timer)
    timer=setTimeout(()=>{notice.hidden=true},2500)
  }
  function fail(error,saveSource){
    if(closed)return
    console.error(error)
    loader.hidden=false
    loader.innerHTML='<b>Eteru-ThreeJS-VFX</b><p>The 3D preview requires WebGL 2. Enable hardware acceleration and open this page in a modern browser.</p><button class="action green" id="retry">Try again</button><button class="action" id="pack">Download source ZIP</button>'
    loader.querySelector('#retry').onclick=()=>location.reload()
    loader.querySelector('#pack').onclick=saveSource
  }
  function dispose(){
    closed=true
    clearTimeout(timer)
    for(const button of loader.querySelectorAll('#retry,#pack'))button.onclick=null
  }
  return {toast,fail,dispose}
}
