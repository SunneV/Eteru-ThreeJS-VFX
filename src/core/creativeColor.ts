// Perceptual OKLCH Smart Color Director for multi-layer VFX compositions.
// Pure core module: imports only core/color.js (0 layer or ratchet violations).
import {chords, hueOf, swatch} from './color.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const wrapHue = h => ((Math.round(h) % 360) + 360) % 360

export const COLOR_ROLES = ['auto', 'core', 'body', 'accent', 'smoke', 'void', 'locked']
export const DIRECTOR_MODES = ['harmony', 'duotone', 'blackbody', 'void']

export const CREATIVE_THEMES = [
  {key: 'solar-aureole', name: 'Solar Aureole', element: 'Light', mode: 'blackbody', primaryHue: 42, accentHue: 18, temperature: 0.25, contrast: 1.08, palette: ['#3b1706', '#ff9d1c', '#fff9c4']},
  {key: 'abyssal-eclipse', name: 'Abyssal Eclipse', element: 'Shadow', mode: 'void', primaryHue: 18, accentHue: 44, temperature: 0.1, contrast: 1.2, palette: ['#120617', '#e83e28', '#ffd269']},
  {key: 'cinder-forge', name: 'Cinder Forge', element: 'Fire', mode: 'blackbody', primaryHue: 24, accentHue: 48, temperature: 0.18, contrast: 1.05, palette: ['#2e0d08', '#f55314', '#ffe794']},
  {key: 'blue-plasma', name: 'Blue Plasma', element: 'Fire', mode: 'blackbody', primaryHue: 228, accentHue: 192, temperature: 0.55, contrast: 1.12, palette: ['#07193d', '#2b8cff', '#e6ffff']},
  {key: 'glacial-spire', name: 'Glacial Spire', element: 'Ice', mode: 'harmony', harmony: 'analog', primaryHue: 214, accentHue: 188, temperature: -0.22, contrast: 1.04, palette: ['#071f42', '#22b8ff', '#e4fcff']},
  {key: 'tempest-volt', name: 'Tempest Volt', element: 'Lightning', mode: 'duotone', primaryHue: 255, accentHue: 190, temperature: -0.1, contrast: 1.18, palette: ['#160d3d', '#7c52ff', '#d6fbff']},
  {key: 'golden-thunder', name: 'Golden Thunder', element: 'Lightning', mode: 'duotone', primaryHue: 52, accentHue: 218, temperature: 0.2, contrast: 1.15, palette: ['#2b1a05', '#ffb81c', '#fffbe0']},
  {key: 'jade-wind', name: 'Jade Wind', element: 'Wind', mode: 'harmony', harmony: 'analog', primaryHue: 158, accentHue: 98, temperature: -0.05, contrast: 1.0, palette: ['#062b22', '#22d98e', '#eafff2']},
  {key: 'sakura-gale', name: 'Sakura Gale', element: 'Wind', mode: 'duotone', primaryHue: 348, accentHue: 164, temperature: 0.08, contrast: 1.02, palette: ['#360f22', '#ff699b', '#fff0f6']},
  {key: 'blood-oath', name: 'Blood Oath', element: 'Shadow', mode: 'duotone', primaryHue: 8, accentHue: 195, temperature: 0.12, contrast: 1.18, palette: ['#1f0409', '#d91e36', '#ffd6dc']},
  {key: 'astral-lotus', name: 'Astral Lotus', element: 'Arcane', mode: 'duotone', primaryHue: 282, accentHue: 196, temperature: -0.08, contrast: 1.1, palette: ['#170936', '#9b4dff', '#d9f7ff']},
  {key: 'sumi-vermilion', name: 'Sumi-e & Vermilion', element: 'Fire', mode: 'void', primaryHue: 16, accentHue: 42, temperature: 0.15, contrast: 1.25, palette: ['#0d0d10', '#e3391e', '#ffebc2']},
  {key: 'prismatic-aurora', name: 'Prismatic Aurora', element: 'Arcane', mode: 'harmony', harmony: 'triad', primaryHue: 176, accentHue: 296, temperature: 0.0, contrast: 1.06, palette: ['#0c2238', '#2ad6c5', '#ffe6ff']},
  {key: 'eldritch-void', name: 'Eldritch Void', element: 'Shadow', mode: 'void', primaryHue: 292, accentHue: 152, temperature: -0.15, contrast: 1.22, palette: ['#090412', '#8f2eff', '#b8ffe3']},
  {key: 'molten-slag', name: 'Molten Slag', element: 'Earth', mode: 'blackbody', primaryHue: 19, accentHue: 46, temperature: 0.05, contrast: 1.16, palette: ['#1c0b07', '#d94111', '#ffd670']},
  {key: 'celestial-azure', name: 'Celestial Azure', element: 'Water', mode: 'duotone', primaryHue: 206, accentHue: 48, temperature: -0.12, contrast: 1.08, palette: ['#041b38', '#0ea5e9', '#fff3c4']},
  {key: 'venom-alchemist', name: 'Venom Alchemist', element: 'Nature', mode: 'duotone', primaryHue: 128, accentHue: 292, temperature: 0.02, contrast: 1.12, palette: ['#0a240e', '#3be34f', '#f4ffd6']},
  {key: 'moonlit-silver', name: 'Moonlit Silver', element: 'Light', mode: 'harmony', harmony: 'mono', primaryHue: 224, accentHue: 200, temperature: -0.18, contrast: 1.06, palette: ['#141c2b', '#8aa6d6', '#f7fbff']},
  {key: 'sandstorm-gold', name: 'Sandstorm Gold', element: 'Earth', mode: 'harmony', harmony: 'analog', primaryHue: 36, accentHue: 18, temperature: 0.14, contrast: 0.96, palette: ['#2e1f0f', '#cfa15a', '#fff5dc']},
  {key: 'deep-tide', name: 'Deep Tide', element: 'Water', mode: 'harmony', harmony: 'split', primaryHue: 194, accentHue: 32, temperature: -0.14, contrast: 1.08, palette: ['#03182e', '#008fb3', '#ccfaff']},
  {key: 'starfall-rose', name: 'Starfall Rose', element: 'Arcane', mode: 'duotone', primaryHue: 332, accentHue: 52, temperature: 0.1, contrast: 1.1, palette: ['#2b0b21', '#f5428d', '#fff4bd']},
  {key: 'phoenix-feather', name: 'Phoenix Feather', element: 'Fire', mode: 'duotone', primaryHue: 26, accentHue: 184, temperature: 0.24, contrast: 1.14, palette: ['#300e08', '#ff6a1a', '#fff6b8']},
  {key: 'soul-lantern', name: 'Soul Lantern', element: 'Shadow', mode: 'duotone', primaryHue: 174, accentHue: 278, temperature: -0.16, contrast: 1.12, palette: ['#061f24', '#1cd4b8', '#e3fffb']},
  {key: 'obsidian-bolt', name: 'Obsidian Lightning', element: 'Lightning', mode: 'void', primaryHue: 265, accentHue: 50, temperature: 0.0, contrast: 1.24, palette: ['#090612', '#7338ff', '#ffe999']},
  {key: 'crystal-frost', name: 'Crystal Frost', element: 'Ice', mode: 'duotone', primaryHue: 200, accentHue: 318, temperature: -0.25, contrast: 1.08, palette: ['#0a2136', '#4cc9f0', '#f5fbff']},
  {key: 'verdant-briar', name: 'Verdant Briar', element: 'Nature', mode: 'harmony', harmony: 'analog', primaryHue: 142, accentHue: 68, temperature: 0.04, contrast: 1.02, palette: ['#0b2412', '#2eb85c', '#e9ffbf']},
  {key: 'crimson-katana', name: 'Crimson Katana', element: 'Fire', mode: 'duotone', primaryHue: 12, accentHue: 205, temperature: 0.16, contrast: 1.2, palette: ['#1a0508', '#f0293a', '#fff0e6']},
  {key: 'ashen-ruin', name: 'Ashen Ruin', element: 'Earth', mode: 'harmony', harmony: 'mono', primaryHue: 28, accentHue: 22, temperature: -0.05, contrast: 0.94, palette: ['#1c1d21', '#7c828d', '#f2f4f7']}
]

