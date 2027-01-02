import {BLOCK_BY_ID, BLOCK_CATALOG} from '../blocks/catalog.js'
import {inferColorRole} from '../core/creativeColor.js'
import {slug} from '../core/slug.js'
import {breakdownOf} from './breakdown.js'
import {sanitizeBlockParamsForCreative} from './breakdownParameters.js'

export {sanitizeBlockParamsForCreative}
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export const CREATIVE_BLOCK_GROUPS = [
  {
    key: 'cores',
    label: 'Cores & Orbs',
    blocks: ['blk-charge-orb', 'blk-vortex-singularity', 'blk-solar-lensing', 'blk-astral-bloom', 'blk-orbital-helix', 'blk-aura-halo', 'blk-sun-orb', 'blk-event-horizon']
  },
  {
    key: 'strikes',
    label: 'Slashes, Beams & Volleys',
    blocks: ['blk-angelic-strike', 'blk-ribbon-slash', 'blk-crescent-wave', 'blk-beam-tube', 'blk-beam-clash', 'blk-arc-lightning', 'blk-zoltraak-barrage', 'blk-homing-ribbons', 'blk-motion-trail', 'blk-force-beam', 'blk-force-clash', 'blk-comet-volley', 'blk-wind-crescent', 'blk-flight-wake']
  },
  {
    key: 'seals',
    label: 'Seals, Shields & Portals',
    blocks: ['blk-runic-ring', 'blk-rune-shell', 'blk-hex-barrier', 'blk-water-barrier', 'blk-portal-gate', 'blk-spell-circle', 'blk-ward-glass']
  },
  {
    key: 'impacts',
    label: 'Impacts, Ground & Debris',
    blocks: ['blk-impact-flash', 'blk-shockwave-ring', 'blk-ground-wave', 'blk-ground-crack', 'blk-crater-burst', 'blk-fracture-debris', 'blk-crystal-vein', 'blk-cloud-parting-blast', 'blk-nova-burst', 'blk-impact-burst', 'blk-impact-mark']
  },
  {
    key: 'elements',
    label: 'Fire, Water, Ice & Smoke',
    blocks: ['blk-inferno-plume', 'blk-fire-stream', 'blk-ember-stream', 'blk-spark-burst', 'blk-volume-plume', 'blk-water-serpent', 'blk-water-splash', 'blk-ice-ribbons', 'blk-twin-vortex', 'blk-twin-gale']
  },
  {
    key: 'cues',
    label: 'Lights, Atmosphere & Cues',
    blocks: ['blk-light-pulse', 'blk-post-cue', 'blk-dust-shaft', 'blk-aurora-weave', 'blk-butterfly-flower']
  },
  {
    key: 'arcana',
    label: 'Atelier Arcana',
    blocks: ['blk-aether-loom', 'blk-chrono-astrolabe', 'blk-mycelium-bloom', 'blk-ferro-crucible']
  }
]

export const GROUND_BLOCKS = new Set([
  'blk-ground-wave', 'blk-ground-crack', 'blk-crater-burst', 'blk-volume-plume', 'blk-water-splash', 'blk-crystal-vein', 'blk-mycelium-bloom', 'blk-impact-mark'
])
const ELEVATED_BLOCKS = new Set([
  'blk-charge-orb', 'blk-vortex-singularity', 'blk-solar-lensing', 'blk-impact-flash',
  'blk-beam-tube', 'blk-beam-clash', 'blk-arc-lightning', 'blk-ribbon-slash', 'blk-crescent-wave',
  'blk-aether-loom', 'blk-chrono-astrolabe', 'blk-ferro-crucible'
])

export function defaultBlockHeight(blockId) {
  if (blockId === 'blk-angelic-strike') return 0
  if (GROUND_BLOCKS.has(blockId)) return 0.02
  if (ELEVATED_BLOCKS.has(blockId)) return 1.15
  return 0.4
}

