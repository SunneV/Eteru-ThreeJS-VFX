import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {cameraOf,runtimeOf} from '../src/core/registry.js'
import {plan,wonderOf} from '../src/packs/wonders/gift/index.js'
import {BLOW,inside,LAST,OPEN,wayInto} from '../src/packs/wonders/gift/timing.js'

const GIFT=4962,stateOf=patch=>({...defaultState(GIFT),...patch}),{render}=runtimeOf('gift')
const built=state=>{
  const root=new Group(),tick=render(root,state),meshes=[]
  tick(OPEN+.5,0,0)
  root.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  return {root,tick,meshes}
}

test('a wonder in a gift runs forward, strikes on the blow of the gift and ends with it',()=>{
  assert.equal(inside.length,10)
  for(const w of inside){
    const way=wayInto(w),[blow]=[...w.hits].sort((a,b)=>b[1]-a[1])[0],hz=60
    assert.ok(Math.abs(way(BLOW)-blow)<1e-9&&Math.abs(way(LAST)-w.duration)<1e-9,w.short)
    for(let t=OPEN;t<LAST;t+=1/hz)assert.ok(way(t+1/hz)>way(t),w.short+' stops at '+t)
    // Nobody sees the seam at the blow.
    assert.ok(Math.abs((way(BLOW)-way(BLOW-.01))-(way(BLOW+.01)-way(BLOW)))<.0005,w.short)
  }
})

test('the seed picks the wonder unless the owner of the gift does',()=>{
  const seeds=Array.from({length:200},(_,i)=>i*7919+3)
  assert.equal(new Set(seeds.map(seed=>wonderOf({seed}).form)).size,inside.length)
  inside.forEach((w,i)=>assert.equal(wonderOf({seed:5,inside:i+1}),w))
  assert.equal(new Set(seeds.map(seed=>plan(seed).wrap)).size,5)
})

test('every wonder comes out of its gift, with its own colours on the paper',()=>{
  const papers=new Set()
  for(let i=1;i<=inside.length;i++){
    const {root,tick,meshes}=built(stateOf({inside:i,lod:2})),gift=meshes.find(m=>m.name==='Gift')
    papers.add(gift.material.uniforms.cloth.value.getHex())
    // The snow of the land is drawn before the bodies of the take, so they stay clean.
    const land=meshes.find(m=>m.name==='Snow on the land')
    assert.ok(meshes.filter(m=>m!==land&&m.material.depthWrite).every(m=>m.material.transparent&&m.renderOrder>land.renderOrder),inside[i-1].short)
    tick(BLOW+.1)
    assert.ok(root.userData.light?.intensity>0,inside[i-1].short+' lights the stage at its blow')
    tick.dispose()
  }
  assert.equal(papers.size,inside.length)
})

test('far away a gift is much lighter and the same seed builds the same take',()=>{
  const size=lod=>{const {tick,meshes}=built(stateOf({inside:1,lod}));tick.dispose();return meshes.reduce((n,m)=>n+m.geometry.attributes.position.count*(m.geometry.instanceCount<1e9?m.geometry.instanceCount??1:1),0)}
  assert.ok(size(2)<size(0)*.6,size(2)+' of '+size(0))
  assert.equal(JSON.stringify(plan(77)),JSON.stringify(plan(77)))
})

test('the camera backs away without a jump and never into the ground',()=>{
  for(let i=1;i<=inside.length;i++){
    const s=stateOf({inside:i}),at=t=>cameraOf(s).frame(s,t/LAST)
    let last=at(0)
    for(let t=1/30;t<=LAST;t+=1/30){
      const now=at(t),step=Math.hypot(...now.eye.map((x,j)=>x-last.eye[j]))
      assert.ok(step<.42&&now.eye[1]>=1&&Number.isFinite(now.half),inside[i-1].short+' '+t.toFixed(2)+' '+step)
      last=now
    }
  }
})
