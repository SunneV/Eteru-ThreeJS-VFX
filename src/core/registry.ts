// Kind and pack registry. A pack or a kind declares everything about itself
// in two descriptors; central code (engine, camera, catalog, editor) asks the
// registry and never compares kind names. See docs/EXTENDING.md.
//
// A kind is a renderer family (`vault`, `flame`, `volley`). A pack is a shelf
// of the catalog: a category label, its records and the kinds it brings. One
// kind may be filled by several packs (Combinations adds volley records),
// one pack may bring several kinds.
//
// The light descriptor (`defineKind`, `definePack`, registered by
// src/kinds.js) holds what the catalog, search, documents and editor panels
// need: records, params, timing, contacts, controls. The runtime descriptor
// (`defineRuntime`, `definePackRuntime`, registered by src/runtime.js) holds
// renderers, 2D drawings, camera rigs and scene light. Importing the catalog
// or the API therefore loads no renderer.

// Every field a light kind descriptor may declare. Unknown fields fail at
// definition time, so a typo cannot silently fall back to the default.
export const kindFields={
  kind:'renderer name stored in records (`kind`) and in layer lists (`mods`)',
  // Catalog (catalog/*)
  defaults:'record fields filled when missing',
  normalize:'(record) => void: catalog clean-up applied once to built-in records',
  duration:'(state, record) => seconds for an edited record',
  period:'(record, ctx) => emitter period of classic records in seconds',
  marks:'(state) => [[at, label]]: timeline marks before contacts and phases are read',
  phases:'[[at, label]]: default marks of one-shots',
  loopMarks:'false keeps `phases` for loops instead of quarter-cycle marks',
  cueStarts:'(state) => [onset fractions] of the named cues of one take',
  score:'{author(s, l), barrier, ward, marks(s), ending, layered, direct(s, i, key, lines), trim, debris}: phase score, see catalog/score.js',
  search:'library data: tags, theme, reference, family filters, series, study',
  // Behaviour
  preview:'Actor action or (record) => action, optional renderer-local launch coordinates',
  contacts:'(state) => [{at, type, power, span, x, y}]: timed physical contacts',
  controls:'editor controls as data, rendered by ui/inspector.js and ui/controls.js',
  // Document schema & component interface (eteru-vfx/1)
  params:'parameter JSON Schema properties {name: {type, minimum?, maximum?, enum?, default?, description?, ...}} for render.params',
  interface:'component interface {inputs, anchors, events, actions} declared by this kind'
}
// Every field a runtime kind descriptor may declare (src/runtime.js).
export const runtimeFields={
  kind:'kind the runtime belongs to (declared by a light descriptor)',
  // Rendering (engine/engine.js)
  render:'(group, recipe) => update(t, wx, wz): authored renderer used in every look',
  detailed:'classic kinds: renderer for the cinematic and natural looks',
  basic:'classic kinds: renderer for stylized and cartoon looks (default: the fallback kind)',
  detailedWhen:'(config) => true to use `detailed` in every look',
  upgrade:'(recipe) => renderer that replaces the main layer of reviewed recipes, or null',
  wetLens:'main layer gets the wet lens in Ice, Water and Arcane presets',
  loopRestart:'looping clock restarts at the loop point instead of carrying turbulence',
  windClock:'(state, t) => gust clock for windAt()',
  camera:'director, storyboard and lens data, see engine/director.js and engine/storyboard.js',
  flat:'(ctx, recipe, t, wx, wz, kit) => void: 2D fallback drawing (kit: alpha, picture, state)',
  covers:'mod layers the main 2D plate already contains',
  look:'{light, glow, hot, fiery, steady, close, cycle}: scene light and film data, see engine/scene.js and engine/film.js',
  pick:'{active(s), limit, aim(s, x, y, uv) => [patch, at], surface(s, uv), flat(s, x, y)}: aiming by click'
}
export const packFields={
  key:'stable pack key, the `<pack>` part of `<pack>:<slug>` keys in ids.lock.json',
  label:'category label of the pack in the library',
  categories:'[{key, label}] when the pack fills several categories (default: one from key and label)',
  kinds:'light kind descriptors the pack brings',
  catalog:'() => records of the pack',
  search:'library shelf data: reference tags, collection theme'
}
export const packRuntimeFields={
  key:'key of the light pack descriptor',
  kinds:'runtime kind descriptors of the pack',
  fallback:'runtime descriptor for kinds nobody declared (old layer names)',
  layers:'[{key, build(node, recipe) => tick|null, main, supports(state)}]: shared layers the engine adds on top of every kind (main: only on the main layer)'
}

