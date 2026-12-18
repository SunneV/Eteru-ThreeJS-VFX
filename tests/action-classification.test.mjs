import test from 'node:test'
import assert from 'node:assert/strict'
import {effects} from '../src/catalog/collection.js'
import {byKey,keyOf} from '../src/catalog/identity.js'
import {taxonomyOf} from '../src/catalog/taxonomy.js'
import {ACTION_LABELS,actionProfile,actionPlan,equipmentFor} from '../src/api/actions.js'
import {entryOf,search} from '../src/api/catalog.js'
import {stateFor} from '../src/core/document/state.js'
import {ACTOR_SOCKETS,MOTION_CLIPS} from '../src/actors/clips.js'
import {ACTOR_WEAPONS} from '../src/actors/weapons.js'

function preset(key){
  const row=byKey(key)
  assert.ok(row,'missing publication '+key)
  return row
}

test('published presets keep the same action in metadata, preview plans and edited records',()=>{
  const seen=new Set()
  for(const record of effects){
    const key=keyOf(record.id)
    const profile=actionProfile(record)
    const state=stateFor(record)
    const plan=actionPlan(state)
    assert.equal(profile.label,ACTION_LABELS[profile.action],key)
    seen.add(profile.action)
    if(profile.action==='duel'){
      assert.equal(plan,null,key)
      continue
    }
    assert.equal(plan.profile.action,profile.action,key)
    assert.ok(ACTOR_WEAPONS.includes(plan.rig.weapon),key)
    assert.ok(ACTOR_SOCKETS.includes(plan.socket),key)
    assert.ok(plan.rig.motions.length>0,key)
    for(const {clip,at:[a,b]} of plan.rig.motions){
      assert.ok(MOTION_CLIPS.includes(clip),key)
      assert.ok(a>=0&&a<b&&b<=1,key+' invalid motion window '+a+'..'+b)
    }
    if(profile.action==='melee'){
      assert.equal(plan.bindMode,'blade_sweep',key)
      assert.equal(plan.rig.weapon,profile.weapon,key)
      assert.equal(plan.rig.motions[0].clip,profile.clip,key)
    }
    if(profile.action==='throw'){
      assert.equal(profile.delivery,'projectile',key)
      assert.equal(plan.rig.weapon,profile.weapon,key)
    }
    if(profile.action==='archery')assert.equal(plan.rig.weapon,'bow',key)
    if(profile.action==='guard')assert.equal(plan.rig.weapon,'shield',key)
    if(profile.action==='world')assert.equal(plan.bindMode,'world',key)
  }
  assert.deepEqual(seen,new Set(Object.keys(ACTION_LABELS)))
})

test('weapon and cut direction follow the motion score regardless of display title or accent',()=>{
  for(const [key,weapon,clip] of [
    ['classic:crossed-daggers','dagger','sword_horizontal_slash'],
    ['classic:scythe-crescent','scythe','sword_horizontal_slash'],
    ['classic:spear-thrust','spear','sword_thrust'],
    ['blade:rock-splitter-iron','greatsword','sword_overhead_cleave'],
    ['blade:rock-splitter-frost','greatsword','sword_overhead_cleave'],
    ['blade:ridge-breaker-iron','greatsword','sword_rising_cut'],
    ['blade:close-quarters-iron','dagger','sword_horizontal_slash'],
    ['blade:reapers-mark-crown','scythe','sword_horizontal_slash'],
    ['blade:avalanche-hammer-iron','hammer','sword_overhead_cleave']
  ]){
    const p=actionProfile({...preset(key),short:'Renamed for a level'})
    assert.equal(p.weapon,weapon,key)
    assert.equal(p.clip,clip,key)
  }
})

test('broad taxonomies retain independent action scores for movement, magic, guard and duels',()=>{
  const samples={
    cast:['blade:soul-pressure-crown','blade:soul-pressure-eclipse','gesture:evernight-bow','blade:chain-whip-iron'],
    summon:['gesture:lotus-prison','spirit:blooming-blades','spirit:hollow-masks'],
    movement:['gesture:shadow-hop','spirit:dawn-step','blade:heel-strike-frost'],
    ward:['spirit:feather-sanctuary'],
    ground:['spirit:weight-of-silence','breath:first-fault']
  }
  for(const [action,keys] of Object.entries(samples)){
    for(const key of keys){
      const e=preset(key)
      assert.equal(taxonomyOf(e).type,'slash',key)
      assert.equal(actionProfile(e).action,action,key)
    }
  }
  for(const e of effects.filter(e=>keyOf(e.id).startsWith('duel:')))assert.equal(actionProfile(e).action,'duel')
})

