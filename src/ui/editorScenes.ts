import {label,t} from '../i18n/runtime.js'
import {sceneLabel} from './sceneText.js'
import {buildSoloPartDocument} from '../catalog/breakdown.js'
import {byId} from '../catalog/collection.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {areKindsLoaded,ensureKinds,kindsOf} from '../core/registry.js'
import {names} from '../i18n/lang.js'
import {presetSettings} from './editorPresets.js'

// Catalog parts can be rendered by masking an existing effect or by opening
// a composition. Keep the parent reference for both paths and for Solo Back.
export function createSoloInspector({session,clock,dialogs,view,timeline,selection,openDocument,edit,toast}){
  return async function inspectSoloPart(presetId,partId){
    const rec=byId.get(Number(presetId))
    if(!rec)return
    const built=buildSoloPartDocument(rec,partId)
    if(!built)return
    const current=selection.begin()
    const previous=session.soloContext
    const context={parentId:rec.id,parentTitle:names(rec)[0],partId,partLabel:built.label}
    if(built.mode==='preset-layer'){
      const needed=[...kindsOf(rec),'classic']
      try{
        if(!areKindsLoaded(needed))await ensureKinds(needed)
      }catch(error){
        if(current())toast(t('scenes.effectFailed',{error:error.message}))
        return
      }
      if(!current())return
      session.soloContext=context
      session.currentDoc=null
      timeline.clear()
      const next=presetSettings(session.state,rec.id)
      next.main=built.main
      next.mods=[...built.mods]
      dialogs.closeModal()
      clock.time=0
      clock.playing=true
      edit(next)
      session.stage.invalidate()
      view.refreshDrawers()
    }else{
      session.soloContext=context
      dialogs.closeModal()
      const loaded=await openDocument(built.doc,{current})
      if(!current())return
      if(!loaded){session.soloContext=previous;return}
    }
    toast(t('scenes.component',{name:label('creativeParts',built.label)}))
  }
}

export function createScenePlayer({session,clock,dialogs,view,timeline,studio=undefined,openDocument,toast}){
  return async function playCatalogScene(sceneId,startSec=0,toolAction=null,solo=null){
    const entry=SCENE_BY_ID[sceneId]
    if(!entry||session.disposed)return
    try{
      dialogs.closeModal()
      if(session.currentSceneId()!==sceneId&&!await openDocument(null,{entry,startSec}))return
      if(session.disposed||session.currentSceneId()!==sceneId)return
      const {stage,state,soloContext}=session
      const at=stage.getSceneInstance?.()?.isolate?.(solo)
      const seekAt=at?at[0]*clock.lengthOf():Number(startSec)||0
      const previousView=soloContext?.previousView??state.viewMode
      if(at||soloContext?.scene){
        session.state={...state,viewMode:at?'cinema':soloContext?.previousView??'cinema'}
        stage.setSceneView?.(session.state.viewMode)
      }
      session.soloContext=at?{scene:sceneId,partLabel:solo.replaceAll('_',' '),start:seekAt,previousView}:null
      timeline.clear()
      if(at)timeline.loopWindow(at)
      clock.time=Math.min(clock.lengthOf()-.000015,seekAt)
      clock.playing=true
      clock.now=0
      stage.invalidate()
      view.syncHud()
      if(toolAction==='nodes'){studio.nodeGraph.setOpen(true);studio.debugDrawer.setOpen(false)}
      if(toolAction==='nle')timeline.setNle(true)
      view.syncStudioBar()
    }catch(error){
      if(!session.disposed)toast(t('scenes.sceneFailed',{name:sceneLabel(entry,entry.name),error:error?.message||t('scenes.error')}))
    }
  }
}

export function createSceneControls({session,catalog,dialogs,view,play,inspectSoloPart=undefined,openSceneActorInCreative=undefined}){
  const {sceneCatalog,sceneEffects}=catalog
  function openSceneCatalog(){
    dialogs.closePop()
    sceneCatalog.open()
  }
  function setSceneOption(key,value){
    const {raw,resolved}=session.currentDoc
    for(const doc of [raw,resolved]){
      doc.stage.params??={}
      doc.stage.params[key]=value
    }
    session.stage.invalidate()
    view.syncHud()
  }
  const actions={
    'scenes demos':openSceneCatalog,
    'scCat scTheme scPage scSaved scRandom scSelect scFav scReset'({name,key}){sceneCatalog.action(name,key)},
    playScene({key,value}){play(key,Number(value||0))},
    sceneTool({key,value}){play(key,0,value)},
    sceneEffects({key}){
      const search=dialogs.modal==='scenes'?'':document.querySelector<HTMLInputElement>(dialogs.modal==='catalog'?'#query':'#railQuery')?.value
      sceneEffects.open(key||'',search)
    },
    sceneEffectsBack(){sceneEffects.open()},
    sceneSolo({key,value}){play(key,0,null,value)},
    sceneCreative({key,value}){openSceneActorInCreative(key,value)},
    sceneMist(){
      const scene=session.stage.getSceneInstance?.()
      if(!session.inScene()||scene?.mistEnabled===undefined)return
      const enabled=!scene.mistEnabled
      scene.setMist(enabled)
      setSceneOption('mist',enabled)
    },
    actorCostume({key}){
      const scene=session.stage.getSceneInstance?.()
      if(scene?.classicActors===undefined||!session.inScene())return
      const classic=key==='classic'
      scene.setClassicActors(classic)
      setSceneOption('classicActors',classic)
    }
  }
  return {actions,play,openSceneCatalog,inspectSoloPart}
}
