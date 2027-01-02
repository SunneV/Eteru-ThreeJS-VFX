import {colors} from './gizmoColors.js'
import * as T from 'three'
import {disposeChildren} from '../core/dispose.js'
import {editableMotion,rawMotionPoint,traceMotion} from '../core/creativeMotion.js'
import {buildStaticHelpers,makeRingPoints,updateWire} from './gizmoGeometry.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const zero = [0,0,0]
export const axes = [
  ['x',colors.axisX,new T.Vector3(1,0,0)],
  ['y',colors.green,new T.Vector3(0,1,0)],
  ['z',colors.cyan,new T.Vector3(0,0,1)]
] as const

export function radiusOf(spec) {
  const p = spec.effect?.render?.params
  return Math.max(.05, Number(spec.array?.count > 1 ? spec.array.radius ?? 1.8 :
    p?.radius ?? p?.maxRadius ?? (spec.transform?.scale?.[0] ?? spec.transform?.scale ?? 1)*.65))
}

export function createGizmoMeshes(getStage) {
  const group = new T.Group()
  group.name = 'creativeGizmos'
  group.visible = false

  const gridGroup = new T.Group(); gridGroup.name = 'creativeGrid'
  const dummyGroup = new T.Group(); dummyGroup.name = 'creativeDummies'; dummyGroup.visible = false
  const pinsGroup = new T.Group(); pinsGroup.name = 'creativePins'
  const pathGroup = new T.Group(); pathGroup.name = 'creativePaths'
  const handleGroup = new T.Group(); handleGroup.name = 'creativeHandles'
  group.add(gridGroup, dummyGroup, pathGroup, pinsGroup, handleGroup)

  buildStaticHelpers(gridGroup,dummyGroup)
  const handleTargets = [], pool = new Map()
  const position = new T.Vector3(), view = new T.Vector3(), ground = new T.Vector3(.29,0,.29)
  let generation = 0, arc, lastHalf
  function begin() {
    generation++
    handleTargets.length = 0
  }
  // Keep the same meshes, materials and geometry buffers while the clip plays.
  // Removing a track or changing tools retires only its now unused objects.
  function retain(key, parent, create, color, opacity, order = 994) {
    let obj = pool.get(key)
    if (!obj) {
      obj = create()
      pool.set(key,obj)
      obj.material.transparent = true
      obj.material.depthTest = obj.material.depthWrite = false
      obj.material.toneMapped = false
      parent.add(obj)
    }
    obj.renderOrder = order
    obj.userData.generation = generation
    obj.material.color.setHex(color)
    obj.material.opacity = opacity
    return obj
  }
  function sweep() {
    for (const [k,obj] of pool) if (obj.userData.generation !== generation) {
      obj.removeFromParent()
      obj.geometry.dispose()
      obj.material.dispose()
      pool.delete(k)
    }
  }
  function markerFactory(geometry) {
    const create = () => new T.Mesh(geometry(),new T.MeshBasicMaterial())
    return (key,parent,pos,size,color,opacity) => {
      const obj = retain(key,parent,create,color,opacity,995)
      obj.position.copy(pos)
      obj.scale.setScalar(size)
      return obj
    }
  }
  const marker = markerFactory(() => new T.SphereGeometry(1,10,8))
  const pin = markerFactory(() => new T.OctahedronGeometry(1))
  const createLine = () => new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial())
  function wire(key, parent, pts, color, opacity, immutable = false) {
    const line = retain(key,parent,createLine,color,opacity)
    if (!immutable || line.userData.pts !== pts) {
      updateWire(line,pts)
      if (immutable) line.userData.pts = pts
    }
    return line
  }
  function handle(tag, center, size, geometry, color, {key=tag,opacity=.95} = {}) {
    const mesh = retain('handle/'+key,handleGroup,() => new T.Mesh(geometry(),
      new T.MeshBasicMaterial({side:T.DoubleSide})),color,opacity,999)
    mesh.position.copy(center)
    mesh.scale.setScalar(size)
    Object.assign(mesh.userData,{handleTag:tag,color,opacity})
    handleTargets.push(mesh)
    return mesh
  }
  function arrows(at, s, prefix) {
    const camera = getStage?.()?.camera
    if (camera) view.copy(at).sub(camera.position).normalize()
    else view.set(0,0,0)
    for (const [axis,color,dir] of axes) {
      // Avoid burying a foreshortened arrowhead in the free handle.
      const length = clamp(.48/Math.sqrt(Math.max(.01,1-view.dot(dir)**2)),1,3)
      const tag = prefix + ':' + axis
      const shaft = handle(tag,at,s,() => new T.CylinderGeometry(.026,.026,.81,12),color,{key:'shaft'+axis})
      shaft.scale.y *= length
      shaft.position.addScaledVector(dir,(.115+.405*length)*s)
      shaft.quaternion.setFromUnitVectors(axes[1][2],dir)
      const tip = handle(tag,at,s,() => new T.ConeGeometry(.091,.24,16),color,{key:'tip'+axis})
      tip.position.addScaledVector(dir,(.215+.81*length)*s)
      tip.quaternion.copy(shaft.quaternion)
      shaft.userData.span ??= [new T.Vector3(),tip.position]
      shaft.userData.span[0].copy(at).addScaledVector(dir,.14*s)
    }
  }
  function ring(tag, at, radius, color, axis) {
    const mesh = handle(tag,at,radius,() => new T.TorusGeometry(1,.035,8,72),color,{opacity:.88})
    mesh.rotation.set(axis === 'y' ? Math.PI/2 : 0,axis === 'x' ? Math.PI/2 : 0,0)
    mesh.userData.range = radius
  }
  function buildHandles(spec, origin, offset, s, tool, index) {
    if (tool === 'move') {
      arrows(origin,s,'move')
      handle('move:free',origin,s,() => new T.SphereGeometry(.114,16,12),colors.control)
      const at = position.copy(origin).addScaledVector(ground,s)
      const quad = handle('move:xz',at,s,() => new T.PlaneGeometry(.31,.31),colors.selected,{opacity:.75})
      quad.rotation.x = -Math.PI/2
    } else if (tool === 'rotate') {
      for (const [axis,color] of axes) ring('rot:'+axis,origin,.99*s,color,axis)
      const half = (spec.array?.arcDeg ?? 90)*Math.PI/360
      if (lastHalf !== half) {
        lastHalf = half
        arc = [zero,...makeRingPoints(1.18,32,'y',2*half,Math.PI/2-half),zero]
      }
      const fan = wire('arc',handleGroup,arc,colors.selected,.86,true)
      fan.scale.setScalar(s)
      fan.position.copy(origin)
      const at = position.fromArray(arc[1]).multiplyScalar(s).add(origin)
      handle('angle:arc',at,s,() => new T.SphereGeometry(.135,16,12),colors.selected)
    } else if (tool === 'scale') {
      handle('scale:all',origin,s,() => new T.BoxGeometry(.20,.20,.20),colors.selected)
      for (const [axis,color,dir] of axes) {
        const end = position.copy(origin).addScaledVector(dir,.84*s)
        wire('scale'+axis,handleGroup,[origin,end],color,.96)
        handle('scale:all',end,s,() => new T.BoxGeometry(.13,.13,.13),color,{key:'scale'+axis})
      }
      ring('scale:radius',origin,radiusOf(spec),colors.cyan,'y')
    } else if (tool === 'path') {
      const m = editableMotion(spec)
      const at = p => position.fromArray(p).add(offset)
      if (!spec.motion?.mode || spec.motion.mode === 'static') {
        const guide = wire('guide',pathGroup,traceMotion(m,m.from),colors.guide,.58)
        guide.position.copy(offset)
      }
      const knot = (tag,p,color) => handle(tag,at(p),s,() => new T.SphereGeometry(.106,14,12),color)
      if (m.mode === 'spline') {
        index = clamp(index,0,m.points.length-1)
        m.points.forEach((p,i) => {
          const color = i === 0 ? colors.green : i === m.points.length-1 ? colors.orange : colors.knot
          const sp = knot('path:pt:'+i,p,i === index ? colors.control : color)
          if (i === index) sp.scale.multiplyScalar(1.2)
        })
        arrows(at(m.points[index]),.74*s,'knot')
      } else {
        if (m.mode !== 'orbit') knot('path:from',m.from,colors.green)
        knot('path:to',m.to,colors.orange)
        if (m.mode === 'arc') {
          const apex = rawMotionPoint(m,m.from,.5)
          handle('path:apex',at(apex),s,() => new T.OctahedronGeometry(.15),colors.knot)
        }
      }
    }
    return index
  }
  function paintHandles(tag,dragging) {
    for (const obj of handleTargets) {
      const d = obj.userData, hot = d.handleTag === tag
      obj.material.color.setHex(hot ? dragging ? colors.drag : colors.hover : d.color)
      obj.material.opacity = hot ? 1 : d.opacity * (dragging ? .46 : 1)
      obj.renderOrder = hot ? 1003 : 999
    }
  }

  function dispose() {
    disposeChildren(group)
    group.removeFromParent()
    pool.clear()
    handleTargets.length = 0
  }
  return {group,dummyGroup,pinsGroup,pathGroup,handleGroup,handleTargets,
    begin,sweep,paintHandles,buildHandles,wire,pin,marker,dispose}
}
