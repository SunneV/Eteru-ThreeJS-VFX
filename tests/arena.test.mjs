import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import '../src/runtime.js'
import {combatConfig,planCombat,variants} from '../src/combat/plan.js'
import {combatLink,readCombat} from '../src/combat/links.js'
import {createCombat} from '../src/combat/runtime.js'
import {furrowPoint} from '../src/combat/furrows.js'
import {combatPage} from '../src/ui/combatStudio.js'

test('all attacks keep ten separate opponents and a 4–50 m formation distance in links and Studio',()=>{
  for(const [type,school] of Object.entries(variants))for(const variant of Object.keys(school)){
    for(const distance of [4,15,20,24,50]){
      const config=combatConfig({type,variant,distance,enemies:10,behavior:'random',protector:10,focus:9,aim:'focus'})
      assert.deepEqual(readCombat(new URLSearchParams(combatLink(config))),config)
      const p=planCombat(config)
      const center=p.enemies.reduce((v,e)=>v.add(new Vector3(...e.home)),new Vector3()).multiplyScalar(.1)
      assert.ok(Math.abs(center.distanceTo(new Vector3(...p.start))-distance)<1e-6,type)
      assert.equal(p.enemies.length,10)
      assert.equal(p.events[0].target,9)
      assert.ok(p.enemies.every(o=>o.defense&&o.home.every(Number.isFinite)))
      const ui=combatPage(config,1)
      assert.match(ui,/enemies:10/)
      assert.match(ui,/data-battle-field="distance"/)
    }
  }
  assert.equal(combatConfig({distance:80}).distance,50)
  assert.equal(combatConfig().distance,15)
  assert.equal(readCombat(new URLSearchParams('combat=wave&variant=furrows')).distance,15)
  assert.equal(combatConfig({distance:2}).distance,4)
  assert.ok(planCombat({type:'bow',distance:50}).events[0].flight>planCombat({type:'bow',distance:20}).events[0].flight)
})

test('Crescent Furrows delivers one independent contact per blade, even across a six-swing combo',()=>{
  const base={type:'wave',variant:'furrows',aim:'cycle'}
  for(let shots=1;shots<=10;shots++){
    const p=planCombat({...base,shots})
    assert.equal(p.events.length,shots)
    assert.equal(new Set(p.events.map(e=>e.target)).size,shots)
    assert.ok(p.events.every(e=>Math.abs(e.fan)<=1))
    assert.match(combatPage(combatConfig({...base,shots}),0),/Waves per swing/)
  }
  const take=createCombat({...base,shots:11,enemies:10,count:6,compact:true,defenses:['hit','guard','ward','evade']})
  try{
    assert.equal(take.plan.events.length,60)
    for(const e of take.plan.events){
      assert.equal(e.damage,e.target>=1&&e.target<=3?0:14)
      const t=e.launch+e.flight*.56
      const root=furrowPoint(e,t,.105,new Vector3())
      assert.ok(root.toArray().every(Number.isFinite))
      assert.equal(root.y,.105)
      assert.ok(root.distanceTo(furrowPoint(e,t,1.24,new Vector3()))>1.14)
      if(!e.index)take.update(t)
    }
    take.update(take.duration)
    take.update(0)
  }finally{take.dispose()}
})
