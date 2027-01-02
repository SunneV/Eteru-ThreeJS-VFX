import {createReviewStage} from './previewRenderer.js'
import {ensureCreativeComposition} from '../catalog/creativeConvert.js'

// Live supplies a primary canvas and, only in split mode, a second canvas.
// Keep each renderer while the canvas is mounted and release it on close.
export function createReviewPreview({createStage,prepareDocument,getState}){
  const stages=new Map()
  async function preview(canvas,doc,active){
    const source=doc.level==='effect'?ensureCreativeComposition(doc):doc
    const resolved=await prepareDocument(source)
    if(!active())return
    const state=getState()
    const config={...state,rate:1,energy:1,clipSeconds:undefined,phaseTiming:null,duration:resolved.duration??3,
      quality:'eco',colors:resolved.palette??state.colors,viewMode:'cinema'}
    if(!stages.has(canvas))stages.set(canvas,createStage(canvas,config))
    const stage=stages.get(canvas)
    stage.configureDoc(resolved,config)
    let last=-1
    return at=>{
      if(last===-1)stage.resize()
      if(last!==at)stage.draw(at,.04,true)
      last=at
    }
  }
  function releasePreview(canvas){
    const stage=stages.get(canvas)
    if(!stage)return
    stages.delete(canvas)
    stage.dispose({releaseContext:true})
  }
  return {preview,releasePreview}
}

// Live callbacks share the editor's transactional edit path. A proposal may
// finish while the user is dragging or leaving a workspace.
export function createEditorLive({session,clock,documents,creative=undefined,selectedLayer,handle=undefined,seek=undefined,syncHud}){
  const blocked=()=>session.disposed||session.warming||documents.getDraft()||clock.dragging
  const getState=()=>session.state
  return {
    ...createReviewPreview({createStage:createReviewStage,prepareDocument:documents.prepareDocument,getState}),
    snapshot:()=>({
      mode:session.creativeMode?'creative':'viewer',doc:session.currentDoc?.raw,
      selectedLayer:session.creativeMode?selectedLayer()??null:null,
      playhead:+clock.positionInCycle().toFixed(3),playing:clock.playing
    }),
    onPlayback({action,time}:{action:string,time?:number}){
      if(!session.creativeMode||blocked())return
      if(action==='seek'&&Number.isFinite(time))return seek(time)
      if(action==='restart')return handle('restart')
      if(action==='play'&&!clock.playing||action==='pause'&&clock.playing)handle('toggle')
    },
    async onDocument(doc){
      if(blocked())return false
      if(session.creativeMode&&doc.level!=='scene'){
        const next=doc.level==='effect'?ensureCreativeComposition(doc):doc
        const start=!session.currentDoc?.raw.layers?.length&&next.layers?.length
        const applied=await documents.commitCreativeDoc(next)
        if(session.disposed||!session.creativeMode)return false
        if(applied&&start){
          clock.time=0
          clock.playing=true
          session.stage.reset()
          session.stage.resumeShot?.()
          session.stage.invalidate()
          syncHud()
        }
        return applied
      }
      if(doc.level!=='scene')return creative.enterCreative(ensureCreativeComposition(doc))
      if(session.creativeMode)creative.leave()
      return documents.openDocument(doc)
    }
  }
}
