import {restoredIds,studyIds,isRestored} from './restored.js'
import {effects,packKeyOf,categoryKeyOf,idOfKey} from './collection.js'
import {allPacks,packOf,searchOf} from '../core/registry.js'
import {names,category} from '../i18n/lang.js'
import {contacts} from '../engine/events/index.js'

// A renderer family can have any number of variations. Search always indexes
// the original records so old project IDs still open the exact recipe.
// Card groups, references, themes, families and tags come from the pack
// and kind descriptors (search); a record without a group is its own card.
const packSearch=e=>packOf(packKeyOf(e))?.search??{}
export const isArsenal=e=>!!searchOf(e).arsenal?.(e)
export function groupKey(e){
  const group=packSearch(e).group
  return group?group(e):e.id
}
export const isCollection=e=>!!packSearch(e).collection
export const references=allPacks().filter(p=>p.search?.reference).map(p=>[p.key,...p.search.reference])
// Thematic shelves classify the complete series once. Technique filters
// may overlap: a shield may intercept an arrow and then launch a counter.
const themes=[['blades','Swords & Martial Arts'],['sieges','Arsenals & Warfare'],['arcane','Spells & Rituals'],['elements','Elements & Nature'],['shadows','Mind & Shadow'],['heroes','Powers & Summons']]
export const collectionThemes=themes.map(([key,label])=>[key,label,allPacks()
  .filter(p=>p.search?.theme?.[0]===key).sort((a,b)=>a.search.theme[1]-b.search.theme[1]).map(p=>p.key)])
