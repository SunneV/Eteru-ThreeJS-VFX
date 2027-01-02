// Paste customEffects(builtins) into src/catalog/custom.js to register new
// presets alongside the built-in catalog. Keep array order stable across edits,
// and use only declared parameters of the chosen kind (no per-ID conditionals).
export function customEffects(builtins) {
  const template = builtins.find(effect => effect.kind === 'volley')
  if (!template) throw new Error('Expected a volley template in builtins')

  const count = 5
  const interval = 0.085
  // Charge and travel duration of a single projectile plus intervals between shots.
  const baseDuration = template.duration - (template.count - 1) * template.interval
  const duration = Number((baseDuration + (count - 1) * interval).toFixed(3))

  const additions = [
    {
      ...template, // Preserve kind, cat, and declared volley parameters.
      short: 'Aurora over the Pass',
      name: 'Turquoise arrows twist into a helix and leave a wake of gold dust.',
      inspiration: 'Originals',
      element: 'Light',
      scaleTag: 'medium',
      palette: 'Aurora',
      colors: ['#142858', '#29d5cd', '#ffe6a3'],
      mods: ['motes'],
      count,
      interval,
      duration,
      pattern: 'helix',
      loop: false
    }
  ]

  // Custom IDs start after all built-in and pack effects.
  return additions.map((effect, i) => ({...effect, id: builtins.length + i + 1}))
}

// Canonical eteru-vfx/1 component document equivalent (pure JSON, validated by
// src/core/document/validate.js and exported through src/api/).
export const auroraPassDoc = {
  format: 'eteru-vfx/1',
  level: 'composition',
  name: 'Aurora over the Pass',
  description: 'Turquoise arrows twist into a helix and leave a wake of gold dust.',
  taxonomy: {
    type: 'volley',
    role: 'attack',
    element: 'Light',
    scale: 'medium',
    playback: 'once',
    collection: 'Originals'
  },
  palette: ['#142858', '#29d5cd', '#ffe6a3'],
  duration: 2.2,
  loop: false,
  inputs: {
    palette: {type: 'palette', default: ['#142858', '#29d5cd', '#ffe6a3'], bind: ['palette']}
  },
  anchors: {origin: [0, 0, 0], target: [0, 0, 4]},
  layers: [
    {
      as: 'volley',
      effect: {
        level: 'effect',
        render: {
          kind: 'volley',
          params: {count: 5, interval: 0.085, pattern: 'helix', size: 1, energy: 1}
        }
      }
    },
    {as: 'motes', mod: true, effect: {level: 'effect', render: {kind: 'motes', params: {}}}}
  ]
}
