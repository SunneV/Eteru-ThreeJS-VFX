import test from 'node:test'
import assert from 'node:assert/strict'
import {categories, effects, durationFor, timeMarks, patternNames} from '../src/catalog/collection.js'
import {
  cards, featuredIds, filters, groupKey, collectionThemes, techniques, techniqueKeys, isArsenal, isCollection, nextID, queryCards, references, variations
} from '../src/catalog/groups.js'
import {category, names} from '../src/i18n/lang.js'
import {visualActions} from '../src/catalog/visualActions.js'
import {packs} from '../src/packs/index.js'
import '../src/runtime.js'
import {kindOf,runtimeOf} from '../src/core/registry.js'
import {byId, keyOf, lookup} from '../src/catalog/identity.js'
import {audit, readLock} from '../scripts/ids.mjs'
import {packKeyOf, categoryKeys, categoryKeyOf, legacyCategory} from '../src/catalog/collection.js'
import {allKinds} from '../src/core/registry.js'
import {categoryArt} from '../src/ui/categoryArt.js'

// Released IDs are also used by saved projects, URL parameters and catalogs.
// Custom effects can follow the last built-in without renumbering existing rows.
const releases = [
  'vault', 'spirit', 'biome', 'frontier', 'celestia', 'mythos',
  'gesture', 'grimoire', 'curse', 'pyre', 'prism', 'breath',
  'tempest', 'psyche', 'umbra', 'ritual', 'duel', 'babylon', 'bastion', 'tide'
]

function validText(value, label) {
  assert.ok(typeof value === 'string' && value.trim().length > 0, label)
  assert.doesNotMatch(value, /\b(?:undefined|null|NaN)\b|\[object Object\]|\uFFFD/, label)
}

