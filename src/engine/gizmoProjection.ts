import * as T from 'three'
import {colors,trackColors,trackStyles} from './gizmoColors.js'
import {radiusOf} from './gizmoMeshes.js'
import {makeRingPoints} from './gizmoGeometry.js'
import {sampleMotionCurve,traceMotion} from '../core/creativeMotion.js'

// Documents may be changed in place. Compare against a copy taken only
// when the sampled path changes, including every knot of a spline.
function sameInputs(a,b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let i=0;i<a.length;i++) if (!sameInputs(a[i],b[i])) return false
    return true
  }
  for (const key in a) if (!Object.hasOwn(b,key) || !sameInputs(a[key],b[key])) return false
  for (const key in b) if (!Object.hasOwn(a,key)) return false
  return true
}

function trajectoryDrawer({wire,marker,pathGroup},{curves,point,v,zero}){
  return function drawTrajectory(spec, offset, s, color, active) {
    const m = spec.motion
    if (!m?.mode || m.mode === 'static') return
    const base = spec.transform?.position ?? zero, id = spec.as
    let cached = curves.get(id)
    if (!cached || !sameInputs(cached.base,base) || !sameInputs(cached.motion,m)) {
      const points = traceMotion(m,base).map(point)
      const ticks = sampleMotionCurve(m,base,zero,1,10).ticks
      cached = {base:base.slice(),motion:structuredClone(m),points,ticks}
      curves.set(id,cached)
    }
    const path = wire('path/'+id,pathGroup,cached.points,active ? colors.selected : color,active ? .97 : .4,true)
    path.position.copy(offset)
    for (const [i,t] of cached.ticks.entries()) {
      const tone = t.u === 0 ? colors.green : t.u === 1 ? colors.orange : colors.cyan
      marker('tick/'+i+'/'+id,pathGroup,v.fromArray(t.position).add(offset),.035*s,tone,active ? .92 : .5)
    }
    return active && m.mode === 'spline' ? path : null
  }
}

