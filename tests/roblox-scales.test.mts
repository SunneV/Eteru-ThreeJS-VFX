import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {volumeSource} from '../src/export/ports/roblox/geometry/gpu/volume/index.js'

test('both scale emissions keep seeded flight samples in the six-point particle pool',()=>{
  for(let id=5092;id<=5107;id++){
    const state={...defaultState(id),seed:11}
    const fx=createVFX(state)
    try{
      fx.update(state.duration*.57,[0,0])
      let emitter
      fx.group.traverse((o:import('../src/core/renderNode.js').RenderNode)=>{if(o.isMesh&&o.material?.uniforms?.uAir&&o.material?.uniforms?.uMargin)emitter=o})
      assert.ok(emitter)
      const {geometry,material}=emitter
      const first=volumeSource(emitter,material,geometry.instanceCount)
      const next=volumeSource(emitter,material,geometry.instanceCount)
      assert.ok(first?.spark)
      assert.ok(first.instances>0&&first.instances<=416)
      assert.equal(first.geometry.attributes.position.count,9)
      assert.doesNotMatch(first.vertex,/cameraPosition|projectionMatrix|modelViewMatrix/)
      assert.match(first.vertex,/wingAt\(seat.zw/)
      assert.equal(first.fragment,material.fragmentShader)
      const signs=new Set()
      for(const key of ['seat','trait']){
        const attr=first.geometry.attributes[key]
        assert.equal(attr.count,first.instances)
        assert.notEqual(attr,geometry.attributes[key])
        assert.deepEqual(attr.array,next.geometry.attributes[key].array)
        if(key==='trait')for(let i=0;i<attr.count;i++)signs.add(attr.getW(i)<0)
      }
      assert.equal(signs.size,2)
      first.geometry.dispose()
      next.geometry.dispose()
    }finally{fx.dispose()}
  }
})