test('punch and kick use unarmed poses without offering swords or spell tools',()=>{
  for(const [key,unarmed,clip] of [
    ['classic:monks-fist','punch','unarmed_punch'],
    ['classic:spinning-kick','kick','spinning_kick']
  ]){
    const row=preset(key)
    const profile=actionProfile(row)
    assert.equal(profile.action,'melee')
    assert.equal(profile.unarmed,unarmed)
    assert.equal(profile.clip,clip)
    assert.deepEqual(equipmentFor(row),{recommended:'none',compatible:['none']})
    const plan=actionPlan(stateFor(row))
    assert.equal(plan.rig.weapon,'none')
    assert.equal(plan.profile.unarmed,unarmed)
  }
})

test('the prop that launches a shot is independent from the projectile geometry',()=>{
  const cases=[
    ['classic:stone-ricochet','archery','projectile'],
    ['classic:thrown-dagger','throw','projectile'],
    ['classic:bone-spear','throw','projectile'],
    ['classic:javelin-throw','throw','projectile'],
    ['classic:fireball','cast','projectile'],
    ['classic:ballista-bolt','world','world'],
    ['classic:fire-beam','cast','beam'],
    ['volley:ember-arrow-x10','archery','volley'],
    ['volley:golden-arsenal-x10','cast','volley'],
    ['volley:aether-bolt-x10','cast','volley'],
    ['blade:constellation-bow-crown','summon','world'],
    ['blade:constellation-bow-venom','summon','world'],
    ['babylon:fishers-net','cast','world'],
    ['babylon:ice-dispersion','cast','world']
  ]
  for(const [key,action,delivery] of cases){
    const profile=actionProfile(preset(key))
    assert.equal(profile.action,action,key)
    assert.equal(profile.delivery,delivery,key)
  }
})

test('body, defence, hit, motion and environmental effects respect their actual role',()=>{
  assert.equal(actionProfile(preset('classic:envenomed-blade')).weapon,'sword')
  assert.equal(actionProfile(preset('classic:poisoned')).weapon,undefined)
  const cases={
    self:['classic:stone-armor','classic:smoke-cloak','classic:invisibility','classic:shared-damage'],
    guard:['classic:shield-splinters','classic:perfect-parry','blade:shield-rush-iron'],
    ward:['elemental:gale-wall-source','elemental:tidal-wall-sweep','classic:hex-shield'],
    world:['classic:candle-flame','classic:campfire','classic:flour-cloud','classic:wall-torch'],
    impact:['classic:plate-armor-hit','classic:critical-hit'],
    movement:['classic:horseshoe-sparks','classic:soft-landing'],
    summon:['classic:summon-demon','classic:call-water-elemental']
  }
  for(const [action,keys] of Object.entries(cases)){
    for(const key of keys){
      const record=preset(key)
      assert.equal(actionProfile(record).action,action,key)
      assert.equal(entryOf(record).action,action,key)
    }
    const result=search('',{action},{limit:15})
    assert.ok(result.total>0,action)
    assert.ok(result.items.every(item=>item.action===action),action)
  }
})

test('drafts, stable keys and stale numeric IDs resolve independently',()=>{
  const arrow=preset('classic:thrown-dagger')
  const keyed=actionProfile(arrow)
  for(const key of ['classic:thrown-dagger','key:classic:thrown-dagger']){
    assert.deepEqual(actionProfile({id:0,key,kind:arrow.kind}),keyed)
    assert.deepEqual(actionProfile({key}),keyed)
  }
  assert.deepEqual(actionProfile({id:String(arrow.id)}),keyed)
  assert.equal(actionProfile({id:0,kind:'projectile',arrowProjectile:true}).action,'archery')
  assert.equal(actionProfile({id:arrow.id,kind:'slash'}).action,'melee')
  assert.equal(actionProfile({id:0,type:'barrier'}).action,'ward')
  assert.equal(actionProfile({type:'fire',role:'ambient'}).action,'world')
  assert.equal(actionProfile({kind:'blade',variant:62}).action,'guard')
  assert.equal(actionProfile({kind:'blade',variant:192}).action,'summon')
  assert.equal(actionProfile({kind:'volley',variant:20,arrow:'hawk'}).action,'archery')
})