// Keep meshes, trajectory caches and picking targets local to this viewport.
// A pointer operation reads the last completed projection, including offsets.
export function gizmoProjection(state,options,meshes,overlay,hooks) {
  const {canvas,getDuration,getSelectedLayer,getStage} = options
  const {layout,labels,showOverlay,drawGuides} = overlay
  const {raw,paintHandles,cancelDrag} = hooks
  const {group,dummyGroup,pinsGroup,pathGroup,handleGroup,handleTargets,wire,marker,pin:pinMarker} = meshes
  const pickTargets = []
  const zero = [0,0,0]
  const staticRing = makeRingPoints(1,64)
  const curves = new Map(), states = new Map(), names = new Set()
  const anchor = new T.Vector3(), detached = new T.Vector3(), position = new T.Vector3()
  const guideOffset = new T.Vector3()
  const v = new T.Vector3()
  const point = p => new T.Vector3().fromArray(p)
  const data = []
  let selected = null, pathLine = null, lastInstance

  const drawTrajectory = trajectoryDrawer(meshes,{curves,point,v,zero})

  function scaleAt(camera, pos, height) {
    if (!camera || !height) return 1
    const span = camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom :
      2*Math.abs(v.copy(pos).applyMatrix4(camera.matrixWorldInverse).z)*Math.tan(camera.getEffectiveFOV()*Math.PI/360)
    return Math.max(.005,span*88/height)
  }
  function syncScene(instance?) {
    lastInstance = instance
    const doc = raw()
    const active = state.enabled && state.xray && doc?.level === 'composition' && !!doc.layers?.length
    group.visible = !!active
    showOverlay(!!active)
    if (!active) return
    dummyGroup.visible = state.showDummy
    const selectedAs = getSelectedLayer?.()
    if (selected !== selectedAs) {
      if (state.dragState) cancelDrag()
      selected = selectedAs
      state.index = 0
      state.drawing = false
      state.hovered = null
    }
    states.clear()
    for (const st of instance?.getLayerStates?.({motionCurves:false}) ?? []) states.set(st.as,st)
    const camera = getStage?.()?.camera
    camera?.updateMatrixWorld()
    const bounds = layout.read()
    const height = bounds.rect?.height
    const duration = getDuration?.() || doc.duration || 4
    meshes.begin()
    pickTargets.length = 0
    pathLine = null
    let guides=null
    let labelCount = 0
    names.clear()
    for (const [i,rawLayer] of (doc.layers ?? []).entries()) {
      const id = rawLayer.as, st = states.get(id)
      names.add(id)
      const drag = state.dragState?.layerAs === id ? state.dragState : null
      const spec = drag?.preview ?? rawLayer
      const isSelected = id === selectedAs
      const color = trackColors[i % trackColors.length]
      const live = st ? st.active && !st.muted : !spec.mute
      const base = spec.transform?.position ?? zero
      anchor.fromArray(st?.anchorOffset ?? zero)
      const offset = spec.motion?.detachAt ? detached : anchor
      const pos = live && st?.livePosition ? position.fromArray(st.livePosition) :
        position.fromArray(spec.motion?.mode === 'spline' ? spec.motion.points?.[0] ?? base : spec.motion?.from ?? base).add(anchor)
      if (drag?.tag.startsWith('move:')) {
        pos.copy(drag.origin).add(drag.delta)
        if (drag.preview) {
          wire('range',handleGroup,[drag.origin,pos],colors.control,.82)
          pinMarker('start',handleGroup,drag.origin,drag.scale*.066,colors.control,.82)
        }
      }
      const s = scaleAt(camera,pos,height)
      const hot = id === state.hoveredLayer
      const pin = pinMarker('pin/'+id,pinsGroup,pos,(isSelected ? .114 : .091)*s,
        hot ? colors.hover : isSelected ? colors.selected : color, isSelected ? .97 : live ? .84 : .49)
      pin.material.wireframe = !live
      pin.userData.layerAs = id
      pickTargets.push(pin)
      if (!live || isSelected || hot) {
        const proxy = wire('proxy/'+id,pinsGroup,staticRing,isSelected ? colors.selected : hot ? colors.hover : color,
          isSelected ? .74 : hot ? .64 : .34,true)
        proxy.position.copy(pos)
        proxy.scale.setScalar(radiusOf(spec))
      }
      if (st?.clonePositions?.length > 1) {
        const pts = st.clonePositions
        wire('clones/'+id,pathGroup,pts,color,isSelected ? .7 : .32)
        for (let j=1;j<pts.length;j++) marker('clone/'+j+'/'+id,pathGroup,v.fromArray(pts[j]),.045*s,color,.78)
      }
      const selectedSpline=drawTrajectory(spec,offset,s,color,isSelected)
      if (selectedSpline && state.tool==='path') pathLine=selectedSpline
      if (isSelected && !state.drawing) state.index = meshes.buildHandles(spec,pos,offset,s,state.tool,state.index)
      if(isSelected&&drawGuides&&(state.tool==='path'||state.tool==='move'||drag)){
        const path=state.tool==='path'&&spec.motion?.mode&&spec.motion.mode!=='static'
        // Use the rendered handles so anchors and in-progress drags are included.
        const handles=path?handleTargets.filter(h=>h.userData.handleTag.startsWith('path:')):[]
        const focus=drag?.tag==='path:draw'?handles.length-1:spec.motion?.mode==='spline'?state.index:
          Math.max(0,handles.findIndex(h=>h.userData.handleTag===(drag?.tag??state.hovered)))
        const measures=handles.length?handles.map(h=>h.position):[pin.position]
        guides={pos:pin.position,spec,measures,focus,allHeights:state.allHeights,offset:guideOffset.copy(offset),points:path?curves.get(id)?.points:null,
          rotation:st?.liveRotation??spec.transform?.rotation??zero}
      }
      if (labels) {
        const label=data[labelCount++]??={}
        label.as=id
        label.group=spec.group
        label.pos=pin.position
        label.active=live
        label.muted=spec.mute
        label.selected=isSelected
        if (!live) label.startSec=((spec.at?.[0] ?? 0)*duration).toFixed(2)
        label.color=trackStyles[i % trackColors.length]
        label.count=spec.array?.count ?? 1
      }
    }
    for (const key of curves.keys()) if (!names.has(key)) curves.delete(key)
    meshes.sweep()
    paintHandles()
    group.updateMatrixWorld(true)
    drawGuides?.(canvas,camera,guides,bounds)
    data.length = labelCount
    labels?.project(data,camera,bounds,{names,hoveredLayer:state.hoveredLayer,tool:state.tool,hidden:state.drawing||state.dragState})
  }

  function dispose(){
    curves.clear()
    states.clear()
    names.clear()
    data.length = pickTargets.length = 0
    lastInstance = pathLine = null
  }
  return {
    syncScene,scaleAt,point,zero,pickTargets,dispose,
    get lastInstance(){return lastInstance},
    get pathLine(){return pathLine}
  }
}
