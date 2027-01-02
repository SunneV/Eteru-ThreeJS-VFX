import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import '../src/runtime.js'
import {mirrored,tested,wholeView} from '../src/core/matter/wholeView.js'
import {createStillWater} from '../src/stage/stillWater.js'
import {valleyHaze} from '../src/core/matter/haze.js'

test('air over the whole view is told from a mirrored lens and tests no depth there',()=>{
  const lens=new PerspectiveCamera(60,1.6,.1,900);lens.updateProjectionMatrix()
  assert.equal(mirrored(lens),false);assert.equal(tested(false,lens),true);assert.equal(tested(true,lens),false)
  const slanted=lens.clone();slanted.projectionMatrix.elements[6]=.4
  assert.equal(mirrored(slanted),true);assert.equal(tested(false,slanted),false)
  assert.match(wholeView(90),/90\.0/)
})
test('the haze of a valley is one flat mesh that is never culled',()=>{
  const group=new Group();valleyHaze(group,{uniforms:{}})
  const [mesh]=group.children
  assert.equal(mesh.frustumCulled,false);assert.equal((mesh as RenderNode).geometry.type,'PlaneGeometry')
  assert.match((mesh as RenderNode).material.fragmentShader,/vWay/)
})
test('a lake is finest where it is told',()=>{
  const lake=createStillWater({size:330,middle:[4,60]}),water:RenderNode=lake.group.getObjectByName('Water')
  assert.deepEqual([water.position.x,water.position.z],[4,60]);assert.equal(water.material.uniforms.middle.value.y,60)
  lake.dispose()
})
