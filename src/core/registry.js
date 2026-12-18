// Kind and pack registry. A pack or a kind declares everything about itself
// in one descriptor; central code (engine, camera, catalog, editor) asks the
// registry and never compares kind names. See docs/EXTENDING.md.
//
// A kind is a renderer family (`vault`, `flame`, `volley`). A pack is a shelf
// of the catalog: a category label, its records and the kinds it brings. One
// kind may be filled by several packs (Combinations adds volley records),
// one pack may bring several kinds.

// Every field a kind descriptor may declare. Unknown fields fail at
// definition time, so a typo cannot silently fall back to the default.
export const kindFields={
  kind:'renderer name stored in records (`kind`) and in layer lists (`mods`)',
  // Rendering (engine/engine.js)
  render:'(group, recipe) => update(t, wx, wz): authored renderer used in every look',
  detailed:'classic kinds: renderer for the cinematic and natural looks',
  basic:'classic kinds: renderer for stylized and cartoon looks (default: the fallback kind)',
  detailedWhen:'(config) => true to use `detailed` in every look',
  upgrade:'(recipe) => renderer that replaces the main layer of reviewed recipes, or null',
  wetLens:'main layer gets the wet lens in Ice, Water and Arcane presets',
  loopRestart:'looping clock restarts at the loop point instead of carrying turbulence',
  windClock:'(state, t) => gust clock for windAt()',
  // Catalog (catalog/*)
  defaults:'record fields filled when missing',
  normalize:'(record) => void: catalog clean-up applied once to built-in records',
  duration:'(state, record) => seconds for an edited record',
  period:'(record, ctx) => emitter period of classic records in seconds',
  marks:'(state) => [[at, label]]: timeline marks before contacts and phases are read',
  phases:'[[at, label]]: default marks of one-shots',
  loopMarks:'false keeps `phases` for loops instead of quarter-cycle marks',
  cueStarts:'(state) => [onset fractions] of the named cues of one take',
  score:'{author(s, l), barrier, marks(s), ending, layered, direct(s, i, key, lines), trim, debris}: phase score, see catalog/score.js',
  search:'library data: tags, theme, reference, family filters, series',
  // Behaviour
  contacts:'(state) => [{at, type, power, span, x, y}]: timed physical contacts',
  camera:'director, storyboard and lens data, see engine/director.js and engine/storyboard.js',
  flat:'(ctx, recipe, t, wx, wz, kit) => void: 2D fallback drawing (kit: alpha, picture, state)',
  covers:'mod layers the main 2D plate already contains',
  look:'{light, glow, hot, fiery, steady, close, cycle}: scene light and film data, see engine/scene.js and engine/film.js',
  pick:'{active(s), limit, aim(s, x, y, uv) => [patch, at], surface(s, uv), flat(s, x, y)}: aiming by click',
  controls:'editor controls as data, rendered by ui/inspector.js and ui/controls.js'
}
export const packFields={
  key:'stable pack key, the `<pack>` part of `<pack>:<slug>` keys in ids.lock.json',
  label:'category label of the pack in the library',
  categories:'[{key, label}] when the pack fills several categories (default: one from key and label)',
  kinds:'kind descriptors the pack brings',
  catalog:'() => records of the pack',
  fallback:'kind descriptor for kinds nobody declared (old layer names)',
  layers:'[{key, build(node, recipe) => tick|null, main, supports(state)}]: shared layers the engine adds on top of every kind (main: only on the main layer)',
  search:'library shelf data: reference tags, collection theme'
}

function check(d,fields,what){
  for(const key of Object.keys(d))if(!Object.hasOwn(fields,key))throw Error(what+': unknown field `'+key+'`')
}
export function defineKind(d){
  if(typeof d?.kind!=='string'||!d.kind)throw Error('defineKind: `kind` is required')
  check(d,kindFields,'kind '+d.kind)
  return Object.freeze(d)
}
export function definePack(d){
  if(typeof d?.key!=='string'||!d.key)throw Error('definePack: `key` is required')
  check(d,packFields,'pack '+d.key)
  for(const k of d.kinds??[])if(!Object.isFrozen(k))throw Error('pack '+d.key+': kinds must come from defineKind()')
  return Object.freeze({...d,kinds:d.kinds??[]})
}

const kinds=new Map(),packs=[],byKey=new Map(),layers=[]
let fallback=Object.freeze({kind:'*'})
// Registration is done once by the composition root (src/kinds.js).
export function register(...list){
  for(const p of list){
    if(byKey.has(p.key))throw Error('pack '+p.key+' is registered twice')
    byKey.set(p.key,p);packs.push(p)
    if(p.fallback)fallback=p.fallback
    if(p.layers)layers.push(...p.layers)
    for(const k of p.kinds){
      if(kinds.has(k.kind))throw Error('kind '+k.kind+' is declared twice')
      kinds.set(k.kind,k)
    }
  }
}
export const kindOf=kind=>kinds.get(kind)??fallback
export const fallbackKind=()=>fallback
export const knownKind=kind=>kinds.has(kind)
export const allKinds=()=>[...kinds.values()]
export const allPacks=()=>packs
export const packOf=key=>byKey.get(key)
export const sharedLayers=()=>layers
export const sharedLayer=key=>layers.find(l=>l.key===key)
// Shorthands for the descriptor groups central code reads most.
const none=Object.freeze({})
export const cameraOf=s=>kindOf(s.kind).camera??none
export const lookOf=s=>kindOf(s.kind).look??none
export const searchOf=s=>kindOf(s.kind).search??none
export const controlsOf=s=>kindOf(s.kind).controls??none
export const scoreOf=s=>kindOf(s.kind).score??none
