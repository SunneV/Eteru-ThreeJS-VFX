import * as T from 'three'
import {createCookingVfx} from '../engine/cookingVfx.js'
import {createDebugGizmos} from '../engine/debugGizmos.js'
import {createCreativeGizmos} from '../engine/creativeGizmos.js'
import {createNodeGraphDrawer} from './nodeGraph.js'
import {createDebugDrawer} from './debug.js'
import {createCreativeStudio} from './creativeStudio.js'
import {createLiveBridge,localLiveHost} from './liveBridge.js'
import {createEditorLive} from './reviewPreview.js'

// The stage borrows the overlays. Studio owns their UI and GPU lifetimes.
export function createStudioWorkspace({stageEl,session,clock,documents,creative,projects,
  onSelectLayer,onSeek,handle,getView,notify}){
  const canvas=stageEl.querySelector('#view')
  const {prepareDocument,getDraft,clearDraft,onDragging}=documents
  const {editDocument:onMutateDoc,commitCreativeDoc:onCommitDoc,previewCreativeDoc:onPreviewDoc}=documents
  const getStage=()=>session.stage,getState=()=>session.state,getDoc=()=>session.currentDoc
  const getTime=()=>clock.positionInCycle(),getDuration=()=>clock.lengthOf(),getFps=()=>clock.fps
  const onStatusChange=()=>getView()?.syncStudioBar()
  const syncHud=()=>getView().syncHud()
  const onToggleStateLayer=(name,isMod)=>handle(isMod?'remove:'+name:'main')
  const pauseCamera=()=>{if(clock.playing){clock.playing=false;syncHud()}}
  const previewCamera=()=>{if(session.state.viewMode!=='cinema')handle('view:cinema')}
  const openProject=(doc,id)=>doc?creative.enterCreative(doc,id):creative.newProject()
  const cookingVfx=localLiveHost(globalThis.location,document)?createCookingVfx():null
  const debugGizmos=createDebugGizmos()
  const shared={stageEl,getStage,getDoc,getState,getTime,getDuration}
  const nodeGraph=createNodeGraphDrawer({
    ...shared,onSeek,onMutateDoc,onToggleStateLayer,onClose:onStatusChange,
    getSchedule:()=>getDoc()?.schedule,
    getRevision:()=>getDoc()??getState(),
    getPreviewBinding:()=>getStage()?.getPreviewBinding?.()
  })
  const debugDrawer=createDebugDrawer({...shared,getFps,debugGizmos,onClose:onStatusChange})
  let creativeStudio
  const liveBridge=createLiveBridge({
    ...createEditorLive({session,clock,documents,creative,selectedLayer:()=>creativeStudio?.selectedLayer,handle,seek:onSeek,syncHud}),
    projects,stageEl,cookingVfx,onStatusChange,notify
  })
  const creativeGizmos=createCreativeGizmos({
    canvas,overlayHost:stageEl,getStage,getDuration,onSelectLayer,onSeek,onDragging,notify,
    getDoc:()=>getDraft()?{...getDoc(),raw:getDraft()}:getDoc(),
    getSelectedLayer:()=>creativeStudio?.selectedLayer,
    onPathChange:()=>creativeStudio?.refresh(),
    onToggleSolo(as){
      const before=getDoc()?.raw
      const index=before?.layers?.findIndex(layer=>layer.as===as)??-1
      if(index<0)return
      const layers=before.layers.slice()
      layers[index]={...layers[index],solo:!layers[index].solo}
      onCommitDoc({...before,layers},before)
    },
    onMutateLayer(as,mutator,opts:{cancelFrom?:string,commitFrom?:string,preview?:boolean}={}){
      const raw=getDoc()?.raw
      if(!raw?.layers)return
      if(opts.cancelFrom){onPreviewDoc(opts.cancelFrom);clearDraft();return}
      if(opts.commitFrom)return onCommitDoc(getDraft()??raw,opts.commitFrom)
      const index=raw.layers.findIndex(layer=>layer.as===as)
      if(index<0)return
      const next={...raw,layers:raw.layers.slice()}
      // Drag previews supply a replacement layer. Other tools may mutate
      // nested motion settings and must receive an isolated draft.
      const target=next.layers[index]=opts.preview?{...raw.layers[index]}:structuredClone(raw.layers[index])
      mutator?.(target)
      if(opts.preview)onPreviewDoc(next)
      else return onCommitDoc(next,raw)
    }
  })
  const combinedDebugOverlay={
    group:new T.Group(),
    update(instance,time){
      debugGizmos.update(instance,time)
      creativeGizmos.update(instance,time)
    }
  }
  combinedDebugOverlay.group.add(debugGizmos.group,creativeGizmos.group)
  creativeStudio=createCreativeStudio({
    ...shared,projects,prepareDocument,pauseCamera,previewCamera,openProject,gizmos:creativeGizmos,
    onDragging,onSelectLayer,onCommitDoc,onPreviewDoc,onSeek,notify,
    onLiveRecolor(directorSpec,draft){
      if(!draft)clearDraft()
      const stage=getStage()
      stage?.getSceneInstance?.()?.recolorLive?.(directorSpec)
      stage?.invalidate?.()
    }
  })
  return {
    nodeGraph,debugDrawer,liveBridge,creativeGizmos,creativeStudio,cookingVfx,debugGizmos,combinedDebugOverlay,
    dispose(){
      creativeStudio.dispose()
      nodeGraph.dispose()
      debugDrawer.dispose()
      creativeGizmos.dispose()
      debugGizmos.dispose()
      cookingVfx?.dispose()
    }
  }
}
