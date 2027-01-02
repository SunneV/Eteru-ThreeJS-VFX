// Shared, time-independent spline geometry and editing operations.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export function catmullRom3(pts, u) {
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

export const defaultSpline = p => [p, [p[0]+1.4,p[1]+1.2,p[2]+2.5], [p[0],p[1],p[2]+5]]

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

export function editKnot(layer, index, action, value?) {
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

// Keep the maximum deviation of each unchanged segment. A split only
// invalidates its own interval, even for long, densely sampled gestures.
function deviation(samples, first, last, threshold) {
  const a = samples[first], b = samples[last]
  const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2]
  const length2 = dx*dx + dy*dy + dz*dz
  let best = threshold, split = -1
  for (let i = first + 1; i < last; i++) {
    const p = samples[i], x = p[0]-a[0], y = p[1]-a[1], z = p[2]-a[2]
    const t = length2 ? clamp((x*dx + y*dy + z*dz)/length2, 0, 1) : 0
    const d2 = (x - t*dx)**2 + (y - t*dy)**2 + (z - t*dz)**2
    if (d2 > best) { best = d2; split = i }
  }
  return {first, last, best, split}
}

export function simplifyStroke(samples, tolerance = .025) {
  if (samples.length < 3) return samples.map(roundPoint)
  const threshold = tolerance * tolerance
  const keep = [0, samples.length - 1]
  const segments = [deviation(samples, keep[0], keep[1], threshold)]
  while (keep.length < MAX_PATH_POINTS) {
    // When several distances tie, the earliest original sample wins.
    let slot = 0
    for (let j = 1; j < segments.length; j++) {
      const current = segments[slot], next = segments[j]
      if (next.best > current.best || (next.best === current.best && next.split < current.split)) slot = j
    }
    const {first, last, split} = segments[slot]
    if (split < 0) break
    keep.push(split)
    if (keep.length === MAX_PATH_POINTS) break
    segments[slot] = deviation(samples, first, split, threshold)
    segments.push(deviation(samples, split, last, threshold))
  }
  return keep.sort((a,b) => a-b).map(i => roundPoint(samples[i]))
}
