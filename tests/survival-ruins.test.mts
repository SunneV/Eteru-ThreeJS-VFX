import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRun,simulate} from '../src/survival/simulation.js'
import {meteorImpact,updateRuins} from '../src/survival/districts.js'
import {triggerUltimate} from '../src/survival/ultimate.js'
import {wallContact} from '../src/survival/arena.js'
import {createMistTerrain} from '../src/survival/mistTerrain.js'

test('a glancing meteor releases the actual collider, fog and minimap across district reloads',t=>{
  const r=createRun({seed:8})
  const w=r.walls.find(w=>w.site==='gate'&&Math.abs(w.x)<10&&Math.abs(w.z)<10)
  const {x,z,hx,hz,id}=w
  const path=()=>wallContact(r.walls,x,0,z-hz-1,x,0,z+hz+1,.04)
  const terrain=createMistTerrain(.1,new Float32Array([.22,.66,1.1,1.68]))
  t.after(terrain.dispose)
  const {terrainFrame,boundaries}=terrain.uniforms
  function fog(){
    terrain.update(r,new T.Vector2())
    const {width,data}=boundaries.value.image
    const cell=n=>Math.floor((n*terrainFrame.value.z+.5)*width)
    return data[(cell(x)+cell(z)*width)*4+3]
  }
  assert.ok(path()<1&&fog()>0)
  meteorImpact(r,x+hx+1,z+hz+1,1.38)
  assert.equal(r.broken.size,0)
  meteorImpact(r,x+hx+1,z+hz+1,1.42)
  assert.equal(path(),Infinity)
  assert.equal(fog(),0)
  assert.equal(r.rubble.length,1)
  assert.equal(r.broken.size,1)
  meteorImpact(r,x,z,1)
  assert.equal(r.broken.size,1)
  r.x=-225
  updateRuins(r)
  assert.equal(r.rubble.length,0)
  r.x=0
  updateRuins(r)
  assert.equal(r.rubble[0].id,id)
  assert.equal(path(),Infinity)
  const fresh=createRun({seed:8})
  assert.deepEqual(fresh.walls.find(w=>w.id===id),w)
})

test('both hostile and friendly meteors only break obstacles upon contact, shrines survive',()=>{
  for(const hostile of [true,false]){
    const r=createRun({seed:8})
    const shrine=r.shrines[0]
    meteorImpact(r,shrine.x,shrine.z,2)
    assert.ok(r.walls.includes(shrine))
    for(const site of ['tree','graves','crypt','gate']){
      const w=r.walls.find(w=>w.site===site)
      r.hazards.push({hazardType:hostile?'boss_meteor':'meteor',x:w.x,z:w.z,radius:1.55,
        t:0,delay:.1,damage:1,hostile})
      simulate(r,.05)
      assert.ok(r.walls.includes(w))
      simulate(r,.05)
      assert.ok(!r.walls.includes(w))
      assert.equal(r.broken.get(w.id).site,site)
    }
  }
})

test('Meteor Rain uses the same destruction as individual landing events',()=>{
  const r=createRun({ultimateId:'meteors'})
  const w=r.walls.find(w=>w.site==='tree'&&w.x===8.55)
  r.x=w.x+1.12;r.z=w.z
  r.ultimaCharge=100
  assert.ok(triggerUltimate(r))
  while(r.cast.age<r.cast.impact-.05)simulate(r,.05)
  assert.equal(r.broken.size,0)
  simulate(r,.05)
  assert.ok(r.broken.has(w.id))
})
