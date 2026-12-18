import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {ACTOR_WEAPONS} from '../src/actors/weapons.js'
import {actionPlan,actionProfile} from '../src/api/actions.js'
import {effects} from '../src/catalog/collection.js'
import {byKey,keyOf} from '../src/catalog/identity.js'
import {EQUIPMENT_LABELS,equipmentFor} from '../src/catalog/compatibility.js'
import {stateFor} from '../src/core/document/state.js'
import {equipmentIcon} from '../src/ui/equipment.js'

test('all equipment entries map to an existing rig, label and distinct inline icon',()=>{
  const keys=Object.keys(EQUIPMENT_LABELS)
  assert.deepEqual(new Set(keys),new Set(ACTOR_WEAPONS))
  const {document}=parseHTML('<html><body></body></html>')
  const paths=new Set()
  for(const key of keys){
    assert.ok(EQUIPMENT_LABELS[key].trim())
    document.body.innerHTML=equipmentIcon(key)
    const icon=document.body.firstElementChild
    assert.equal(icon.localName,'svg',key)
    assert.equal(icon.getAttribute('viewBox'),'0 0 24 24',key)
    assert.equal(icon.getAttribute('aria-hidden'),'true',key)
    const path=icon.querySelector('path').getAttribute('d')
    assert.match(path,/^M[\d a-z.,-]+$/i,key)
    assert.ok(!paths.has(path),'duplicate icon '+key)
    paths.add(path)
  }
  assert.equal(equipmentIcon('<script>'),equipmentIcon('none'))
})

test('the default actor uses the recommended equipment for every published record',()=>{
  const covered=new Set()
  for(const record of effects){
    const key=keyOf(record.id)
    const profile=actionProfile(record)
    const {recommended,compatible}=equipmentFor(record)
    assert.equal(compatible[0],recommended,key)
    assert.equal(compatible.length,new Set(compatible).size,key)
    for(const weapon of compatible){
      assert.ok(ACTOR_WEAPONS.includes(weapon),key+' unknown weapon '+weapon)
      covered.add(weapon)
    }
    const s=stateFor(record)
    assert.deepEqual(equipmentFor(s,profile),{recommended,compatible},key)
    const auto=actionPlan(s,'auto')
    if(profile.action==='duel'){
      assert.equal(auto,null,key)
      assert.deepEqual(compatible,['none'],key)
    }else{
      assert.equal(auto.rig.weapon,recommended,key)
      assert.equal(actionPlan(s,'actor').rig.weapon,recommended,key)
      for(const weapon of compatible){
        const chosen=actionPlan(s,'auto',6,weapon)
        const socket=profile.action==='throw'?(weapon==='none'?'hand_R':'weapon_tip'):auto.socket
        assert.equal(chosen.rig.weapon,weapon,key)
        assert.equal(chosen.socket,socket,key)
        assert.equal(chosen.bindMode,auto.bindMode,key)
      }
    }
  }
  assert.deepEqual(covered,new Set(ACTOR_WEAPONS))
})

test('compatible tools keep the action socket and do not leak changes between queries',()=>{
  const cases=[
    ['classic:hammer-slam','hammer','axe','wand'],
    ['classic:firebolt','wand','crystal_staff','bow'],
    ['classic:stone-ricochet','bow','bow','dagger'],
    ['classic:perfect-parry','shield','shield','staff'],
    ['classic:hex-shield','crescent_staff','staff','shield'],
    ['classic:soul-scythe','scythe','katana','wand'],
    ['classic:envenomed-blade','sword','dagger','bow'],
    ['classic:invisibility','none','none','sword'],
    ['classic:thrown-dagger','dagger','spear','wand']
  ]
  for(const [key,recommended,alternative,rejected] of cases){
    const row=byKey(key)
    const info=equipmentFor(row)
    assert.equal(info.recommended,recommended,key)
    assert.ok(info.compatible.includes(alternative),key)
    assert.ok(!info.compatible.includes(rejected),key)
    assert.throws(()=>actionPlan(stateFor(row),'auto',6,rejected),/Unsupported equipment/,key)
    info.compatible.splice(0)
    assert.equal(equipmentFor(row).compatible[0],recommended,key)
  }
})