export function uniqueLayerName(raw, used) {
  const clean = slug(raw || 'layer').replace(/[^a-z0-9_-]/g, '').replace(/^[^a-z]+/, '') || 'layer'
  const base = clean.slice(0, 38)
  if (!used.has(base)) {
    used.add(base)
    return base
  }
  let n = 2
  while (used.has(`${base}-${n}`)) n++
  const candidate = `${base}-${n}`
  used.add(candidate)
  return candidate
}

export function createBlockLayer(blockId, {
  usedNames = new Set(),
  name = null,
  at = [0, 1],
  position = null,
  rotation = [0, 0, 0],
  scale = 1,
  params = {},
  palette = ['#201438', '#ff7722', '#fff4d0'],
  duration = 3.2,
  seed = 1001,
  colorRole = 'auto',
  beatAnchor = null,
  array = null,
  motion = null,
  envelope = null
} = {}) {
  const def = BLOCK_BY_ID[blockId] || BLOCK_CATALOG[0]
  const id = def.id
  const as = uniqueLayerName(name || id.replace(/^blk-/, ''), usedNames)
  const role = colorRole === 'auto' ? inferColorRole(id, as) : colorRole
  const pos = position ?? [0, defaultBlockHeight(id), 0]
  const winSpan = Math.max(0.15, (at[1] - at[0]) * duration)
  const result={
    as,
    at: [+clamp(at[0], 0, 0.98).toFixed(4), +clamp(Math.max(at[0] + 0.04, at[1]), 0.04, 1).toFixed(4)],
    speed: 1,
    colorRole: role,
    ...(beatAnchor ? {beatAnchor} : {}),
    transform: {
      position: pos.map(n => +Number(n || 0).toFixed(3)),
      rotation: rotation.map(n => +Number(n || 0).toFixed(4)),
      scale: typeof scale === 'number' ? +scale.toFixed(3) : scale
    },
    ...(array ? {array} : {}),
    ...(motion ? {motion} : {}),
    envelope: envelope ?? {
      fadeIn: def.playback === 'loop' ? 0.08 : 0.02,
      fadeOut: def.playback === 'loop' ? 0.14 : 0.08,
      scalePreset: 'constant',
      intensityPreset: 'constant',
      decayShift: 0
    },
    effect: {
      level: 'effect',
      name: def.name,
      duration: +winSpan.toFixed(3),
      loop: def.playback === 'loop',
      seed: seed >>> 0,
      palette: [...palette],
      render: {
        kind: id,
        params: sanitizeBlockParamsForCreative(id, params)
      }
    }
  }
  return result as typeof result & {solo?:boolean,group?:string}
}

export function layersFromBlocks(rec, {s, palette, duration, usedNames}) {
  const bd = breakdownOf(rec)
  const blockParts = bd.components.filter(c => c.blockId && BLOCK_BY_ID[c.blockId])
  return blockParts.map((part, idx) => {
    const [a0, a1] = part.timing || [0, 1]
    const isImpact = /(impact|crater|wave|crack|flash)/i.test(part.role + ' ' + part.partId)
    const y = GROUND_BLOCKS.has(part.blockId)
      ? 0.02
      : /seal|halo/i.test(part.label) && a0 < 0.25 && part.params?.tiltX < 40
        ? 2.2
        : defaultBlockHeight(part.blockId) + (s.height || 0)
    return createBlockLayer(part.blockId, {
      usedNames,
      name: part.partId.replace(/^(stage|arch|mod):/, '') || part.label,
      at: [clamp(a0, 0, 0.94), clamp(Math.max(a0 + 0.08, a1), 0.08, 1)],
      position: [0, y, 0],
      scale: s.scale || 1,
      params: part.params || {},
      palette,
      duration,
      seed: ((s.seed ?? rec.id) + idx * 97) >>> 0,
      beatAnchor: isImpact ? 'impact' : null
    })
  })
}
