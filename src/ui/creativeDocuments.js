import {t} from '../i18n/runtime.js'
import {unpackLayerToBlocks} from '../catalog/creativeConvert.js'
import {extractDirectorFromPixels} from '../core/creativeColor.js'
import {projectNameDialog} from './myEffects.js'
import {projectHistory} from './projectHistory.js'
import {presetParts} from './presetParts.js'

const projectActions=new Set(['saveProject','history','renameProject','removeProject','loadProject','copyProject'])

export function createCreativeDocuments({projects,openProject,prepareDocument,getState,notify,
  rawDoc,onCommitDoc,render,ensureSelection,isActive,selectLayer}){
  const historyView=projectHistory({projects,openProject,prepareDocument,getState,notify})
  async function handleImageUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || typeof createImageBitmap === 'undefined') return
    const doc=rawDoc()
    if(!doc||!isActive())return
    let bmp
    try {
      bmp = await createImageBitmap(file)
      if(!isActive()||rawDoc()!==doc)return
      const c = document.createElement('canvas')
      c.width = 96; c.height = 96
      const ctx = c.getContext('2d', {willReadFrequently: true})
      ctx.drawImage(bmp, 0, 0, 96, 96)
      const pixels = ctx.getImageData(0, 0, 96, 96).data
      const extracted = extractDirectorFromPixels(pixels, 96, 96)
      const next = {...doc}
      next.colorDirector = {...extracted.director, enabled: true, theme: 'image-extract'}
      next.palette = extracted.palette
      await onCommitDoc?.(next, doc)
      render()
      notify?.(t('creative.paletteReady'))
    } catch (err) {
      notify?.(t('creative.extractionFailed',{error:err?.message||t('creative.imageError')}))
    } finally {
      bmp?.close?.()
    }
  }

  async function nameProject(id=null,rename=true){
    try{
      const other=id&&id!==projects.active
      const doc=other?(await projects.read(id))?.doc:rawDoc()
      if(!doc)return
      const name=await projectNameDialog(doc.name,rename)
      if(!name||!isActive())return
      if(other){await projects.rename(id,name);return}
      const before=rawDoc()
      if(name===before.name)await projects.save(before)
      else await onCommitDoc({...before,name},before)
    }catch{notify?.(t('history.updateFailed'))}
  }
  async function projectAction(act,arg){
    if(act==='saveProject'){await nameProject(null,false);return}
    if(act==='history'){await historyView.open(arg);return}
    if(act==='renameProject'){await nameProject(arg);return}
    if(act==='removeProject'){
      try{await projects.remove(arg)}catch{notify?.(t('history.removalFailed'))}
      return
    }
    if(act==='loadProject'||act==='copyProject'){
      const row=await projects.read(arg)
      if(!isActive())return
      if(!row){notify?.(t('history.removed'));return}
      if(act==='loadProject')await openProject(row.doc,arg)
      else await projects.save(row.doc,true)
      return
    }
  }

  async function unpackLayer(doc){
    if (!doc) return
    const sel = ensureSelection(doc)
    if (!sel) return
    if(sel.part){notify?.(t('creative.alreadyPart'));return}
    const saved=doc.layers.indexOf(sel)
    const others=doc.layers.filter(l=>l!==sel)
    const parts=sel.effect?.origin?.startsWith('fx:')?await presetParts([sel],getState(),others):[]
    if(!isActive()||doc!==rawDoc())return
    const unpacked=parts.length>1?{...doc,layers:doc.layers.slice()}:unpackLayerToBlocks(doc, sel.as)
    if(parts.length>1)unpacked.layers.splice(saved,1,...parts)
    if (unpacked === doc) {
      notify?.(t('creative.alreadyBlock'))
      return
    }
    const before = doc
    selectLayer(unpacked.layers[saved]?.as??null)
    await onCommitDoc?.(unpacked, before)
    render()
    notify?.(parts.length>1?t('creative.separated'):t('creative.rebuilt'))
    return
  }

  return {
    handleImageUpload,nameProject,projectAction,unpackLayer,
    handles:action=>projectActions.has(action),
    close:historyView.close,
    dispose:historyView.dispose
  }
}
