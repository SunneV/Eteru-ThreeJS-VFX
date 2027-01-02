import {colors} from './gizmoColors.js'
import * as T from 'three'

export const DUMMY_SOCKETS = [
  {id: 'caster.ground', pos: [0, 0.02, -2.0]},
  {id: 'caster.chest', pos: [0, 1.32, -2.0]},
  {id: 'caster.hand_r', pos: [0.36, 1.12, -1.78]},
  {id: 'caster.hand_l', pos: [-0.36, 1.12, -1.78]},
  {id: 'caster.staff_orb', pos: [0.46, 1.56, -1.52]},
  {id: 'target.ground', pos: [0, 0.02, 2.2]},
  {id: 'target.impact', pos: [0, 1.25, 2.2]},
  {id: 'target.head', pos: [0, 1.68, 2.2]}
]

export function makeRingPoints(radius, segments = 48, axis = 'y', arcRad = Math.PI * 2, startRad = 0) {
  const pts = []
  for (let i = 0; i <= segments; i++) {
    const a = startRad + (i / segments) * arcRad
    const c = Math.cos(a) * radius, s = Math.sin(a) * radius
    if (axis === 'x') pts.push([0, c, s])
    else if (axis === 'z') pts.push([c, s, 0])
    else pts.push([c, 0, s])
  }
  return pts
}

function lines(points) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  return geo
}

function buildMannequinFigure(zPos, colorHex, facingZ = 1) {
  const g = new T.Group()
  g.position.set(0, 0, zPos)
  const mat = new T.LineBasicMaterial({color: colorHex, transparent: true, opacity: 0.55, depthTest: false})
  // Head
  const head = new T.LineLoop(lines(makeRingPoints(0.14, 20, 'z')), mat)
  head.position.set(0, 1.62, 0)
  const headSide = new T.LineLoop(lines(makeRingPoints(0.14, 20, 'x')), mat)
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
    const geo = lines([a,b])
    g.add(new T.Line(geo, mat))
  }
  const baseRing = new T.LineLoop(lines(makeRingPoints(0.45, 32, 'y')), mat)
  baseRing.position.y = 0.015
  g.add(head, headSide, baseRing)
  return g
}

export function buildStaticHelpers(gridGroup,dummyGroup) {
  const grid = new T.GridHelper(16, 32, colors.cyan, colors.grid)
  grid.position.y = 0.006
  for (const m of [].concat(grid.material)) {
    m.transparent = true
    m.opacity = 0.28
    m.depthWrite = false
  }
  gridGroup.add(grid)
  for (const [rad, col] of [[1.5, colors.green], [3.0, colors.cyan], [5.0, colors.amber]]) {
    const geo = lines(makeRingPoints(rad, 64, 'y'))
    const mat = new T.LineBasicMaterial({color: col, transparent: true, opacity: 0.36, depthWrite: false})
    const loop = new T.LineLoop(geo, mat)
    loop.position.y = 0.01
    gridGroup.add(loop)
  }

  dummyGroup.add(buildMannequinFigure(-2.0, colors.cyan, 1))
  dummyGroup.add(buildMannequinFigure(2.2, colors.rose, -1))
  const sockGeo = new T.OctahedronGeometry(0.055, 0)
  for (const s of DUMMY_SOCKETS) {
    const sm = new T.Mesh(
      sockGeo,
      new T.MeshBasicMaterial({color: s.id.startsWith('caster') ? colors.cyan : colors.amber, wireframe: true, depthTest: false})
    )
    sm.position.set(s.pos[0], s.pos[1], s.pos[2])
    dummyGroup.add(sm)
  }
}

// Clones and handles can supply fresh arrays or mutate coordinates in place.
// Compare the values as uploaded, then invalidate bounds only for a changed line.
export function updateWire(line,points) {
  let attr = line.geometry.attributes.position
  if (attr && attr.count !== points.length) {
    line.geometry.dispose()
    line.geometry = new T.BufferGeometry()
    attr = null
  }
  let changed = !attr
  if (!attr) {
    attr = new T.BufferAttribute(new Float32Array(points.length*3),3)
    line.geometry.setAttribute('position',attr)
  }
  const values = attr.array
  for (let i=0;i<points.length;i++) {
    const p = points[i], j = i*3
    const x = Math.fround(p.x ?? p[0]), y = Math.fround(p.y ?? p[1]), z = Math.fround((p.z ?? p[2]) || 0)
    if (Object.is(values[j],x) && Object.is(values[j+1],y) && Object.is(values[j+2],z)) continue
    attr.setXYZ(i,x,y,z)
    changed = true
  }
  if (changed) {
    attr.needsUpdate = true
    line.geometry.computeBoundingSphere()
  }
}
