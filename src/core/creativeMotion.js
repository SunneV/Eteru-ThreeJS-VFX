// Pure deterministic spatial array/cloner, motion path solver, and parameter envelopes
// for Creative VFX layers. Every evaluation is a pure function f(u, index, seed) with
// zero frame-to-frame state accumulation (checkSeekDeterminism invariant).
import {lcg} from './rng.js'
import {pathRotation,tangentAt} from './pathFrame.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const DEG2RAD = Math.PI / 180

export const ARRAY_PATTERNS = ['single', 'fan', 'ring', 'line', 'helix', 'scatter']
export const MOTION_MODES = ['static', 'linear', 'arc', 'spline', 'orbit']
export const ENVELOPE_PRESETS = ['constant', 'burst', 'charge', 'overshoot', 'pulse', 'custom']
export const EDGE_STYLES = ['smooth','linear','scale','pop','spiral','rise']
export const EASE_NAMES = ['linear', 'smooth', 'cubicIn', 'cubicOut', 'cubicInOut', 'expoOut', 'sineInOut', 'overshoot']

export function evalEase(name = 'smooth', u = 0) {
  const x = clamp(u, 0, 1)
  if (name === 'linear') return x
  if (name === 'cubicIn') return x * x * x
  if (name === 'cubicOut') return 1 - Math.pow(1 - x, 3)
  if (name === 'cubicInOut') return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
  if (name === 'expoOut') return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)
  if (name === 'sineInOut') return -(Math.cos(Math.PI * x) - 1) / 2
  if (name === 'overshoot') {
    const c1 = 1.70158, c3 = c1 + 1
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
  }
  return x * x * (3 - 2 * x)
}

function evalCurveKeys(keys, u, fallback = 1) {
  if (!Array.isArray(keys) || !keys.length) return fallback
  const x = clamp(u, 0, 1)
  if (x <= keys[0][0]) return keys[0][1]
  const last = keys[keys.length - 1]
  if (x >= last[0]) return last[1]
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1]
    if (x >= a[0] && x <= b[0]) {
      const span = Math.max(1e-6, b[0] - a[0])
      const t = (x - a[0]) / span
      const s = t * t * (3 - 2 * t)
      return a[1] + (b[1] - a[1]) * s
    }
  }
  return last[1]
}

export function evalPresetCurve(preset = 'constant', u = 0, customKeys = null) {
  const x = clamp(u, 0, 1)
  if (preset === 'custom' && Array.isArray(customKeys) && customKeys.length) {
    return Math.max(0, evalCurveKeys(customKeys, x, 1))
  }
  if (preset === 'burst') {
    const rise = clamp(x / 0.12, 0, 1)
    const fall = 1 - clamp((x - 0.12) / 0.88, 0, 1)
    return rise * (0.2 + 0.95 * fall * fall)
  }
  if (preset === 'charge') {
    return 0.12 + 0.98 * Math.pow(x, 1.85)
  }
  if (preset === 'overshoot') {
    if (x < 0.18) {
      const t = x / 0.18
      return 1.18 * (1 - Math.pow(1 - t, 3))
    }
    if (x < 0.36) {
      const t = (x - 0.18) / 0.18
      return 1.18 - 0.18 * (t * t * (3 - 2 * t))
    }
    return 1.0
  }
  if (preset === 'pulse') {
    return 0.78 + 0.26 * Math.sin(x * Math.PI * 4)
  }
  return 1.0
}