function check(d,fields,what){
  for(const key of Object.keys(d))if(!Object.hasOwn(fields,key))throw Error(what+': unknown field `'+key+'`'+(Object.hasOwn(runtimeFields,key)&&fields===kindFields?' (a runtime field: declare it with defineRuntime)':''))
}
const validName=v=>typeof v==='string'&&v.length>0
export function defineKind(d){
  if(!validName(d?.kind))throw Error('defineKind: `kind` is required')
  check(d,kindFields,'kind '+d.kind)
  return Object.freeze(d)
}
export function definePack(d){
  if(!validName(d?.key))throw Error('definePack: `key` is required')
  check(d,packFields,'pack '+d.key)
  for(const k of d.kinds??[])if(!Object.isFrozen(k))throw Error('pack '+d.key+': kinds must come from defineKind()')
  return Object.freeze({...d,kinds:d.kinds??[]})
}
export function defineRuntime(d){
  if(!validName(d?.kind))throw Error('defineRuntime: `kind` is required')
  check(d,runtimeFields,'runtime '+d.kind)
  return Object.freeze(d)
}
export function definePackRuntime(d){
  if(!validName(d?.key))throw Error('definePackRuntime: `key` is required')
  check(d,packRuntimeFields,'pack runtime '+d.key)
  return Object.freeze({...d,kinds:d.kinds??[]})
}

