import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {lcg,generator,jumpGenerator,lcgBytes,lcgUint32,lcgStep} from '../src/core/rng.js'
import {GLSL_CHUNKS,resolveChunks,hash21_a,hash21_b,sat,rot,lookIndex,styleHelpers,wrapPlayEnvelope} from '../src/core/glsl/index.js'
import {fxMaterial,applyPlayEnvelope,compileShaderPair,shaderCacheStats,clearShaderCache} from '../src/core/material.js'
import {buildGeometry,dynamicAttribute,seededArray,instancedFrom,instancedFromOwned,instancedPlane,pushStripQuad,stripIndices,ringPoints,ringStripIndices,trailWeights} from '../src/core/geometry/index.js'

test('owned primitives transfer buffers and draw metadata while borrowed inputs stay independent',()=>{
  const geometry=new T.BoxGeometry(1,2,3,4,5,6)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  geometry.setDrawRange(3,18)
  const position=geometry.getAttribute('position'),index=geometry.index
  const borrowed=instancedFrom(geometry,2)
  const moved=instancedFromOwned(geometry,2,{seed:[[.2,.3],1]})
  assert.equal(moved.getAttribute('position'),position)
  assert.equal(moved.index,index)
  assert.notEqual(borrowed.getAttribute('position'),position)
  assert.notEqual(borrowed.index,index)
  assert.equal(moved.getAttribute('seed').count,2)
  for(const field of ['boundingBox','boundingSphere','groups','drawRange'])assert.deepEqual(moved[field],borrowed[field])
  moved.dispose()
  borrowed.dispose()
})

test('core/rng produces identical LCG sequences, jumps and byte streams',()=>{
  const a=lcg(12345),b=generator(12345)
  for(let i=0;i<16;i++)assert.equal(a(),b())
  let raw=12345>>>0
  const u=lcgUint32(12345),bytes=lcgBytes(12345)
  for(let i=0;i<8;i++){
    raw=(Math.imul(raw,1664525)+1013904223)>>>0
    assert.equal(u(),raw)
    assert.equal(bytes(),raw>>>24)
  }
  // 2^3 = 8 steps ahead
  const ref=lcg(999)
  for(let i=0;i<8;i++)ref()
  const jumped=jumpGenerator(999,3)
  assert.equal(jumped(),ref())
  assert.equal(lcgStep(12345)>>>0,lcgUint32(12345)())
})

test('core/glsl resolves named chunks without duplicates and preserves distinct hash constants',()=>{
  assert.notEqual(hash21_a,hash21_b)
  const resolved=resolveChunks(['sat','hash21_a','sat','rot'])
  assert.equal(resolved.split('\n').length,3)
  assert.ok(resolved.includes(sat))
  assert.ok(resolved.includes(rot))
  assert.ok(GLSL_CHUNKS.styleHelpers.includes('isToon'))
  assert.equal(lookIndex('toon'),3)
  assert.equal(lookIndex('cinematic'),0)
  assert.ok(styleHelpers.includes('stylePick'))
})

test('core/material injects chunks, colorspace, envelope, caches programs and preserves Three defaults',()=>{
  clearShaderCache()
  const base=new T.ShaderMaterial()
  const mat1=fxMaterial({
    chunks:['sat'],
    vertex:'void main(){gl_Position=vec4(0.);}',
    fragment:'void main(){gl_FragColor=vec4(sat(1.2));}',
    uniforms:{uA:{value:1}}
  })
  const mat2=fxMaterial({
    chunks:['sat'],
    vertex:'void main(){gl_Position=vec4(0.);}',
    fragment:'void main(){gl_FragColor=vec4(sat(1.2));}',
    uniforms:{uA:{value:2}}
  })
  assert.equal(mat1.vertexShader,mat2.vertexShader)
  assert.equal(mat1.fragmentShader,mat2.fragmentShader)
  assert.ok(mat1.fragmentShader.includes('#include <colorspace_fragment>'))
  assert.equal(mat1.transparent,base.transparent)
  assert.equal(mat1.forceSinglePass,base.forceSinglePass)
  assert.equal('uLook' in mat1.uniforms,false)
  assert.equal('uPlayEnvelope' in mat1.uniforms,false)
  assert.equal(mat1.userData.fxShaderKey,mat2.userData.fxShaderKey)
  assert.equal(shaderCacheStats().hits,1)
  assert.equal(shaderCacheStats().misses,1)

  const envMat=fxMaterial({
    vertex:'void main(){gl_Position=vec4(0.);}',
    fragment:'void main(){gl_FragColor=vec4(1.);}',
    look:'toon',
    envelope:{value:.5},
    colorspace:false,
    blend:T.AdditiveBlending,
    depth:false
  })
  assert.equal(envMat.uniforms.uLook.value,3)
  assert.equal(envMat.uniforms.uPlayEnvelope.value,.5)
  assert.equal(envMat.blending,T.AdditiveBlending)
  assert.equal(envMat.depthWrite,false)
  assert.equal(envMat.fragmentShader.includes('#include <colorspace_fragment>'),false)
  assert.ok(envMat.fragmentShader.includes('gl_FragColor.a *= uPlayEnvelope;'))

  const plain=new T.ShaderMaterial({fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
  applyPlayEnvelope(plain,{value:.25})
  assert.equal(plain.uniforms.uPlayEnvelope.value,.25)
  assert.equal(wrapPlayEnvelope(plain.fragmentShader),plain.fragmentShader)

  const pair=compileShaderPair({vertex:'void main(){}',fragment:'void main(){}',colorspace:true})
  assert.ok(pair.fragmentShader.includes('#include <colorspace_fragment>'))
})

test('core/geometry builds indexed, instanced, ribbon, and ring geometries cleanly',()=>{
  const idx=[]
  pushStripQuad(idx,0)
  assert.deepEqual(idx,[0,1,2,2,1,3])
  assert.deepEqual(stripIndices(2,4),[4,5,6,6,5,7,6,7,8,8,7,9])

  const g=buildGeometry({position:[[0,0,0,1,0,0,0,1,0,1,1,0],3]},idx)
  assert.equal(g.attributes.position.count,4)
  assert.equal(g.index.count,6)

  const dyn=dynamicAttribute(3,2)
  assert.equal(dyn.usage,T.DynamicDrawUsage)
  assert.equal(dyn.count,3)

  const rng=lcg(7)
  const arr=seededArray(5,4,rng)
  assert.equal(arr.length,20)

  const inst=instancedPlane({count:4,attributes:{pick:[arr,4]}})
  assert.equal(inst.isInstancedBufferGeometry,true)
  assert.equal(inst.instanceCount,4)
  assert.equal(inst.attributes.pick.itemSize,4)

  const fromBase=instancedFrom(new T.BoxGeometry(1,1,1),2,{tag:[new Float32Array([1,2]),1]})
  assert.equal(fromBase.instanceCount,2)
  assert.equal(fromBase.attributes.tag.count,2)

  assert.equal(ringPoints(4,2).length,5)
  assert.deepEqual(ringStripIndices(2),[0,1,2,2,1,3,2,3,0,0,3,1])
  assert.deepEqual(trailWeights(4),[0,.25,.5,.75,1])
})
