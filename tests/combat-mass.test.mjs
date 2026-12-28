import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {createCombat} from '../src/combat/runtime.js'

const flying=[['orb','direct'],['orb','spiral'],['volley','fan'],['volley','rain'],['bow','direct'],['crossbow','burst'],['meteor','fall'],['meteor','cataclysm'],['wave','direct'],['wave','spiral'],['wave','furrows']]
const skins=['fire','ice','wind','light','lunar','eclipse']
const all=(root,name)=>{const found=[];root.traverse(o=>{if(o.name===name)found.push(o)});return found}

for(const [type,variant] of flying)test(`${type} ${variant}: head and tail are one body in every element`,t=>{
  for(const skin of skins){
    const take=createCombat({type,variant,skin,count:1,seed:71,enemies:2})
    t.after(()=>take.dispose())
    assert.ok(all(take.group,'Spell mass').length,skin)
    // A tail of its own is what used to look glued on.
    assert.equal(all(take.group,'Spell strands').length+all(take.group,'Blade comb').length,0,skin)
    // The star burns through the gold and the hole has a burning rim. Nothing else sits in front of the mass.
    assert.equal(all(take.group,'Spell heart').length>0,!['bow','crossbow','wave'].includes(type)&&['light','eclipse'].includes(skin),skin)
    for(const mass of all(take.group,'Spell mass')){
      assert.equal(mass.geometry.instanceCount,mass.material.uniforms.uRow.value.length,skin)
      assert.match(mass.material.fragmentShader,/join\(/)
    }
  }
})

test('the mass is the same at a time, wherever the clock came from',t=>{
  const take=createCombat({type:'orb',variant:'direct',skin:'lunar',count:1,seed:12})
  t.after(()=>take.dispose())
  const e=take.plan.events[0],when=e.launch+.6*(e.contact-e.launch)
  const read=()=>{take.update(when);return all(take.group,'Spell mass').map(m=>['uHead','uWay','uMood'].map(k=>m.material.uniforms[k].value.map(v=>v.toArray())))}
  const first=read()
  take.update(take.duration);take.update(0)
  assert.deepEqual(read(),first)
})

test('a thin mass takes fewer steps than a full one',t=>{
  const steps=compact=>{
    const take=createCombat({type:'orb',variant:'direct',skin:'fire',count:1,seed:12,compact})
    t.after(()=>take.dispose())
    return Math.max(...all(take.group,'Spell mass').map(m=>m.material.defines.STEPS))
  }
  assert.ok(steps(true)<steps(false))
})
