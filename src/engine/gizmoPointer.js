import * as T from 'three'
import {dragSurface,moveDraft} from './gizmoDrag.js'
import {editableMotion, MAX_PATH_POINTS, SPLINE_STEPS} from '../core/creativeMotion.js'

// Overlapping pins cycle only after a click. A drag of more than four CSS
// pixels cancels selection without changing the last committed cycle.
function pinClicks({onSelectLayer,onToggleSolo}){
  let pending=null,lastKey='',cycle=0
  function begin(e,pins){
    const names=[...new Set(pins.map(hit=>hit.object.userData.layerAs))]
    pending={id:e.pointerId,x:e.clientX,y:e.clientY,names}
  }
  function move(e){
    if (!pending || e.pointerId!==pending.id) return false
    if (Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>4) pending=null
    return true
  }
  function finish(e,cancel){
    if (!pending || e && pending.id!==e.pointerId) return
    const {names,x,y}=pending
    pending=null
    const clicked=e && Math.hypot(e.clientX-x,e.clientY-y)<=4
    if (cancel || !clicked) return
    const key=names.join('|')
    cycle=key===lastKey ? (cycle+1)%names.length : 0
    lastKey=key
    if (e.altKey) onToggleSolo?.(names[cycle])
    else onSelectLayer?.(names[cycle])
  }
  return {begin,move,finish,clear(){pending=null}}
}

// Read fresh anchors at pointer-down. The document may have advanced since
// the last projection, and a detached path ignores its actor's offset.
function dragPlacement(projection,spec,tag,mesh,state){
  const {pickTargets,point,zero}=projection
  const pin = pickTargets.find(p => p.userData.layerAs === spec.as)
  const origin = pin?.position.clone() ?? point(spec.transform?.position ?? zero)
  const base = editableMotion(spec)
  const anchored = (projection.lastInstance?.getLayerStates?.({motionCurves:false}) ?? []).find(st => st.as === spec.as)?.anchorOffset
  const offset = point(base.detachAt ? zero : anchored ?? zero)
  const pivot = state.drawing ? point(base.from).add(offset) :
    tag.startsWith('knot:') ? point(base.points[state.index]).add(offset) :
    tag.startsWith('path:') ? mesh.position.clone() : origin
  return {origin,base,offset,pivot}
}