export function evalEnvelope(envelope, u = 0, windowPhase = u) {
  const x = clamp(u, 0, 1)
  if (!envelope) return {alpha: 1, scale: 1, intensity: 1, decayShift: 0, turn:0, lift:0}
  const fadeIn = clamp(Number(envelope.fadeIn ?? 0) || 0, 0, 0.95)
  const fadeOut = clamp(Number(envelope.fadeOut ?? 0) || 0, 0, 0.95)
  let alpha=1,turn=0,lift=0
  let scale = evalPresetCurve(envelope.scalePreset || 'constant', x, envelope.scaleKeys)
  function edge(style,t,sign){
    const weight=evalEase(style==='linear'?'linear':'smooth',t)
    alpha*=weight
    if(style==='pop')scale*=evalEase('overshoot',t)
    if(style==='scale'||style==='spiral')scale*=weight
    if(style==='spiral')turn+=sign*(weight-1)*Math.PI*1.5
    if(style==='rise')lift+=sign*(weight-1)*1.5
  }
  // Edges belong to the clip, regardless of the internal loop or speed.
  if(fadeIn>0&&windowPhase<fadeIn)edge(envelope.inStyle,windowPhase/fadeIn,1)
  if(fadeOut>0&&windowPhase>1-fadeOut)edge(envelope.outStyle,(1-windowPhase)/fadeOut,-1)
  const intensity = evalPresetCurve(envelope.intensityPreset || 'constant', x, envelope.intensityKeys)
  const decayShift = clamp(Number(envelope.decayShift ?? 0) || 0, -1, 1)
  return {
    alpha: clamp(alpha, 0, 1),turn,lift,
    scale: clamp(scale, 0.01, 6),
    intensity: clamp(intensity, 0, 4),
    decayShift
  }
}

// Deterministic Spatial Cloner / Array Multiplier (1..24 instances).
export function resolveArrayInstances(arraySpec, seed = 1) {
  const count = clamp(Math.round(Number(arraySpec?.count ?? 1) || 1), 1, 24)
  const pattern = ARRAY_PATTERNS.includes(arraySpec?.pattern) ? arraySpec.pattern : 'single'
  if (count === 1 && pattern === 'single') {
    return [{
      index: 0,
      offset: [0, 0, 0],
      rotationOffset: [0, 0, 0],
      scaleMul: 1,
      intensityMul: 1,
      delayNorm: 0
    }]
  }
  const radius = clamp(Number(arraySpec?.radius ?? 1.8) ?? 1.8, 0, 24)
  const arcDeg = clamp(Number(arraySpec?.arcDeg ?? (pattern === 'ring' ? 360 : 90)) || 0, 0, 360)
  const step = clamp(Number(arraySpec?.step ?? 1.1) ?? 1.1, 0, 20)
  const yawDeg = Number(arraySpec?.yawDeg ?? 0) || 0
  const tiltDeg = clamp(Number(arraySpec?.tiltDeg ?? 0) || 0, -90, 90)
  const heightStep = clamp(Number(arraySpec?.heightStep ?? 0.35) || 0, -6, 6)
  const stagger = clamp(Number(arraySpec?.stagger ?? 0) || 0, 0, 0.85)
  const scaleStep = clamp(Number(arraySpec?.scaleStep ?? 0) || 0, -0.85, 1.5)
  const intensityStep = clamp(Number(arraySpec?.intensityStep ?? 0) || 0, -0.85, 1.5)
  const rng = lcg(((seed >>> 0) + 977) >>> 0)

  const out = []
  const yawBase = yawDeg * DEG2RAD
  const tiltRad = tiltDeg * DEG2RAD

  for (let i = 0; i < count; i++) {
    const frac = count > 1 ? i / (count - 1) : 0
    const ringFrac = arcDeg >= 359.5 ? i / count : frac
    let ox = 0, oy = 0, oz = 0
    let rx = 0, ry = 0, rz = 0

    if (pattern === 'fan') {
      const a = ((frac - 0.5) * arcDeg) * DEG2RAD + yawBase
      ox = Math.sin(a) * radius
      oz = Math.cos(a) * radius - (radius > 0 ? radius : 0)
      ry = a
      rz = (frac - 0.5) * tiltRad
    } else if (pattern === 'ring') {
      const startA = arcDeg >= 359.5 ? 0 : -0.5 * arcDeg * DEG2RAD
      const a = startA + ringFrac * arcDeg * DEG2RAD + yawBase
      ox = Math.sin(a) * radius
      oz = Math.cos(a) * radius
      ry = a
      rx = tiltRad
    } else if (pattern === 'line') {
      const dist = i * step
      ox = Math.sin(yawBase) * dist
      oz = Math.cos(yawBase) * dist
      oy = i * (Number(arraySpec?.elevationStep ?? 0) || 0)
      ry = yawBase
      rx = tiltRad
    } else if (pattern === 'helix') {
      const turns = clamp(Number(arraySpec?.turns ?? 1.5) || 1.5, 0.25, 8)
      const a = frac * turns * Math.PI * 2 + yawBase
      ox = Math.sin(a) * radius
      oz = Math.cos(a) * radius
      oy = i * heightStep
      ry = a
      rx = tiltRad
    } else if (pattern === 'scatter') {
      const a = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * Math.max(0.25, radius)
      ox = Math.cos(a) * r
      oz = Math.sin(a) * r
      oy = (rng() - 0.5) * Math.abs(heightStep)
      ry = (rng() - 0.5) * arcDeg * DEG2RAD
    }

    const scaleMul = clamp(1 + scaleStep * frac, 0.12, 4)
    const intensityMul = clamp(1 + intensityStep * frac, 0.1, 3)
    const delayNorm = clamp(i * stagger, 0, 0.92)
    out.push({
      index: i,
      offset: [ox, oy, oz],
      rotationOffset: [rx, ry, rz],
      scaleMul,
      intensityMul,
      delayNorm
    })
  }
  return out
}

