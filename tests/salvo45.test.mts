import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {shotPlan,flightProgress} from '../src/effects/ballistics/plan.js'
import {impulseChart} from '../src/effects/ballistics/compression.js'
import {createVFX} from '../src/engine/engine.js'

function config(id,changes={}){
  return {...effects[id-1],seed:id,main:true,rate:1,scale:1,density:1,wind:2.4,gusts:.28,
    direction:72,turbulence:1,height:0,style:'cinematic',lod:0,quality:'auto',...changes}
}

test('volley acceleration follows the look continuously through every sampled pose',()=>{
  for(const style of ['toon','cartoon','stylized','ink','natural','cinematic']){
    for(const id of [1001,1209,4549]){
      const s=config(id,{style})
      assert.equal(flightProgress(0,s),0)
      let last=0
      for(let i=1;i<=200;i++){
        const next=flightProgress(i/200,s)
        assert.ok(Number.isFinite(next)&&next>last)
        last=next
      }
      assert.ok(Math.abs(last-1)<1e-6)
      assert.ok(flightProgress(1.02,s)>1)
    }
  }
  assert.equal(flightProgress(.33,config(1001,{style:'cartoon'})),
    flightProgress(.33,config(1001,{style:'toon'})))
  assert.equal(flightProgress(.57,config(4549,{style:'ink'})),
    flightProgress(.57,config(4549)))
})

test('pressure, debris and the opening in the shield agree across seeks',()=>{
  const s=config(4549),plan=shotPlan(s),chart=impulseChart(s,plan)
  assert.deepEqual(chart.map(x=>+x.breach),[0,0,0,1,0,0,0,0,0])
  assert.ok(chart.slice(4).every(x=>x.gain===0))
  const fx=createVFX(s)
  try{
    const get=name=>fx.group.getObjectByName(name)
    const field:RenderNode=get('Localized impact surface')
    const original=field.geometry.attributes.position.array.slice()
    const sample=t=>{
      fx.update(t,[9,-7])
      return [field.material.uniforms.flare.value,get('Ejected prisms').visible,get('Rolling wake').visible]
    }
    const before=sample(plan[0].hit-.02)
    assert.deepEqual(before,[0,false,false])
    const after=sample(plan[3].hit+.05)
    assert.ok(after[0]>.25&&after[1]&&after[2])
    sample(s.duration*.98)
    assert.deepEqual(sample(plan[0].hit-.02),before)
    assert.deepEqual(sample(plan[3].hit+.05),after)
    assert.deepEqual(field.geometry.attributes.position.array,original)
    const surface:RenderNode=get('Reflected pressure · spiral charge')
    const attr=surface.geometry.getAttribute('glyph')
    for(const [i,p] of plan.entries()){
      assert.equal(attr.getY(i),+chart[i].breach)
      assert.ok(Math.abs(attr.getW(i)-p.hit)<1e-6)
    }
    fx.setLOD(3)
    assert.ok(get('Reflected pressure · spiral charge'))
    assert.equal(get('Pressure rail'),undefined)
    assert.equal(get('Rolling wake'),undefined)
    assert.equal(get('Incident and reflected caustics'),undefined)
  }finally{fx.dispose()}
})
