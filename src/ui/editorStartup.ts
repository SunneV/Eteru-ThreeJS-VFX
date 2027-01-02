import {translatedHtml as th} from './dom.js'
import {onLanguageChange,t} from '../i18n/runtime.js'
import {byId} from '../catalog/collection.js'
import {nextID} from '../catalog/groups.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {readCombat} from '../combat/links.js'
import {areKindsLoaded,ensureKinds,kindsOf} from '../core/registry.js'
import {createFlatStage} from '../engine/flat/stage.js'
import {createPreviewStage} from './previewRenderer.js'
import {decodeDocHash} from './liveProtocol.js'
import {gameRoute} from './games.js'

export function createPreview(canvas,state,createStage?){
  try{
    const stage=createPreviewStage(canvas,state,createStage)
    if(stage)return {canvas,stage}
  }catch(error){console.warn(t('navigation.text3dPreviewUnavailable'),error)}
  // A canvas which already acquired WebGL cannot acquire a 2D context.
  const fresh=canvas.cloneNode(false)
  canvas.replaceWith(fresh)
  const stage=createFlatStage(fresh,state)
  fresh.setAttribute('aria-label',t('navigation.simplified2dPreview'))
  return {canvas:fresh,stage}
}

export function schedulePrefetch(currentId){
  const kinds=new Set()
  for(const id of [nextID(currentId,-1),nextID(currentId,1)]){
    const rec=byId.get(id)
    if(!rec)continue
    for(const kind of kindsOf(rec))kinds.add(kind)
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

// A link opens an effect before the picker runs, so the form that redraws the
// preset has to be loaded here too.
export const startupKinds=state=>[...kindsOf(state),'classic']

// Resolve direct attack links alongside the initial effect. The loader
// stays visible until both are ready. Shared documents have priority.
export function prepareEditor(query,kinds,warmCombat,hash=globalThis.location?.hash){
  const effects=areKindsLoaded(kinds)?undefined:ensureKinds(kinds)
  if(!wantsCombat(query)||query.get('project')||gameRoute(query)||decodeDocHash(hash))return effects
  const combat=warmCombat()
  return effects?Promise.all([effects,combat]):combat
}

export function startsInScene(query){
  const library=query.get('library')
  return Object.hasOwn(SCENE_BY_ID,query.get('scene'))||library==='scenes'||library==='scene-effects'
}

// A shared document suppresses stored projects, combat and review. Library
// and camera parameters can still direct the user to a specific panel.
export function startupRoute(query,{hashDoc=undefined,reviewing=undefined,home=undefined}){
  const library=query.get('library')
  if(!hashDoc&&!query.size&&home)return {type:'home'}
  const game=!hashDoc&&gameRoute(query)
  if(game)return {type:game}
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
  let closed=false,timer,removeListener
  function toast(message){
    if(closed)return
    notice.hidden=false
    notice.textContent=message
    clearTimeout(timer)
    timer=setTimeout(()=>{notice.hidden=true},2500)
  }
  function fail(error,saveSource?){
    if(closed)return
    console.error(error)
    loader.hidden=false
    removeListener?.()
    removeListener=onLanguageChange(()=>{
      loader.querySelector('p').textContent=t('navigation.the3dPreviewRequiresWebGl2')
      loader.querySelector('#retry').textContent=t('navigation.tryAgain')
      loader.querySelector('#pack').textContent=t('navigation.downloadSourceZip')
    })
    loader.innerHTML=`<b>Eteru VFX</b><p>${th('navigation.the3dPreviewRequiresWebGl2')}</p><button class="action green" id="retry">${th('navigation.tryAgain')}</button><button class="action" id="pack">${th('navigation.downloadSourceZip')}</button>`
    loader.querySelector('#retry').onclick=()=>location.reload()
    loader.querySelector('#pack').onclick=saveSource
  }
  function dispose(){
    closed=true
    removeListener?.()
    clearTimeout(timer)
    for(const button of loader.querySelectorAll('#retry,#pack'))button.onclick=null
  }
  return {toast,fail,dispose}
}
