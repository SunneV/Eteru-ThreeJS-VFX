import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {wrapPlayEnvelope} from '../src/core/glsl/envelope.js'
import {createVFX} from '../src/engine/engine.js'
import {volumeSource} from '../src/export/ports/roblox/geometry/gpu/volume/index.js'

function checkEffect(id,seed,inspect){
  const state={...defaultState(id),seed}
  const fx=createVFX(state)
  try{
    fx.update(state.duration*.48,[0,0])
    let wing
    fx.group.traverse((o:RenderNode)=>{if(o.isMesh&&o.material?.fragmentShader?.includes('vec4 pigment(Wing w)'))wing=o})
    assert.ok(wing)
    const result=volumeSource(wing,wing.material,wing.geometry.instanceCount)
    assert.ok(result)
    try{inspect(wing,result)}finally{result.geometry.dispose()}
  }finally{fx.dispose()}
}

function inspectMesh(geometry,mesh,limit){
  const {indices,vertices}=mesh
  const {uv,seat}=geometry.attributes
  assert.ok(vertices.length<=limit&&indices.length&&indices.length%3===0)
  assert.equal(new Set(vertices).size,vertices.length)
  const used=new Set()
  let flipped=0,flat=0
  for(let i=0;i<indices.length;i+=3){
    const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]]
    assert.equal(seat.getX(a),seat.getX(b))
    assert.equal(seat.getX(a),seat.getX(c))
    const area=(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-(uv.getX(c)-uv.getX(a))*(uv.getY(b)-uv.getY(a))
    if(area>0)flipped++
    if(!area)flat++
    used.add(a).add(b).add(c)
  }
  assert.equal(used.size,vertices.length)
  assert.equal(flipped,0,'inverted triangles '+flipped+'/'+indices.length/3+' (limit '+limit+')')
  assert.equal(flat,0)
}

for(let id=5092;id<=5107;id++)test('butterfly patterns use the source rig and a stable triangulation '+id,()=>{
  checkEffect(id,11,({material},volume)=>{
    const {geometry:g,vertex,fragment,surface}=volume,n=g.attributes.uv.count
    assert.equal(volume.instances,2)
    assert.match(vertex,/wingAt\(q,seat.x/)
    assert.match(fragment,/vec4 pigment\(Wing w\)/)
    assert.match(fragment,/shedAt\(h.uv,k,side\)-uT/)
    assert.doesNotMatch(vertex+fragment,/gl_FragCoord|modelViewMatrix|projectionMatrix|cameraPosition|vEye=eyePoint/)
    assert.match(vertex,/gl_Position=modelMatrix\*/)
    const tint=Float32Array.from({length:4*n},(_,i)=>(Math.sin(i*12.98)+1)*.5)
    for(const limit of [2300,1600,800,400,200,75,30]){
      const plan=surface({tint,geometry:g},limit)
      inspectMesh(g,plan,limit)
      assert.deepEqual(plan,surface({tint,geometry:g},limit))
    }
  })
})

test('one shot fades are applied exactly once and incomplete materials fall back',()=>{
  checkEffect(5099,852,(o,volume)=>{
    const material={...o.material,uniforms:{...o.material.uniforms,uPlayEnvelope:{value:.41}},
      vertexShader:o.material.vertexShader,fragmentShader:wrapPlayEnvelope(o.material.fragmentShader)}
    const once=volumeSource(o,material,4)
    assert.ok(once)
    assert.equal(once.fragment.match(/gl_FragColor\.a\s*\*=\s*uPlayEnvelope/g)?.length,1)
    assert.equal(volumeSource(o,{...material,uniforms:{}},4),null)
    assert.equal(volumeSource(o,{...material,fragmentShader:'vec4 pigment(Wing w){}'},4),null)
    assert.equal(volumeSource(o,material,3),null)
    once.geometry.dispose()
  })
})
