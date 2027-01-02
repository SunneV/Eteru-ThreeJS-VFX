import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {defaultState} from '../src/api/state.js'
import {babylon} from '../src/packs/babylon/index.js'
import {sources} from '../src/export/ports/roblox/geometry/source.js'
import {survey} from '../src/export/ports/roblox/geometry/measure.js'
import {topology} from '../src/export/ports/roblox/geometry/topology.js'
import {batches} from '../src/export/ports/roblox/geometry/batches.js'
import {geometryEncoder} from '../src/export/ports/roblox/geometry/codec.js'
import {gather} from '../src/export/ports/roblox/geometry/pose.js'

function capture(id){
  const scene=new Group(),state={...defaultState(id),lod:0}
  const tick=babylon(scene,state)
  for(const node of scene.children.slice()){
    const attrs=(node as RenderNode).geometry?.attributes
    if(!attrs?.gateInfo&&!attrs?.paint)scene.remove(node)
  }
  tick(0)
  const src=sources([scene])
  for(let i=0;i<17;i++){
    tick(state.duration*i/16)
    survey(src.read())
  }
  const plan=topology(src.items,9200),packed=batches(plan)
  assert(plan.total<=4600)
  const xyz=new Float32Array(plan.total*3),rgba=new Uint8Array(plan.total*4)
  const {encode}=geometryEncoder(packed)
  function sample(p){
    tick(state.duration*p)
    src.read()
    gather(plan,xyz,rgba)
    return encode(xyz,rgba,true)
  }
  return {scene,src,sample,rgba}
}

function islands(a){
  const tier=a.volume.tiers.find(t=>t.world===a.world)
  return tier.slots.filter(r=>r.s.first>=0)
}

test('dynamic gates have relief, a separate pair of shock rings and deterministic seek',()=>{
  const {src,scene,sample,rgba}=capture(4487)
  try{
    const first=sample(.7),[gate,flow]=src.items
    assert.equal(islands(gate).length,3)
    assert.equal(islands(flow).length,48)
    const {start,steps,rings}=islands(gate).find(r=>r.s.key===0)
    const last=start+1+(rings.length-2)*steps
    assert(Math.abs(gate.world[4*last+2]-gate.world[4*start+2])>.25)
    assert.notDeepEqual(first,sample(.18))
    assert.equal(islands(gate).length,1)
    assert.deepEqual(first,sample(.7))
    const x=gate.world[4*start]
    scene.position.x=2
    sample(.7)
    assert(Math.abs(gate.world[4*start]-x-2)<1e-5)
    sample(0)
    for(let i=3;i<rgba.length;i+=4)assert.equal(rgba[i],0)
  }finally{src.dispose()}
})

test('moving apertures and independent strokes never connect through a pinched endpoint',()=>{
  for(const id of [4441,4483,4425,4450]){
    const {src,sample}=capture(id)
    try{
      const [gate,flow]=src.items
      for(const p of [.15,.42,.55,.7,.7397260273972602,.85]){
        sample(p)
        assert.equal(islands(gate).length,gate.geometry.drawRange.count/6)
        const paint=flow.geometry.attributes.paint.array,end=flow.geometry.drawRange.count/6+1
        let paths=0
        for(let i=0;i<end;i++)if(paint[8*i+1]&&(!i||!paint[8*i-7]))paths++
        assert.equal(islands(flow).length,paths)
        for(const {s} of islands(flow)){
          assert(s.last/2<end)
          for(let i=s.first;i<=s.last;i+=2)assert.notEqual(paint[4*i+1],0)
        }
      }
      const tier=flow.volume.tiers.find(t=>t.world===flow.world)
      const owner=new Uint16Array(flow.n)
      for(const r of tier.slots)owner.fill(r.start,r.start,r.start+r.steps*r.unit+r.extra)
      const ids=flow.indices
      for(let i=0;i<ids.length;i+=3){
        assert.equal(owner[ids[i]],owner[ids[i+1]])
        assert.equal(owner[ids[i+1]],owner[ids[i+2]])
      }
    }finally{src.dispose()}
  }
})
