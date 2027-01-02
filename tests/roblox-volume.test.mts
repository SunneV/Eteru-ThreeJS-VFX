import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {wrapPlayEnvelope} from '../src/core/glsl/envelope.js'
import {createVFX} from '../src/engine/engine.js'
import {volumeSource} from '../src/export/ports/roblox/geometry/gpu/volume/index.js'

function surfaces(id){
  const state=defaultState(id),list=[]
  const fx=createVFX(state)
  fx.update(state.duration*.42,[0,0])
  fx.group.traverse((o:RenderNode)=>{
    if(!o.isMesh||!o.material.isShaderMaterial)return
    const n=o.instanceMatrix?.count??o.geometry.instanceCount??1
    const volume=volumeSource({geometry:o.geometry},o.material,n)
    if(volume)list.push({o,volume,n})
  })
  return {list,dispose:()=>fx.dispose()}
}

const cases:[number,string[]][]=[
  [424,['Drained ground','Black flames','Light']],
  [407,['Burning line','Wall','Light']],
  [4888,['Medium']],
  [4780,['Kiln / Advected gas']],
  [420,['Thermal transport · flame','Refracted air','Thermal transport · smoke']]
]

for(const [id,names] of cases)test('world-space field follows authored geometry '+id,()=>{
  const {list,dispose}=surfaces(id)
  try{
    assert.deepEqual(list.map(({o})=>o.name).sort(),[...names].sort())
    for(const {o,n,volume} of list){
      const {geometry:g,vertex,fragment}=volume
      assert.notEqual(g,o.geometry)
      assert.doesNotMatch(vertex+fragment,/gl_FragCoord|modelViewMatrix|projectionMatrix|cameraPosition|uParticleDepth/)
      assert.match(vertex,/gl_Position=modelMatrix\*/)
      assert.match(fragment,/gl_FragColor=/)
      const xyz=g.attributes.position
      assert.ok(xyz.count>=36&&xyz.count<=9200)
      assert.equal(xyz.count,g.attributes.uv.count)
      for(const [name,attr] of Object.entries<import('../src/core/renderNode.js').RenderAttribute>(o.geometry.attributes)){
        if(attr.isInstancedBufferAttribute)assert.equal(g.attributes[name],attr)
      }
      const tri=g.index.array
      assert.equal(tri.length%3,0)
      assert.ok(tri.length<=59997)
      const edges=new Map()
      for(let i=0;i<tri.length;i+=3)for(let k=0;k<3;k++){
        const a=tri[i+k],b=tri[i+(k+1)%3]
        assert.ok(a<xyz.count&&b<xyz.count&&a!==b)
        const key=Math.min(a,b)*xyz.count+Math.max(a,b)
        edges.set(key,(edges.get(key)??0)+1)
      }
      for(const count of edges.values())assert.ok(count===1||count===2)
      if(o.name==='Medium'||o.name==='Refracted air'||o.name.endsWith('· smoke')){
        for(const count of edges.values())assert.equal(count,2)
      }
      const repeat=volumeSource(o,o.material,n)
      assert.deepEqual(repeat.geometry.index.array,tri)
      assert.deepEqual(repeat.geometry.attributes.position.array,xyz.array)
      assert.equal(repeat.vertex,vertex)
      for(const result of [volume,repeat])result.geometry.dispose()
    }
  }finally{dispose()}
})

test('incomplete and unrelated shader contracts fall back without touching the source',()=>{
  const {list,dispose}=surfaces(4888)
  try{
    const {o,n}=list[0],source=o.geometry
    const incomplete={...o.material,fragmentShader:'float eddy(vec3 p){}'}
    assert.equal(volumeSource(o,incomplete,n),null)
    assert.equal(volumeSource(o,{...o.material,uniforms:{}},n),null)
    assert.equal(o.geometry,source)
  }finally{dispose()}
})

test('finite play envelopes preserve every volume and affect opacity only once',()=>{
  for(const [id] of cases){
    const {list,dispose}=surfaces(id)
    try{
      for(const {o,n,volume} of list){
        const material={...o.material,uniforms:{...o.material.uniforms,uPlayEnvelope:{value:.41}},
          vertexShader:o.material.vertexShader,fragmentShader:wrapPlayEnvelope(o.material.fragmentShader)}
        const once=volumeSource(o,material,n)
        assert.ok(once,o.name)
        assert.equal(once.geometry.attributes.position.count,volume.geometry.attributes.position.count)
        assert.equal(once.fragment.match(/gl_FragColor\.a\s*\*=\s*uPlayEnvelope/g)?.length,1)
        once.geometry.dispose()
        volume.geometry.dispose()
      }
    }finally{dispose()}
  }
})