function catmullRom3(pts, u) {
  const n = pts.length
  if (!n) return [0, 0, 0]
  if (n === 1) return pts[0].slice()
  const f = clamp(u, 0, 1) * (n - 1)
  const i = Math.min(n - 2, Math.floor(f))
  const t = f - i, t2 = t * t, t3 = t2 * t
  const p0 = pts[Math.max(0, i - 1)]
  const p1 = pts[i]
  const p2 = pts[Math.min(n - 1, i + 1)]
  const p3 = pts[Math.min(n - 1, i + 2)]
  const out = [0, 0, 0]
  for (let k = 0; k < 3; k++) {
    out[k] = 0.5 * (
      2 * p1[k] +
      (-p0[k] + p2[k]) * t +
      (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
      (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3
    )
  }
  return out
}

const defaultSpline = p => [p, [p[0]+1.4,p[1]+1.2,p[2]+2.5], [p[0],p[1],p[2]+5]]

export function rawMotionPoint(motion, basePos, s) {
  const mode = MOTION_MODES.includes(motion?.mode) ? motion.mode : 'static'
  const start = Array.isArray(motion?.from) && motion.from.length === 3 ? motion.from : basePos
  if (mode === 'static') return start.slice()

  if (mode === 'linear') {
    const end = Array.isArray(motion?.to) && motion.to.length === 3
      ? motion.to
      : [start[0], start[1], start[2] + 4]
    return [
      start[0] + (end[0] - start[0]) * s,
      start[1] + (end[1] - start[1]) * s,
      start[2] + (end[2] - start[2]) * s
    ]
  }

  if (mode === 'arc') {
    const end = Array.isArray(motion?.to) && motion.to.length === 3
      ? motion.to
      : [start[0], start[1], start[2] + 5]
    const dx = end[0] - start[0], dz = end[2] - start[2]
    const len = Math.hypot(dx, dz) || 1
    const perpX = -dz / len, perpZ = dx / len
    const parabola = 4 * s * (1 - s)
    const arcH = Number(motion?.arcHeight ?? 1.8) || 0
    const swerve = Number(motion?.swerve ?? 0) || 0
    return [
      start[0] + dx * s + perpX * swerve * parabola,
      start[1] + (end[1] - start[1]) * s + arcH * parabola,
      start[2] + dz * s + perpZ * swerve * parabola
    ]
  }

  if (mode === 'spline') {
    const rawPts = Array.isArray(motion?.points) && motion.points.length >= 2
      ? motion.points
      : defaultSpline(start)
    return catmullRom3(rawPts, s)
  }

  if (mode === 'orbit') {
    const center = Array.isArray(motion?.to) && motion.to.length === 3 ? motion.to : start
    const r0 = Math.max(0, Number(motion?.radiusStart ?? 2.0) ?? 2.0)
    const r1 = Math.max(0, Number(motion?.radiusEnd ?? r0) ?? r0)
    const turns = Number(motion?.turns ?? 1.5) || 1.5
    const phase0 = (Number(motion?.phaseDeg ?? 0) || 0) * DEG2RAD
    const climb = Number(motion?.arcHeight ?? 0) || 0
    const r = r0 + (r1 - r0) * s
    const a = phase0 + s * turns * Math.PI * 2
    return [
      center[0] + Math.cos(a) * r,
      center[1] + climb * s,
      center[2] + Math.sin(a) * r
    ]
  }

  return start.slice()
}

export function evalMotionAt(motion, basePos = [0, 0, 0], baseRot = [0, 0, 0], u = 0) {
  const mode = MOTION_MODES.includes(motion?.mode) ? motion.mode : 'static'
  const x = clamp(u, 0, 1)
  const detachAt = motion?.detachAt != null ? clamp(Number(motion.detachAt) || 0, 0, 0.98) : 0
  const detached = x >= detachAt
  const moveU = detachAt > 0 ? clamp((x - detachAt) / Math.max(1e-5, 1 - detachAt), 0, 1) : x
  const s = evalEase(motion?.ease || 'smooth', moveU)

  const pos = rawMotionPoint(motion, basePos, s)
  const roll=(baseRot[2]||0)+x*(Number(motion?.spinDeg)||0)*DEG2RAD
  let rotation=[baseRot[0]||0,baseRot[1]||0,roll]
  let tangent=[0,0,1]
  if(mode!=='static'){
    const point=t=>rawMotionPoint(motion,basePos,t)
    const direction=tangentAt(point,s)
    tangent=direction.toArray()
    if(followsPath(motion))rotation=pathRotation(motion,point,s,direction,roll)
  }
  return {position:pos,tangent,rotation,detached,pathPhase:clamp(s,0,1)}
}

export function followsPath(motion){
  return motion?.orientToPath??(motion?.mode==='spline')
}

export function bendsAlongPath(layer){
  const m=layer.motion
  if(m?.mode!=='spline'||!m.points?.length||!followsPath(m))return false
  const render=layer.effect?.render
  const long=render?.params?.length>=1.5||/beam|stream|bolt|thread|tail|lance|ribbon|trail|serpent|tentacle|whip|ray/i.test(
    [render?.kind,layer.part?.key,layer.as].join(' '))
  return m.bend??long
}

// Samples both the smooth spatial curve and Onion-Skinning timing ticks (e.g. every 10% of life)
// so 3D Debug Mode visually reveals acceleration/deceleration spacing along the trajectory.
export function sampleMotionCurve(motion, basePos = [0, 0, 0], baseRot = [0, 0, 0], steps = 32, tickCount = 10) {
  const mode = MOTION_MODES.includes(motion?.mode) ? motion.mode : 'static'
  if (mode === 'static') return {points: [rawMotionPoint(motion,basePos,0)], ticks: []}
  const points = []
  for (let i = 0; i <= steps; i++) {
    points.push(evalMotionAt(motion, basePos, baseRot, i / steps).position)
  }
  const ticks = []
  for (let i = 0; i <= tickCount; i++) {
    const u = i / tickCount
    const sample = evalMotionAt(motion, basePos, baseRot, u)
    ticks.push({u, position: sample.position, tangent: sample.tangent})
  }
  return {points, ticks}
}

// The document stores control points in metres. Drawing, dragging and the
// number fields all update the same endpoints used by the runtime.
export const MAX_PATH_POINTS = 16
const roundPoint = p => p.map(n => +n.toFixed(4))
export function editableMotion(layer) {
  const m = layer.motion ?? {}
  const start = m.from ?? layer.transform?.position ?? [0, 0, 0]
  const mode = !m.mode || m.mode === 'static' ? 'arc' : m.mode
  const to = m.to ?? (!m.mode || m.mode === 'static' ? [start[0]+2.5,start[1]+.5,start[2]-1.25] :
    mode === 'orbit' ? start : [start[0], start[1], start[2] + (mode === 'linear' ? 4 : 5)])
  if (mode === 'spline') {
    const points = m.points?.length >= 2 ? m.points : defaultSpline(start)
    return {...m, mode, points, from: points[0], to: points.at(-1)}
  }
  return {...m, mode, from: start, to}
}

export function assignSpline(layer, points) {
  if (points.length < 2 || points.length > MAX_PATH_POINTS) return
  const knots = points.map(p => p.slice())
  const orientToPath=layer.motion?.mode==='spline'?layer.motion.orientToPath??true:true
  layer.motion = {...layer.motion, mode: 'spline', orientToPath,
    points: knots, from: knots[0].slice(), to: knots.at(-1).slice()}
  layer.transform = {...layer.transform, position: knots[0].slice()}
}

// Translate the whole trajectory. A layer with explicit motion.from or
// spline knots otherwise ignores changes to transform.position at playback.
export function translateTrajectory(layer, original, delta) {
  const shifted = p => p.map((n, i) => delta[i] ? +(n + delta[i]).toFixed(9) : n)
  layer.transform = {...original.transform, position: shifted(original.transform?.position ?? [0,0,0])}
  if (!original.motion) return
  const m = layer.motion = {...original.motion}
  if (m.from) m.from = shifted(m.from)
  if (m.to) m.to = shifted(m.to)
  if (m.points) m.points = m.points.map(shifted)
}

export function editKnot(layer, index, action, value) {
  const m = editableMotion(layer)
  if (m.mode !== 'spline') return index
  const points = m.points.slice()
  const i = clamp(index, 0, points.length - 1)
  let next = i
  if(action==='reverse'){
    points.reverse()
    next=points.length-1-i
  }else if (action === 'remove' && points.length > 2) {
    points.splice(i, 1)
    next = Math.min(i, points.length - 1)
  } else if (action === 'insert' && points.length < MAX_PATH_POINTS) {
    next = i + 1
    const p = points[next] ? catmullRom3(points, (i + .5)/(points.length - 1))
      : points[i].map((n, k) => n + (n - points[i-1][k]) * .5)
    points.splice(next, 0, value ?? p)
  } else if (action === 'coord' && [0,1,2].includes(value[0]) && Number.isFinite(value[1])) {
    points[i] = points[i].slice()
    points[i][value[0]] = value[1]
  } else if (action === 'move') points[i] = roundPoint(value)
  else return i
  assignSpline(layer, points)
  return next
}

// Split the straight segment with the largest deviation from the gesture.
// This retains corners, loops and both endpoints under the schema's knot cap.
export function simplifyStroke(samples, tolerance = .025) {
  if (samples.length < 3) return samples.map(roundPoint)
  const keep = [0, samples.length - 1]
  while (keep.length < MAX_PATH_POINTS) {
    let best = tolerance * tolerance, split = -1, slot
    for (let j = 1; j < keep.length; j++) {
      const first = keep[j - 1], last = keep[j], a = samples[first], b = samples[last]
      const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2]
      const length2 = dx*dx + dy*dy + dz*dz
      for (let i = first + 1; i < last; i++) {
        const p = samples[i], x = p[0]-a[0], y = p[1]-a[1], z = p[2]-a[2]
        const t = length2 ? clamp((x*dx + y*dy + z*dz)/length2, 0, 1) : 0
        const d2 = (x - t*dx)**2 + (y - t*dy)**2 + (z - t*dz)**2
        if (d2 > best) { best = d2; split = i; slot = j }
      }
    }
    if (split < 0) break
    keep.splice(slot, 0, split)
  }
  return keep.map(i => roundPoint(samples[i]))
}

// Geometry is sampled by spatial segment, independently of easing. Sampling
// only at fixed times can skip entire bends after an exponential release.
export const SPLINE_STEPS = 16
export function traceMotion(motion, basePos) {
  const spline = motion.mode === 'spline'
  const steps = spline ? Math.max(1, (motion.points?.length ?? 3) - 1) * SPLINE_STEPS :
    motion.mode === 'orbit' ? Math.ceil(Math.max(1, Math.abs(motion.turns || 1.5)) * 64) : 48
  const points = Array.from({length: steps+1}, (_, i) => rawMotionPoint(motion, basePos, i/steps))
  if (!spline && motion.ease === 'overshoot') {
    const peak = evalEase('overshoot', 1 - 2*1.70158/(3*2.70158))
    for (let i=1;i<=12;i++) points.push(rawMotionPoint(motion, basePos, 1 + (peak-1)*i/12))
  }
  return points
}
