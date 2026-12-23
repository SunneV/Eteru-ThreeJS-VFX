import test from 'node:test'
import assert from 'node:assert/strict'
import {effects,byId,categoryKeys,keyOfId} from '../src/catalog/collection.js'
import {keyOf} from '../src/catalog/identity.js'
import {cards,filters,queryCards,variations} from '../src/catalog/groups.js'
import {ARCHETYPES,ROLES,TYPES,legacyCategoryTaxonomy,taxonomyOf} from '../src/catalog/taxonomy.js'
import {createSearchIndex,fold} from '../src/catalog/search.js'
import overrides from '../src/catalog/taxonomyOverrides.json' with {type:'json'}
import * as api from '../src/api/index.js'
import {jsRows} from '../src/export/jsIndex.js'

const blockedMeta=new RegExp('\\b(?:'+[
  'wi'+'chura','ani'+'me','insp'+'ired','ble'+'ach','ava'+'tar',
  'fri'+'eren','juju'+'tsu','kono'+'suba','gilga'+'mesh','baby'+'lonia'
].join('|')+')\\b','i')
const plRe=/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/
const badText=/\b(?:undefined|null|NaN)\b|\[object Object\]|\uFFFD/

test('every preset has valid orthogonal taxonomy facets and a 7-part summary',()=>{
  const typeCounts=new Map(),roleCounts=new Map(),archCounts=new Map()
  for(const e of effects){
    const t=taxonomyOf(e)
    assert.ok(TYPES.includes(t.type),'invalid type '+t.type+' for #'+e.id)
    assert.ok(ROLES.includes(t.role),'invalid role '+t.role+' for #'+e.id)
    assert.ok(ARCHETYPES.includes(t.archetype),'invalid archetype '+t.archetype+' for #'+e.id)
    assert.ok(e.element&&t.element===e.element,'element mismatch #'+e.id)
    assert.ok(['small','medium','epic'].includes(t.scale),'scale #'+e.id)
    assert.ok(['once','loop','still'].includes(t.playback),'playback #'+e.id)
    assert.ok(['effect','composition','scene'].includes(t.level),'level #'+e.id)
    assert.ok(t.collection&&typeof t.collection==='string','collection #'+e.id)
    assert.ok(t.family&&typeof t.family==='string','family #'+e.id)
    assert.ok(Array.isArray(t.tags),'tags #'+e.id)
    const parts=t.summary.split(' · ')
    assert.equal(parts.length,7,'summary template #'+e.id+': '+t.summary)
    assert.doesNotMatch(t.summary,badText,'summary bad text #'+e.id)
    typeCounts.set(t.type,(typeCounts.get(t.type)||0)+1)
    roleCounts.set(t.role,(roleCounts.get(t.role)||0)+1)
    archCounts.set(t.archetype,(archCounts.get(t.archetype)||0)+1)
  }
  assert.equal(roleCounts.size,ROLES.length)
  assert.equal(archCounts.size,ARCHETYPES.length)
  assert.equal(typeCounts.size,TYPES.length)
})

test('taxonomyOverrides.json keys match published presets and valid facet vocabularies',()=>{
  const knownKeys=new Set(effects.map(e=>keyOf(e.id)))
  for(const [k,v] of Object.entries(overrides)){
    assert.ok(knownKeys.has(k),'unknown override key '+k)
    assert.equal(keyOfId(effects.find(e=>keyOf(e.id)===k).id),k)
    if(v.type)assert.ok(TYPES.includes(v.type),'override type '+v.type+' on '+k)
    if(v.role)assert.ok(ROLES.includes(v.role),'override role '+v.role+' on '+k)
    if(v.archetype)assert.ok(ARCHETYPES.includes(v.archetype),'override archetype '+v.archetype+' on '+k)
  }
})

test('catalog lint: title/description length, punctuation, family uniqueness, and banned words',()=>{
  const familyTitles=new Map(),familyDescs=new Map()
  let missingEndPunct=0
  for(const e of effects){
    const label='#'+e.id+' ('+keyOf(e.id)+')'
    const title=e.short.trim(),desc=e.name.trim()
    assert.ok(title.length>=2&&title.length<=60,label+' title length '+title.length)
    assert.ok(desc.length>=8&&desc.length<=260,label+' desc length '+desc.length)
    assert.doesNotMatch(title,/[.!?]$/,label+' title trailing punctuation: '+title)
    assert.doesNotMatch(desc,/[,;:]$/,label+' desc dangling punctuation: '+desc)
    assert.doesNotMatch(desc,/\s{2,}/,label+' desc double spaces')
    assert.doesNotMatch(title,badText,label+' title bad text')
    assert.doesNotMatch(desc,badText,label+' desc bad text')
    assert.doesNotMatch(title,plRe,label+' title PL')
    assert.doesNotMatch(desc,plRe,label+' desc PL')
    assert.doesNotMatch(title,blockedMeta,label+' title banned')
    assert.doesNotMatch(desc,blockedMeta,label+' desc banned')
    if(!/[.!?]$/.test(desc)&&!/[→·—]/.test(desc)){
      missingEndPunct++
      assert.equal(e.kind,'bastion',label+' unexpected caption without punctuation: '+desc)
    }

    const fam=taxonomyOf(e).family
    if(!familyTitles.has(fam))familyTitles.set(fam,new Set())
    if(!familyDescs.has(fam))familyDescs.set(fam,new Set())
    const tl=title.toLowerCase(),dl=desc.toLowerCase()
    assert.ok(!familyTitles.get(fam).has(tl),'duplicate title in family '+fam+': '+title)
    assert.ok(!familyDescs.get(fam).has(dl),'duplicate desc in family '+fam+': '+desc)
    familyTitles.get(fam).add(tl)
    familyDescs.get(fam).add(dl)
  }
  assert.equal(cards.length,3422)
  assert.equal(cards.reduce((sum,c)=>sum+variations(c).length,0),effects.length)
})