const ROLE_PATTERNS: [string, RegExp][] = [
  ['void', /(singularity|eclipse|void|black-sun|abyss|umbra)/i],
  ['smoke', /(smoke|plume|dust|ash|soot|mist|cloud|debris|fracture|crater|rock)/i],
  ['accent', /(spark|arc|lightning|bolt|runic|rune|ring|seal|zodiac|star|glint|glyph|flare|flash)/i],
  ['core', /(core|orb|beam|sun|solar|lance|laser|heart|pulse|charge)/i]
]

export function inferColorRole(rendererName = '', layerName = '') {
  const token = `${rendererName} ${layerName}`
  for (const [role, rx] of ROLE_PATTERNS) {
    if (rx.test(token)) return role
  }
  return 'body'
}

export function normalizeColorDirector(spec, fallbackPalette = ['#201438', '#ff7722', '#fff4d0']) {
  const baseHue = hueOf(fallbackPalette?.[1] ?? '#ff7722')
  const mode = DIRECTOR_MODES.includes(spec?.mode) ? spec.mode : 'harmony'
  const harmony = Object.hasOwn(chords, spec?.harmony) ? spec.harmony : 'analog'
  return {
    enabled: spec?.enabled !== false,
    mode,
    harmony,
    primaryHue: wrapHue(spec?.primaryHue ?? baseHue),
    accentHue: wrapHue(spec?.accentHue ?? (baseHue + 168)),
    temperature: clamp(Number(spec?.temperature ?? 0) || 0, -1, 1),
    contrast: clamp(Number(spec?.contrast ?? 1) || 1, 0.6, 1.5),
    saturation: clamp(Number(spec?.saturation ?? 1) || 1, 0.15, 1.6),
    theme: typeof spec?.theme === 'string' ? spec.theme : ''
  }
}

