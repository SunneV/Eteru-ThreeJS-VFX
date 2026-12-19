// Interactive 3D Viewport X-Ray Debug Overlay & Direct-Manipulation Gizmos for Creative Studio.
// Provides:
//   - All-Layers 3D spatial pins & Ghost Markers (for layers outside the current playhead window)
//   - Raycast picking (with overlapping layer cycling, Alt+Click Solo, Double-Click seek to layer start)
//   - Direct 3D Transform Gizmos: Move (XYZ + XZ ground plane), Rotate/Angle (Euler rings + Fan arc handle),
//     Scale/Radius (uniform + ground radius ring), and Motion Path / From->To 3D handles with Onion-Skinning ticks
//   - Optional Caster & Target Dummy mannequin wireframe with magnetic socket snapping
import * as T from 'three'
import {pathGuides} from './pathGuides.js'
import {assignSpline, editableMotion, editKnot, MAX_PATH_POINTS, rawMotionPoint, sampleMotionCurve, SPLINE_STEPS,
  simplifyStroke, traceMotion, translateTrajectory} from '../core/creativeMotion.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const snapVal = (v, step) => step > 0 ? Math.round(v / step) * step : v
const TRACK_COLORS = [0xf59e0b, 0x38d9ff, 0xa855f7, 0x34d399, 0xf43f5e, 0xeab308, 0x2dd4bf, 0xfb923c]

const DUMMY_SOCKETS = [
  {id: 'caster.ground', pos: [0, 0.02, -2.0]},
  {id: 'caster.chest', pos: [0, 1.32, -2.0]},
  {id: 'caster.hand_r', pos: [0.36, 1.12, -1.78]},
  {id: 'caster.hand_l', pos: [-0.36, 1.12, -1.78]},
  {id: 'caster.staff_orb', pos: [0.46, 1.56, -1.52]},
  {id: 'target.ground', pos: [0, 0.02, 2.2]},
  {id: 'target.impact', pos: [0, 1.25, 2.2]},
  {id: 'target.head', pos: [0, 1.68, 2.2]}
]

function disposeTree(node) {
  for (const c of [...node.children]) {
    c.traverse(o => {
      o.geometry?.dispose?.()
      if (o.material) for (const m of [].concat(o.material)) m.dispose?.()
    })
    node.remove(c)
  }
}

function makeRingPoints(radius, segments = 48, axis = 'y', arcRad = Math.PI * 2, startRad = 0) {
  const pts = []
  for (let i = 0; i <= segments; i++) {
    const a = startRad + (i / segments) * arcRad
    const c = Math.cos(a) * radius, s = Math.sin(a) * radius
    if (axis === 'x') pts.push(new T.Vector3(0, c, s))
    else if (axis === 'z') pts.push(new T.Vector3(c, s, 0))
    else pts.push(new T.Vector3(c, 0, s))
  }
  return pts
}

