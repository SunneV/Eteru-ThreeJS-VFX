import {assignSpline, editableMotion, editKnot, MAX_PATH_POINTS, simplifyStroke, translateTrajectory} from '../../src/core/creativeMotion.js'
import {duplicateTrack,mergeTracks,splitTrack} from '../../src/core/creativeGroups.js'
import {indexed,interval,numeric,patch,requireInput,selectedLayer,updateNumber,vector} from './input.mjs'
import {timelineEdits} from './timeline.mjs'

const zero = [0,0,0]
const components = ['move','rotate','scale','from','to','knot']
const relative = [...components,'radius','spread','apex','clip','start','end','speed','duration','marker']
const actions = {
  insert:['knot','marker','cameraKey','postFx','timeWarp'],
  remove:['knot','marker','camera','cameraKey','postFx','timeWarp','layer'],
  duplicate:['postFx','timeWarp'],reverse:['path']
}
const readScale = n=>Array.isArray(n) ? n : [n??1,n??1,n??1]
function changedVector(start,edit,factor=1) {
  const axis = !edit.axis || edit.axis==='free' ? 'xyz' : edit.axis
  const data = edit.delta ?? edit.value
  const entries = Array.isArray(data) ? vector(data,axis.length) :
    axis.length===1 || edit.handle==='scale' ? Array(axis.length).fill(numeric(data)) : vector(data)
  return start.map((n,k)=>{
    const i = axis.indexOf('xyz'[k])
    return i<0 ? n : (edit.delta===undefined ? 0 : n)+entries[i]*factor
  })
}
function transform(layer,edit) {
  const tr = layer.transform ??= {}
  if (edit.handle==='move') {
    const start = tr.position ?? zero
    const to = changedVector(start,edit)
    translateTrajectory(layer,{...layer},to.map((n,i)=>n-start[i]))
  } else if (edit.handle==='rotate') {
    tr.rotation = changedVector(tr.rotation ?? zero,edit,Math.PI/180)
  } else {
    const size = changedVector(readScale(tr.scale),edit)
    requireInput(size.every(n=>n>0),'Scale must be positive.')
    tr.scale = size.every(n=>n===size[0]) ? size[0] : size
  }
}

function updatePath(layer,edit) {
  const motion = editableMotion(layer)
  const {handle,action,value,index} = edit
  if (handle==='stroke') {
    requireInput(Array.isArray(value) && value.length>=2 && value.length<=1024,'A freehand stroke needs 2 to 1024 samples.')
    assignSpline(layer,simplifyStroke(value.map(p=>vector(p))))
  } else if (handle==='path' && action!=='reverse') {
    requireInput(Array.isArray(value) && value.length>=2 && value.length<=MAX_PATH_POINTS,'A spline needs 2 to 16 knots.')
    assignSpline(layer,value.map(p=>vector(p)))
  } else if (handle==='apex') {
    layer.motion = {...motion,mode:'arc',arcHeight:updateNumber(motion.arcHeight??1.8,edit)}
  } else if (handle==='knot' || handle==='path' || motion.mode==='spline') {
    requireInput(motion.mode==='spline','Set a spline with the path handle first.')
    const i = handle==='from' || handle==='path' ? 0 : handle==='to' ? motion.points.length-1 : index
    const original = indexed(motion.points,i)
    if (action==='remove' || action==='reverse') {
      requireInput(action!=='remove' || motion.points.length>2,'Keep at least two spline knots.')
      editKnot(layer,i,action)
    } else if (action==='insert') {
      requireInput(motion.points.length<MAX_PATH_POINTS,'A spline supports 16 knots.')
      editKnot(layer,i,'insert',value===undefined ? undefined : vector(value))
    } else editKnot(layer,i,'move',changedVector(original,edit))
  } else {
    const point = changedVector(motion[handle],edit)
    layer.motion = {...motion,[handle]:point}
    if (handle==='from') {
      requireInput(motion.mode!=='orbit','An orbit uses to for its centre.')
      layer.transform = {...layer.transform,position:point.slice()}
    }
  }
}

