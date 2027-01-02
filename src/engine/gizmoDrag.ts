import * as T from 'three'
import {assignSpline,editKnot,MAX_PATH_POINTS,simplifyStroke,translateTrajectory} from '../core/creativeMotion.js'
import {DUMMY_SOCKETS} from './gizmoGeometry.js'
import {axes} from './gizmoMeshes.js'

const zero = [0,0,0]
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const snapVal = (v, step) => step > 0 ? Math.round(v / step) * step : v

function snapToDummySocket(vec) {
  let best = null, bestDist = 0.34
  for (const s of DUMMY_SOCKETS) {
    const d = Math.hypot(vec[0] - s.pos[0], vec[1] - s.pos[1], vec[2] - s.pos[2])
    if (d < bestDist) {
      bestDist = d
      best = s
    }
  }
  return best
}


function axisFor(tag) {
  return /^(move|knot):[xyz]$/.test(tag) ? axes['xyz'.indexOf(tag.at(-1))][2] : null
}
export function dragSurface(ray,at,tag,camera,plane) {
  const axis = axisFor(tag)
  const normal = camera.getWorldDirection(new T.Vector3())
  const ringAxis=tag.startsWith('rot:')&&axes['xyz'.indexOf(tag.at(-1))][2]
  if (ringAxis&&Math.abs(ray.direction.dot(ringAxis))>.2) {
    normal.copy(ringAxis)
  } else if (axis) {
    // The plane contains the chosen axis and faces the initial ray.
    normal.copy(ray.direction).addScaledVector(axis,-axis.dot(ray.direction))
    if (normal.lengthSq() < .001) return null
    normal.normalize()
  } else {
    const flat = ['move:xz','scale:radius','angle:arc'].includes(tag) ? 'xz' :
      tag.startsWith('path:') && tag !== 'path:apex' ? plane : 'view'
    const idx = ['yz','xz','xy'].indexOf(flat)
    if (idx >= 0) normal.copy(axes[idx][2])
  }
  if (Math.abs(ray.direction.dot(normal)) < .015) return null
  return new T.Plane().setFromNormalAndCoplanarPoint(normal,at)
}
function positions(p) {return p.map(n => n.toFixed(2)).join(', ')+' m'}
export function moveDraft(d,e,hit,{gridSnap=undefined,showDummy=undefined,index=undefined}) {
  const {tag,initial,origin,base,offset} = d
  // The gesture owns an immutable snapshot. Copy only the edited branches.
  const layer = {...initial}
  const snap = gridSnap || e.shiftKey
  const step = snap ? .25 : 0
  const delta = d.delta.copy(hit).sub(d.start)
  const axis = axisFor(tag)
  if (axis) delta.projectOnVector(axis)
  function moved(p) {
    const next = p.map((n,k) => {
      if (axis && !axis.getComponent(k) || tag === 'move:xz' && k === 1) return n
      return +snapVal(n+delta.getComponent(k),step).toFixed(4)
    })
    const socket = showDummy && !axis && tag !== 'move:xz' && snapToDummySocket(next)
    if (socket) return socket.pos.slice()
    return next
  }
  let text
  if (tag.startsWith('move:')) {
    const next = moved(origin.toArray())
    delta.fromArray(next).sub(origin)
    translateTrajectory(layer,initial,delta.toArray())
    text = 'Move '+tag.slice(5).toUpperCase()+' · '+positions(next)+' · Δ '+delta.length().toFixed(2)+' m'
  } else if (tag.startsWith('rot:')) {
    const k = 'xyz'.indexOf(tag.at(-1))
    const rotation = (initial.transform?.rotation ?? zero).slice()
    const normal=axes[k][2]
    let angle=(e.clientX-d.x+d.y-e.clientY)*.65
    if(d.surface.normal.equals(normal)){
      const from=d.relativeStart??=d.start.clone().sub(origin),to=hit.sub(origin)
      const rawAngle=Math.atan2(normal.dot(d.scratch.crossVectors(from,to)),from.dot(to))*180/Math.PI
      const previous=d.angle||0
      angle=d.angle=rawAngle+360*Math.round((previous-rawAngle)/360)
    }
    const deg = snapVal(angle,snap ? 15 : .1)
    rotation[k] += deg*Math.PI/180
    layer.transform = {...layer.transform,rotation}
    text = 'Rotate '+tag.at(-1).toUpperCase()+' · '+Math.round(rotation[k]*180/Math.PI)+'°'
  } else if (tag === 'scale:all') {
    const factor = Math.exp(clamp((d.y-e.clientY+e.clientX-d.x)*.008,-4,4))
    const value = initial.transform?.scale ?? 1
    const stretch = n => +clamp(snapVal(n*factor,snap ? .1 : 0),.01,100).toFixed(4)
    const scale = Array.isArray(value) ? value.map(stretch) : stretch(value)
    layer.transform = {...layer.transform,scale}
    text = 'Scale · '+[].concat(scale).join(' × ')
  } else if (tag === 'scale:radius') {
    const radius = +clamp(snapVal(hit.distanceTo(origin),step),.05,24).toFixed(3)
    const p = layer.effect?.render?.params
    if (layer.array?.count > 1) layer.array = {...layer.array,radius}
    else if (p && ('maxRadius' in p || 'radius' in p)) {
      const params = {...p,['radius' in p ? 'radius' : 'maxRadius']:radius}
      layer.effect = {...layer.effect,render:{...layer.effect.render,params}}
    }
    else layer.transform = {...layer.transform,scale:+(radius/.65).toFixed(3)}
    text = 'Radius · '+radius.toFixed(2)+' m'
  } else if (tag === 'angle:arc') {
    const a = Math.abs(Math.atan2(hit.x-origin.x,hit.z-origin.z))*360/Math.PI
    layer.array = layer.array ? {...layer.array} : {pattern:'fan',radius:1.5}
    if (!(layer.array.count > 1)) layer.array.count = 3
    if (!layer.array.pattern || layer.array.pattern === 'single') layer.array.pattern = 'fan'
    layer.array.arcDeg = clamp(snapVal(a,snap ? 15 : 1),1,360)
    text = 'Spread · '+layer.array.arcDeg+'°'
  } else if (tag === 'path:draw') {
    const next = hit.sub(offset).toArray().map(n => snapVal(n,step))
    const samples = d.samples
    if (samples.length === 1 && snap) samples[0] = samples[0].map(n => snapVal(n,step))
    if (hit.fromArray(next).distanceTo(d.scratch.fromArray(samples.at(-1))) < d.scale*.035) return
    if (samples.length > 1024) d.samples = samples.filter((_,i) => i%2 === 0)
    d.samples.push(next)
    const points = simplifyStroke(d.samples,d.scale*.035)
    assignSpline(layer,points)
    text = 'Draw · '+points.length+' / '+MAX_PATH_POINTS+' points'
  } else if (tag === 'path:apex') {
    const arcHeight = +clamp(snapVal((base.arcHeight ?? 1.8)+delta.y,step),-20,30).toFixed(3)
    layer.motion = {...base,arcHeight}
    text = 'Arc height · '+arcHeight+' m'
  } else {
    const spline = tag.startsWith('path:pt:') || tag.startsWith('knot:')
    const key = tag === 'path:from' ? 'from' : 'to'
    const pos = spline ? base.points[index] : base[key]
    const world = moved(d.scratch.fromArray(pos).add(offset).toArray())
    const next = d.scratch.fromArray(world).sub(offset).toArray()
    if (spline) editKnot(layer,index,'move',next)
    else {
      layer.motion = {...base,[key]:next}
      if (key === 'from') layer.transform = {...layer.transform,position:next.slice()}
    }
    text = (spline ? 'Point '+(index+1) : key.toUpperCase())+' · '+positions(world)
  }
  return {layer,text}
}