const themeIndex=new Map(collectionThemes.flatMap(([key,,kinds])=>kinds.map(k=>[k,key])))
const mechanics=[
  ['defense','Shields & defense',/\b(?:shield|ward|barrier|defen[cs]|protect|intercept|block|guard|aegis|armou?r|bulwark|bastion|parry|reflect|dome|rampart|wall)/],
  ['ranged','Projectiles & volleys',/\b(?:arrow|dart|bolt|shot|projectile|volley|salvo|barrage|archer|missile|fireball|lance|spear|cannon|javelin|bow|throw|hur[lt]|shuriken|quiver)/],
  ['cuts','Blades & weapons',/\b(?:blade|slash|cleav|sword|katana|dagger|sickle|cut|axe|scythe|saber|sabre|hammer|weapon|claw|fang|talon|strike|steel|thrust)/],
  ['beams','Beams & lightning',/\b(?:beam|ray|laser|column|lightning|thunder|electric|discharge|plasma|charged|spark|zap|ionis|ioniz)/],
  ['impact','Blasts & tremors',/\b(?:blast|impact|explosion|explod|rupture|detonat|shock|shockwave|seismic|quake|crash|crater|erupt|smash|burst|tremor)/],
  ['portals','Portals & space',/\b(?:portal|rift|void|teleport|warp|dimension|gateway|gate|tunnel|singularity|gravit|wormhole|orbit|eclipse|cosmi|black hole|time|starfield)/],
  ['seals','Runes & circles',/\b(?:rune|runic|seal|sigil|glyph|incantation|ritual|mandala|circle|ring|inscription|chant|script|spellbook)/],
  ['aura','Auras & summons',/\b(?:wing|aura|summon|feather|heal|halo|empower|angel|spirit|apparition|reviv|wraith|familiar|phantom|spectr|dragon|wolf|beast|necrom|bless|shadow)/],
  ['flow','Vortices & waves',/\b(?:water|tide|wave|vortex|whirl|tornado|storm|spiral|cyclone|eddy|eddies|foam|spray|splash|typhoon|breaker|twister|current|gust|wind|swirl|helix)/],
  ['motion','Motion & trails',/\b(?:ribbon|dash|edge|trail|wake|speed|thread|needle|streak|afterimage|sweep|swing|trace|brush|stroke|weave|speed|zigzag|chain|taut|arc|curve|flank)/],
  ['heat','Fire & smoke',/\b(?:fire|ember|flame|heat|burn|ash|inferno|smoke|hot|molten|lava|blaze|vapor|mist|magma|scorch|incandescent)/],
  ['growth','Growth & crystals',/\b(?:growth|bloom|flower|petal|blossom|leaf|leaves|root|tree|spore|branch|lotus|seed|crystal|thorn|vine|forest|briar|frost|ice|shard|glacier)/]
]
export const techniques=[...mechanics.map(row=>row.slice(0,2)),['other','Other techniques']]
const techIndex=new WeakMap()
export function techniqueKeys(e){
  if(!techIndex.has(e)){
    const [label,description]=names(e)
    const input=[label,description,e.cues,e.sequence?.join?.(' '),e.source,e.flight,e.impact].filter(Boolean).join(' ').toLowerCase()
    const keys=mechanics.filter(row=>row[2].test(input)).map(row=>row[0])
    if(!keys.length)keys.push('other')
    techIndex.set(e,keys)
  }
  return techIndex.get(e)
}
const refs=new Map(references.map(([k,...tags])=>[k,tags.join(' ')]))
const leadFeaturedKeys=['electric:summit-thunderstorm','electric:vertical-lightning','combinations:falcon-downpour','siege:pike-wall','electric:conductor-chain']
const tailFeaturedKeys=[
  'judgment:judgment-from-heaven','bolide:heart-of-the-asteroid','siege:aegis-reversal','conflux:clash-of-tides',
  'fracture:firmament-cleaver','vault:kings-prism','combinations:cliff-hail','tide:breaking-swell',
  'classic:town-portal','combinations:siege-wedge','combinations:comet-braid','combinations:storm-bodkins',
  'tide:throat-of-the-ocean','vault:trial-of-steel','bastion:thousand-scales','celestia:zenith-wings',
  'tide:splash-crown','rift:spatial-rift-andromeda','volley:golden-arsenal-x9','umbra:shadows-first-breath',
  'grimoire:amber-bastion','breath:rising-breaker','bastion:broken-sky','biome:heart-of-the-lightbloom',
  'ritual:red-star-oath','curse:weight-of-absence','duel:tempering-trial','prism:great-moth',
  'vault:final-investiture','mythos:twinheart-comet','spirit:lacquered-dusk','pyre:suspended-burst',
  'frontier:rook-wings','tempest:starbirth','gesture:falcon-dive','psyche:emotional-threshold',
  'babylon:zenith-awakening','bastion:dawn-crest','bastion:last-watch','bastion:atlantean-ring',
  'blade:moon-of-souls-eclipse','cataclysm:collision-of-steel','tracks:hiking-boots-embers','empower:blessing-amethyst',
  'classic:fire-tornado','classic:lightning-strike-2','elemental:tidal-braid-source','plumes:foundry-stack-thin-wisp',
  'blade:rock-splitter-iron','classic:wings-of-fire','classic:diving-splash','classic:abyssal-black-hole',
  'classic:hex-shield','classic:town-fountain','volley:volcanic-heart-x6','classic:campfire',
  'classic:giant-meteor','classic:flaming-slash','classic:ice-spike-chain','plumes:foundry-stack-squall',
  'empower:ascension-amber'
]
export const featuredIds=[...leadFeaturedKeys.map(idOfKey),...studyIds,...tailFeaturedKeys.map(idOfKey)]
const selected=new Set(featuredIds)
export const isNew=e=>!!packSearch(e).fresh
export const isCombined=e=>!!packSearch(e).combined
// Families gather kinds (search.families) and classic categories.
const familyCategories={
  weather:['weather','wind-pollen'],fluids:['water-fluids','water-blood-poison'],electric:['lightning'],
  fire:['fire-lava'],elements:['fire-lava','ice-frost','lightning','earth-nature'],
  spells:['arcane-magic','light-healing','shadow-void'],encounters:['melee-combat','hits-impacts','ranged-weapons'],
  aura:['status-effects-auras'],finishers:['ultimates-bosses-loot']
}
const family=key=>e=>!!searchOf(e).families?.includes(key)||!!familyCategories[key]?.includes(categoryKeyOf(e))
// A family is a browsing shortcut. These may overlap, e.g. every siege is
// also a combination. Counts refer to grouped cards rather than raw recipes.
const families={
  all:()=>true,restored:isRestored,new:isNew,collections:isCollection,combined:isCombined,
  featured:e=>selected.has(e.id),classic:e=>packKeyOf(e)==='classic',
  ...Object.fromEntries(['gates','weather','bastion','fluids','electric','fire','elements','spells','encounters','aura','finishers'].map(k=>[k,family(k)]))
}
const buckets=new Map(),normal=new Map()
const fold=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'./-]/g,'')
for(const e of effects){
  const key=groupKey(e)
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(e)
}
export const variations=e=>buckets.get(groupKey(e))||[e]
function unique(array){
  const seen=new Set()
  return array.filter(e=>{
    if(!e)return false
    const key=groupKey(e)
    if(seen.has(key))return false
    seen.add(key);return true
  })
}
const byID=new Map(effects.map(e=>[e.id,e]))
const arranged=[...featuredIds.map(id=>byID.get(id)).filter(Boolean),...effects.filter(e=>!selected.has(e.id))]
export const cards=unique(arranged)
const positions=new Map(cards.map((e,i)=>[groupKey(e),i]))
export function nextID(id,step){
  const index=positions.get(groupKey(byID.get(id)))
  return cards[(index+step+cards.length)%cards.length].id
}
// Keep the full set of variants in each source. Deduplicating *after* filtering
// preserves exact count searches, favourite variants and recent order.
const sources=new Map([['all',arranged],['restored',restoredIds.map(id=>byID.get(id)).filter(Boolean)]])
export function sourceFor(group,favorites=new Set(),recent=[]){
  if(group==='favorites')return arranged.filter(e=>favorites.has(e.id))
  if(group==='recent')return recent.map(id=>byID.get(id)).filter(Boolean)
  if(!sources.has(group)){
    const match=Object.hasOwn(families,group)?families[group]:e=>e.kind===group
    sources.set(group,arranged.filter(match))
  }
  return sources.get(group)
}
const totals=new Map([['all',cards.length]])
export function cardCount(group,favorites,recent){
  if(group==='favorites'||group==='recent')return unique(sourceFor(group,favorites,recent)).length
  if(!totals.has(group))totals.set(group,unique(sourceFor(group)).length)
  return totals.get(group)
}
function searchable(e){
  if(!normal.has(e.id)){
    normal.set(e.id,fold([
      e.name,e.short,category(e.cat),e.inspiration,e.element,
      refs.get(e.kind),e.influence,e.kind,searchOf(e).tags,e.keywords,
      isNew(e)?'cinematic trailer epic impact new':'',
      searchOf(e).words?.(e)??'',
      isRestored(e)?'comparison before after':'',
      isCombined(e)?'combined combination combos':'',
      packSearch(e).words??'',
      isArsenal(e)?'golden arsenal royal swords blades':'',
      e.shieldMode==='still'?'static':e.loop?'loop':'one-shot',
      e.count?'x'+e.count+' volley projectiles':'',e.scaleTag,e.pattern
    ].join(' ')))
  }
  return normal.get(e.id)
}
export const filters=()=>({group:'all',cat:'all',element:'all',size:'all',mode:'all',count:'all',series:'all',influence:'all',cue:'all',theme:'all',technique:'all'})
export const playback=e=>e.shieldMode==='still'?'still':e.loop?'loop':'once'

