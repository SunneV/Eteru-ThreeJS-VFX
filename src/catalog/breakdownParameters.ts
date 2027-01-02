import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {numberFields} from '../core/document/state.js'

// Standalone parts inherit the preview's numeric limits. Creative keeps
// the volume plume's own ranges and passes unknown block options through.
function blockParams(blockId, override, creative) {
  const definition = BLOCK_BY_ID[blockId]
  if (!definition) return creative ? {...override} : {}
  const fields = creative && blockId === 'blk-volume-plume' ? null : numberFields
  const out = {}
  for (const [key, spec] of Object.entries<import('../core/parameterTypes.js').ParameterSpec>(definition.params ?? {})) {
    let value = Object.hasOwn(override, key) ? override[key] : spec.default
    if (spec.type === 'number' || spec.type === 'integer') {
      value = Number(value)
      if (!Number.isFinite(value)) value = creative ? spec.default ?? 0 : spec.default
      if (spec.minimum != null) value = Math.max(spec.minimum, value)
      if (spec.maximum != null) value = Math.min(spec.maximum, value)
      const range = fields?.[key]
      if (range) value = Math.max(range[1], Math.min(range[2], value))
      if (spec.type === 'integer') value = Math.round(value)
    } else if (spec.type === 'boolean') {
      value = Boolean(value)
    } else if (spec.type === 'string') {
      value = String(value ?? spec.default ?? '')
      if (spec.enum && !spec.enum.includes(value)) value = spec.default
    }
    if (!creative || value !== undefined) out[key] = value
  }
  return out
}

export function sanitizeSoloParams(blockId, override = {}) {
  return blockParams(blockId, override, false)
}

export function sanitizeBlockParamsForCreative(blockId, override = {}) {
  return blockParams(blockId, override, true)
}
