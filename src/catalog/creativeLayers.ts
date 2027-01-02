import {toDoc} from '../core/document/adapter.js'
import {kindParams} from '../core/document/schema.js'
import {kindOf} from '../core/registry.js'
import {layerKinds} from '../core/document/state.js'
import {inferColorRole} from '../core/creativeColor.js'
import {slug} from '../core/slug.js'
import {byId, packKeyOf} from './collection.js'
import {createBlockLayer, uniqueLayerName} from './creativeBlocks.js'

interface PresetFields {
  format?:string
  id?:number
  key?:string
  palette?:string[]
  origin?:string
  seed?:number
  duration?:number
  loop?:boolean
  render?:{kind?:string,params?:object}
  level?:string
}

function presetEffect(rec, record) {
  const doc = toDoc(record, {key: packKeyOf(rec) + ':' + slug(rec.short)})
  const effect:PresetFields = doc.level === 'composition' ? doc.layers[0].effect : doc
  const {format: _f, id: _id, key: _k, ...cleanEffect} = effect
  return cleanEffect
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
  const cleanEffect = presetEffect(rec, {...rec, mods: []})
  const title = rec.short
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

// Only retain names, keyed by the registered descriptor. Re-registering a
// renderer replaces its descriptor without pinning a full JSON schema here.
const allowedByKind=new WeakMap()
function allowedKeys(kind){
  const descriptor=kindOf(kind)
  let keys=allowedByKind.get(descriptor)
  if(!keys){
    keys=new Set(Object.keys(kindParams(kind).properties))
    allowedByKind.set(descriptor,keys)
  }
  return keys
}

function cleanRecordFromState(rec, stateObj, palette, loop) {
  const allowedParams = allowedKeys(rec.kind)
  const out = {...rec, mods: [], colors: [...palette], loop: Boolean(loop)}
  if (stateObj && typeof stateObj === 'object') {
    for (const [k, v] of Object.entries(stateObj)) {
      if (v !== undefined && allowedParams.has(k)) out[k] = v
    }
    if (Number.isInteger(stateObj.seed)) out.seed = stateObj.seed >>> 0
  }
  return out
}

export function layerParams(kind, source, scaleDensity = false) {
  const allowed = allowedKeys(kind)
  const filtered:Record<string,unknown> = {}
  for (const [key, value] of Object.entries(source ?? {})) {
    if (allowed.has(key)) filtered[key] = value
  }
  if (scaleDensity && allowed.has('density')) {
    filtered.density = +((source?.density ?? 1) * 0.82).toFixed(3)
  }
  return filtered
}

function editableLayer(as, effect, state) {
  return {
    as,
    at: [0, 1],
    speed: 1,
    colorRole: inferColorRole(effect.render?.kind || '', as),
    transform: {
      position: [0, +(state.height || 0).toFixed(3), 0],
      rotation: [0, 0, 0],
      scale: +(state.scale || 1).toFixed(3)
    },
    envelope: {fadeIn: 0, fadeOut: 0, scalePreset: 'constant', intensityPreset: 'constant', decayShift: 0},
    effect
  }
}

// Unfold the main renderer and its modifiers into individually editable tracks.
export function layersFromPreset(rec, {s, live, palette, duration, usedNames}) {
  const mainRecord = cleanRecordFromState(rec, live, palette, s.repeat ?? rec.loop)
  const cleanMain = presetEffect(rec, mainRecord)
  cleanMain.origin = 'fx:' + rec.id
  cleanMain.palette = [...palette]
  cleanMain.seed = (s.seed ?? rec.id) >>> 0

  const layers = []
  if (s.main !== false) {
    const mainAs = uniqueLayerName(rec.short || 'main', usedNames)
    layers.push(editableLayer(mainAs, cleanMain, s))
  }

  for (const [mi, mod] of (s.mods || []).entries()) {
    if (!Object.hasOwn(layerKinds, mod)) continue
    const modAs = uniqueLayerName(mod, usedNames)
    const filteredParams = layerParams(mod, cleanMain.render?.params, true)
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
    layers.push(editableLayer(modAs, modEffect, s))
  }

  if (!layers.length) {
    layers.push(createBlockLayer('blk-charge-orb', {usedNames, palette, duration}))
  }
  return layers
}
