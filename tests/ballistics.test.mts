import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {effects,durationFor,patternNames} from '../src/catalog/collection.js'
import {contacts} from '../src/engine/events/index.js'
import {motionAt,autoShot} from '../src/engine/director.js'
import {positionAt,surfacePoint,shotPlan,integrityAt} from '../src/effects/ballistics/plan.js'
import {createVFX} from '../src/engine/engine.js'

const state=(id,changes={})=>{
  const s={...effects[id-1],seed:id,style:'cinematic',quality:'ultra',cadence:'native',shot:'auto',shake:.7,
    main:true,rate:1,height:0,scale:1,density:1,wind:2.4,gusts:.28,direction:72,turbulence:1,...changes}
  s.duration=durationFor(s)
  return s
}
const energy=m=>Math.abs(m.heave)+Math.abs(m.sway)+Math.abs(m.roll)+m.hit
test('real event timings and amplitudes are bounded for every ID and style',()=>{
  let reactions=0
  for(const style of ['natural','cinematic','stylized','toon'])for(const preset of effects){
    const s=state(preset.id,{style})
    let prior=0
    for(const ev of contacts(s)){
      assert.ok(ev.at>=prior&&ev.at<1&&ev.power>0&&ev.span>0&&Number.isFinite(ev.x+ev.y+ev.span+ev.power),'#'+s.id)
      prior=ev.at
      reactions++
    }
    if(!contacts(s).length)assert.equal(energy(motionAt(s,s.duration*.467)),0)
  }
  assert.ok(reactions>1000)
})
test('unmarked events cannot generate fake mid-animation hits',()=>{
  for(const id of [859,1301,4504,4541,4542,4548,2901,412]){
    const s=state(id)
    assert.deepEqual(contacts(s),[],'#'+id)
    assert.equal(autoShot(s),'fixed')
    for(let i=0;i<48;i++)assert.equal(energy(motionAt({...s,shot:'impact'},i*s.duration/24)),0)
  }
  assert.equal(contacts(state(2733)).length,2)
  assert.equal(energy(motionAt(state(2733),2.94)),0)
  assert.ok(energy(motionAt(state(2733),3.955))>0)
})
test('a swell rolls softly and a collapsing lip splashes at separate times',()=>{
  const s=state(4546)
  const events=contacts(s)
  assert.deepEqual(events.map(e=>e.type),['wave','splash'])
  for(const [i,e] of events.entries()){
    const t=e.at*s.duration
    if(!i)assert.equal(energy(motionAt(s,t-.002)),0)
    assert.ok(energy(motionAt(s,t+e.span*.245))>.0005)
  }
  assert.equal(energy(motionAt(s,s.duration*.93)),0)
})
test('24 arrows and every launch pattern target the same physical cell at all LODs',()=>{
  for(const pattern of Object.keys(patternNames)){
    const s=state(4549,{count:24,pattern,aim:'focus',aimX:.49,aimY:-.14,interval:.105,flightSpeed:1.41})
    const shots=shotPlan(s)
    assert.equal(shots.length,24)
    assert.deepEqual(shots,shotPlan({...s,lod:3}))
    for(const p of shots){
      assert.deepEqual(p.end,surfacePoint(.98,-.28,s.target))
      assert.deepEqual(positionAt(p,1,18,-15,2),p.end)
      assert.ok(p.hit>p.launch&&p.hit<s.duration)
    }
  }
})
test('random origins are deterministic, with localized erosion, pass-through and repair',()=>{
  const s=state(4549),shots=shotPlan(s),a=shots[0]
  assert.deepEqual(shots,shotPlan({...s}))
  assert.notDeepEqual(a.p0,shotPlan({...s,seed:1})[0].p0)
  assert.equal(new Set(shots.map(e=>e.p0.join())).size,shots.length)
  assert.equal(integrityAt(s,a.hit-.001,0,0),1)
  assert.ok(integrityAt(s,a.hit+.00001,0,0)<1)
  assert.ok(integrityAt(s,a.hit+.00001,1.8,0)>.99)
  assert.equal(shots.filter(p=>p.passes).length,5)
  assert.equal(integrityAt(s,s.duration,0,0),0)
  assert.equal(contacts(s).length,shots.filter(p=>!p.passes).length)
  assert.equal(energy(motionAt(s,shots.at(-1).hit+.03)),0)
  assert.ok(integrityAt({...s,healing:1},s.duration+5,0,0)>.95)
  // Rewind exactly to a previous unbroken frame.
  assert.equal(integrityAt(s,a.hit-.001,0,0),1)
  const other=state(4554)
  assert.equal(contacts(other).length,16)
  assert.equal(new Set(shotPlan(other).map(e=>e.end.join())).size,16)
})
test('low frame-rate sampling waits for the actual visible arrival pose',()=>{
  const s=state(4549,{cadence:'12',rate:1.37})
  const e=contacts(s)[0]
  const at=Math.ceil(e.at*s.duration*12)/12
  assert.equal(energy(motionAt(s,(at-.001)/s.rate)),0)
  assert.ok(energy(motionAt(s,(at+.031)/s.rate))>0)
})
test('GPU paths and shield uniforms share the solver data for every contact',()=>{
  for(const id of [4549,4550,4552,4554,4555,4556,4559,4560]){
    const s=state(id,{count:24,interval:.127})
    const fx=createVFX(s)
    for(const lod of [3,0]){
      fx.setLOD(lod)
      const paths=shotPlan(s)
      fx.update(paths.at(-1).hit,[7,3])
      let field,body
      fx.group.traverse((o:RenderNode)=>{
        if(o.name==='Localized impact surface')field=o
        if(o.geometry?.attributes.originData?.meshPerAttribute===1)body=o
      })
      const attr=body.geometry.getAttribute('endData')
      for(const path of paths){
        assert.ok(Math.abs(attr.getX(path.i)-path.end[0])<1e-5)
        assert.equal(attr.getW(path.i),Number(path.passes))
      }
      const hits=paths.filter(p=>!p.passes)
      assert.equal(field.material.uniforms.amount.value,hits.length)
      for(const [i,p] of hits.entries())assert.deepEqual(field.material.uniforms.contacts.value[i].toArray().slice(0,3),[...p.uv,p.hit])
    }
    fx.dispose()
  }
})
