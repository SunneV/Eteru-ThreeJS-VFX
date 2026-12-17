// Paste this function into src/catalog/custom.js if that file currently exports an empty
// array. Keep the array order stable across subsequent additions.
export function customEffects(builtins) {
  const arrow = builtins.find(effect => effect.id === 1001)
  if (arrow?.kind !== 'volley') throw new Error('Expected the volley recipe at #1001')

  const count = 5
  const interval = 0.085
  // Charge and travel duration of a single projectile plus intervals between shots.
  const baseDuration = arrow.duration - (arrow.count - 1) * arrow.interval
  const duration = Number((baseDuration + (count - 1) * interval).toFixed(3))

  const additions = [
    {
      ...arrow, // Preserve kind, cat, and projectile variant.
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
