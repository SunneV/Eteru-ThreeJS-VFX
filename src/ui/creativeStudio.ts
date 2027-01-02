import {onLanguageChange} from '../i18n/runtime.js'
import {listeners} from '../engine/listeners.js'
import {bindCreativeInputs,bindCreativePointers} from './creativeInputs.js'
import {createCreativeActions} from './creativeActions.js'
import {createCreativeShelf} from './creativeShelf.js'
import {mountCreativeView,createCreativeView} from './creativeView.js'
import {createCreativeCamera} from './creativeCamera.js'
import {createCreativeDocuments} from './creativeDocuments.js'
import {createCreativeCommands} from './creativeCommands.js'
import {bindLayerDrop} from './layerDrop.js'

export function createCreativeStudio({
  projects,openProject,prepareDocument,
  stageEl,
  getStage,
  getDoc,
  getState,
  getTime,
  pauseCamera,previewCamera,
  getDuration,
  gizmos,
  onCommitDoc,
  onPreviewDoc,
  onLiveRecolor,
  onSelectLayer,
  onDragging,
  onSeek,
  notify
}:import('../core/editorPorts.js').EditorPorts = {}) {
  const events=listeners()
  let active = false, disposed = false
  const selectedTracks=new Set()
  const selection={selectedTracks,selectedLayer:null,activeTab:'layer',inspectorCollapsed:false}
  let unbindDrop,stopAbCompare

  const {root,imageInput,layout}=mountCreativeView(stageEl)
  const find = sel => root?.querySelector(sel)
  const rawDoc = () => getDoc?.()?.raw

  const selectLayer=name=>{selection.selectedLayer=name}
  const documents=createCreativeDocuments({
    projects,openProject,prepareDocument,getState,notify,rawDoc,onCommitDoc,render,
    ensureSelection,isActive:()=>active,selectLayer
  })
  const {handleImageUpload,nameProject}=documents
  const edit=createCreativeCommands({
    selectedTracks,selectLayer,getTime,getState,onCommitDoc,onSeek,notify,render,gizmos,find
  })
  const shelf=createCreativeShelf({
    root,layout,projects,rawDoc,getState,getTime,getDuration,ensureSelection,onCommitDoc,onSeek,notify,render,
    isActive:()=>active,select(name){selectedTracks.clear();selectLayer(name)}
  })
  const {dropLayer,focusLibrary,renderShelf}=shelf
  const camera=createCreativeCamera({
    root,rawDoc,getStage,getState,getTime,pauseCamera,previewCamera,onCommitDoc,onSeek,notify,
    refreshTools:()=>renderToolbelt(),isActive:()=>active
  })
  const {syncCamera}=camera
  const {renderToolbelt,renderInspector}=createCreativeView({
    find,rawDoc,layout,projects,ensureSelection,gizmos,camera,
    selection:()=>selection
  })
  const {handleClick,handleKey}=createCreativeActions({
    selection,isActive:()=>active,rawDoc,ensureSelection,gizmos,documents,camera,shelf,openProject,
    onSelectLayer,edit,imageInput,find,render,renderInspector,renderToolbelt
  })
  if(root&&stageEl){
    unbindDrop=bindLayerDrop(root,stageEl.querySelector('#view'),getStage,dropLayer)
    events.on(root,'click',event=>{
      const pane=event.target.closest('[data-pane]')?.dataset.pane
      if(pane==='creativeShelf'&&find('#creativeShelf').classList.contains('collapsed')){
        shelf.setOpen(true)
        renderShelf()
      }else if(pane==='creativeInspector'&&selection.inspectorCollapsed){
        selection.inspectorCollapsed=false
        renderInspector()
      }
    })
    events.on(root,'click', handleClick)
    bindCreativeInputs(events,root,{
      camera,shelf,gizmos,getStage,find,rawDoc,ensureSelection,
      onPreviewDoc,onLiveRecolor,onCommitDoc,render,renderInspector,updateWindow
    })
    stopAbCompare=bindCreativePointers(events,root,{
      camera,pauseCamera,previewCamera,onDragging,onPreviewDoc,onLiveRecolor,rawDoc
    })
    events.on(imageInput,'change', handleImageUpload)
  }

  function ensureSelection(doc = rawDoc()) {
    if (!doc?.layers?.length) {
      selection.selectedLayer = null
      return null
    }
    const selected=doc.layers.find(layer=>layer.as===selection.selectedLayer)??doc.layers[0]
    selection.selectedLayer=selected.as
    return selected
  }

  function updateWindow(){
    if(camera.cameraMode)syncCamera()
    shelf.updateWindow()
  }

  function render() {
    if (!root || !active) return
    ensureSelection()
    renderToolbelt()
    renderShelf()
    renderInspector()
  }

  // A language switch is a view update, never a project edit. Keep a pending
  // keyboard edit and the caret even if its inspector row has to be replaced.
  const stopLanguage=onLanguageChange(()=>{
    if(!active||!root)return
    const focused=document.activeElement as HTMLInputElement
    const panel=focused?.closest?.('#creativeShelf,#creativeInspector')
    const fields='input,select,textarea'
    const index=panel?[...panel.querySelectorAll(fields)].indexOf(focused):-1
    const belt=find('.crTools'),offset=belt.scrollLeft
    render()
    belt.scrollLeft=offset
    if(index<0)return
    const field=panel.querySelectorAll(fields)[index] as HTMLInputElement
    if(!field||field.type!==focused.type)return
    field.value=focused.value
    if(field.type==='checkbox')field.checked=focused.checked
    field.focus({preventScroll:true})
    if(focused.selectionStart!=null)field.setSelectionRange?.(focused.selectionStart,focused.selectionEnd)
  })

  return {
    dropLayer,
    nameProject,
    focusLibrary,
    refreshProjects:shelf.refreshProjects,
    setCameraMode(value){
      if(value)layout?.showPanel('creativeInspector')
      camera.setMode(value)
      gizmos?.setEnabled(active&&!value)
      if(active){renderToolbelt();renderInspector()}
    },
    updateWindow,
    get active() { return active },
    get selectedLayer() { return selection.selectedLayer },
    setActive(next) {
      if(disposed)return
      camera.setEditing(false)
      active = Boolean(next)
      selectedTracks.clear()
      if(active&&find('#creativeShelf'))delete find('#creativeShelf').dataset.content
      if(active){selection.selectedLayer=null;selection.activeTab='layer';selection.inspectorCollapsed=false}
      if(!active)camera.setMode(false)
      if (root) root.hidden = !active
      document.body.classList.toggle('creativeActive', active)
      gizmos?.setEnabled(active)
      if (active) {
        ensureSelection()
        render()
      } else {
        documents.close()
        shelf.release()
        stopAbCompare?.()
      }
    },
    selectLayer(as) {
      if (!as||as===selection.selectedLayer) return
      selectedTracks.clear()
      selectLayer(as)
      if (active) renderInspector()
      getStage?.()?.invalidate?.()
    },
    openShelf(open = true) {
      shelf.setOpen(open)
      if(open)layout?.showPanel('creativeShelf')
      if (active) { renderToolbelt(); renderShelf() }
    },
    refresh() {
      if (active) render()
    },
    handleKey,
    dispose() {
      if(disposed)return
      disposed=true
      stopLanguage()
      camera.dispose()
      stopAbCompare?.()
      if(active){
        gizmos?.setEnabled(false)
        document.body.classList.remove('creativeActive','crCamera')
      }
      active=false
      events.dispose()
      unbindDrop?.()
      documents.dispose()
      shelf.dispose()
      layout?.dispose()
      root?.remove()
    }
  }
}
