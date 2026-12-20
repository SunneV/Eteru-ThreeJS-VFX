// Public entry point for editable compositions from presets, scene parts and combat recipes.
import {FORMAT} from '../core/document/adapter.js'
import {stateFor} from '../core/document/state.js'
import {inferColorRole, normalizeColorDirector} from '../core/creativeColor.js'
import {slug} from '../core/slug.js'
import {names} from '../i18n/lang.js'
import {byId, durationFor, timeMarks} from './collection.js'
import {
  CREATIVE_BLOCK_GROUPS, clamp, createBlockLayer, defaultBlockHeight,
  layersFromBlocks, sanitizeBlockParamsForCreative, uniqueLayerName
} from './creativeBlocks.js'
import {createPresetLayer, layerParams, layersFromPreset} from './creativeLayers.js'
import {combatToCreativeDoc, createBlankCreativeDoc, createEmptyCreativeDoc} from './creativeRecipes.js'

export {
  CREATIVE_BLOCK_GROUPS, createBlockLayer, defaultBlockHeight, sanitizeBlockParamsForCreative, uniqueLayerName,
  createPresetLayer, combatToCreativeDoc, createBlankCreativeDoc, createEmptyCreativeDoc
}

const defaultState = id => stateFor(byId.get(Number(id)) ?? byId.get(4767))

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
    const layers = layersFromBlocks(rec, {s, palette, duration, usedNames})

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

  const layers = layersFromPreset(rec, {s, live: isObj ? idOrState : null, palette, duration, usedNames})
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

  const next = structuredClone({...doc,layers:doc.layers.filter((_,i)=>i!==idx)})
  next.layers.splice(idx, 0, ...subLayers)
  return next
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
        const filtered = layerParams(modKind, base.render?.params)
        delete l.mod
        l.at ??= [0, 1]
        const {render,...metadata}=base
        l.effect = {
          ...structuredClone(metadata),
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