export function resolveRolePalette(directorSpec, role = 'body', fallbackPalette = ['#201438', '#ff7722', '#fff4d0'], rendererName = '', layerName = '') {
  if (role === 'locked' || !directorSpec || directorSpec.enabled === false) {
    return [...fallbackPalette]
  }
  const d = normalizeColorDirector(directorSpec, fallbackPalette)
  const effectiveRole = role === 'auto' || !COLOR_ROLES.includes(role)
    ? inferColorRole(rendererName, layerName)
    : role

  const tempShift = d.temperature * 24
  const cMul = d.saturation
  const k = d.contrast
  const hMain = wrapHue(d.primaryHue + tempShift * 0.45)
  const angles = chords[d.harmony] || chords.analog

  const hAccent = d.mode === 'duotone'
    ? wrapHue(d.accentHue)
    : d.mode === 'blackbody'
      ? wrapHue(hMain + 26 + tempShift * 0.6)
      : wrapHue(hMain + (angles[2] || 42))

  if (effectiveRole === 'void' || (d.mode === 'void' && effectiveRole === 'core')) {
    const rimHue = d.mode === 'duotone' ? hAccent : hMain
    return [
      swatch(clamp(0.12 / k, 0.06, 0.2), 0.045 * cMul, wrapHue(hMain - 18)),
      swatch(clamp(0.62 * k, 0.45, 0.78), 0.215 * cMul, rimHue),
      swatch(clamp(0.94 * k, 0.84, 0.985), 0.115 * cMul, wrapHue(rimHue + 18))
    ]
  }

  if (effectiveRole === 'smoke') {
    const coolShadow = wrapHue(hMain - 28 - tempShift * 0.5)
    return [
      swatch(clamp(0.18 / k, 0.1, 0.28), 0.032 * cMul, coolShadow),
      swatch(0.44, 0.058 * cMul, wrapHue(hMain - 10)),
      swatch(clamp(0.76 * k, 0.62, 0.88), 0.085 * cMul, wrapHue(hMain + 14))
    ]
  }

  if (effectiveRole === 'accent') {
    return [
      swatch(clamp(0.32 / k, 0.18, 0.44), 0.155 * cMul, wrapHue(hAccent - 24)),
      swatch(0.73, 0.21 * cMul, hAccent),
      swatch(clamp(0.955 * k, 0.88, 0.99), 0.095 * cMul, wrapHue(hAccent + 16))
    ]
  }

  if (effectiveRole === 'core') {
    const hotTip = d.mode === 'blackbody' ? wrapHue(hMain + 32 + d.temperature * 20) : wrapHue(hMain + (angles[2] || 24) * 0.5)
    return [
      swatch(clamp(0.40 / k, 0.24, 0.52), 0.175 * cMul, wrapHue(hMain + (angles[0] || -28) * 0.6)),
      swatch(0.76, 0.215 * cMul, hMain),
      swatch(clamp(0.972 * k, 0.91, 0.995), 0.072 * cMul, hotTip)
    ]
  }

  // Default 'body' role
  if (d.mode === 'blackbody') {
    return [
      swatch(clamp(0.31 / k, 0.16, 0.44), 0.16 * cMul, wrapHue(hMain - 22)),
      swatch(0.69, 0.21 * cMul, hMain),
      swatch(clamp(0.935 * k, 0.85, 0.985), 0.115 * cMul, wrapHue(hMain + 26 + tempShift * 0.5))
    ]
  }
  return [
    swatch(clamp(0.34 / k, 0.18, 0.46), 0.165 * cMul, wrapHue(hMain + angles[0])),
    swatch(0.70, 0.20 * cMul, hMain),
    swatch(clamp(0.928 * k, 0.84, 0.985), 0.122 * cMul, wrapHue(hMain + angles[2]))
  ]
}

