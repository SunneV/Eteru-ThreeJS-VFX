// Numeration and titles for the 1,000 original VFX presets.
import {takeOf} from '../core/forms.js'
import {legacyOverrides} from './legacyOverrides.js'
import {worldCategories} from './legacyWorld.js'
import {combatCategories} from './legacyCombat.js'
import {elementsCategories} from './legacyElements.js'
import {magicCategories} from './legacyMagic.js'
import {eventsCategories} from './legacyEvents.js'

const groups=[...worldCategories,...combatCategories,...elementsCategories,...magicCategories,...eventsCategories]
export const categories=groups.map(group=>group.category)

const palettes = {
  gold: 'dc7317 ffc52b fffff1', light: 'e0aa53 fff095 ffffff', fire: 'ee3412 ff9317 fff6a1',
  lava: '600a0b f54007 ffa616', ice: '3977cc 76e1ff f9fffa', water: '1773ce 23c7fa e6ffff',
  wind: '4f96b7 bae9ee ffffff', bolt: '424af5 6dcdff ffffff', storm: '262553 8583cb e5f6ff',
  earth: '583528 a47749 f0c78a', stone: '504a46 908780 e7d6b7', sand: 'b17d45 ecbc71 ffe4ae',
  wood: '6a351c b36d2e fcbe69', leaf: '297439 84c927 e9ff66', mint: '008471 46e99c d2ffef',
  acid: '588a08 abf90d fcff8c', venom: '29480f 6dd020 c5ff59', rose: 'a51842 f04b7c ffc7b8',
  blood: '46050d a40e18 f94b47', red: '980b1c ff3523 ffb976', shadow: '181524 592385 bc7eff',
  void: '0d0915 351769 9258ee', arcane: '6831de c25bff ffcaff', cosmos: '37238e 6952ef fca7ff',
  soul: '16758d 52fcdc e0ffff', metal: '536482 acc9d8 ffffff', white: '9dbac9 e8f7ff ffffff',
  bone: '83777a d8bb93 fff4de', ash: '27232b 6d6770 b4a99e', amber: 'ae3a0d f69220 ffef95',
  cyan: '02719b 07e3ef edffff', ocean: '073a78 009ea7 afffe8', jade: '115638 14ae68 b3ff78',
  blue: '2320b5 3886ff a5f8ff', violet: '5212a9 9855fa eeb5ff', pink: 'cc338f fd81c0 ffeaff',
  rainbow: 'ff4545 fddb3b 42e7fb', colliding: '0e184b 4270ff ddfbff'
}

const scale = [0, .55, .68, .8, .9, 1, 1.05, 1.12, 1.2, 1.25]

const paletteColors=Object.fromEntries(Object.entries(palettes).map(([name,value])=>[name,value.split(' ').map(c=>'#'+c)]))
const extraFields=new Set(['fieryFilm','form','hearthCandle','hearthFuel','hotGlow','phases','shieldMode','sink','wardRestore','whirlpoolRig'])

// One row per preset. Motion, palette, size/energy (1–9), layers, loop (0/1),
// element, duration, compact label, unabridged title, optional flags. `form`
// names the module of src/effects/forms that draws the preset; the time that
// it needs before and after its take is added to the duration of the row.
function decodePreset(line, id, cat) {
  const [recipe, name, extras] = line.split('|')
  const [kind, palette, levels, layers, loopFlag, element, duration, ...words] = recipe.split(' ')
  const size = scale[levels[0]]
  const entry = {
    id, name, short: words.join(' '), cat, kind,
    colors: paletteColors[palette].slice(),
    size, energy: .375 + .125 * Number(levels[1]),
    mods: layers === '-' ? [] : layers.split(','),
    loop: loopFlag === '1', element, duration: Number(duration),
    scaleTag: size <= .8 ? 'small' : size >= 1.12 ? 'epic' : 'medium',
    inspiration: 'Originals',
    ...legacyOverrides[id]
  }
  if (extras) {
    for (const pair of extras.split(',')) {
      const eq = pair.indexOf('='), k = pair.slice(0, eq), v = pair.slice(eq + 1)
      if(eq<1||!extraFields.has(k))throw Error('Unknown extra field on preset '+id+': '+k)
      if (k === 'phases') entry.phases = v.split(';').map(p => { const [t, l] = p.split(':'); return [Number(t), l] })
      else if (k === 'sink') entry.sink = Number(v)
      else entry[k] = v === '1' ? true : v
    }
  }
  if(entry.form){
    const {lead,tail}=takeOf(entry)
    entry.duration+=lead+tail
  }
  return entry
}

export const effects = []
for (const [cat, group] of groups.entries()) {
  const rows = group.rows.split('\n')
  // Prevent a misplaced row from shifting all subsequent saved IDs.
  if (rows.length !== 50) throw Error('Expected 50 original presets for ' + group.category)
  for (const line of rows) effects.push(decodePreset(line, effects.length + 1, cat))
}