function buildMannequinFigure(zPos, colorHex, facingZ = 1) {
  const g = new T.Group()
  g.position.set(0, 0, zPos)
  const mat = new T.LineBasicMaterial({color: colorHex, transparent: true, opacity: 0.55, depthTest: false})
  // Head
  const head = new T.LineLoop(new T.BufferGeometry().setFromPoints(makeRingPoints(0.14, 20, 'z')), mat)
  head.position.set(0, 1.62, 0)
  const headSide = new T.LineLoop(new T.BufferGeometry().setFromPoints(makeRingPoints(0.14, 20, 'x')), mat)
  headSide.position.set(0, 1.62, 0)
  // Spine & shoulders & legs
  const bones = [
    [[0, 1.48, 0], [0, 0.88, 0]],
    [[-0.28, 1.38, 0], [0.28, 1.38, 0]],
    [[-0.28, 1.38, 0], [-0.36, 1.12, 0.22 * facingZ]],
    [[0.28, 1.38, 0], [0.36, 1.12, 0.22 * facingZ]],
    [[0.36, 1.12, 0.22 * facingZ], [0.46, 1.56, 0.48 * facingZ]],
    [[0, 0.88, 0], [-0.18, 0.02, 0]],
    [[0, 0.88, 0], [0.18, 0.02, 0]]
  ]
  for (const [a, b] of bones) {
    const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)])
    g.add(new T.Line(geo, mat))
  }
  const baseRing = new T.LineLoop(new T.BufferGeometry().setFromPoints(makeRingPoints(0.45, 32, 'y')), mat)
  baseRing.position.y = 0.015
  g.add(head, headSide, baseRing)
  return g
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
} = {}) {
  const group = new T.Group()
  group.name = 'creativeGizmos'
  group.visible = false

  const gridGroup = new T.Group(); gridGroup.name = 'creativeGrid'
  const dummyGroup = new T.Group(); dummyGroup.name = 'creativeDummies'; dummyGroup.visible = false
  const pinsGroup = new T.Group(); pinsGroup.name = 'creativePins'
  const pathGroup = new T.Group(); pathGroup.name = 'creativePaths'
  const handleGroup = new T.Group(); handleGroup.name = 'creativeHandles'
  group.add(gridGroup, dummyGroup, pathGroup, pinsGroup, handleGroup)

  let enabled = false
  let xray = true
  let tool = 'move' // 'select' | 'move' | 'rotate' | 'scale' | 'path'
  let gridSnap = false
  let showDummy = false
  let hoveredLayer = null
  let dragState = null
  let lastClickKey = ''
  let overlapCycle = 0

  const raycaster = new T.Raycaster()
  const ndc = new T.Vector2()
  const pickTargets = []
  const handleTargets = []
  let labelOverlay = null,drawGuides=null
  let dragHudBadge = null

  if (overlayHost && typeof document !== 'undefined') {
    labelOverlay = document.createElement('div')
    labelOverlay.id = 'creativeViewportOverlay'
    labelOverlay.className = 'crViewportOverlay'
    labelOverlay.hidden = true
    overlayHost.appendChild(labelOverlay)
    drawGuides=pathGuides(labelOverlay)

    dragHudBadge = document.createElement('div')
    dragHudBadge.className = 'crDragReadout paper'
    dragHudBadge.hidden = true
    overlayHost.appendChild(dragHudBadge)
  }

  function buildStaticHelpers() {
    disposeTree(gridGroup)
    const grid = new T.GridHelper(16, 32, 0x38d9ff, 0x2a3b42)
    grid.position.y = 0.006
    for (const m of [].concat(grid.material)) {
      m.transparent = true
      m.opacity = 0.28
      m.depthWrite = false
    }
    gridGroup.add(grid)
    for (const [rad, col] of [[1.5, 0x34d399], [3.0, 0x38d9ff], [5.0, 0xf59e0b]]) {
      const geo = new T.BufferGeometry().setFromPoints(makeRingPoints(rad, 64, 'y'))
      const mat = new T.LineBasicMaterial({color: col, transparent: true, opacity: 0.36, depthWrite: false})
      const loop = new T.LineLoop(geo, mat)
      loop.position.y = 0.01
      gridGroup.add(loop)
    }

    disposeTree(dummyGroup)
    dummyGroup.add(buildMannequinFigure(-2.0, 0x38d9ff, 1))
    dummyGroup.add(buildMannequinFigure(2.2, 0xf43f5e, -1))
    const sockGeo = new T.OctahedronGeometry(0.055, 0)
    for (const s of DUMMY_SOCKETS) {
      const sm = new T.Mesh(
        sockGeo.clone(),
        new T.MeshBasicMaterial({color: s.id.startsWith('caster') ? 0x38d9ff : 0xf59e0b, wireframe: true, depthTest: false})
      )
      sm.position.set(s.pos[0], s.pos[1], s.pos[2])
      dummyGroup.add(sm)
    }
    sockGeo.dispose()
  }
  buildStaticHelpers()


  const axes = [
    ['x',0xff4d6d,new T.Vector3(1,0,0)],
    ['y',0x34d399,new T.Vector3(0,1,0)],
    ['z',0x38d9ff,new T.Vector3(0,0,1)]
  ]
  const zero = [0,0,0]
  const staticRing = makeRingPoints(1,64)
  const pool = new Map(), labels = new Map(), curves = new Map()
  const v = new T.Vector3()
  let generation = 0, selected = null, hovered = null, pendingClick = null
  let drawing = false, plane = 'view', index = 0, blockClick = false, allHeights = true
  let pathLine = null, lastInstance
  const invalidate = () => getStage?.()?.invalidate?.()
  const raw = () => getDoc?.()?.raw
  const chosen = () => raw()?.layers?.find(l => l.as === getSelectedLayer?.())
  const pathState = () => ({drawing,plane,index,allHeights})
  const point = p => new T.Vector3().fromArray(p)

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
  function marker(key, parent, pos, size, color, opacity, shape = 'sphere') {
    const obj = retain(key,parent,() => new T.Mesh(
      shape === 'pin' ? new T.OctahedronGeometry(1) : new T.SphereGeometry(1,10,8),
      new T.MeshBasicMaterial()), color, opacity, 995)
    obj.position.copy(pos)
    obj.scale.setScalar(size)
    return obj
  }
  function wire(key, parent, pts, color, opacity) {
    const line = retain(key,parent,() => new T.Line(
      new T.BufferGeometry(),new T.LineBasicMaterial()),color,opacity)
    if (line.userData.pts !== pts) {
      if (line.geometry.attributes.position && line.geometry.attributes.position.count !== pts.length) {
        line.geometry.dispose()
        line.geometry = new T.BufferGeometry()
      }
      line.geometry.setFromPoints(pts)
      line.geometry.computeBoundingSphere()
      line.userData.pts = pts
    }
    return line
  }
  function handle(key, tag, center, size, geometry, color, opacity = .95) {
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
    const view = camera ? at.clone().sub(camera.position).normalize() : point(zero)
    for (const [axis,color,dir] of axes) {
      // Avoid burying a foreshortened arrowhead in the free handle.
      const length = clamp(.48/Math.sqrt(Math.max(.01,1-view.dot(dir)**2)),1,3)
      const tag = prefix + ':' + axis
      const shaft = handle('shaft'+axis,tag,at,s,() => new T.CylinderGeometry(.026,.026,.81,12),color)
      shaft.scale.y *= length
      shaft.position.addScaledVector(dir,(.115+.405*length)*s)
      shaft.quaternion.setFromUnitVectors(axes[1][2],dir)
      const tip = handle('tip'+axis,tag,at,s,() => new T.ConeGeometry(.091,.24,16),color)
      tip.position.addScaledVector(dir,(.215+.81*length)*s)
      tip.quaternion.copy(shaft.quaternion)
      shaft.userData.span = [at.clone().addScaledVector(dir,.14*s), tip.position]
    }
  }
  function radiusOf(spec) {
    const p = spec.effect?.render?.params
    return Math.max(.05, Number(spec.array?.count > 1 ? spec.array.radius ?? 1.8 :
      p?.radius ?? p?.maxRadius ?? (spec.transform?.scale?.[0] ?? spec.transform?.scale ?? 1)*.65))
  }
  function ring(tag, at, radius, color, axis) {
    const mesh = handle(tag,tag,at,radius,() => new T.TorusGeometry(1,.035,8,72),color,.88)
    mesh.rotation.set(axis === 'y' ? Math.PI/2 : 0,axis === 'x' ? Math.PI/2 : 0,0)
    mesh.userData.range = radius
  }
  function buildHandles(spec, origin, offset, s) {
    if (!spec || tool === 'select' || drawing) return
    if (tool === 'move') {
      arrows(origin,s,'move')
      handle('free','move:free',origin,s,() => new T.SphereGeometry(.114,16,12),0xffd577)
      const at = origin.clone().addScaledVector(new T.Vector3(.29,0,.29),s)
      const quad = handle('ground','move:xz',at,s,() => new T.PlaneGeometry(.31,.31),0xfbbf24,.75)
      quad.rotation.x = -Math.PI/2
    } else if (tool === 'rotate') {
      for (const [axis,color] of axes) ring('rot:'+axis,origin,.99*s,color,axis)
      const half = (spec.array?.arcDeg ?? 90)*Math.PI/360
      const arc = [point(zero),...makeRingPoints(1.18,32,'y',2*half,Math.PI/2-half),point(zero)]
      const fan = wire('arc',handleGroup,arc,0xfbbf24,.86)
      fan.scale.setScalar(s)
      fan.position.copy(origin)
      const at = origin.clone().addScaledVector(arc[1],s)
      handle('arc','angle:arc',at,s,() => new T.SphereGeometry(.135,16,12),0xfbbf24)
    } else if (tool === 'scale') {
      handle('scale','scale:all',origin,s,() => new T.BoxGeometry(.20,.20,.20),0xfbbf24)
      for (const [axis,color,dir] of axes) {
        const end = origin.clone().addScaledVector(dir,.84*s)
        wire('scale'+axis,handleGroup,[origin,end],color,.96)
        handle('scale'+axis,'scale:all',end,s,() => new T.BoxGeometry(.13,.13,.13),color)
      }
      ring('scale:radius',origin,radiusOf(spec),0x38d9ff,'y')
    } else if (tool === 'path') {
      const m = editableMotion(spec)
      const at = p => point(p).add(offset)
      if (!spec.motion?.mode || spec.motion.mode === 'static') {
        const guide = wire('guide',pathGroup,traceMotion(m,m.from).map(point),0xc9d6ff,.58)
        guide.position.copy(offset)
      }
      const knot = (tag,p,color) => handle(tag,tag,at(p),s,() => new T.SphereGeometry(.106,14,12),color)
      if (m.mode === 'spline') {
        index = clamp(index,0,m.points.length-1)
        m.points.forEach((p,i) => {
          const color = i === 0 ? 0x34d399 : i === m.points.length-1 ? 0xf97316 : 0xb394ff
          const sp = knot('path:pt:'+i,p,i === index ? 0xffd577 : color)
          if (i === index) sp.scale.multiplyScalar(1.2)
        })
        arrows(at(m.points[index]),.74*s,'knot')
      } else {
        if (m.mode !== 'orbit') knot('path:from',m.from,0x34d399)
        knot('path:to',m.to,0xf97316)
        if (m.mode === 'arc') {
          const apex = rawMotionPoint(m,m.from,.5)
          handle('apex','path:apex',at(apex),s,() => new T.OctahedronGeometry(.15),0xb394ff)
        }
      }
    }
  }
  function paintHandles() {
    const tag = dragState?.tag ?? hovered
    for (const obj of handleTargets) {
      const d = obj.userData, hot = d.handleTag === tag
      obj.material.color.setHex(hot ? dragState ? 0xffcf47 : 0xffffff : d.color)
      obj.material.opacity = hot ? 1 : d.opacity * (dragState ? .46 : 1)
      obj.renderOrder = hot ? 1003 : 999
    }
  }

  function drawTrajectory(spec, offset, s, color, active) {
    const m = spec.motion
    if (!m?.mode || m.mode === 'static') return
    const base = spec.transform?.position ?? zero, id = spec.as
    const key = JSON.stringify([base,m])
    let cached = curves.get(id)
    if (cached?.key !== key) {
      const points = traceMotion(m,base).map(point)
      const ticks = sampleMotionCurve(m,base,zero,1,10).ticks
      cached = {key,points,ticks}
      curves.set(id,cached)
    }
    const path = wire('path/'+id,pathGroup,cached.points,active ? 0xfbbf24 : color,active ? .97 : .4)
    path.position.copy(offset)
    if (active && tool === 'path' && m.mode === 'spline') pathLine = path
    for (const [i,t] of cached.ticks.entries()) {
      const tone = t.u === 0 ? 0x34d399 : t.u === 1 ? 0xf97316 : 0x38d9ff
      marker('tick/'+i+'/'+id,pathGroup,point(t.position).add(offset),.035*s,tone,active ? .92 : .5)
    }
  }

  function scaleAt(camera, pos, height) {
    if (!camera || !height) return 1
    const span = camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom :
      2*Math.abs(pos.clone().applyMatrix4(camera.matrixWorldInverse).z)*Math.tan(camera.getEffectiveFOV()*Math.PI/360)
    return Math.max(.005,span*88/height)
  }
  function syncScene(instance) {
    lastInstance = instance
    const doc = raw()
    const active = enabled && xray && doc?.level === 'composition' && !!doc.layers?.length
    group.visible = !!active
    if (labelOverlay) labelOverlay.hidden = !active
    if (!active) return
    dummyGroup.visible = showDummy
    const selectedAs = getSelectedLayer?.()
    if (selected !== selectedAs) {
      if (dragState) finish(null,true)
      selected = selectedAs
      index = 0
      drawing = false
      hovered = null
    }
    const states = new Map((instance?.getLayerStates?.() ?? []).map(st => [st.as,st]))
    const camera = getStage?.()?.camera
    camera?.updateMatrixWorld()
    const height = canvas?.getBoundingClientRect?.().height
    const duration = getDuration?.() || doc.duration || 4
    generation++
    handleTargets.length = pickTargets.length = 0
    pathLine = null
    let guides=null
    const data = []
    const names = new Set()
    for (const [i,rawLayer] of (doc.layers ?? []).entries()) {
      const id = rawLayer.as, st = states.get(id)
      names.add(id)
      const drag = dragState?.layerAs === id ? dragState : null
      const spec = drag?.preview ?? rawLayer
      const isSelected = id === selectedAs
      const color = TRACK_COLORS[i % TRACK_COLORS.length]
      const live = st ? st.active && !st.muted : !spec.mute
      const base = spec.transform?.position ?? zero
      const anchor = point(st?.anchorOffset ?? zero)
      const offset = spec.motion?.detachAt ? point(zero) : anchor
      const pos = live && st?.livePosition ? point(st.livePosition) :
        point(spec.motion?.mode === 'spline' ? spec.motion.points?.[0] ?? base : spec.motion?.from ?? base).add(anchor)
      if (drag?.tag.startsWith('move:')) {
        pos.copy(drag.origin).add(drag.delta)
        if (drag.preview) {
          wire('range',handleGroup,[drag.origin,pos],0xffd577,.82)
          marker('start',handleGroup,drag.origin,drag.scale*.066,0xffd577,.82,'pin')
        }
      }
      const s = scaleAt(camera,pos,height)
      const hot = id === hoveredLayer
      const pin = marker('pin/'+id,pinsGroup,pos,(isSelected ? .114 : .091)*s,
        hot ? 0xffffff : isSelected ? 0xfbbf24 : color, isSelected ? .97 : live ? .84 : .49,'pin')
      pin.material.wireframe = !live
      pin.userData.layerAs = id
      pickTargets.push(pin)
      if (!live || isSelected || hot) {
        const proxy = wire('proxy/'+id,pinsGroup,staticRing,isSelected ? 0xfbbf24 : hot ? 0xffffff : color,
          isSelected ? .74 : hot ? .64 : .34)
        proxy.position.copy(pos)
        proxy.scale.setScalar(radiusOf(spec))
      }
      if (st?.clonePositions?.length > 1) {
        const pts = st.clonePositions.map(point)
        wire('clones/'+id,pathGroup,pts,color,isSelected ? .7 : .32)
        for (let j=1;j<pts.length;j++) marker('clone/'+j+'/'+id,pathGroup,pts[j],.045*s,color,.78)
      }
      drawTrajectory(spec,offset,s,color,isSelected)
      if (isSelected) buildHandles(spec,pos,offset,s)
      if(isSelected&&drawGuides&&(tool==='path'||tool==='move'||drag)){
        const path=tool==='path'&&spec.motion?.mode&&spec.motion.mode!=='static'
        // Use the rendered handles so anchors and in-progress drags are included.
        const handles=path?handleTargets.filter(h=>h.userData.handleTag.startsWith('path:')):[]
        const focus=drag?.tag==='path:draw'?handles.length-1:spec.motion?.mode==='spline'?index:
          Math.max(0,handles.findIndex(h=>h.userData.handleTag===(drag?.tag??hovered)))
        const measures=handles.length?handles.map(h=>h.position):[pos]
        guides={pos,spec,measures,focus,allHeights,offset,points:path?curves.get(id)?.points:null,
          rotation:st?.liveRotation??spec.transform?.rotation??zero}
      }
      data.push({as:id,group:spec.group,pos,active:live,muted:spec.mute,selected:isSelected,
        startSec:((spec.at?.[0] ?? 0)*duration).toFixed(2),
        color:'#'+color.toString(16).padStart(6,'0'),count:spec.array?.count ?? 1})
    }
    for (const key of curves.keys()) if (!names.has(key)) curves.delete(key)
    sweep()
    paintHandles()
    group.updateMatrixWorld(true)
    drawGuides?.(canvas,camera,guides)
    projectLabels(data,camera)
  }

  function projectLabels(data,camera) {
    if (!labelOverlay || !canvas || !camera) return
    const rect = canvas.getBoundingClientRect()
    const view = labelOverlay.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const hud = ['#score','#studioProBar','#creativeInspector','#creativeToolbelt','#creativeShelf','#hud .wsDock']
      .map(sel => canvas.ownerDocument?.querySelector?.(sel))
      .filter(el => el && !el.hidden).map(el => el.getBoundingClientRect())
    const placed = [], shown = new Set()
    // At a shared pivot only the active track needs a label. Moving a
    // sibling away makes its own label available again.
    const pivots=[]
    data.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(b.as===hoveredLayer)-Number(a.as===hoveredLayer))
    for (const item of data) {
      if (drawing || dragState) break
      if(tool==='path'&&item.selected)continue
      if(item.group&&pivots.some(p=>p.group===item.group&&p.pos.distanceToSquared(item.pos)<.0025))continue
      pivots.push(item)
      v.copy(item.pos).project(camera)
      if (Math.abs(v.z) > 1) continue
      // Offset the selected label sideways to keep the vertical arrow reachable.
      const extended = item.selected && ['move','scale','rotate','path'].includes(tool)
      const x = rect.left + (.5 + .5*v.x)*rect.width - (extended ? 71 : 0)
      let y = rect.top + (.5 - .5*v.y)*rect.height - (extended ? 39 : 14)
      for (let pass=0;pass<6;pass++) {
        const hit = placed.find(p => Math.abs(p.x-x)<106 && Math.abs(p.y-y)<24)
        if (!hit) break
        y = hit.y-25
      }
      if (x<rect.left+42 || x>rect.right-42 || y<rect.top+55 || y>rect.bottom-12) continue
      if (hud.some(b => x>=b.left-44 && x<=b.right+44 && y>=b.top-8 && y<=b.bottom+23)) continue
      placed.push({x,y})
      shown.add(item.as)
      let el = labels.get(item.as)
      if (!el) {
        el = document.createElement('button')
        el.type = 'button'
        el.dataset.crPin = item.as
        el.innerHTML = '<i></i><b></b><small></small>'
        el.querySelector('b').textContent = item.as
        labelOverlay.appendChild(el)
        labels.set(item.as,el)
      }
      const badge = item.muted ? 'Muted' : !item.active ? '@ '+item.startSec+'s' : item.count>1 ? '×'+item.count : ''
      const small = el.querySelector('small')
      if (small.textContent !== badge) small.textContent = badge
      if (small.hidden !== !badge) small.hidden = !badge
      if (el.hidden) el.hidden = false
      const className = 'crPinLabel'+(item.selected ? ' selected' : '')+(!item.active ? ' ghost' : '')
      if (el.className !== className) el.className = className
      el.style.left = (x-view.left).toFixed(1)+'px'
      el.style.top = (y-view.top).toFixed(1)+'px'
      el.style.setProperty('--pin-col',item.color)
    }
    for (const [name,el] of labels) if (!shown.has(name)) {
      if (!data.some(item => item.as === name)) {
        el.remove()
        labels.delete(name)
      } else if (!el.hidden) el.hidden = true
    }
  }
  if (labelOverlay) {
    labelOverlay.addEventListener('click', e => {
      const btn = e.target.closest('[data-cr-pin]')
      if (!btn) return
      const as = btn.dataset.crPin
      if (e.altKey) onToggleSolo?.(as)
      else onSelectLayer?.(as)
    })
    labelOverlay.addEventListener('dblclick', e => {
      const btn = e.target.closest('[data-cr-pin]')
      if (!btn) return
      const rawDoc = getDoc?.()?.raw
      const layer = rawDoc?.layers?.find(l => l.as === btn.dataset.crPin)
      if (layer) {
        const dur = getDuration?.() || rawDoc.duration || 4
        onSeek?.((layer.at?.[0] ?? 0) * dur + 0.001)
      }
    })
  }

  function pointerToRay(e) {
    const camera = getStage?.()?.camera
    if (!camera || !canvas) return null
    const rect = canvas.getBoundingClientRect()
    ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    raycaster.setFromCamera(ndc, camera)
    return raycaster.ray
  }

  function snapToDummySocket(vec) {
    if (!showDummy) return null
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


  function pathAction(action,value) {
    const layer = chosen()
    if (!layer) return
    if (dragState) finish(null,true)
    xray = true
    tool = 'path'
    if (action === 'draw') drawing = !drawing
    else if(action==='heights')allHeights=!allHeights
    else if (action === 'plane') plane = value
    else {
      drawing = false
      if (action === 'select') index = Number(value)
      else if(action==='flip'&&layer.motion){
        onMutateLayer?.(layer.as,l=>{
          const axis=l.motion.frontAxis??'+Z'
          l.motion.frontAxis=(axis[0]==='+'?'-':'+')+axis[1]
          l.motion.orientToPath=true
        })
      }
      else if (action !== 'edit' && layer.motion?.mode === 'spline') {
        const draft = structuredClone(layer)
        index = editKnot(draft,index,action,value)
        if (JSON.stringify(draft.motion) !== JSON.stringify(layer.motion))
          onMutateLayer?.(layer.as,l => {l.motion = draft.motion; l.transform = draft.transform})
      }
    }
    setHover(null,null)
    invalidate()
  }
  function handleKey(e) {
    if (!enabled) return false
    const undo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'
    if ((drawing || dragState) && (['Escape','Delete','Backspace'].includes(e.key) || undo)) {
      if (dragState) finish(null,true)
      drawing = false
      setHover(null,null)
    } else if (tool === 'path' && xray && !drawing && !dragState &&
      !e.ctrlKey && !e.metaKey && !e.altKey && chosen()?.motion?.mode === 'spline') {
      if (e.key === 'Delete' || e.key === 'Backspace') pathAction('remove')
      else if (e.key === 'Insert') pathAction('insert')
      else return false
    } else return false
    e.preventDefault()
    invalidate()
    return true
  }
  function badge(text = '') {
    if (dragHudBadge) {
      dragHudBadge.hidden = !text
      dragHudBadge.textContent = text
    }
  }
  function handleCursor(tag) {
    if (tag.startsWith('scale:')) return 'nwse-resize'
    if (tag === 'path:apex') return 'ns-resize'
    const shaft = handleTargets.find(mesh => mesh.userData.handleTag === tag && mesh.userData.span)
    if (!shaft) return tag.startsWith('rot:') ? 'grab' : 'move'
    // Match the projected direction after orbiting, including a rotated X axis.
    const camera = getStage().camera
    const [a,b] = shaft.userData.span.map(p => p.clone().project(camera))
    const angle = Math.atan2(a.y-b.y,(b.x-a.x)*camera.aspect)
    return ['ew-resize','nwse-resize','ns-resize','nesw-resize'][(Math.round(angle*4/Math.PI)+4)%4]
  }
  function setHover(tag,layer) {
    const changed = tag !== hovered || layer !== hoveredLayer
    hovered = tag
    hoveredLayer = layer
    if (canvas?.style) canvas.style.cursor = !enabled || !xray ? '' :
      drawing ? 'crosshair' : dragState ? 'grabbing' : layer ? 'pointer' :
      tag ? handleCursor(tag) : ''
    if (canvas?.dataset) {
      if (tag) canvas.dataset.crHandle = tag
      else delete canvas.dataset.crHandle
    }
    if (!dragState) {
      const label = tag?.startsWith('path:pt:') ? 'Point '+(+tag.slice(8)+1) :
        tag === 'scale:radius' ? 'Radius · '+radiusOf(chosen() ?? {}).toFixed(2)+' m' :
        tag ? tag.replaceAll(':',' · ').toUpperCase() : ''
      badge(drawing && enabled && xray ? 'Draw · '+plane.toUpperCase()+' · Esc to cancel' : label)
    }
    if (changed) {paintHandles();invalidate()}
  }
  // Prefer an actual intersection, then a short pixel tolerance around
  // narrow shafts so the hit area remains useful at every camera distance.
  function hitHandle(e) {
    const hit = raycaster.intersectObjects(handleTargets,false)[0]
    if (hit) return hit.object
    const camera = getStage().camera, rect = canvas.getBoundingClientRect()
    const toPixel = vec => {
      v.copy(vec).project(camera)
      return new T.Vector2((v.x+1)*rect.width/2+rect.left,(1-v.y)*rect.height/2+rect.top)
    }
    const cursor = new T.Vector2(e.clientX,e.clientY)
    let best = e.pointerType === 'touch' ? 23 : 14, near
    const consider=(mesh,distance)=>{
      // Avoid flicker at intersections without stealing a direct hit.
      const score=distance-(hovered===mesh.userData.handleTag?2:0)
      if(score<best){best=score;near=mesh}
    }
    for (const mesh of handleTargets) {
      const span = mesh.userData.span
      if (mesh.userData.range) {
        // The torus can project to an almost straight line. Measure the
        // projected rim, never the filled ellipse or the back of the scene.
        const rim=new T.Vector3(),a=new T.Vector2(),b=new T.Vector2()
        for(let i=0;i<=48;i++){
          const angle=i*Math.PI/24
          rim.set(Math.cos(angle),Math.sin(angle),0).applyMatrix4(mesh.matrixWorld).project(camera)
          b.set((rim.x+1)*rect.width/2+rect.left,(1-rim.y)*rect.height/2+rect.top)
          if(i&&rim.z<1){
            const dx=b.x-a.x,dy=b.y-a.y
            const u=clamp(((cursor.x-a.x)*dx+(cursor.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
            consider(mesh,Math.hypot(cursor.x-a.x-u*dx,cursor.y-a.y-u*dy))
          }
          a.copy(b)
        }
        continue
      }
      if (!span) {
        const dist=cursor.distanceTo(toPixel(mesh.position))
        consider(mesh,dist-(mesh.userData.handleTag==='angle:arc'?5:0))
        continue
      }
      const a = toPixel(span[0]), d = toPixel(span[1]).sub(a)
      const u = clamp(cursor.clone().sub(a).dot(d)/(d.lengthSq() || 1),0,1)
      const dist = cursor.distanceTo(a.addScaledVector(d,u))
      consider(mesh,dist)
    }
    return near
  }
  function capture(e) {
    e.stopImmediatePropagation()
    e.preventDefault()
    canvas.setPointerCapture?.(e.pointerId)
    blockClick = true
  }
  function axisFor(tag) {
    return /^(move|knot):[xyz]$/.test(tag) ? axes['xyz'.indexOf(tag.at(-1))][2] : null
  }
  function dragSurface(ray,at,tag,camera) {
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
  function onPointerDown(e) {
    if (dragState) {e.stopImmediatePropagation();return}
    if (!enabled || !xray || e.button !== 0 || raw()?.level !== 'composition') return
    blockClick = false
    pendingClick = null
    const ray = pointerToRay(e)
    if (!ray) return
    const spec = chosen(), camera = getStage().camera
    const mesh = drawing || e.altKey ? null : hitHandle(e)
    const tag = drawing ? 'path:draw' : mesh?.userData.handleTag
    if (spec && !tag && e.shiftKey && pathLine && spec.motion?.points?.length < MAX_PATH_POINTS) {
      raycaster.params.Line.threshold = scaleAt(camera,pathLine.position,canvas.getBoundingClientRect().height)*.10
      const hit = raycaster.intersectObject(pathLine,false)[0]
      if (hit) {
        capture(e)
        index = Math.floor(hit.index/SPLINE_STEPS)
        pathAction('insert',hit.point.sub(pathLine.position).toArray())
        onPathChange?.()
        return
      }
    }
    if (!spec || !tag) {
      const pins = raycaster.intersectObjects(pickTargets,false)
      if (pins.length) {
        pendingClick = {id:e.pointerId,x:e.clientX,y:e.clientY,names:[...new Set(pins.map(h => h.object.userData.layerAs))]}
        capture(e)
      }
      return
    }
    capture(e)
    const pin = pickTargets.find(p => p.userData.layerAs === spec.as)
    const origin = pin?.position.clone() ?? point(spec.transform?.position ?? zero)
    const base = editableMotion(spec)
    const anchored = (lastInstance?.getLayerStates?.() ?? []).find(st => st.as === spec.as)?.anchorOffset
    const offset = point(base.detachAt ? zero : anchored ?? zero)
    const pivot = drawing ? point(base.from).add(offset) :
      tag.startsWith('knot:') ? point(base.points[index]).add(offset) :
      tag.startsWith('path:') ? mesh.position.clone() : origin
    const surface = dragSurface(ray,pivot,tag,camera)
    const start = surface && ray.intersectPlane(surface,new T.Vector3())
    if (!start) {
      const message = 'Orbit the view to expose this axis or plane'
      if (notify) notify(message)
      else badge(message)
      return
    }
    if (tag.startsWith('path:pt:')) index = +tag.split(':')[2]
    const controls = getStage().controls
    dragState = {id:e.pointerId,layerAs:spec.as,tag,origin,offset,start,surface,
      x:e.clientX,y:e.clientY,delta:new T.Vector3(),before:structuredClone(raw()),
      initial:structuredClone(spec),base,controls,wasEnabled:controls?.enabled,
      samples:[start.clone().sub(offset).toArray()],
      scale:scaleAt(camera,pivot,canvas.getBoundingClientRect().height)}
    if (controls) controls.enabled = false
    onDragging?.(true)
    setHover(tag,null)
    paintHandles()
    invalidate()
  }

  function positions(p) {return p.map(n => n.toFixed(2)).join(', ')+' m'}
  function moveDraft(d,e,hit) {
    const {tag,initial,origin,base,offset} = d
    const layer = structuredClone(initial)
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
      const socket = !axis && tag !== 'move:xz' && snapToDummySocket(next)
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
        const from=d.start.clone().sub(origin),to=hit.clone().sub(origin)
        const rawAngle=Math.atan2(normal.dot(from.clone().cross(to)),from.dot(to))*180/Math.PI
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
      if (layer.array?.count > 1) layer.array.radius = radius
      else if (p && ('maxRadius' in p || 'radius' in p)) p['radius' in p ? 'radius' : 'maxRadius'] = radius
      else layer.transform = {...layer.transform,scale:+(radius/.65).toFixed(3)}
      text = 'Radius · '+radius.toFixed(2)+' m'
    } else if (tag === 'angle:arc') {
      const a = Math.abs(Math.atan2(hit.x-origin.x,hit.z-origin.z))*360/Math.PI
      layer.array ??= {pattern:'fan',radius:1.5}
      if (!(layer.array.count > 1)) layer.array.count = 3
      if (!layer.array.pattern || layer.array.pattern === 'single') layer.array.pattern = 'fan'
      layer.array.arcDeg = clamp(snapVal(a,snap ? 15 : 1),1,360)
      text = 'Spread · '+layer.array.arcDeg+'°'
    } else if (tag === 'path:draw') {
      const next = hit.sub(offset).toArray().map(n => snapVal(n,step))
      const samples = d.samples
      if (samples.length === 1 && snap) samples[0] = samples[0].map(n => snapVal(n,step))
      if (point(next).distanceTo(point(samples.at(-1))) < d.scale*.035) return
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
      const world = moved(point(pos).add(offset).toArray())
      const next = point(world).sub(offset).toArray()
      if (spline) editKnot(layer,index,'move',next)
      else {
        layer.motion = {...base,[key]:next}
        if (key === 'from') layer.transform = {...layer.transform,position:next.slice()}
      }
      text = (spline ? 'Point '+(index+1) : key.toUpperCase())+' · '+positions(world)
    }
    badge(text)
    d.preview = layer
    onMutateLayer?.(d.layerAs,l => Object.assign(l,layer),{preview:true})
    invalidate()
  }

  function onPointerMove(e) {
    if (!enabled || !xray || raw()?.level !== 'composition') return
    if (pendingClick && e.pointerId === pendingClick.id) {
      if (Math.hypot(e.clientX-pendingClick.x,e.clientY-pendingClick.y)>4) pendingClick = null
      return
    }
    const ray = pointerToRay(e)
    if (!ray) return
    const d = dragState
    if (!d) {
      if (e.buttons || drawing) return
      const tag = hitHandle(e)?.userData.handleTag
      const pin = !tag && raycaster.intersectObjects(pickTargets,false)[0]
      const as = pin?.object?.userData.layerAs ?? null
      if ((tag ?? null) !== hovered || as !== hoveredLayer) setHover(tag ?? null,as)
      return
    }
    if (e.pointerId !== d.id) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (!d.preview && Math.hypot(e.clientX-d.x,e.clientY-d.y)<3) return
    const hit = ray.intersectPlane(d.surface,new T.Vector3())
    if (hit && hit.distanceTo(d.start)<1000) moveDraft(d,e,hit)
  }

  function finish(e,cancel = false) {
    if (pendingClick && (!e || pendingClick.id === e.pointerId)) {
      const {names,x,y} = pendingClick
      pendingClick = null
      if (!cancel && e && Math.hypot(e.clientX-x,e.clientY-y)<=4) {
        const key = names.join('|')
        overlapCycle = key === lastClickKey ? (overlapCycle+1)%names.length : 0
        lastClickKey = key
        const name = names[overlapCycle]
        if (e.altKey) onToggleSolo?.(name)
        else onSelectLayer?.(name)
      }
    }
    const d = dragState
    if (!d || e && d.id !== e.pointerId) return
    e?.stopImmediatePropagation()
    dragState = null
    if (canvas?.hasPointerCapture?.(d.id)) canvas.releasePointerCapture(d.id)
    if (d.controls) d.controls.enabled = d.wasEnabled
    if (d.tag === 'path:draw' && (d.preview || cancel)) {
      drawing = false
      index = 0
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
      if (tool === 'path') onPathChange?.()
    }
  }

  const handlers = {
    pointerdown:onPointerDown,
    pointermove:onPointerMove,
    pointerup:e => finish(e),
    pointercancel:e => finish(e,true),
    lostpointercapture:e => finish(e,true),
    pointerleave:() => {if (!dragState) setHover(null,null)},
    click:e => {if (blockClick) {e.stopImmediatePropagation();blockClick = false}}
  }
  for (const [type,fn] of Object.entries(handlers)) canvas?.addEventListener(type,fn,true)

  function resetGesture() {
    finish(null,true)
    drawing = false
    blockClick = false
    setHover(null,null)
  }
  return {
    group,
    get enabled() { return enabled },
    get xray() { return xray },
    get tool() { return tool },
    get gridSnap() { return gridSnap },
    get showDummy() { return showDummy },
    get pathState() {return pathState()},
    get dragging() {return !!dragState},
    pathAction,handleKey,
    setEnabled(val) {
      enabled = Boolean(val)
      if (!enabled) resetGesture()
      group.visible = enabled && xray
      if (labelOverlay) labelOverlay.hidden = !(enabled && xray)
      invalidate()
    },
    setXray(val) {
      xray = Boolean(val)
      if (!xray) resetGesture()
      group.visible = enabled && xray
      if (labelOverlay) labelOverlay.hidden = !(enabled && xray)
      invalidate()
    },
    setTool(nextTool) {
      if (!['select','move','rotate','scale','path'].includes(nextTool)) return
      resetGesture()
      tool = nextTool
      if (tool !== 'select') xray = true
      invalidate()
    },
    setGridSnap(val) { gridSnap = Boolean(val) },
    setShowDummy(val) {
      showDummy = Boolean(val)
      dummyGroup.visible = showDummy
      invalidate()
    },
    setHoveredLayer(as) {
      if (hoveredLayer !== as) {hoveredLayer = as; invalidate()}
    },
    update:syncScene,
    dispose() {
      resetGesture()
      for (const [type,fn] of Object.entries(handlers)) canvas?.removeEventListener(type,fn,true)
      labelOverlay?.remove()
      dragHudBadge?.remove()
      disposeTree(group)
      group.removeFromParent()
      pool.clear()
      labels.clear()
      curves.clear()
    }
  }
}
