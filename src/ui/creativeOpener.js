import {t} from '../i18n/runtime.js'
import {ensureKinds,ensurePack} from '../core/registry.js'
import {resolve} from '../core/document/resolve.js'
import {byId} from '../catalog/collection.js'
import {SCENE_BY_ID} from '../catalog/scenes.js'
import {ensureCreativeComposition,presetToCreativeDoc} from '../catalog/creativeConvert.js'
import {standaloneRecipe} from '../api/sceneRecipe.js'
import {catalogReference,collectDocKinds} from './editorDocument.js'
import {readScene} from './sceneEffects.js'
import {presetParts} from './presetParts.js'

function projectForSelection({currentDoc,state}){
  if(currentDoc?.raw&&currentDoc.raw.level!=='scene')return ensureCreativeComposition(currentDoc.raw)
  const first=currentDoc?.resolved?.actors?.find(a=>!a.rig&&(a.effect||a.composition))
  return first?ensureCreativeComposition(standaloneRecipe(first)):presetToCreativeDoc(state)
}

// Prepare dependencies and editable parts without altering the installed
// document. Only the most recent request may replace the active session.
export function createCreativeOpener({read,selection,openDocument,activate,closeModal,toast}){
  async function enterCreative(sourceDoc=null,projectId=null,request){
    const context=read()
    if(context.disposed||context.warming||context.creativeMode&&!sourceDoc)return false
    const current=request??selection.begin()
    try{
      let doc=sourceDoc??projectForSelection(context)
      if(!Array.isArray(doc?.layers))throw Error(t('creative.needComposition'))
      await Promise.all([ensureKinds([...collectDocKinds(doc)]),ensurePack('blocks')])
      if(!current())return false
      if(!projectId&&doc.layers.length&&(sourceDoc||!context.currentDoc)&&
          doc.origin?.startsWith('fx:')&&doc.layers.every(layer=>!layer.part&&layer.effect)){
        doc={...doc,layers:await presetParts(doc.layers,context.state)}
      }
      if(!current())return false
      const loaded=await openDocument(doc,{current,creative:{projectId}})
      if(!loaded||!current())return false
      activate(doc,projectId)
      return true
    }catch(error){
      if(current())toast(t('creative.cannotOpen',{error:error.message}))
      return false
    }
  }

  async function openPresetInCreative(presetId,mode='exact'){
    const id=Number(presetId)
    const rec=byId.get(id)
    if(!rec)return false
    const current=selection.begin()
    try{
      await ensureKinds([rec.kind,...(rec.mods||[]),'classic'])
      if(!current())return false
      const {state,currentDoc}=read()
      const source=(!currentDoc&&state.id===id)?state:rec.id
      if(!await enterCreative(presetToCreativeDoc(source,{mode}),null,current))return false
      if(current())toast(t('creative.openedPreset',{id:rec.id}))
      return current()
    }catch(error){
      if(current())toast(t('creative.presetError',{error:error.message}))
      return false
    }
  }

  async function openSceneActorInCreative(sceneId,actorName){
    const entry=SCENE_BY_ID[sceneId]
    if(!entry)return false
    const current=selection.begin()
    try{
      closeModal()
      const scene=await readScene(entry)
      if(!current())return false
      const findActor=source=>source.actors?.find(a=>!a.rig&&a.as===actorName)
      if(!findActor(scene)){toast(t('creative.unknownSceneEffect',{name:actorName}));return false}
      const resolved=await resolve(scene,catalogReference,{look:read().state.style})
      if(!current())return false
      const extracted=standaloneRecipe(findActor(resolved))
      if(!await enterCreative(ensureCreativeComposition(extracted),null,current))return false
      if(current())toast(t('creative.openedActor',{name:actorName}))
      return current()
    }catch(error){
      if(current())toast(t('creative.convertSceneError',{error:error?.message||t('creative.error')}))
      return false
    }
  }
  return {enterCreative,openPresetInCreative,openSceneActorInCreative}
}
