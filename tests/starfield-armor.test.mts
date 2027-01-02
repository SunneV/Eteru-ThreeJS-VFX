import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {finishHull} from '../src/starfield/armor.js'
import {bakeArmor} from '../src/starfield/armorBake.js'

function facets(points){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.computeVertexNormals()
  return {geometry,ends:[points.length/3]}
}

function edgeMask(model){
  return [...bakeArmor(model)].filter((_,i)=>i%4!==3)
}

test('only an outward fold within one piece catches light',()=>{
  const facet=[0,0,0, 1,0,0, 0,1,0]
  const flat=facets([...facet, 1,0,0, 0,0,0, 0,-1,0])
  const valley=facets([...facet, 1,0,0, 0,0,0, 0,0,1])
  const fold=facets([...facet, 1,0,0, 0,0,0, 0,0,-1])
  assert.ok(edgeMask(flat).every(x=>x===255))
  assert.ok(edgeMask(valley).every(x=>x===255))
  assert.deepEqual(edgeMask(fold),[255,255,0, 255,255,0, 255,255,255, 255,255,0, 255,255,0, 255,255,255])
  assert.ok(edgeMask({...fold,ends:[3,6]}).every(x=>x===255))
  // A continuous curve can have very different normals at the opposing tips.
  const normals=fold.geometry.attributes.normal
  for(const i of [0,1,3,4])normals.setXYZ(i,0,-Math.SQRT1_2,Math.SQRT1_2)
  assert.ok(edgeMask(fold).every(x=>x===255))
})

test('the upper plate shadows the recessed face with no self-shadow on the roof',()=>{
  const model=facets([0,0,0, .1,0,0, 0,.1,0, -1,-1,.5, 1,-1,.5, 0,1,.5])
  const mask=bakeArmor(model)
  assert.deepEqual([...mask].filter((_,i)=>i%4===3),[0,0,0,255,255,255])
  assert.deepEqual(bakeArmor(model),mask)
})

test('the packed finish preserves live materials, damage, joints and LOD for every style',t=>{
  const scene=new T.Scene()
  t.after(()=>disposeTree(scene))
  for(const key of ['shrike','solstice','crucible','thresher','cathedra']){
    const model=buildShip(scene,key,false)
    const {geometry,material}=model.armor
    const index=geometry.index,positions=geometry.attributes.position
    const fingerprint=material.customProgramCacheKey()
    const compile=()=>{
      const shader={...T.ShaderLib.standard,uniforms:{} as Record<string,import('three').IUniform>}
      material.onBeforeCompile(shader)
      return shader
    }
    const original=compile()
    finishHull(model,{key})
    const after=compile()
    const {armor}=geometry.attributes
    assert.equal(armor.count,positions.count)
    assert.equal(armor.array.byteLength,positions.count*4)
    assert.equal(armor.normalized,true)
    assert.equal(geometry.index,index)
    assert.equal(geometry.attributes.position,positions)
    assert.notEqual(material.customProgramCacheKey(),fingerprint)
    assert.equal(after.uniforms.breaches,original.uniforms.breaches)
    if(original.uniforms.joints)assert.equal(after.uniforms.joints.value,original.uniforms.joints.value)
    assert.deepEqual(after.uniforms,original.uniforms)
    assert.match(after.vertexShader,/vArmor=armor/)
    assert.match(after.fragmentShader,/vArmor\.w/)
    assert.doesNotMatch(after.fragmentShader,/undefined/)
    finishHull(model,{key})
    assert.equal(geometry.attributes.armor,armor)
    assert.equal(compile().fragmentShader,after.fragmentShader)
  }
})

test('matching hulls reuse the bake, compact variants and GPU attributes stay independent',t=>{
  const scene=new T.Scene(),unit={key:'caldera'}
  t.after(()=>disposeTree(scene))
  const a=buildShip(scene,unit.key,false),b=buildShip(scene,unit.key,false)
  const c=buildShip(scene,unit.key,true)
  finishHull(a,unit)
  finishHull(b,unit)
  finishHull(c,unit)
  const one=a.armor.geometry.attributes.armor,two=b.armor.geometry.attributes.armor
  assert.notEqual(one,two)
  assert.equal(one.array,two.array)
  const compact=c.armor.geometry.attributes
  assert.notEqual(one.array,compact.armor.array)
  assert.equal(compact.armor.count,compact.position.count)
})