test('API search and JS index expose canonical facets and legacy category mapping works',()=>{
  const res=api.search('',{archetype:'shield-barrier',element:'Fire'},{limit:50})
  assert.ok(res.total>0)
  for(const item of res.items){
    assert.equal(item.archetype,'shield-barrier')
    assert.equal(item.element,'Fire')
    assert.ok(item.type&&item.role&&item.scale&&item.playback&&item.level&&item.collection&&item.family&&item.summary)
    assert.ok(Array.isArray(item.tags))
  }
  const rows=jsRows({includeId:true,includeTaxonomy:true,type:'barrier',element:'Fire'})
  assert.ok(rows.length>0)
  for(const r of rows){
    assert.equal(r.taxonomy.type,'barrier')
    assert.equal(r.taxonomy.element,'Fire')
    assert.equal(r.type,byId.get(r.id).kind)
    assert.ok(r.summary.includes('Barrier · Fire · Defense'))
  }
  for(const catKey of categoryKeys){
    const mapped=legacyCategoryTaxonomy(catKey)
    if(mapped.type)assert.ok(TYPES.includes(mapped.type))
    if(mapped.role)assert.ok(ROLES.includes(mapped.role))
    if(mapped.archetype)assert.ok(ARCHETYPES.includes(mapped.archetype))
  }
})

test('indexed search matches literal substrings across bit boundaries, filters and repeated queries',()=>{
  const names=['Fi-re','fi ire','FIRE barrier','Íce bolt','f i','A2 Δ','ff','aa aa','aab','風','Élan']
  const items=Array.from({length:99},(_,i)=>({
    id:i+1,name:[31,32,63,64,98].includes(i)?'fire':names[i%names.length],
    family:String(i>>1),role:i%2?'shield':'strike'
  }))
  const idx=createSearchIndex(items,{getTaxonomy:e=>e,getText:e=>e.name})
  const subset=[98,64,63,32,31,4,3,2,1,0]
  for(const query of ['fi','fire','f i','ice','fi ba','é','a2','Δ','風','aaa','ff','qq','fi','a','']){
    const words=fold(query).split(' ')
    const matches=e=>words.every(w=>fold(e.name).includes(w))
    assert.deepEqual(idx.search({query,deduplicate:false}),items.filter(matches),query)
    const selected=subset.map(i=>items[i]).filter(e=>e.role==='strike'&&e.id!==33&&matches(e))
    assert.deepEqual(idx.search({query,indices:subset,filters:{role:'strike'},predicate:e=>e.id!==33}),selected,query)
    const hits=items.filter(matches)
    assert.deepEqual(idx.search({query}),hits.filter((e,i)=>hits.findIndex(h=>h.family===e.family)===i),query)
  }
})

test('full catalog search keeps the first verified match per family in display order',()=>{
  const rows=Array.from({length:99},(_,i)=>({id:i,name:'ash',family:i}))
  rows[0]={id:0,name:'fi ir re',family:1}
  rows[31]={id:31,name:'fî-re',family:2}
  rows[32]={id:32,name:'fire ice',family:1}
  rows[63]={id:63,name:'fire ice',family:2}
  rows[98]={id:98,name:'fire',family:3}
  const index=createSearchIndex(rows,{getTaxonomy:e=>e,getText:e=>e.name})
  const ids=query=>index.search({query}).map(e=>e.id)
  assert.deepEqual(ids('fi'),[0,31,98])
  assert.deepEqual(ids('fire'),[31,32,98])
  assert.deepEqual(ids('fire ic'),[32,63])
  assert.deepEqual(ids('fi'),[0,31,98])
  assert.equal(fold("Fi\u0302-r’e./'"),'fire')
})

test('search latency stays <= 16 ms per keystroke on 4.8k catalog and synthetic 100k index',()=>{
  queryCards(filters(),'warmup')
  const probes=['f','fi','fir','fire','fire b','fire barrier','#4767','slash','lightning']
  for(const q of probes){
    const t0=performance.now()
    const hits=queryCards(filters(),q)
    const dt=performance.now()-t0
    assert.ok(hits.length>0,'expected hits for '+q)
    assert.ok(dt<=16,`real search "${q}" took ${dt.toFixed(2)} ms (> 16 ms)`)
  }

  const synth=new Array(100000)
  for(let i=0;i<100000;i++){
    const famIdx=Math.floor(i/4)
    const src=effects[famIdx%effects.length]
    const t=taxonomyOf(src)
    synth[i]={
      id:i+1,kind:src.kind,short:src.short+' #'+(i+1),name:src.name,
      element:src.element,scaleTag:src.scaleTag,inspiration:src.inspiration,
      tax:{...t,family:src.kind+':fam'+famIdx}
    }
  }
  const idx=createSearchIndex(synth,{
    getTaxonomy:e=>e.tax,
    getGroupKey:e=>e.tax.family,
    getText:(e,t)=>`${e.short} ${e.name} ${e.kind} ${t.type} ${t.role} ${t.archetype} ${t.element} ${t.scale} ${t.playback} ${t.collection}`
  })
  idx.search({query:'warmup'})
  for(const q of probes){
    const t0=performance.now()
    const hits=idx.search({query:q})
    const dt=performance.now()-t0
    assert.ok(hits.length>0,'100k hits for '+q)
    assert.ok(dt<=16,`100k search "${q}" took ${dt.toFixed(2)} ms (> 16 ms)`)
  }
})
