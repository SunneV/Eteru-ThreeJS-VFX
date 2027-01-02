import test from 'node:test'
import assert from 'node:assert/strict'
import {combatCatalog,filterCombatCatalog} from '../src/combat/catalog.js'
import {attacks,combatConfig,planCombat,powers,variants} from '../src/combat/plan.js'
import {combatLink,readCombat} from '../src/combat/links.js'

const ids=(filter?)=>filterCombatCatalog(filter).map(e=>e.id)
const matches=query=>ids({query})

test('All 39 combat variants have unique, compact descriptions and canonical playable configurations',()=>{
  const keys=Object.entries(variants).flatMap(([type,map])=>Object.keys(map).map(v=>type+'-'+v))
  assert.equal(keys.length,39)
  assert.deepEqual(combatCatalog.map(e=>e.id).sort(),keys.sort())
  assert.equal(new Set(combatCatalog.map(e=>e.title)).size,keys.length)
  assert.equal(new Set(combatCatalog.map(e=>e.school)).size,Object.keys(attacks).length)
  assert.deepEqual(new Set(combatCatalog.map(e=>e.config.power)),new Set(Object.keys(powers)))
  for(const entry of combatCatalog){
    const {id,summary,type,variant,config,tags}=entry
    assert.match(summary,/^[A-Z][^.!?]{53,83}\.$/,id)
    assert.equal(id,type+'-'+variant)
    assert.equal(config.type,type)
    assert.equal(config.variant,variant)
    assert.deepEqual(combatConfig(config),config)
    assert.deepEqual(readCombat(new URLSearchParams(combatLink(config))),config,id)
    const p=planCombat(config)
    assert.ok(p.events.length>0&&p.beats.length===config.count,id)
    assert.ok(p.events.every(e=>e.variant===variant&&e.contact>=e.launch&&e.contact<p.duration),id)
    assert.deepEqual(matches(id),[id])
    for(const tag of tags)assert.ok(matches(tag).includes(id),id+' / '+tag)
  }
  assert.equal(combatCatalog.find(e=>e.id==='orb-supernova').config.power,'ultimate')
  assert.equal(combatCatalog.find(e=>e.id==='orb-detonate').config.skin,'fire')
})

test('Cinema previews keep the caster, projectile and impact in a finite camera frame',async()=>{
  const {createCombat}=await import('../src/combat/runtime.js')
  for(const {id,config} of combatCatalog.filter(e=>e.config.camera==='cinema')){
    const take=createCombat(config)
    try{
      const e=take.plan.events[0]
      for(const t of [0,(e.launch+e.contact)*.5,e.contact,e.contact+.12]){
        take.update(t)
        const camera=take.getCamera(t)
        assert.ok([...camera.eye,...camera.aim,camera.fov].every(Number.isFinite),id+' at '+t)
      }
    }finally{take.dispose()}
  }
})

test('Filters intersect family, type and query without changing the catalog order',()=>{
  assert.deepEqual(ids(),ids({family:'all',type:'all',query:'   '}))
  const families={Blade:['slash','wave'],Magic:['orb','volley','meteor','beam','lightning'],Ranged:['bow','crossbow']}
  for(const [family,types] of Object.entries(families)){
    assert.deepEqual(new Set(filterCombatCatalog({family}).map(e=>e.type)),new Set(types))
    for(const type of types)assert.deepEqual(ids({type,family}),ids({type}))
  }
  assert.deepEqual(ids({family:'Ranged',type:'wave'}),[])
  assert.deepEqual(ids({family:'Magic',type:'orb',query:'wybuch'}),['orb-detonate','orb-supernova'])
  assert.deepEqual(ids({type:'lightning',query:'no match here'}),[])
})

test('Polish combat searches accept accents, plain spelling and mixed English tags',()=>{
  assert.deepEqual(matches('ŁUK'),ids({type:'bow'}))
  assert.deepEqual(matches('kusza'),ids({type:'crossbow'}))
  assert.deepEqual(matches('łuk'),matches('luk'))
  assert.deepEqual(matches('błyskawice'),ids({type:'lightning'}))
  assert.deepEqual(matches('piorun lancuch'),['lightning-chain'])
  assert.deepEqual(matches('KULA   OGNIA ultimate'),['orb-supernova'])
  assert.deepEqual(matches('fala uderzeniowa'),['orb-detonate'])
  assert.deepEqual(matches('osłona grupowa salwa'),['volley-fan'])
  assert.deepEqual(matches('wiązka szeroki'),['beam-sweep'])
  assert.deepEqual(matches('miecz pchnięcie'),['slash-drive'])
})
