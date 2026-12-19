// End-to-end converter turning any of the 4,812 published presets, scene-extracted
// effects, or Combat Studio recipes into editable Creative Studio `eteru-vfx/1`
// compositions (both exact multi-layer unfolding and native `blk-*` block decomposition).
// Pure catalog-layer module: zero Three.js, UI, export, packs, or MCP imports.
import {BLOCK_BY_ID, BLOCK_CATALOG} from '../blocks/catalog.js'
import {angelRecipe,angelTimeline} from '../blocks/angelPlan.js'
import {FORMAT, toDoc} from '../core/document/adapter.js'
import {kindParams} from '../core/document/schema.js'
import {layerKinds, numberFields, stateFor} from '../core/document/state.js'
import {inferColorRole, normalizeColorDirector, resolveRolePalette} from '../core/creativeColor.js'
import {slug} from '../core/slug.js'
import {names} from '../i18n/lang.js'
import {breakdownOf} from './breakdown.js'
import {byId, durationFor, packKeyOf, timeMarks} from './collection.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const defaultState = id => stateFor(byId.get(Number(id)) ?? byId.get(4767))

export const CREATIVE_BLOCK_GROUPS = [
  {
    key: 'cores',
    label: 'Cores & Orbs',
    blocks: ['blk-charge-orb', 'blk-vortex-singularity', 'blk-solar-lensing', 'blk-astral-bloom', 'blk-orbital-helix', 'blk-aura-halo']
  },
  {
    key: 'strikes',
    label: 'Slashes, Beams & Volleys',
    blocks: ['blk-angelic-strike', 'blk-ribbon-slash', 'blk-crescent-wave', 'blk-beam-tube', 'blk-beam-clash', 'blk-arc-lightning', 'blk-zoltraak-barrage', 'blk-homing-ribbons', 'blk-motion-trail']
  },
  {
    key: 'seals',
    label: 'Seals, Shields & Portals',
    blocks: ['blk-runic-ring', 'blk-rune-shell', 'blk-hex-barrier', 'blk-water-barrier', 'blk-portal-gate']
  },
  {
    key: 'impacts',
    label: 'Impacts, Ground & Debris',
    blocks: ['blk-impact-flash', 'blk-shockwave-ring', 'blk-ground-wave', 'blk-ground-crack', 'blk-crater-burst', 'blk-fracture-debris', 'blk-crystal-vein', 'blk-cloud-parting-blast']
  },
  {
    key: 'elements',
    label: 'Fire, Water, Ice & Smoke',
    blocks: ['blk-inferno-plume', 'blk-fire-stream', 'blk-ember-stream', 'blk-spark-burst', 'blk-volume-plume', 'blk-water-serpent', 'blk-water-splash', 'blk-ice-ribbons', 'blk-twin-vortex']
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

const GROUND_BLOCKS = new Set([
  'blk-ground-wave', 'blk-ground-crack', 'blk-crater-burst', 'blk-volume-plume', 'blk-water-splash', 'blk-crystal-vein', 'blk-mycelium-bloom'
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

export function sanitizeBlockParamsForCreative(blockId, override = {}) {
  const def = BLOCK_BY_ID[blockId]
  if (!def) return {...override}
  const out = {}
  for (const [k, spec] of Object.entries(def.params || {})) {
    let val = Object.hasOwn(override, k) ? override[k] : spec.default
    if (spec.type === 'number' || spec.type === 'integer') {
      val = Number(val)
      if (!Number.isFinite(val)) val = spec.default ?? 0
      if (spec.minimum != null) val = Math.max(spec.minimum, val)
      if (spec.maximum != null) val = Math.min(spec.maximum, val)
      const nf = blockId === 'blk-volume-plume' ? null : numberFields[k]
      if (nf) val = Math.max(nf[1], Math.min(nf[2], val))
      if (spec.type === 'integer') val = Math.round(val)
    } else if (spec.type === 'boolean') {
      val = Boolean(val)
    } else if (spec.type === 'string') {
      val = String(val ?? spec.default ?? '')
      if (spec.enum && !spec.enum.includes(val)) val = spec.default
    }
    if (val !== undefined) out[k] = val
  }
  return out
}

export function uniqueLayerName(raw, used) {
  const clean = slug(raw || 'layer').replace(/[^a-z0-9_-]/g, '').replace(/^[^a-z]+/, '') || 'layer'
  let base = clean.slice(0, 38)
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

function deriveBeats(record, duration) {
  const marks = record ? timeMarks(record) : [[0, 'Start'], [0.22, 'Release'], [0.5, 'Impact'], [0.82, 'Aftermath']]
  const used = new Set()
  const palette = ['#38d9ff', '#f59e0b', '#ef4444', '#a855f7']
  const beats = []
  for (const [idx, [at, title]] of marks.slice(0, 5).entries()) {
    const pos = clamp(Number(at) || 0, 0, 0.98)
    const isHit = /(impact|strike|blast|hit|peak|detonat|break|climax)/i.test(title) || idx === 2
    const id = uniqueLayerName(isHit && !used.has('impact') ? 'impact' : title, used)
    beats.push({
      id,
      label: title || id,
      at: +pos.toFixed(4),
      color: isHit ? '#f59e0b' : palette[idx % palette.length]
    })
  }
  if (!beats.some(b => b.id === 'impact')) {
    const hitAt = Number.isFinite(record?.cine?.hit) ? clamp(record.cine.hit, 0.1, 0.92) : (duration > 0 ? 0.46 : 0.5)
    beats.push({id: 'impact', label: 'Impact', at: +hitAt.toFixed(4), color: '#f59e0b'})
    beats.sort((a, b) => a.at - b.at)
  }
  return beats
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
  return {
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
}

export function createPresetLayer(presetId, {
  usedNames = new Set(),
  at = [0, 1],
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  palette = null
} = {}) {
  const rec = byId.get(Number(presetId))
  if (!rec) return null
  const singleRecord = {...rec, mods: []}
  const baseDoc = toDoc(singleRecord, {key: packKeyOf(rec) + ':' + slug(rec.short)})
  const effectDoc = baseDoc.level === 'composition' ? baseDoc.layers[0].effect : baseDoc
  const {format: _f, id: _id, key: _k, ...cleanEffect} = effectDoc
  const [title] = names(rec)
  const as = uniqueLayerName(rec.short || title.split(' · ')[0], usedNames)
  if (palette) cleanEffect.palette = [...palette]
  cleanEffect.origin = 'fx:' + rec.id
  return {
    as,
    at: [...at],
    speed: 1,
    colorRole: inferColorRole(cleanEffect.render?.kind || '', as),
    transform: {position: [...position], rotation: [...rotation], scale},
    envelope: {fadeIn: 0, fadeOut: 0.06, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0},
    effect: cleanEffect
  }
}

function cleanRecordFromState(rec, stateObj, palette, loop) {
  const allowedParams = new Set(Object.keys(kindParams(rec.kind).properties || {}))
  const out = {...rec, mods: [], colors: [...palette], loop: Boolean(loop)}
  if (stateObj && typeof stateObj === 'object') {
    for (const [k, v] of Object.entries(stateObj)) {
      if (v !== undefined && allowedParams.has(k)) out[k] = v
    }
    if (Number.isInteger(stateObj.seed)) out.seed = stateObj.seed >>> 0
  }
  return out
}

// Convert a catalog preset (by numeric ID or live editor state) into an editable
// Creative Studio composition.
// mode = 'exact': preserves exact preset renderer + unfolds all `mods` into independent 3D/timeline layers.
// mode = 'blocks': unpacks the preset anatomy into standalone native `blk-*` 3D blocks on separate tracks.
export function presetToCreativeDoc(idOrState, {mode = 'exact'} = {}) {
  const isObj = idOrState && typeof idOrState === 'object'
  const id = isObj ? Number(idOrState.id) : Number(idOrState)
  const rec = byId.get(id)
  if (!rec) return createBlankCreativeDoc()

  const s = isObj ? {...defaultState(rec.id), ...idOrState, id: rec.id} : defaultState(rec.id)
  const [title, desc] = names(rec)
  const palette = Array.isArray(s.colors) && s.colors.length === 3 ? [...s.colors] : [...(rec.colors || ['#201438', '#ff7722', '#fff4d0'])]
  const duration = +(durationFor(s) / ((s.energy || 1) * (s.rate || 1))).toFixed(3)
  const beats = deriveBeats(rec, duration)
  const usedNames = new Set()
  const director = {...normalizeColorDirector({}, palette), enabled: false}

  if (mode === 'blocks') {
    const bd = breakdownOf(rec)
    const blockParts = bd.components.filter(c => c.blockId && BLOCK_BY_ID[c.blockId])
    const layers = blockParts.map((part, idx) => {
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

    if (layers.length) {
      return {
        format: FORMAT,
        level: 'composition',
        origin: 'fx:' + rec.id,
        name: title + ' (Blocks)',
        description: desc,
        palette,
        duration: Math.max(0.8, duration),
        loop: Boolean(s.repeat ?? rec.loop),
        seed: (s.seed ?? rec.id) >>> 0,
        colorDirector: director,
        beats,
        layers
      }
    }
  }

  // Exact mode: unfold main layer + every modifier layer into editable Creative layers
  const mainRecord = cleanRecordFromState(rec, isObj ? idOrState : null, palette, s.repeat ?? rec.loop)
  const rawDoc = toDoc(mainRecord, {key: packKeyOf(rec) + ':' + slug(rec.short)})
  const mainEffect = rawDoc.level === 'composition' ? rawDoc.layers[0].effect : rawDoc
  const {format: _f, id: _id, key: _k, ...cleanMain} = mainEffect
  cleanMain.origin = 'fx:' + rec.id
  cleanMain.palette = [...palette]
  cleanMain.seed = (s.seed ?? rec.id) >>> 0

  const layers = []
  if (s.main !== false) {
    const mainAs = uniqueLayerName(rec.short || 'main', usedNames)
    layers.push({
      as: mainAs,
      at: [0, 1],
      speed: 1,
      colorRole: inferColorRole(cleanMain.render?.kind || '', mainAs),
      transform: {
        position: [0, +(s.height || 0).toFixed(3), 0],
        rotation: [0, 0, 0],
        scale: +(s.scale || 1).toFixed(3)
      },
      envelope: {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0},
      effect: cleanMain
    })
  }

  for (const [mi, mod] of (s.mods || []).entries()) {
    if (!Object.hasOwn(layerKinds, mod)) continue
    const modAs = uniqueLayerName(mod, usedNames)
    const allowed = new Set(Object.keys(kindParams(mod).properties || {}))
    const filteredParams = {}
    for (const [pk, pv] of Object.entries(cleanMain.render?.params || {})) {
      if (allowed.has(pk)) filteredParams[pk] = pv
    }
    if (allowed.has('density')) {
      filteredParams.density = +(((cleanMain.render?.params?.density ?? 1) * 0.82)).toFixed(3)
    }
    const modEffect = {
      level: 'effect',
      origin: 'fx:' + rec.id,
      name: layerKinds[mod]?.[0] || mod,
      duration: cleanMain.duration ?? duration,
      loop: Boolean(cleanMain.loop),
      seed: ((s.seed ?? rec.id) + 127 * (mi + 1)) >>> 0,
      palette: [...palette],
      render: {
        kind: mod,
        params: filteredParams
      }
    }
    layers.push({
      as: modAs,
      at: [0, 1],
      speed: 1,
      colorRole: inferColorRole(mod, modAs),
      transform: {
        position: [0, +(s.height || 0).toFixed(3), 0],
        rotation: [0, 0, 0],
        scale: +(s.scale || 1).toFixed(3)
      },
      envelope: {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0},
      effect: modEffect
    })
  }

  if (!layers.length) {
    layers.push(createBlockLayer('blk-charge-orb', {usedNames, palette, duration}))
  }

  return {
    format: FORMAT,
    level: 'composition',
    origin: 'fx:' + rec.id,
    name: title,
    description: desc,
    palette,
    duration: Math.max(0.5, duration),
    loop: Boolean(s.repeat ?? rec.loop),
    ...(rec.holdMs?{cameraTrack:{holdMs:s.holdMs??rec.holdMs,at:rec.contacts?.[0]?.at??.5,
      travel:s.travel??.74,shake:s.shake??.54,impactBlur:s.impactBlur??1}}:{}),
    seed: (s.seed ?? rec.id) >>> 0,
    colorDirector: director,
    beats,
    layers
  }
}

// Replace a preset-backed layer inside an existing Creative document with its decomposed `blk-*` layers.
export function unpackLayerToBlocks(doc, layerAs) {
  if (!doc || doc.level !== 'composition') return doc
  const idx = (doc.layers ?? []).findIndex(l => l.as === layerAs)
  if (idx < 0) return doc
  const target = doc.layers[idx]
  const originStr = target.effect?.origin || doc.origin || ''
  const match = /^fx:(\d+)$/.exec(originStr)
  const rec = match ? byId.get(Number(match[1])) : null
  if (!rec) return doc

  const unpacked = presetToCreativeDoc(rec.id, {mode: 'blocks'})
  const [w0, w1] = target.at ?? [0, 1]
  const wSpan = w1 - w0
  const basePos = target.transform?.position ?? [0, 0, 0]
  const baseRot = target.transform?.rotation ?? [0, 0, 0]
  const baseScale = typeof target.transform?.scale === 'number' ? target.transform.scale : 1
  const used = new Set(doc.layers.filter((_, i) => i !== idx).map(l => l.as))

  const subLayers = unpacked.layers.map(sub => {
    const as = uniqueLayerName(sub.as, used)
    const subPos = sub.transform?.position ?? [0, 0, 0]
    return {
      ...sub,
      as,
      at: [+(w0 + sub.at[0] * wSpan).toFixed(4), +(w0 + sub.at[1] * wSpan).toFixed(4)],
      transform: {
        position: [+(basePos[0] + subPos[0]).toFixed(3), +(basePos[1] + subPos[1]).toFixed(3), +(basePos[2] + subPos[2]).toFixed(3)],
        rotation: [...baseRot],
        scale: +(baseScale * (typeof sub.transform?.scale === 'number' ? sub.transform.scale : 1)).toFixed(3)
      }
    }
  })

  const next = structuredClone(doc)
  next.layers.splice(idx, 1, ...subLayers)
  return next
}

export function createEmptyCreativeDoc() {
  return {
    format: FORMAT, level: 'composition', name: 'Untitled', duration: 3.6,
    description: '', loop: true, beats: [], layers: [], seed: 42077,
    colorDirector: normalizeColorDirector({enabled: false})
  }
}

export function createBlankCreativeDoc(name = 'Creative Spell Draft') {
  const director = normalizeColorDirector({
    enabled: true,
    mode: 'duotone',
    primaryHue: 28,
    accentHue: 196,
    temperature: 0.16,
    contrast: 1.12,
    saturation: 1.08,
    theme: 'phoenix-feather'
  })
  const bodyPal = resolveRolePalette(director, 'body')
  const usedNames = new Set()
  const duration = 3.6
  return {
    format: FORMAT,
    level: 'composition',
    name,
    description: 'Layered Creative Studio spell built from deterministic 3D blocks.',
    palette: bodyPal,
    duration,
    loop: true,
    seed: 42077,
    colorDirector: director,
    beats: [
      {id: 'charge', label: 'Charge', at: 0.0, color: '#38d9ff'},
      {id: 'release', label: 'Release', at: 0.24, color: '#a855f7'},
      {id: 'impact', label: 'Impact', at: 0.52, color: '#f59e0b'},
      {id: 'aftermath', label: 'Aftermath', at: 0.78, color: '#34d399'}
    ],
    layers: [
      createBlockLayer('blk-runic-ring', {
        usedNames,
        name: 'charge-seal',
        at: [0.0, 0.56],
        position: [0, 0.04, 0],
        palette: resolveRolePalette(director, 'accent'),
        colorRole: 'accent',
        duration,
        seed: 42078,
        params: {radius: 1.75, stackCount: 2, spinSpeed: 0.9, glyphDensity: 18, intensity: 1.15},
        envelope: {fadeIn: 0.08, fadeOut: 0.18, scalePreset: 'overshoot', intensityPreset: 'constant', decayShift: 0}
      }),
      createBlockLayer('blk-charge-orb', {
        usedNames,
        name: 'core-orb',
        at: [0.06, 0.58],
        position: [0, 1.15, 0],
        palette: resolveRolePalette(director, 'core'),
        colorRole: 'core',
        duration,
        seed: 42079,
        params: {intensity: 1.25},
        motion: {mode: 'arc', from: [0, 1.15, -1.2], to: [0, 1.05, 1.8], arcHeight: 0.95, ease: 'cubicIn', orientToPath: true},
        envelope: {fadeIn: 0.06, fadeOut: 0.1, scalePreset: 'charge', intensityPreset: 'constant', decayShift: 0.15}
      }),
      createBlockLayer('blk-impact-flash', {
        usedNames,
        name: 'impact-flash',
        at: [0.50, 0.76],
        beatAnchor: 'impact',
        position: [0, 1.05, 1.8],
        palette: resolveRolePalette(director, 'core'),
        colorRole: 'core',
        duration,
        seed: 42080,
        params: {size: 1.65, rays: 8, sparkCount: 44, intensity: 1.55},
        envelope: {fadeIn: 0.01, fadeOut: 0.25, scalePreset: 'burst', intensityPreset: 'burst', decayShift: 0.25}
      }),
      createBlockLayer('blk-shockwave-ring', {
        usedNames,
        name: 'shock-ring',
        at: [0.52, 0.96],
        beatAnchor: 'impact',
        position: [0, 0.06, 1.8],
        palette: resolveRolePalette(director, 'body'),
        colorRole: 'body',
        duration,
        seed: 42081,
        params: {maxRadius: 3.4, tubeRadius: 0.08, tiltX: 88, intensity: 1.35},
        envelope: {fadeIn: 0.02, fadeOut: 0.3, scalePreset: 'constant', intensityPreset: 'burst', decayShift: 0.35}
      })
    ]
  }
}

const COMBAT_TYPE_BLOCKS = {
  slash: {lead: 'blk-ribbon-slash', impact: 'blk-spark-burst', wave: 'blk-ground-crack'},
  wave: {lead: 'blk-crescent-wave', impact: 'blk-shockwave-ring', wave: 'blk-ground-wave'},
  beam: {lead: 'blk-beam-tube', impact: 'blk-impact-flash', wave: 'blk-shockwave-ring'},
  orb: {lead: 'blk-charge-orb', impact: 'blk-crater-burst', wave: 'blk-shockwave-ring'},
  volley: {lead: 'blk-zoltraak-barrage', impact: 'blk-impact-flash', wave: 'blk-spark-burst'},
  bow: {lead: 'blk-homing-ribbons', impact: 'blk-impact-flash', wave: 'blk-spark-burst'},
  crossbow: {lead: 'blk-zoltraak-barrage', impact: 'blk-spark-burst', wave: 'blk-shockwave-ring'},
  lightning: {lead: 'blk-arc-lightning', impact: 'blk-impact-flash', wave: 'blk-ground-crack'},
  meteor: {lead: 'blk-inferno-plume', impact: 'blk-crater-burst', wave: 'blk-shockwave-ring'}
}

export function combatToCreativeDoc(combatCfg = {}) {
  if (combatCfg.type === 'special' && (combatCfg.variant ?? 'angelic') === 'angelic') {
    const config = angelRecipe(combatCfg)
    const {duration, beats} = angelTimeline(config)
    const palette = config.colors.slice(0, 3)
    const layer = createBlockLayer('blk-angelic-strike', {
      name: 'angelic-strike', palette, seed: config.seed, duration,
      params: {...combatCfg, power: config.power}
    })
    // The combat take already owns the opening and landing envelopes.
    delete layer.envelope
    return {
      format: FORMAT, level: 'composition', name: 'Combat · Angelic Strike',
      description: 'A complete winged aerial strike from Combat Studio.',
      palette, duration, seed: config.seed, loop: false, beats, layers: [layer]
    }
  }
  const colors = Array.isArray(combatCfg.colors) && combatCfg.colors.length >= 3
    ? combatCfg.colors.slice(0, 3)
    : ['#2e0d08', '#f55314', '#ffe794']
  const director = normalizeColorDirector({enabled: true, mode: 'duotone'}, colors)
  const spec = COMBAT_TYPE_BLOCKS[combatCfg.type] || COMBAT_TYPE_BLOCKS.orb
  const count = clamp(Number(combatCfg.count ?? 1) || 1, 1, 6)
  const duration = +(2.6 + count * 0.55).toFixed(2)
  const usedNames = new Set()

  const layers = [
    createBlockLayer('blk-runic-ring', {
      usedNames,
      name: 'cast-seal',
      at: [0, 0.42],
      position: [0, 1.15, -2.2],
      rotation: [1.45, 0, 0],
      palette: resolveRolePalette(director, 'accent', colors),
      colorRole: 'accent',
      duration,
      seed: (combatCfg.seed ?? 701) >>> 0,
      envelope: {fadeIn: 0.05, fadeOut: 0.18, scalePreset: 'overshoot', intensityPreset: 'constant', decayShift: 0}
    }),
    createBlockLayer(spec.lead, {
      usedNames,
      name: (combatCfg.type || 'attack') + '-lead',
      at: [0.14, 0.68],
      position: [0, 1.2, -2.0],
      palette: resolveRolePalette(director, 'core', colors),
      colorRole: 'core',
      duration,
      seed: ((combatCfg.seed ?? 701) + 31) >>> 0,
      array: count > 1 ? {count, pattern: 'fan', radius: 0.9, arcDeg: Math.min(120, count * 22), stagger: 0.12} : null,
      motion: ['orb', 'wave', 'meteor'].includes(combatCfg.type)
        ? {
            mode: combatCfg.type === 'meteor' ? 'linear' : 'arc',
            from: combatCfg.type === 'meteor' ? [-1.5, 5.5, -1.8] : [0, 1.2, -2.0],
            to: [0, combatCfg.type === 'meteor' ? 0.1 : 1.1, 2.2],
            arcHeight: combatCfg.type === 'orb' ? 0.8 : 0.25,
            orientToPath: true,
            ease: 'cubicIn'
          }
        : null
    }),
    createBlockLayer(spec.impact, {
      usedNames,
      name: 'target-impact',
      at: [0.56, 0.94],
      beatAnchor: 'impact',
      position: [0, GROUND_BLOCKS.has(spec.impact) ? 0.02 : 1.1, 2.2],
      palette: resolveRolePalette(director, 'body', colors),
      colorRole: 'body',
      duration,
      seed: ((combatCfg.seed ?? 701) + 67) >>> 0
    }),
    createBlockLayer(spec.wave, {
      usedNames,
      name: 'aftershock',
      at: [0.58, 1.0],
      beatAnchor: 'impact',
      position: [0, GROUND_BLOCKS.has(spec.wave) ? 0.02 : 0.12, 2.2],
      palette: resolveRolePalette(director, 'accent', colors),
      colorRole: 'accent',
      duration,
      seed: ((combatCfg.seed ?? 701) + 103) >>> 0
    })
  ]

  if (combatCfg.protector || (combatCfg.defenses || []).some(d => d === 'ward' || d === 'fracture' || d === 'shatter')) {
    layers.push(createBlockLayer('blk-hex-barrier', {
      usedNames,
      name: 'defender-barrier',
      at: [0.22, 0.92],
      position: [0, 0.02, 2.2],
      palette: resolveRolePalette(director, 'accent', colors),
      colorRole: 'accent',
      duration,
      seed: ((combatCfg.seed ?? 701) + 149) >>> 0,
      params: {shape: 'dome', radius: 1.65, stress: 0.82}
    }))
  }

  return {
    format: FORMAT,
    level: 'composition',
    name: `Combat · ${(combatCfg.type || 'Spell').toUpperCase()}`,
    description: 'Converted from Combat Studio recipe for free 3D Creative editing.',
    palette: resolveRolePalette(director, 'body', colors),
    duration,
    loop: true,
    seed: (combatCfg.seed ?? 701) >>> 0,
    colorDirector: director,
    beats: [
      {id: 'charge', label: 'Cast', at: 0.0, color: '#38d9ff'},
      {id: 'release', label: 'Release', at: 0.14, color: '#a855f7'},
      {id: 'impact', label: 'Impact', at: 0.56, color: '#f59e0b'}
    ],
    layers
  }
}

export function ensureCreativeComposition(doc) {
  if (!doc) return createBlankCreativeDoc()
  if (doc.level === 'composition') {
    const copy = structuredClone(doc)
    copy.format = FORMAT
    copy.palette ??= ['#201438', '#ff7722', '#fff4d0']
    copy.duration ??= 4
    copy.colorDirector ??= {...normalizeColorDirector({}, copy.palette), enabled: false}
    copy.beats ??= [
      {id: 'start', label: 'Start', at: 0, color: '#38d9ff'},
      {id: 'impact', label: 'Impact', at: 0.5, color: '#f59e0b'}
    ]
    for (const [i, l] of (copy.layers ?? []).entries()) {
      if (l.mod && copy.layers[0]?.effect) {
        const base = copy.layers[0].effect
        const modKind = l.effect?.render?.kind || l.as
        const allowed = new Set(Object.keys(kindParams(modKind).properties || {}))
        const filtered = {}
        for (const [pk, pv] of Object.entries(base.render?.params ?? {})) {
          if (allowed.has(pk)) filtered[pk] = pv
        }
        delete l.mod
        l.at ??= [0, 1]
        l.effect = {
          ...structuredClone(base),
          name: l.as,
          seed: ((base.seed ?? copy.seed ?? 1) + 127 * (i + 1)) >>> 0,
          render: {kind: modKind, params: filtered}
        }
      }
      l.at ??= [0, 1]
      l.transform ??= {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1}
      l.transform.position ??= [0, 0, 0]
      l.transform.rotation ??= [0, 0, 0]
      l.transform.scale ??= 1
      l.colorRole ??= inferColorRole(l.effect?.render?.kind || l.use || '', l.as)
    }
    return copy
  }
  if (doc.level === 'effect') {
    if (Number.isInteger(doc.id) && byId.has(doc.id)) {
      return presetToCreativeDoc(doc.id, {mode: 'exact'})
    }
    const palette = doc.palette ?? ['#201438', '#ff7722', '#fff4d0']
    const {format: _f, id: _i, key: _k, ...cleanEffect} = structuredClone(doc)
    const as = slug(doc.name || doc.render?.kind || 'layer').slice(0, 36) || 'layer'
    return {
      format: FORMAT,
      level: 'composition',
      ...(doc.origin ? {origin: doc.origin} : {}),
      name: doc.name || 'Creative Effect',
      description: doc.description || 'Editable Creative Studio composition.',
      palette: [...palette],
      duration: doc.duration ?? 3.5,
      loop: Boolean(doc.loop),
      seed: (doc.seed ?? 1) >>> 0,
      colorDirector: {...normalizeColorDirector({}, palette), enabled: false},
      beats: [
        {id: 'start', label: 'Start', at: 0, color: '#38d9ff'},
        {id: 'impact', label: 'Impact', at: 0.48, color: '#f59e0b'}
      ],
      layers: [{
        as,
        at: [0, 1],
        speed: 1,
        colorRole: inferColorRole(cleanEffect.render?.kind || '', as),
        transform: {position: [0, 0, 0], rotation: [0, 0, 0], scale: 1},
        envelope: {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0},
        effect: cleanEffect
      }]
    }
  }
  return createBlankCreativeDoc(doc.name || 'Creative Draft')
}
