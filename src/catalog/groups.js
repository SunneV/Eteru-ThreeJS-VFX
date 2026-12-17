import {restoredIds,studyIds,isStudy,isRestored} from './restored.js'
import {effects} from './collection.js'
import {names,category} from '../i18n/lang.js'
import {contacts} from '../engine/events/index.js'

// A renderer family can have any number of variations. Search always indexes
// the original records so old project IDs still open the exact recipe.
const sizes={plumes:8,cataclysm:12,elemental:10,blade:10,tracks:10,rift:10,empower:8}
export const isArsenal=e=>e.kind==='volley'&&[12,20,29].includes(e.variant)
export function groupKey(e){
  if(e.id>2700||e.id<=1000)return e.id
  if(e.kind==='volley')return isArsenal(e)?'arsenal':'v'+e.variant
  return e.kind+Math.floor(e.variant/sizes[e.kind])
}
export const isCollection=e=>e.cat>=29&&e.cat<=46
export const references=[
  ['vault','Relic Vault','Relics · Seals & Blades','vault seal blade'],
  ['spirit','Spirit Blades','Calligraphy · Swordplay','spirit blade calligraphy'],
  ['biome','Living Biomes','Elements · Bioluminescence','elements bioluminescence'],
  ['frontier','Vanguard Combat','Momentum · Heavy Strikes','impact momentum'],
  ['celestia','Celestial Wings','Wings · Radiant Light','wings light'],
  ['mythos','Arcane Summons','Summons · High Magic','summons magic'],
  ['gesture','Kinetic Gestures','Motion · Counters','motion counter'],
  ['grimoire','Ancient Grimoire','Circles · Beam Arrays','grimoire beams magic'],
  ['curse','Cursed Seals','Dark Sigils · Domains','cursed energy dark domain'],
  ['pyre','Pyrokinesis','Flame · Ignition','pyrokinesis fire flame'],
  ['prism','Neon Geometry','Prisms · Faceted Burst','neon geometry prism'],
  ['breath','Elemental Swordplay','Fluid Cuts · Forms','swordplay forms water fire'],
  ['tempest','High Sorcery','Storms · Elemental Craft','storms elemental magic'],
  ['psyche','Psychic Force','Telekinesis · Pressure','telekinesis psychic force'],
  ['umbra','Shadow Monarch','Shadows · Risen Blades','shadow blades spectral'],
  ['ritual','Grand Rituals','Incantations · Runes','ritual runes incantation'],
  ['duel','Spellblade Duels','Fencing · Elemental Clashes','fencing duel sword magic'],
  ['babylon','Astral Arsenal','Golden Gates · Blade Rain','golden arsenal portals blades']
]
// Thematic shelves classify the complete series once. Technique filters
// may overlap: a shield may intercept an arrow and then launch a counter.
export const collectionThemes=[
  ['blades','Swords & Martial Arts',['spirit','breath','duel']],
  ['sieges','Arsenals & Warfare',['vault','babylon','frontier']],
  ['arcane','Spells & Rituals',['grimoire','ritual','tempest']],
  ['elements','Elements & Nature',['biome','pyre','prism']],
  ['shadows','Mind & Shadow',['curse','psyche','umbra']],
  ['heroes','Powers & Summons',['gesture','celestia','mythos']]
]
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
export const featuredIds=[4785,4786,4549,4662,4792,...studyIds,4561,4601,4641,4681,4721,2733,4554,4546,859,4550,4552,4556,4541,2746,4504,3101,4545,2501,1209,4101,3401,3801,4540,2901,4201,3501,4301,3703,2800,3201,2801,3651,3090,4000,3303,4001,4401,4502,4503,4517,2250,1510,2301,2585,412,501,1741,1301,1981,433,44,965,802,171,1016,203,411,269,462,1308,2645]
const selected=new Set(featuredIds)
export const isNew=e=>e.kind==='breaker'||isStudy(e)||e.kind==='electric'||e.id>=4561&&e.id<=4760
export const isCombined=e=>e.cat===49||e.cat===52||e.cat===53
// A family is a browsing shortcut. These may overlap, e.g. every siege is
// also a combination. Counts refer to grouped cards rather than raw recipes.
const families={
  all:()=>true,restored:isRestored,new:isNew,collections:isCollection,combined:isCombined,
  featured:e=>selected.has(e.id),classic:e=>e.id<=1000,
  gates:e=>e.kind==='portal'||e.kind==='rift',
  weather:e=>e.cat===1||e.cat===2,
  bastion:e=>['bastion','aureole','shield'].includes(e.kind),
  fluids:e=>e.kind==='breaker'||e.kind==='current'||e.kind==='tide'||e.cat===3||e.cat===12,
  electric:e=>e.kind==='electric'||e.kind==='bolt'||e.cat===10,
  fire:e=>e.kind==='kiln'||e.kind==='flame'||e.cat===8,
  elements:e=>e.kind==='kiln'||e.cat>=8&&e.cat<=11,
  spells:e=>e.cat>=13&&e.cat<=15,
  encounters:e=>e.cat>=5&&e.cat<=7,
  aura:e=>e.cat===18,finishers:e=>e.cat===19
}
const familyTags={
  electric:'electricity thunder lightning current arc bolt discharge',
  aureole:'golden dome barrier ward shield runes light sigils',
  current:'water ribbons drop whirlpool splash vortex',
  kiln:'fire smoke embers flame inferno',
  judgment:'sky judgment heavenly beam incantation spell circle ray charge',
  bolide:'meteor meteorite asteroid cosmic orbital descent space comet',
  siege:'siege defense defence attack barrage shield',
  conflux:'elemental clashes element clash collision reactions',
  fracture:'spacetime rift dimensional fractures time warp',
  empower:'buff power up boost empower'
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
      refs.get(e.kind),e.influence,e.kind,familyTags[e.kind],e.keywords,
      isNew(e)?'cinematic trailer epic impact new':'',
      e.kind==='kiln'?(e.variant<6?'orb sphere':'wind hearth'):'',
      isRestored(e)?'comparison before after':'',
      isCombined(e)?'combined combination combos':'',
      e.cat===49?'arrows projectile shield impact barrier':'',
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
function seriesMatch(e,key){
  if(!key||key==='all')return true
  if(key==='electricBase')return e.kind!=='electric'
  if(key==='waterBase')return e.cat===3||e.cat===12
  if(key==='fireBase')return e.kind!=='kiln'
  if(key==='plasma')return e.kind==='kiln'&&e.variant<6
  if(key==='hearth')return e.kind==='kiln'&&e.variant>=6
  return e.kind===key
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