// The cue filter uses the same timed contacts as the director. Only build
// this index on demand, per look, since the four renderers can differ.
const cues=new Map()
function matchesCue(e,cue,style){
  const key=style+'-'+e.id
  if(!cues.has(key)){
    const preset={...e,style,seed:e.id,rate:1}
    const events=contacts(preset)
    const tags=new Set(events.map(hit=>hit.type))
    if(events.length)tags.add('any')
    if(events.length>1)tags.add('multi')
    cues.set(key,tags)
  }
  return cues.get(key).has(cue)
}
const bases={electricBase:'electric',fireBase:'kiln'}
function seriesMatch(e,key){
  if(!key||key==='all')return true
  // Base series of a family page: everything except its new kind.
  if(Object.hasOwn(bases,key))return e.kind!==bases[key]
  if(key==='waterBase')return familyCategories.fluids.includes(categoryKeyOf(e))
  const own=searchOf(e).series?.[key]
  return own?own(e):e.kind===key
}
export function queryCards(f,query='',favorites=new Set(),recent=[],style='cinematic'){
  const q=fold(query.trim()).replace(/^#/,''),numeric=/^\d+$/.test(q),words=q.split(/\s+/)
  if(numeric)return [byID.get(+q)].filter(Boolean)
  const source=sourceFor(f.group,favorites,recent)
  return unique(source.filter(e=>
    seriesMatch(e,f.series)&&
    (!f.theme||f.theme==='all'||themeIndex.get(e.kind)===f.theme)&&
    (!f.technique||f.technique==='all'||techniqueKeys(e).includes(f.technique))&&(f.influence==='all'||f.influence===e.influence)&&
    (f.mode==='all'||f.mode===playback(e))&&(f.cat==='all'||+f.cat===e.cat)&&
    (f.element==='all'||f.element===e.element)&&(f.size==='all'||f.size===e.scaleTag)&&
    (f.count==='all'||f.count==='any'&&e.count||e.count===+f.count)&&
    (!q||words.every(w=>searchable(e).includes(w)))&&
    (!f.cue||f.cue==='all'||matchesCue(e,f.cue,style))))
}