// Complete or cancel one gesture at a time. A preview is always a whole
// draft, and only the end of the drag creates an undo record.
export function gizmoPointer(state,options,picker,projection,hooks) {
  const {canvas,getStage,notify,onDragging,onMutateLayer,onPathChange}=options
  const {events,invalidate,chosen,raw,paintHandles,setHover,badge,pathAction}=hooks
  const {raycaster,pointerToRay,hitHandle}=picker
  const {pickTargets,scaleAt}=projection
  const dragHit = new T.Vector3()
  const clicks = pinClicks(options)

  function capture(e) {
    e.stopImmediatePropagation()
    e.preventDefault()
    canvas.setPointerCapture?.(e.pointerId)
    state.blockClick = true
  }
  function onPointerDown(e) {
    if (state.dragState) {e.stopImmediatePropagation();return}
    if (!state.enabled || !state.xray || e.button !== 0 || raw()?.level !== 'composition') return
    state.blockClick = false
    clicks.clear()
    const ray = pointerToRay(e)
    if (!ray) return
    const spec = chosen(), camera = getStage().camera
    const {pathLine}=projection
    const mesh = state.drawing || e.altKey ? null : hitHandle(e,state.hovered)
    const tag = state.drawing ? 'path:draw' : mesh?.userData.handleTag
    if (spec && !tag && e.shiftKey && pathLine && spec.motion?.points?.length < MAX_PATH_POINTS) {
      raycaster.params.Line.threshold = scaleAt(camera,pathLine.position,picker.height)*.10
      const hit = raycaster.intersectObject(pathLine,false)[0]
      if (hit) {
        capture(e)
        state.index = Math.floor(hit.index/SPLINE_STEPS)
        pathAction('insert',hit.point.sub(pathLine.position).toArray())
        onPathChange?.()
        return
      }
    }
    if (!spec || !tag) {
      const pins = raycaster.intersectObjects(pickTargets,false)
      if (pins.length) {
        clicks.begin(e,pins)
        capture(e)
      }
      return
    }
    capture(e)
    const {origin,base,offset,pivot} = dragPlacement(projection,spec,tag,mesh,state)
    const surface = dragSurface(ray,pivot,tag,camera,state.plane)
    const start = surface && ray.intersectPlane(surface,new T.Vector3())
    if (!start) {
      const message = 'Orbit the view to expose this axis or plane'
      if (notify) notify(message)
      else badge(message)
      return
    }
    if (tag.startsWith('path:pt:')) state.index = +tag.split(':')[2]
    const controls = getStage().controls
    state.dragState = {id:e.pointerId,layerAs:spec.as,tag,origin,offset,start,surface,
      x:e.clientX,y:e.clientY,delta:new T.Vector3(),before:structuredClone(raw()),
      initial:structuredClone(spec),scratch:new T.Vector3(),base,controls,wasEnabled:controls?.enabled,
      samples:[start.clone().sub(offset).toArray()],
      scale:scaleAt(camera,pivot,picker.height)}
    if (controls) controls.enabled = false
    onDragging?.(true)
    setHover(tag,null)
    paintHandles()
    invalidate()
  }

  function onPointerMove(e) {
    if (!state.enabled || !state.xray || raw()?.level !== 'composition') return
    if (clicks.move(e)) return
    const ray = pointerToRay(e)
    if (!ray) return
    const d = state.dragState
    if (!d) {
      if (e.buttons || state.drawing) return
      const tag = hitHandle(e,state.hovered)?.userData.handleTag
      const pin = !tag && raycaster.intersectObjects(pickTargets,false)[0]
      const as = pin?.object?.userData.layerAs ?? null
      if ((tag ?? null) !== state.hovered || as !== state.hoveredLayer) setHover(tag ?? null,as)
      return
    }
    if (e.pointerId !== d.id) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (!d.preview && Math.hypot(e.clientX-d.x,e.clientY-d.y)<3) return
    const hit = ray.intersectPlane(d.surface,dragHit)
    if (!hit || !(hit.distanceTo(d.start)<1000)) return
    const draft = moveDraft(d,e,hit,{gridSnap:state.gridSnap,showDummy:state.showDummy,index:state.index})
    if (!draft) return
    badge(draft.text)
    d.preview = draft.layer
    onMutateLayer?.(d.layerAs,l => Object.assign(l,draft.layer),{preview:true})
    invalidate()
  }

  function finish(e,cancel = false) {
    clicks.finish(e,cancel)
    const d = state.dragState
    if (!d || e && d.id !== e.pointerId) return
    e?.stopImmediatePropagation()
    state.dragState = null
    if (canvas?.hasPointerCapture?.(d.id)) canvas.releasePointerCapture(d.id)
    if (d.controls) d.controls.enabled = d.wasEnabled
    if (d.tag === 'path:draw' && (d.preview || cancel)) {
      state.drawing = false
      state.index = 0
    }
    try {
      if (d.preview) {
        const same = JSON.stringify(d.preview) === JSON.stringify(d.initial)
        onMutateLayer?.(d.layerAs,null,cancel || same ? {cancelFrom:d.before} : {commitFrom:d.before})
      }
    } finally {
      onDragging?.(false)
      setHover(null,null)
      paintHandles()
      invalidate()
      if (state.tool === 'path') onPathChange?.()
    }
  }

  const handlers = {
    pointerdown:onPointerDown,
    pointermove:onPointerMove,
    pointerup:e => finish(e),
    pointercancel:e => finish(e,true),
    lostpointercapture:e => finish(e,true),
    pointerleave:() => {if (!state.dragState) setHover(null,null)},
    click:e => {if (state.blockClick) {e.stopImmediatePropagation();state.blockClick = false}}
  }
  if (canvas) for (const [type,fn] of Object.entries(handlers)) events.on(canvas,type,fn,true)
  return {finish}
}