// Categories are string keys. The numeric `cat` of a record is only the
// legacy index that saved projects and filters still carry.
test('category keys are unique slugs and map both ways to the legacy index', () => {
  assert.equal(categoryKeys.length, categories.length)
  assert.equal(new Set(categoryKeys).size, categoryKeys.length)
  for (const [i, key] of categoryKeys.entries()) {
    assert.match(key, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.equal(legacyCategory(key), i)
  }
  for (const e of effects) assert.equal(legacyCategory(categoryKeyOf(e)), e.cat)
  for (const key of Object.keys(categoryArt)) assert.ok(categoryKeys.includes(key), key)
})

// Every record names a kind that a pack declares.
test('every record names a declared kind', () => {
  const declared = new Set(allKinds().map(d => d.kind))
  for (const e of effects) assert.ok(declared.has(e.kind), '#' + e.id + ' ' + e.kind)
})

// ids.lock.json is append-only: IDs and keys are never changed, reused or
// removed. New records are added with node scripts/ids.mjs --append.
test('catalog IDs and keys equal ids.lock.json exactly', async () => {
  const lock = readLock()
  const {problems, missing} = await audit(lock)
  assert.deepEqual(problems, [])
  assert.deepEqual(missing.map(e => e.id), [])
  assert.deepEqual(Object.keys(lock).map(Number), effects.map(e => e.id))
  const keys = effects.map(e => keyOf(e.id))
  assert.equal(new Set(keys).size, effects.length)
  for (const e of effects) {
    assert.equal(byId.get(e.id), e)
    assert.equal(lookup('key:' + keyOf(e.id)), e)
    assert.equal(lookup('fx:' + e.id), e)
    assert.ok(keyOf(e.id).startsWith(packKeyOf(e) + ':'), '#' + e.id + ' ' + keyOf(e.id))
  }
})

test('published IDs are contiguous and every row has usable render settings', () => {
  const plRe = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/
  const blockedMeta = new RegExp('\\b(?:' + ['wi'+'chura', 'ani'+'me', 'insp'+'ired', 'ble'+'ach', 'ava'+'tar', 'fri'+'eren', 'juju'+'tsu', 'kono'+'suba', 'gilga'+'mesh', 'baby'+'lonia'].join('|') + ')\\b', 'i')
  for (const [index, e] of effects.entries()) {
    const label = '#' + e.id
    assert.equal(e.id, index + 1, 'Expected ID ' + (index + 1))
    assert.ok(Number.isInteger(e.cat) && categories[e.cat], label + ' category')
    for (const key of ['kind', 'element', 'inspiration']) validText(e[key], label + ' ' + key)
    assert.ok(['small', 'medium', 'epic'].includes(e.scaleTag), label + ' scale')
    assert.equal(typeof e.loop, 'boolean', label + ' playback mode')
    assert.ok(Array.isArray(e.mods), label + ' layers')
    for (const mod of e.mods) validText(mod, label + ' layer')
    for (const key of ['duration', 'size', 'energy']) {
      assert.ok(Number.isFinite(e[key]) && e[key] > 0, label + ' ' + key)
    }
    assert.ok(Array.isArray(e.colors) && e.colors.length === 3, label + ' palette')
    for (const color of e.colors) assert.match(color, /^#[0-9a-f]{6}$/i, label + ' color')
    for (const v of [e.short, e.name, e.element, e.scaleTag, e.inspiration, e.kind, e.keywords, ...(e.phases || []).map(p => p[1])]) {
      if (v) assert.doesNotMatch(String(v), plRe, label + ' Polish diacritics')
    }
    for (const v of [e.inspiration, e.kind, e.keywords]) {
      if (v) assert.doesNotMatch(String(v), blockedMeta, label + ' forbidden metadata')
    }
  }
  for (const [i, cat] of categories.entries()) {
    assert.doesNotMatch(cat, plRe, 'category ' + i + ' PL')
    assert.doesNotMatch(cat, blockedMeta, 'category ' + i + ' forbidden')
  }
  for (const row of [...references, ...collectionThemes, ...techniques]) {
    for (const item of row) {
      if (typeof item === 'string') {
        assert.doesNotMatch(item, plRe, 'group label PL: ' + item)
        assert.doesNotMatch(item, blockedMeta, 'group label forbidden: ' + item)
      }
    }
  }
  assert.ok(effects.length >= 4927, 'Missing built-in effects')
})

test('English category and preset labels resolve through the UI lookup', () => {
  for (const i of categories.keys()) validText(category(i), 'en category ' + i)
  for (const e of effects) {
    const pair = names(e)
    const label = 'en #' + e.id
    assert.equal(pair?.length, 2, label)
    validText(pair[0], label + ' title')
    validText(pair[1], label + ' description')
    assert.deepEqual(pair, [e.short, e.name], label)
  }
})

test('each inspiration has 100 addressable techniques and barriers have 40 forms', () => {
  assert.equal(new Set(packs.map(p => p.key)).size, packs.length)
  for (const [index, kind] of releases.entries()) {
    const start = kind === 'tide' ? 4541 : 2701 + 100 * index
    const count = kind === 'bastion' ? 40 : kind === 'tide' ? 8 : 100
    const pack = packs[index]
    assert.equal(pack.key, kind)
    assert.equal(typeof runtimeOf(kind).render, 'function', kind)
    assert.deepEqual(pack.kinds.map(k => k.kind), [kind])
    assert.equal(categories[29 + index], pack.label, kind)
    const group = effects.filter(e => e.id >= start && e.id < start + count)
    assert.equal(group.length, count, kind)
    for (const [variant, e] of group.entries()) {
      assert.equal(e.kind, kind, '#' + e.id)
      assert.equal(e.cat, 29 + index, '#' + e.id)
      assert.equal(e.variant, variant, '#' + e.id)
      assert.equal(e.inspiration, group[0].inspiration, '#' + e.id)
    }
    const titles = group.map(e => e.short.trim().toLowerCase())
    assert.equal(new Set(titles).size, count, kind + ' duplicate short')
  }
})

test('duration and phase markers agree with every unedited preset', () => {
  for (const e of effects) {
    const label = '#' + e.id
    assert.ok(Math.abs(durationFor(e) - e.duration) < 1e-6, label + ' duration')
    const marks = timeMarks(e)
    assert.ok(marks.length >= (e.shieldMode==='still'?1:2), label + ' phase count')
    assert.equal(marks[0][0], 0, label + ' first phase')
    let previous = -1
    for (const [fraction, title] of marks) {
      assert.ok(Number.isFinite(fraction) && fraction > previous && fraction < 1, label + ' phase order')
      validText(title, label + ' phase')
      previous = fraction
    }
  }
})

test('volley count and interval extend the shot without changing the last projectile flight time', () => {
  const volleys = effects.filter(e => e.kind === 'volley')
  assert.ok(volleys.length > 0)
  for (const e of volleys) {
    validText(patternNames[e.pattern], '#' + e.id + ' pattern')
    const flight = e.duration - (e.count - 1) * e.interval
    assert.ok(flight > 0)
    for (const count of [1, 5, 10]) {
      const shot = {...e, count, interval: 0.125}
      shot.duration = durationFor(shot)
      assert.ok(Math.abs(shot.duration - flight - (count - 1) * shot.interval) < 1e-6)
      const marks = timeMarks(shot)
      const lastLaunch = marks[1][0] * shot.duration + (count - 1) * shot.interval
      assert.ok(lastLaunch < shot.duration)
    }
  }
})

test('barrier presets have valid impact parameters and distinct recovery and break timelines', () => {
  const barriers = effects.filter(e => e.kind === 'bastion')
  assert.equal(barriers.length, 40)
  assert.ok(barriers.every(e=>e.shieldMode==='powered'&&e.loop))
  for (const e of barriers) {
    assert.ok(Number.isInteger(e.finish) && e.finish >= 0 && e.finish < 6)
    assert.ok(Number.isFinite(e.damage) && e.damage >= 0 && e.damage <= 1)
    assert.ok([e.impactX, e.impactY, e.force].every(Number.isFinite))
    assert.deepEqual(timeMarks({...e,shieldMode:'still'}),[[0,'Static field']])
    assert.equal(timeMarks(e)[0][1],'Charging')
    assert.equal(timeMarks({...e,shieldMode:'impact'}).at(-1)[1],'Recovery')
    assert.equal(timeMarks({...e,shieldMode:'break',loop:false}).at(-1)[1],'Fade-out')
  }
})

test('grouping keeps every saved preset reachable from a single card', () => {
  const keys = new Set(cards.map(groupKey))
  assert.equal(keys.size, cards.length)
  const members = cards.flatMap(variations)
  assert.equal(members.length, effects.length)
  assert.equal(new Set(members.map(e => e.id)).size, effects.length)
  for (const e of effects) {
    assert.ok(variations(e).includes(e), '#' + e.id)
    assert.ok(keys.has(groupKey(e)), '#' + e.id)
  }
  assert.equal(nextID(cards.at(-1).id, 1), cards[0].id)
  assert.equal(nextID(cards[0].id, -1), cards.at(-1).id)
  for (const id of featuredIds) assert.equal(effects[id - 1]?.id, id)
})

test('collection filters and search aliases route to the right series', () => {
  const browse = {...filters(), group: 'collections'}
  const collections = queryCards(browse)
  assert.equal(collections.length, 1800)
  assert.ok(collections.every(isCollection))
  assert.deepEqual(references.map(([kind]) => kind), releases.slice(0, 18))
  for (const [series] of references) {
    const group = queryCards({...browse, series})
    assert.equal(group.length, 100, series)
    assert.ok(group.every(e => e.kind === series))
  }
  for (const [alias, kind] of [['spirit blade', 'spirit'], ['dark sigils', 'curse'], ['golden gates', 'babylon']]) {
    const results = queryCards(browse, alias)
    assert.equal(results.length, 100)
    assert.ok(results.every(e => e.kind === kind))
  }
  for (const term of ['absence', 'Weight of Absence']) {
    assert.ok(queryCards(browse, term).some(e => e.id === 3501))
  }
  assert.equal(queryCards({...filters(), group: 'bastion', series:'bastion'}).length, 40)
})

test('the sword arsenal has one card, selectable counts and exact lookups for older project IDs', () => {
  const arsenal = cards.filter(isArsenal)
  assert.equal(arsenal.length, 1)
  const variants = variations(arsenal[0])
  assert.equal(variants.length, 30)
  assert.ok(variants.every(isArsenal))
  for (const count of [1, 5, 10]) {
    const matches = queryCards({...filters(), group: 'volley', count: String(count)}, 'golden arsenal')
    assert.equal(matches.length, 1)
    assert.equal(matches[0].count, count)
    assert.ok(isArsenal(matches[0]))
  }
  for (const e of variants) {
    assert.deepEqual(queryCards(filters(), '#' + e.id), [e])
  }
})

test('portal families retain depths and apertures and respect the playback filter', () => {
  for (const mode of ['loop', 'once']) {
    const portals = queryCards({...filters(), group: 'gates', mode})
    assert.ok(portals.length > 0)
    for (const e of portals) {
      assert.ok(e.kind === 'portal' || e.kind === 'rift')
      assert.equal(e.loop, mode === 'loop')
      assert.ok(Number.isInteger(e.realm))
      assert.ok(Number.isFinite(e.depth) && e.depth > 0)
      assert.ok(Number.isFinite(e.aperture) && e.aperture > 0)
    }
  }
})

test('thematic shelves partition all Collection series and technique filters work across them',()=>{
  const base={...filters(),group:'collections'}
  const all=queryCards(base)
  const displayed=new Set()
  assert.equal(collectionThemes.length,6)
  for(const [theme,title,kinds] of collectionThemes){
    assert.ok(title)
    assert.equal(kinds.length,3)
    const group=queryCards({...base,theme})
    assert.equal(group.length,300)
    for(const entry of group){
      assert.ok(kinds.includes(entry.kind))
      assert.ok(!displayed.has(entry.id))
      displayed.add(entry.id)
    }
  }
  assert.equal(displayed.size,all.length)
  for(const [technique,title] of techniques as [string,string][]){
    assert.ok(title)
    const matches=queryCards({...base,technique})
    assert.ok(matches.length>0,technique)
    assert.ok(matches.every(e=>techniqueKeys(e).includes(technique)))
    assert.equal(new Set(matches.map(e=>e.id)).size,matches.length)
  }
  assert.ok(queryCards({...base,theme:'arcane',technique:'defense',series:'grimoire'}).some(e=>e.id===3401))
})

test('browsing by subject includes classic and cinematic treatments together',()=>{
  for(const [group,keys] of [['bastion',['shield','bastion','aureole']],['fire',['fireBase','hearth','plasma']],['fluids',['waterBase','tide','current','breaker']],['electric',['electricBase','electric']]] as const){
    const cards=queryCards({...filters(),group})
    const slots=keys.flatMap(series=>queryCards({...filters(),group,series}))
    assert.equal(slots.length,cards.length,group)
    assert.equal(new Set(slots.map(e=>e.id)).size,cards.length,group)
  }
})

test('visual actions cross families, respect filters and keep exact variant access',()=>{
  for(const [visual,,words,keys] of visualActions){
    const matches=queryCards({...filters(),visual})
    assert.ok(matches.length)
    assert.equal(new Set(matches.map(groupKey)).size,matches.length)
    assert.deepEqual(new Set(matches.map(e=>keyOf(e.id))),new Set(keys))
    assert.deepEqual(queryCards(filters(),words.split(' ')[0]),matches)
  }
  const electric={...filters(),visual:'conduct',type:'lightning'}
  assert.ok(queryCards(electric).some(e=>e.id===3956))
  assert.ok(!queryCards(electric).some(e=>e.id===518))
  assert.deepEqual(queryCards(electric,'#977'),[byId.get(977)])
  assert.equal(queryCards({...electric,group:'favorites'},'',new Set([517,518]))[0].id,517)
})

test('series browser keeps sorted and filtered results available for the quick list',async()=>{
  const {parseHTML}=await import('linkedom')
  const {createLibrary}=await import('../src/ui/library.js')
  const {window,document}=parseHTML('<html><body><aside id="dialog"></aside></body></html>')
  const dialog=document.querySelector('#dialog')
  const btn=(a,html,tip,cls='',attrs='')=>'<button class="'+cls+'" data-act="'+a+'" '+attrs+'>'+html+'</button>'
  const showModal=(_type,_title,_image,html)=>{dialog.innerHTML='<span class="count"></span>'+html}
  const {action,currentResults}=createLibrary({dialog,btn,showModal,getCurrent:()=>({state:{...byId.get(4560),style:'cinematic'},fav:new Set(),recent:[]}),esc:n=>n,artFor:()=> 'gem'})
  const input=(key,value)=>{
    const node=dialog.querySelector('[data-browse="'+key+'"]')
    assert.ok(node,key)
    Object.defineProperty(node,'value',{value,configurable:true})
    node.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  const width=globalThis.innerWidth
  globalThis.innerWidth=1240
  try{
    action('browse','collections')
    assert.equal(dialog.querySelectorAll('.shelf').length,18)
    assert.equal(dialog.querySelectorAll('details[data-theme]').length,6)
    input('theme','arcane')
    assert.equal(dialog.querySelectorAll('.shelf').length,3)
    input('technique','defense')
    const expected=queryCards({...filters(),group:'collections',theme:'arcane',technique:'defense'})
    assert.deepEqual(currentResults().map(e=>e.id),expected.map(e=>e.id))
    action('series','grimoire')
    assert.ok(currentResults().every(e=>e.kind==='grimoire'&&techniqueKeys(e).includes('defense')))
    action('series','all')
    action('series','layout')
    assert.equal(dialog.querySelectorAll('.shelf').length,0)
    input('order','id')
    assert.deepEqual(currentResults().map(e=>e.id),expected.map(e=>e.id).sort((a,b)=>a-b))
    action('browse','bastion')
    input('series','aureole')
    assert.equal(currentResults().length,6)
    action('browse','fire')
    input('series','hearth')
    assert.equal(currentResults().length,6)
    action('browse','fluids')
    input('series','current')
    assert.equal(currentResults()[0].id,4767)
    // Orthogonal axes & virtualized fixed DOM pool
    action('browse','arch~shield-barrier')
    assert.ok(currentResults().length>0)
    assert.ok(dialog.querySelectorAll('.results .listRow').length<=30)
    input('element','Fire')
    assert.ok(currentResults().some(e=>e.element==='Fire'))
    input('level','effect')
    assert.ok(currentResults().every(e=>e.mods.length===0))
    action('clearFilters')
    assert.ok(dialog.querySelectorAll('.results .listRow').length<=30)
    input('visual','freeze')
    assert.ok(currentResults().some(e=>e.id===476))
    assert.ok(currentResults().some(e=>e.id===3918))
    assert.equal(dialog.querySelector('.facetCount').textContent,'1')
    action('clearFilters')
    assert.equal(currentResults().length,cards.length)
    const q=dialog.querySelector('#query')
    Object.defineProperty(q,'value',{value:'fire barrier',configurable:true})
    q.dispatchEvent(new window.Event('input',{bubbles:true}))
    assert.ok(currentResults().length>0)
  }finally{
    if(width===undefined)delete globalThis.innerWidth
    else globalThis.innerWidth=width
  }
})
