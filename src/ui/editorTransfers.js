import {label,lang,t} from '../i18n/runtime.js'
import {byId,packKeyOf} from '../catalog/collection.js'
import {slug} from '../core/slug.js'
import {toDoc} from '../core/document/adapter.js'
import {areKindsLoaded,ensureKinds} from '../core/registry.js'
import {parseState} from './editorSettings.js'
import {decodeDocHash,encodeDocHash} from './liveProtocol.js'

const levelName=level=>lang==='en'||!level?level:label('editorTerms',level[0].toUpperCase()+level.slice(1))

// Shared legacy settings leave the current playhead alone. Picking a
// legacy file explicitly starts it at zero, even if a preview was paused.
export function createDocumentTransfers({isDisposed,begin,toast,openDocument,enterCreative,closeModal,restore}){
  const request=()=>begin?begin():()=>!isDisposed()
  function share(state,raw){
    const doc=raw??toDoc(state,{key:packKeyOf(byId.get(state.id))+':'+slug(state.short)})
    const hash=encodeDocHash(doc)
    let changed=false
    if(typeof history!=='undefined'&&history.replaceState){
      try{history.replaceState(null,'',hash);changed=true}
      catch{changed=false}
    }
    const full=typeof location!=='undefined'?location.href.split('#')[0]+hash:hash
    const fallback=()=>{
      if(isDisposed())return
      if(changed)toast(t('delivery.updateUrl'))
      else window.prompt(t('delivery.copyLink'),full)
    }
    if(typeof navigator!=='undefined'&&navigator.clipboard?.writeText){
      navigator.clipboard.writeText(full).then(()=>{if(!isDisposed())toast(t('delivery.copied'))},fallback)
    }else fallback()
  }

  async function loadSharedDocument(doc){
    const current=request()
    try{
      if(doc.format==='eteru-vfx/1')return await openDocument(doc,{current})
      if(doc.format!=='eteru-threejs-vfx-v1'||!doc.settings)return
      const next=parseState(doc.settings)
      await ensureKinds([next.kind,...(next.mods||[]),'classic'])
      if(current())restore(next,false)
    }catch(error){
      if(current())console.warn('Could not load the shared document',error)
    }
  }

  function loadHash(hash){
    const doc=decodeDocHash(hash)
    if(doc)loadSharedDocument(doc)
    return Boolean(doc)
  }

  async function importProject(e){
    const file=e.target.files[0]
    e.target.value=''
    if(!file||isDisposed())return
    const current=request()
    try{
      if(file.size>500000)throw Error('File is too large.')
      const project=JSON.parse(await file.text())
      if(!current())return
      if(project.format==='eteru-vfx/1'){
        closeModal()
        if(project.level==='composition'){await enterCreative(project,undefined,current);return}
        if(await openDocument(project,{current})&&current())toast(t('delivery.loaded',{name:project.name||levelName(project.level)}))
        return
      }
      if(project.format!=='eteru-threejs-vfx-v1')throw Error('Unrecognized project file format.')
      const next=parseState(project.settings)
      const needed=[next.kind,...(next.mods||[]),'classic']
      if(!areKindsLoaded(needed))await ensureKinds(needed)
      if(!current())return
      closeModal()
      restore(next,true)
      toast(t('delivery.projectLoaded'))
    }catch{
      if(current())toast(t('delivery.readFailed'))
    }
  }
  async function loadProject(projects,id,openWorkspaces){
    const current=request()
    try{
      const row=await projects.read(id)
      if(!current())return
      if(row)return await enterCreative(row.doc,row.id,current)
      toast(t('delivery.missing'))
    }catch{
      if(!current())return
      toast(t('delivery.openFailed'))
    }
    openWorkspaces()
  }

  let sceneRequest
  async function loadScene(url){
    const current=request()
    sceneRequest?.abort()
    const pending=sceneRequest=typeof AbortController==='function'?new AbortController():null
    try{
      const response=await fetch(url,{signal:sceneRequest?.signal})
      if(!response.ok||!current())return
      const doc=await response.json()
      if(doc?.format==='eteru-vfx/1'&&current())await openDocument(doc,{current})
    }catch(error){
      if(current())console.warn('Could not load the scene',error)
    }finally{
      if(sceneRequest===pending)sceneRequest=null
    }
  }
  return {share,loadHash,importProject,loadProject,loadScene,dispose:()=>sceneRequest?.abort()}
}
