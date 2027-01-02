import {inheritProjectTitle} from './projectTitle.js'
import {compileScene} from '../core/scene.js'
import {compositionShot} from '../engine/impactMotion.js'
import {sameData} from './editorData.js'
import {documentSettings,prepareEditorDocument} from './editorDocument.js'
import {readScene} from './sceneEffects.js'
import {withSceneLoader} from './sceneLoading.js'

// Opening a document competes with another catalog selection. Editing the
// current composition has its own revision so a stale drag cannot save over
// a more recent edit, a different project or a closed editor.
export function createEditorDocuments({session,clock,timeline,selection,projects,sound,toast,
  viewMode,beforeInstall,onInstalled,onEdited}){
  let draft=null,revision=0
  function cancelEdits(){
    revision++
    draft=null
    clock.dragging=false
  }
  function onDragging(value){
    if(session.disposed)return
    clock.dragging=value
    clock.now=0
    session.stage?.invalidate()
  }
  function prepareDocument(doc,localLibrary){
    return prepareEditorDocument(doc,session.state.style,localLibrary)
  }
  async function openDocument(doc,options:{entry?:{id:string,name?:string},current?:()=>boolean,[key:string]:unknown}={}){
    if(session.disposed||session.warming)return false
    const {entry,current=selection.begin()}=options
    if(!current())return false
    const request={...options,current}
    if(!entry&&doc.level!=='scene')return install(doc,request)
    session.warming=true
    sound.stop()
    sound.beginScene()
    try{
      const name=entry?.name??doc?.name
      return await withSceneLoader(document.querySelector('#loader'),{name,entry},async progress=>{
        const source=entry?await readScene(entry):doc
        return current()&&install(source,request,progress)
      })
    }finally{
      session.warming=false
      clock.now=0
    }
  }
  async function install(doc,options,progress?){
    const {localLibrary,startSec=0,sceneId=options.entry?.id,editing=0,current,creative}=options
    const valid=()=>!session.disposed&&(!current||current())&&
      (!editing||session.creativeMode&&editing===revision)
    let resolved
    try{resolved=await prepareDocument(doc,localLibrary)}
    catch(error){if(valid())toast(error.message);return false}
    if(!valid())return false
    const scene=resolved.level==='scene'
    beforeInstall(doc,{scene,editing,creative})
    const {stage,creativeMode}=session
    const span=editing?clock.lengthOf():0
    const fraction=editing?clock.positionInCycle(span)/span:0
    const raw=structuredClone(doc)
    inheritProjectTitle(editing?session.currentDoc?.raw:doc,raw)
    session.currentDoc={raw,resolved,sceneId}
    if(scene)sound.warmScene(resolved.sound)
    session.state=documentSettings(session.state,resolved,{creativeMode,editing,view:viewMode})
    const instance=stage.configureDoc?.(resolved,session.state,null,creativeMode||!!editing)
    if(creativeMode&&!editing&&doc.cameraTrack?.eye)stage.setShot?.(compositionShot(doc),true)
    // The renderer's schedule includes the actor and socket solver.
    session.currentDoc.schedule=scene?instance?.schedule??compileScene(resolved):null
    if(editing){
      const duration=clock.lengthOf()
      clock.time=Math.min(duration-.000015,fraction*duration)
      stage.invalidate()
      onInstalled(true)
      return true
    }
    if(scene||resolved.level==='composition')timeline.setNle(true)
    timeline.clear()
    clock.time=startSec>0?Math.min(clock.lengthOf()-.000015,startSec):0
    // Install the final HUD while the scene loader still owns the clock.
    // The browser can lay out and rasterize the timeline during compilation.
    clock.playing=true
    clock.now=0
    stage.invalidate?.()
    onInstalled(false)
    if(scene)await stage.prewarm?.(progress,clock.time)
    return valid()
  }
  async function editDocument(next){
    if(session.disposed)return false
    if(session.creativeMode&&next.level==='composition'){
      const editing=++revision
      const ok=await install(next,{editing})
      if(session.disposed||editing!==revision)return false
      draft=null
      if(ok)projects.save(session.currentDoc.raw)
      else session.stage.getSceneInstance?.()?.previewLayers?.(session.currentDoc.raw.layers)
      onEdited(true)
      session.stage.invalidate()
      return ok
    }
    const playing=clock.playing
    const ok=await openDocument(next,{startSec:clock.positionInCycle(),sceneId:session.currentSceneId()})
    if(!ok||session.disposed)return false
    clock.playing=playing
    session.stage.invalidate()
    onEdited(false)
  }
  async function commitCreativeDoc(next,before=session.currentDoc?.raw){
    const installed=session.currentDoc?.raw
    if(!await editDocument(next)||session.disposed)return false
    if(before&&!sameData(before,next)){
      // The installed snapshot is isolated. Copy a caller-owned baseline.
      session.docHistory.save(before===installed?before:structuredClone(before))
      document.querySelector<HTMLButtonElement>('#undo').disabled=false
      document.querySelector<HTMLButtonElement>('#redo').disabled=true
    }
    return true
  }
  function previewCreativeDoc(next){
    if(session.disposed||!session.creativeMode||next.level!=='composition')return
    draft=next
    const instance=session.stage.getSceneInstance?.()
    instance?.previewLayers?.(draft.layers,draft)
    if(draft.colorDirector&&draft.colorDirector.enabled!==session.currentDoc.raw.colorDirector?.enabled)
      instance?.recolorLive?.(draft.colorDirector)
    session.stage.invalidate()
  }
  return {
    prepareDocument,openDocument,editDocument,commitCreativeDoc,previewCreativeDoc,
    onDragging,cancelEdits,getDraft:()=>draft,clearDraft(){draft=null}
  }
}
