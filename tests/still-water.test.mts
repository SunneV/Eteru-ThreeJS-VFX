import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createStillWater} from '../src/stage/stillWater.js'

const petalsOf=stage=>stage.group.getObjectByName('Petals')
const placeOf=(mesh,i)=>{const m=new Matrix4();mesh.getMatrixAt(i,m);return {p:new Vector3().setFromMatrixPosition(m),size:m.getMaxScaleOnAxis()}}

test('a petal falls, lands at its second and place, and stays on the water',()=>{
  const stage=createStillWater({petals:[[1,-2,4],[0,0,9,.8]]}),mesh=petalsOf(stage)
  stage.update(1);assert.equal(placeOf(mesh,0).size,0,'not in the picture yet')
  stage.update(2.5);const high=placeOf(mesh,0);assert.ok(high.size>0&&high.p.y>.8,'in the air')
  stage.update(4.01);const down=placeOf(mesh,0)
  assert.ok(Math.abs(down.p.y)<.12,'on the water');assert.ok(Math.hypot(down.p.x-1,down.p.z+2)<.1,'at its place')
  stage.update(9.5);assert.ok(placeOf(mesh,1).size>placeOf(mesh,0).size*1.5,'its own size')
  stage.dispose()
})

test('the picture of a second does not depend on the seconds before it',()=>{
  const stage=createStillWater({petals:[[1,-2,2],[.4,.2,3]],rings:[[0,0,2.5,1]]}),mesh=petalsOf(stage)
  stage.update(3.7);const straight=[...mesh.instanceMatrix.array]
  stage.update(8);stage.update(.4);stage.update(3.7)
  assert.deepEqual([...mesh.instanceMatrix.array],straight)
  stage.dispose()
})

test('water without petals builds none, and a landing sends a ring out',()=>{
  const plain=createStillWater({});assert.equal(petalsOf(plain),undefined);plain.dispose()
  const stage=createStillWater({petals:[[1,-2,2]]}),water:RenderNode=stage.group.getObjectByName('Water')
  stage.update(1.9);assert.equal(water.material.uniforms.rings.value[0].w,0)
  stage.update(2.2);assert.deepEqual(water.material.uniforms.rings.value[0].toArray().slice(0,3),[1,-2,2])
  stage.dispose()
})