const kinds=new Map(),packs=[],byKey=new Map(),runtimes=new Map(),layers=[],loaded=new Set()
const loaders=new Map(),kindOwner=new Map(),inflight=new Map()
const none=Object.freeze({})
let fallback=Object.freeze({kind:'*'}),runtimeFallback:Readonly<{kind:string,basic?:(...args:never[])=>unknown}>=Object.freeze({kind:'*'}),ready=false
// Light registration is done once by the composition root src/kinds.js.
export function register(...list){
  for(const p of list){
    if(byKey.has(p.key))throw Error('pack '+p.key+' is registered twice')
    byKey.set(p.key,p);packs.push(p)
    for(const k of p.kinds){
      if(kinds.has(k.kind))throw Error('kind '+k.kind+' is declared twice')
      kinds.set(k.kind,k)
      kindOwner.set(k.kind,p.key)
    }
  }
}
export function registerLoader(key,kindList,load){
  loaders.set(key,load)
  for(const k of kindList)kindOwner.set(k,key)
}
const isPackRuntime=v=>v&&typeof v==='object'&&typeof v.key==='string'&&Array.isArray(v.kinds)
function collectRuntimes(mod){
  // Only containers can hold runtimes. Enumerating a shader string yields
  // one-character strings, each of which would enumerate itself forever.
  if(!mod||typeof mod!=='object')return []
  if(isPackRuntime(mod))return [mod]
  if(Array.isArray(mod))return mod.filter(isPackRuntime)
  const out=[]
  if(mod.default)out.push(...collectRuntimes(mod.default))
  for(const [k,v] of Object.entries(mod))if(k!=='default')out.push(...collectRuntimes(v))
  return out
}
export function isPackLoaded(key){return loaded.has(key)}
// An authored form redraws a single preset of a shared kind. Each one is a
// module of its own, loaded with the kind and layers of the record using it.
const formKey=name=>'form:'+name,forms=new Map()
export const kindsOf=record=>[record.kind,...(record.mods??[]),...(record.form?[formKey(record.form)]:[])]
// The same list for the render block of a document.
export const kindsOfRender=({kind,params})=>kindsOf({kind,form:params?.form})
export function registerForm(name,build){
  forms.set(name,build)
  loaded.add(formKey(name))
}
export function registerFormLoader(name,load){
  registerLoader(formKey(name),[formKey(name)],async()=>{registerForm(name,(await load()).default)})
}
export const formOf=name=>forms.get(name)
export function isKindLoaded(kind){
  return runtimes.has(kind)||loaded.has(kind)||(loaded.has('classic')&&!kindOwner.has(kind))
}
export function areKindsLoaded(list){
  if(!loaded.has('classic')&&loaders.has('classic'))return false
  for(const k of list)if(k&&!isKindLoaded(k))return false
  return true
}
export const packKeyForKind=kind=>kindOwner.get(kind)??'classic'
export async function ensurePack(key){
  if(!key||loaded.has(key))return
  if(inflight.has(key))return inflight.get(key)
  const load=loaders.get(key)
  if(!load)return
  const p=Promise.resolve(load()).then(mod=>{
    registerRuntime(...collectRuntimes(mod))
  }).finally(()=>inflight.delete(key))
  inflight.set(key,p)
  return p
}
export async function ensureKind(kind){
  const owner=packKeyForKind(kind)
  const jobs=[]
  if(loaders.has('classic')&&!loaded.has('classic'))jobs.push(ensurePack('classic'))
  if(owner&&owner!=='classic'&&!loaded.has(owner))jobs.push(ensurePack(owner))
  if(jobs.length)await Promise.all(jobs)
}
export async function ensureKinds(list){
  const need=new Set()
  if(loaders.has('classic')&&!loaded.has('classic'))need.add('classic')
  for(const kind of list??[]){
    if(!kind)continue
    const owner=packKeyForKind(kind)
    if(owner&&!loaded.has(owner))need.add(owner)
  }
  if(need.size)await Promise.all([...need].map(ensurePack))
}
export async function loadAllRuntimes(){
  const keys=[...loaders.keys()].filter(k=>!loaded.has(k))
  await Promise.all(keys.map(ensurePack))
}
// Heavy runtimes may be registered eagerly (src/runtime.js in Node/golden)
// or loaded on demand via dynamic loaders (src/loaders.js in browser/API).
export function registerRuntime(...list){
  for(const p of list){
    if(loaded.has(p.key))continue
    if(!byKey.has(p.key)&&p.key!=='*')throw Error('pack runtime '+p.key+' has no light descriptor')
    loaded.add(p.key)
    if(p.fallback)runtimeFallback=p.fallback
    if(p.layers)layers.push(...p.layers)
    for(const k of p.kinds){
      if(runtimes.has(k.kind))continue
      if(!kinds.has(k.kind))throw Error('runtime of kind '+k.kind+' has no light descriptor')
      runtimes.set(k.kind,k)
    }
  }
  ready=true
}
function need(){
  if(!ready)throw Error('Kind runtimes are not loaded: import src/runtime.js before rendering, drawing or directing an effect')
}
export const kindOf=kind=>kinds.get(kind)??fallback
export const knownKind=kind=>kinds.has(kind)
export const allKinds=()=>[...kinds.values()]
export const allPacks=()=>packs
export const packOf=key=>byKey.get(key)
export const runtimeReady=()=>ready
// Runtime parts: renderers, 2D drawing, camera, look, aiming, shared layers.
export const runtimeOf=kind=>{need();return runtimes.get(kind)??runtimeFallback}
export const fallbackRuntime=()=>{need();return runtimeFallback}
export const sharedLayers=()=>{need();return layers}
export const sharedLayer=key=>{need();return layers.find(l=>l.key===key)}
// Shorthands for the descriptor groups central code reads most.
export const cameraOf=s=>runtimeOf(s.kind).camera??none
export const lookOf=s=>runtimeOf(s.kind).look??none
export const searchOf=s=>kindOf(s.kind).search??none
export const controlsOf=s=>kindOf(s.kind).controls??none
export const scoreOf=s=>kindOf(s.kind).score??none
export const paramsOf=arg=>kindOf(typeof arg==='string'?arg:arg.kind).params??none
export const interfaceOf=arg=>kindOf(typeof arg==='string'?arg:arg.kind).interface??none
