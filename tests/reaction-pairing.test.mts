import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import lock from '../ids.lock.json' with {type:'json'}
import {byId,effects} from '../src/catalog/collection.js'
import {filters,queryCards} from '../src/catalog/groups.js'
import {defaultState} from '../src/api/state.js'
import {combatConfig} from '../src/combat/plan.js'
import {readCombat,combatLink} from '../src/combat/links.js'
import {createCombat} from '../src/combat/runtime.js'
import {responseExample} from '../src/combat/responseExamples.js'
import {growthSites,bloomCombat} from '../src/reactions/bloom.js'
import {returnWindow} from '../src/reactions/drain.js'
import {readReactions} from '../src/core/reactionSettings.js'

const ids=[317,476,518,577,678,977,4601]
const event=(id,x,contact,defense='hit')=>({id,contact,beat:0,defense,damage:defense==='hit'?1:0,
  end:new T.Vector3(x,1,0),origin:new T.Vector3(-4,1,0),seed:123+id})

test('one shortcut to seven existing IDs and exact combat links in both qualities',()=>{
  assert.equal(effects.length,Object.keys(lock).length)
  const cards=queryCards({...filters(),group:'responses'})
  assert.deepEqual(cards.map(c=>c.id).sort((a,b)=>a-b),ids)
  for(const id of ids){
    const example=responseExample(defaultState(id))
    const outcomes=[]
    for(const compact of [false,true]){
      const cfg=combatConfig({...example,compact})
      assert.deepEqual(readCombat(new URLSearchParams(combatLink(cfg))),cfg)
      const take=createCombat(cfg)
      try{
        const hits=take.plan.events
        outcomes.push(hits.map(e=>[e.contact,e.defense,e.damage,e.absorbed,e.end.toArray()]))
        for(const t of [hits[0].contact+.07,0,take.duration,hits[0].contact+.07])take.update(t)
      }finally{take.dispose()}
    }
    assert.deepEqual(outcomes[1],outcomes[0],byId.get(id).short)
  }
})

test('response tuning clamps URL numbers and preserves settings on unrelated recipes',()=>{
  assert.deepEqual(readReactions({freezeX:'3',freezeAt:'-5'},{freezeAt:.5,freezeX:0}),{freezeX:1,freezeAt:.3})
  assert.equal(combatConfig({type:'lightning',wetPath:'constructor'}).wetPath,'island')
  assert.equal(combatConfig({type:'meteor',shore:'-0.8'}).shore,-.8)
  assert.equal(combatConfig({type:'beam',transferSpeed:'abc'}).transferSpeed,12)
  assert.equal(combatConfig({type:'beam',lod:'2'}).compact,true)
  assert.equal(defaultState(4681).surfaceResponse,undefined)
})

test('return timing follows the path length and distinguishes a hit, absorption and a miss',()=>{
  const e=event(0,2,1)
  assert.equal(returnWindow(e,12).duration,.5)
  assert.equal(returnWindow(e,12).start,1.045)
  assert.equal(returnWindow({...e,damage:0,absorbed:36},12).blocked,true)
  assert.equal(returnWindow(event(0,2,1,'evade'),12),null)
  for(const defense of ['hit','ward','guard','evade']){
    const take=createCombat({type:'beam',variant:'channel',enemies:1,defenses:[defense]})
    try{
      const t=take.plan.events[0].contact+.14
      take.update(t)
      const packet=take.group.getObjectByName('Mana return')
      assert.equal(!!packet,defense==='hit')
      assert.equal(!!take.group.getObjectByName('Ward absorption'),['ward','guard'].includes(defense))
      if(packet){
        const snapshot=()=>Array.from((packet.getObjectByName('Returning current') as RenderNode).geometry.attributes.position.array)
        const shape=snapshot()
        take.update(0);assert.equal(packet.visible,false)
        take.update(t);assert.deepEqual(snapshot(),shape)
      }
    }finally{take.dispose()}
  }
})

test('late misses break the root chain, distinct hits merge only inside one footprint',()=>{
  const events=[event(2,1.8,.4),event(0,0,.2),event(1,.9,.8,'evade'),event(3,1.81,.5)]
  const {sites,links}=growthSites(events,'meadow',false)
  assert.deepEqual(sites.map(s=>s.hits),[[.2],[.4,.5]])
  assert.equal(links.length,0)
  assert.ok(growthSites(events,'stone',false).sites.every(s=>!s.grow))
  assert.deepEqual(events.map(e=>e.id),[2,0,1,3])
  const line=Array.from({length:6},(_,i)=>event(i,i,i/10))
  assert.equal(growthSites(line,'meadow',true).sites.filter(s=>s.grow).length,3)
  assert.equal(growthSites(line,'meadow',false).links.length,5)
})

test('salvo plants clear on backward seek and never exceed instanced capacity',()=>{
  const g=new T.Group(),hits=Array.from({length:24},(_,i)=>event(i,i%3,.12+i*.01))
  const run=bloomCombat(g,{events:hits,config:{soil:'meadow',compact:false}},null,
    [new T.Color(),new T.Color(),new T.Color()])
  run(1.7)
  const leaves=g.getObjectByName('Folded calyx and petals')
  assert.ok(leaves.count>0)
  const n=leaves.count
  for(const m of g.children)assert.ok(m.count<=(m as RenderNode).instanceMatrix.count)
  run(0);assert.ok(g.children.every(m=>!m.visible))
  run(1.7);assert.equal(leaves.count,n)
})
