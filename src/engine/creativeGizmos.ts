// Layer markers, editable motion paths and transforms in Creative Studio.
import {listeners} from './listeners.js'
import {createGizmoMeshes,radiusOf} from './gizmoMeshes.js'
import {createGizmoPicker} from './gizmoPicking.js'
import {gizmoOverlay} from './gizmoOverlay.js'
import {gizmoProjection} from './gizmoProjection.js'
import {gizmoPointer} from './gizmoPointer.js'
import {editKnot} from '../core/creativeMotion.js'

function pathControls(state,{chosen,onMutateLayer,cancelDrag,setHover,invalidate}){
  function pathAction(action,value?) {
    const layer = chosen()
    if (!layer) return
    if (state.dragState) cancelDrag()
    state.xray = true
    state.tool = 'path'
    if (action === 'draw') state.drawing = !state.drawing
    else if(action==='heights')state.allHeights=!state.allHeights
    else if (action === 'plane') state.plane = value
    else {
      state.drawing = false
      if (action === 'select') state.index = Number(value)
      else if(action==='flip'&&layer.motion){
        onMutateLayer?.(layer.as,l=>{
          const axis=l.motion.frontAxis??'+Z'
          l.motion.frontAxis=(axis[0]==='+'?'-':'+')+axis[1]
          l.motion.orientToPath=true
        })
      }
      else if (action !== 'edit' && layer.motion?.mode === 'spline') {
        const draft = structuredClone(layer)
        state.index = editKnot(draft,state.index,action,value)
        if (JSON.stringify(draft.motion) !== JSON.stringify(layer.motion))
          onMutateLayer?.(layer.as,l => {l.motion = draft.motion; l.transform = draft.transform})
      }
    }
    setHover(null,null)
    invalidate()
  }
  function handleKey(e) {
    if (!state.enabled) return false
    const undo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'
    if ((state.drawing || state.dragState) && (['Escape','Delete','Backspace'].includes(e.key) || undo)) {
      if (state.dragState) cancelDrag()
      state.drawing = false
      setHover(null,null)
    } else if (state.tool === 'path' && state.xray && !state.drawing && !state.dragState &&
      !e.ctrlKey && !e.metaKey && !e.altKey && chosen()?.motion?.mode === 'spline') {
      if (e.key === 'Delete' || e.key === 'Backspace') pathAction('remove')
      else if (e.key === 'Insert') pathAction('insert')
      else return false
    } else return false
    e.preventDefault()
    invalidate()
    return true
  }
  return {pathAction,handleKey}
}

export function createCreativeGizmos({
  canvas,
  overlayHost,
  getStage,
  getDoc,
  getSelectedLayer,
  getDuration,
  onSelectLayer,
  onToggleSolo,
  onSeek,
  onMutateLayer,
  onPathChange,
  onDragging,
  notify
}:import('../core/editorPorts.js').EditorPorts = {}) {
  const meshes = createGizmoMeshes(getStage)
  const state={
    enabled:false,xray:true,tool:'move',gridSnap:false,showDummy:false,
    hovered:null,hoveredLayer:null,dragState:null,blockClick:false,
    drawing:false,plane:'view',index:0,allHeights:true
  }
  const options={canvas,overlayHost,getStage,getDoc,getSelectedLayer,getDuration,
    onSelectLayer,onToggleSolo,onSeek,onMutateLayer,onPathChange,onDragging,notify}
  const {group,dummyGroup,handleTargets} = meshes
  const events = listeners()
  const picker = createGizmoPicker(canvas,getStage,handleTargets)
  const {handleCursor} = picker
  const paintHandles = () => meshes.paintHandles(state.dragState?.tag ?? state.hovered,!!state.dragState)
  const invalidate = () => getStage?.()?.invalidate?.()
  const raw = () => getDoc?.()?.raw
  const chosen = () => raw()?.layers?.find(l => l.as === getSelectedLayer?.())
  const pathState = () => ({drawing:state.drawing,plane:state.plane,index:state.index,allHeights:state.allHeights})
  const cancelDrag = () => finish(null,true)
  const overlay = gizmoOverlay(options,events,invalidate)
  const {showOverlay,badge} = overlay
  const projection = gizmoProjection(state,options,meshes,overlay,{raw,paintHandles,cancelDrag})
  const {pathAction,handleKey} = pathControls(state,{chosen,onMutateLayer,cancelDrag,setHover,invalidate})
  const {finish} = gizmoPointer(state,options,picker,projection,{
    events,invalidate,chosen,raw,paintHandles,setHover,badge,pathAction
  })

  function setHover(tag,layer) {
    const changed = tag !== state.hovered || layer !== state.hoveredLayer
    state.hovered = tag
    state.hoveredLayer = layer
    if (canvas?.style) canvas.style.cursor = !state.enabled || !state.xray ? '' :
      state.drawing ? 'crosshair' : state.dragState ? 'grabbing' : layer ? 'pointer' :
      tag ? handleCursor(tag) : ''
    if (canvas?.dataset) {
      if (tag) canvas.dataset.crHandle = tag
      else delete canvas.dataset.crHandle
    }
    if (!state.dragState) {
      const label = tag?.startsWith('path:pt:') ? 'Point '+(+tag.slice(8)+1) :
        tag === 'scale:radius' ? 'Radius · '+radiusOf(chosen() ?? {}).toFixed(2)+' m' :
        tag ? tag.replaceAll(':',' · ').toUpperCase() : ''
      badge(state.drawing && state.enabled && state.xray ? 'Draw · '+state.plane.toUpperCase()+' · Esc to cancel' : label)
    }
    if (changed) {paintHandles();invalidate()}
  }

  function resetGesture() {
    finish(null,true)
    state.drawing = false
    state.blockClick = false
    setHover(null,null)
  }
  return {
    group,
    get enabled() { return state.enabled },
    get xray() { return state.xray },
    get tool() { return state.tool },
    get gridSnap() { return state.gridSnap },
    get showDummy() { return state.showDummy },
    get pathState() {return pathState()},
    get dragging() {return !!state.dragState},
    pathAction,handleKey,
    setEnabled(val) {
      state.enabled = Boolean(val)
      if (!state.enabled) resetGesture()
      group.visible = state.enabled && state.xray
      showOverlay(state.enabled && state.xray)
      invalidate()
    },
    setXray(val) {
      state.xray = Boolean(val)
      if (!state.xray) resetGesture()
      group.visible = state.enabled && state.xray
      showOverlay(state.enabled && state.xray)
      invalidate()
    },
    setTool(nextTool) {
      if (!['select','move','rotate','scale','path'].includes(nextTool)) return
      resetGesture()
      state.tool = nextTool
      if (state.tool !== 'select') state.xray = true
      invalidate()
    },
    setGridSnap(val) { state.gridSnap = Boolean(val) },
    setShowDummy(val) {
      state.showDummy = Boolean(val)
      dummyGroup.visible = state.showDummy
      invalidate()
    },
    setHoveredLayer(as) {
      if (state.hoveredLayer !== as) {state.hoveredLayer = as; invalidate()}
    },
    update:projection.syncScene,
    dispose() {
      resetGesture()
      events.dispose()
      overlay.dispose()
      meshes.dispose()
      projection.dispose()
    }
  }
}