const parseRgb = hex => {
  const n = parseInt(String(hex || '#ffffff').replace('#', ''), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const toHex = (r, g, b) => '#' + [r, g, b]
  .map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'))
  .join('')

// Analytic Color-over-Lifetime shift (u in 0..1, decayShift in -1..1).
// Positive decayShift cools and dims embers toward soot/ash near u = 1;
// negative decayShift ignites from dark shadow toward a bright climax.
export function evolvePaletteAt(palette, u = 0, decayShift = 0) {
  if (!Array.isArray(palette) || palette.length < 3 || Math.abs(decayShift) < 1e-3) return palette
  const t = clamp(u, 0, 1)
  const amount = clamp(decayShift, -1, 1)
  const h1 = hueOf(palette[1])
  if (amount > 0) {
    const coolProgress = t * t * amount
    const target = [
      swatch(0.14, 0.03, wrapHue(h1 - 34)),
      swatch(0.38, 0.07, wrapHue(h1 - 22)),
      swatch(0.66, 0.09, wrapHue(h1 - 12))
    ]
    return palette.map((hex, i) => {
      const a = parseRgb(hex), b = parseRgb(target[i])
      return toHex(
        a[0] + (b[0] - a[0]) * coolProgress,
        a[1] + (b[1] - a[1]) * coolProgress,
        a[2] + (b[2] - a[2]) * coolProgress
      )
    })
  }
  const ignite = (1 - t) * Math.abs(amount)
  const coldStart = [
    swatch(0.12, 0.04, wrapHue(h1 - 40)),
    swatch(0.36, 0.10, wrapHue(h1 - 25)),
    swatch(0.64, 0.11, wrapHue(h1 - 10))
  ]
  return palette.map((hex, i) => {
    const a = parseRgb(hex), b = parseRgb(coldStart[i])
    return toHex(
      a[0] + (b[0] - a[0]) * ignite,
      a[1] + (b[1] - a[1]) * ignite,
      a[2] + (b[2] - a[2]) * ignite
    )
  })
}

export function generateColorVariations(directorSpec, fallbackPalette = ['#201438', '#ff7722', '#fff4d0']) {
  const base = normalizeColorDirector(directorSpec, fallbackPalette)
  const specs = [
    {label: 'Solar Warmth', director: {...base, mode: 'blackbody', primaryHue: wrapHue(base.primaryHue + 22), temperature: 0.32, contrast: 1.08}},
    {label: 'Deep Astral', director: {...base, mode: 'harmony', harmony: 'analog', primaryHue: wrapHue(base.primaryHue - 34), temperature: -0.22, contrast: 1.05}},
    {label: 'Anime Dual-Tone', director: {...base, mode: 'duotone', accentHue: wrapHue(base.primaryHue + 165), contrast: 1.16, saturation: 1.12}},
    {label: 'Void Eclipse', director: {...base, mode: 'void', accentHue: wrapHue(base.primaryHue + 36), contrast: 1.24}},
    {label: 'Triad Clash', director: {...base, mode: 'harmony', harmony: 'triad', contrast: 1.14, saturation: 1.15}},
    {label: 'Ethereal Mist', director: {...base, mode: 'harmony', harmony: 'split', saturation: 0.72, contrast: 0.92}}
  ]
  return specs.map(item => ({
    label: item.label,
    director: item.director,
    swatches: [
      ...resolveRolePalette(item.director, 'body', fallbackPalette).slice(0, 2),
      resolveRolePalette(item.director, 'accent', fallbackPalette)[1],
      resolveRolePalette(item.director, 'core', fallbackPalette)[2]
    ]
  }))
}

const STAGE_MOOD_DIRECTORS = {
  night: {mode: 'duotone', primaryHue: 28, accentHue: 206, temperature: 0.15, contrast: 1.16, saturation: 1.1},
  dusk: {mode: 'duotone', primaryHue: 196, accentHue: 34, temperature: -0.1, contrast: 1.14, saturation: 1.08},
  day: {mode: 'void', primaryHue: 262, accentHue: 38, temperature: -0.05, contrast: 1.22, saturation: 1.15},
  slate: {mode: 'blackbody', primaryHue: 36, accentHue: 188, temperature: 0.2, contrast: 1.12, saturation: 1.06},
  studio: {mode: 'harmony', harmony: 'triad', primaryHue: 190, accentHue: 320, temperature: 0, contrast: 1.08, saturation: 1.05},
  none: {mode: 'blackbody', primaryHue: 24, accentHue: 195, temperature: 0.18, contrast: 1.1, saturation: 1.08},
  cathedral: {mode: 'duotone', primaryHue: 44, accentHue: 212, temperature: 0.06, contrast: 1.16, saturation: 1.12},
  'dungeon-hall': {mode: 'duotone', primaryHue: 44, accentHue: 212, temperature: 0.12, contrast: 1.18, saturation: 1.12},
  'meadow-aqueduct': {mode: 'duotone', primaryHue: 198, accentHue: 24, temperature: -0.08, contrast: 1.16, saturation: 1.12}
}

export function stageMoodDirector(moodOrStage = 'night') {
  const preset = STAGE_MOOD_DIRECTORS[moodOrStage] || STAGE_MOOD_DIRECTORS.night
  const director = normalizeColorDirector(preset)
  return {
    director,
    palette: resolveRolePalette(director, 'body')
  }
}

// Extract a 5-role Smart Color Director configuration from raw RGBA8 image pixels.
export function extractDirectorFromPixels(rgba, width, height) {
  if (!rgba || !rgba.length) return stageMoodDirector('night')
  const totalPixels = Math.max(1, Math.floor(rgba.length / 4))
  const stride = Math.max(1, Math.floor(totalPixels / 2048))
  const bins = new Float64Array(36)
  const lumSum = new Float64Array(36)
  const countBin = new Uint32Array(36)

  for (let p = 0; p < totalPixels; p += stride) {
    const idx = p * 4
    const a = rgba[idx + 3] / 255
    if (a < 0.25) continue
    const r = rgba[idx] / 255, g = rgba[idx + 1] / 255, b = rgba[idx + 2] / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    const chr = max - min
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (chr < 0.06 || lum < 0.04 || lum > 0.97) continue
    const hex = toHex(r, g, b)
    const h = hueOf(hex)
    const bucket = Math.min(35, Math.floor(h / 10))
    const weight = chr * (0.4 + 0.6 * Math.sin(Math.PI * clamp(lum, 0.05, 0.95)))
    bins[bucket] += weight
    lumSum[bucket] += lum
    countBin[bucket]++
  }

  let bestBin = 2, bestScore = -1
  for (let i = 0; i < 36; i++) {
    if (bins[i] > bestScore) {
      bestScore = bins[i]
      bestBin = i
    }
  }
  const primaryHue = bestScore > 0 ? bestBin * 10 + 5 : 28

  let secondBin = (bestBin + 18) % 36, secondScore = -1
  for (let i = 0; i < 36; i++) {
    const dist = Math.min(Math.abs(i - bestBin), 36 - Math.abs(i - bestBin))
    if (dist < 4) continue
    if (bins[i] > secondScore) {
      secondScore = bins[i]
      secondBin = i
    }
  }
  const hasSecondary = secondScore > bestScore * 0.22
  const accentHue = hasSecondary ? secondBin * 10 + 5 : wrapHue(primaryHue + 165)
  const avgLum = countBin[bestBin] ? lumSum[bestBin] / countBin[bestBin] : 0.55
  const director = normalizeColorDirector({
    mode: hasSecondary ? 'duotone' : 'harmony',
    harmony: 'analog',
    primaryHue,
    accentHue,
    temperature: primaryHue < 85 || primaryHue > 315 ? 0.14 : -0.12,
    contrast: avgLum < 0.35 ? 1.18 : 1.06,
    saturation: 1.08
  })
  return {
    director,
    palette: resolveRolePalette(director, 'body')
  }
}