function motionOptions(layer,{value}) {
  const m = patch(layer.motion,value)
  requireInput(!value.points || m.mode==='spline','Use the path handle to set spline knots.')
  if (m.mode==='spline') {
    requireInput(!('from' in value || 'to' in value),'Use from/to handles for spline endpoints.')
    const p = editableMotion({...layer,motion:m}).points
    requireInput(!('points' in value) || (Array.isArray(value.points) && value.points.length>=2 && value.points.length<=16),
      'A spline needs 2 to 16 knots.')
    layer.motion = m
    assignSpline(layer,p.map(pt=>vector(pt)))
  } else {
    layer.motion = m
    if (m.from && m.mode!=='orbit') layer.transform = {...layer.transform,position:vector(m.from)}
  }
}
function radius(layer,edit) {
  const p = layer.effect?.render?.params
  const field = p && ('radius' in p ? 'radius' : 'maxRadius' in p ? 'maxRadius' : null)
  const multiple = (layer.array?.count??1)>1
  const r = updateNumber(multiple ? layer.array.radius??1.8 : field ? p[field] : readScale(layer.transform?.scale)[0]*.65,edit)
  requireInput(r>=.05 && r<=24,'Radius must be between 0.05 and 24 metres.')
  if (multiple) layer.array.radius = r
  else if (field) p[field] = r
  else layer.transform = {...layer.transform,scale:r/.65}
}
function spread(layer,edit) {
  const a = layer.array ??= {pattern:'fan',radius:1.5}
  if (!(a.count>1)) a.count = 3
  if (!a.pattern || a.pattern==='single') a.pattern = 'fan'
  a.arcDeg = updateNumber(a.arcDeg??90,edit)
}
function clip(layer,edit) {
  const at = (layer.at ?? [0,1]).slice()
  if (edit.handle==='clip') {
    layer.at = interval(edit.delta===undefined ? edit.value : at.map(t=>+(t+numeric(edit.delta)).toFixed(8)))
  } else {
    const k = edit.handle==='start' ? 0 : 1
    at[k] = updateNumber(at[k],edit)
    layer.at = interval(at)
  }
}
function params(layer,edit) {
  requireInput(layer.effect?.render,'params needs an inline effect. Resolve layer references first.')
  layer.effect.render.params = patch(layer.effect.render.params,edit.value)
}
const layerEdits = {
  move:transform,rotate:transform,scale:transform,radius,spread,
  path:updatePath,stroke:updatePath,knot:updatePath,from:updatePath,to:updatePath,apex:updatePath,motion:motionOptions,
  clip,start:clip,end:clip,params,
  speed(layer,edit) {layer.speed = updateNumber(layer.speed??1,edit)},
  array(layer,edit) {layer.array = patch(layer.array,edit.value)},
  envelope(layer,edit) {layer.envelope = patch(layer.envelope,edit.value)},
  layer(layer,edit,doc) {
    if (edit.action==='remove') {
      requireInput(!doc.layers.some(l=>l.anchor?.startsWith(layer.as+'.')),'Detach dependent layers before removing this layer.')
      doc.layers.splice(doc.layers.indexOf(layer),1)
      return
    }
    const next = patch(layer,edit.value,['group','anchor','beatAnchor','mute','solo','colorRole'])
    for (const k of Object.keys(edit.value)) {
      if (Object.hasOwn(next,k)) layer[k] = next[k]
      else delete layer[k]
    }
  }
}

function restructure(doc,args,edit) {
  if (edit.handle==='merge') {
    const names = edit.value
    requireInput(Array.isArray(names) && names.length>=2 && names.length<=64,'Provide layer aliases to merge.')
    const set = new Set(names.map(as=>selectedLayer(doc,args,as).as))
    requireInput(set.size===names.length,'Merge requires distinct layers.')
    const result = mergeTracks(doc,set)
    Object.assign(doc,result.doc)
    return result.select
  }
  const layer = selectedLayer(doc,args,edit.layer ?? args.layer)
  const i = doc.layers.indexOf(layer)
  if (edit.handle==='duplicate') {
    const next = duplicateTrack(doc,i)
    requireInput(next,'Composition already contains 64 layers.')
    const copy = next.layers[i+1]
    if (edit.id) copy.as = edit.id
    doc.layers = next.layers
    return copy.as
  }
  if (edit.handle==='split') {
    const result = splitTrack(doc,layer.as)
    requireInput(result,'Split requires a nonempty inline composition and space for its layers.')
    Object.assign(doc,result.doc)
    return result.select
  }
  indexed(doc.layers,edit.index)
  doc.layers.splice(i,1)
  doc.layers.splice(edit.index,0,layer)
  return layer.as
}

export const handles = [...Object.keys(layerEdits),...Object.keys(timelineEdits),'duplicate','merge','split','reorder']
export function applyGizmos(doc,args) {
  return args.edits.map((edit,i)=>{
    const {handle,axis,action='set',value,delta} = edit
    try {
      requireInput(!axis || components.includes(handle),'This handle does not use axis.')
      requireInput(action==='set' || actions[action]?.includes(handle),'Unsupported action '+action)
      requireInput(delta===undefined || (relative.includes(handle) && value===undefined && action==='set'),'Use delta alone on a relative handle.')
      if (Object.hasOwn(timelineEdits,handle)) {
        timelineEdits[handle](doc,edit)
        return {handle}
      }
      if (!Object.hasOwn(layerEdits,handle)) return {handle,layer:restructure(doc,args,edit)}
      const layer = selectedLayer(doc,args,edit.layer ?? args.layer)
      layerEdits[handle](layer,edit,doc)
      return {handle,layer:layer.as}
    } catch (error) {
      throw Error('edits['+i+'] '+handle+' — '+error.message)
    }
  })
}
