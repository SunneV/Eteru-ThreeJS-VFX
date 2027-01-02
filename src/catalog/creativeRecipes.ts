import {angelRecipe, angelTimeline} from '../blocks/angelPlan.js'
import {FORMAT} from '../core/document/adapter.js'
import {normalizeColorDirector, resolveRolePalette} from '../core/creativeColor.js'
import {clamp, createBlockLayer, GROUND_BLOCKS} from './creativeBlocks.js'

export function createEmptyCreativeDoc() {
  const result={
    format: FORMAT, level: 'composition', name: 'Untitled', duration: 3.6,
    description: '', loop: true, beats: [], layers: [], seed: 42077,
    colorDirector: normalizeColorDirector({enabled: false})
  }
  return result as typeof result & {timeWarp?:import('../core/editorPorts.js').Project['timeWarp'],postFx?:import('../core/editorPorts.js').Project['postFx'],cameraTrack?:{keys:unknown[]}}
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
  meteor: {lead: 'blk-inferno-plume', impact: 'blk-crater-burst', wave: 'blk-shockwave-ring'},
  // Only the summoned phoenix gets here, the angelic strike has a block of its own.
  special: {lead: 'blk-inferno-plume', impact: 'blk-crater-burst', wave: 'blk-shockwave-ring'}
}

export function combatToCreativeDoc(combatCfg:{type?:string,variant?:string,colors?:string[],count?:number,seed?:number,protector?:number|boolean,defenses?:string[]} = {}) {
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
  const falls = combatCfg.type === 'meteor' || combatCfg.type === 'special'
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
      motion: falls || ['orb', 'wave'].includes(combatCfg.type)
        ? {
            mode: falls ? 'linear' : 'arc',
            from: falls ? [-1.5, 5.5, -1.8] : [0, 1.2, -2.0],
            to: [0, falls ? 0.1 : 1.1, 2.2],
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
