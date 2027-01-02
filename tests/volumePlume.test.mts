import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/blocks/runtime.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from '../src/core/blocks.js'
import {createComposition} from '../src/core/compose.js'
import {kindParams} from '../src/core/document/schema.js'
import {makeTemplate} from '../scripts/assets.mjs'
import {renderModule} from '../src/export/module.js'

const kind='blk-volume-plume'
const doc={format:'eteru-vfx/1',level:'effect',name:'Lit plume',duration:2.8,
  palette:['#241733','#f76322','#fffeca'],seed:42,render:{kind,params:{height:3.7,density:1.24}}}
function build(params={},lod=0){
  const ctx=createBlockContext({lod,seed:42,duration:2.8})
  const instance=blockBuilderOf(kind)(ctx,{...defaultsForBlock(kind),...params})
  assert.equal(ctx.group.children.length,1)
  const [mesh]=ctx.group.children
  instance.update(1.37)
  return {ctx,mesh,instance}
}

test('the plume uses one bounded 3D volume, with fewer ray samples at lower detail',()=>{
  let last=Infinity
  const instances=[]
  for(let lod=0;lod<4;lod++){
    const {mesh,ctx,instance}=build({},lod)
    const {material,geometry}:RenderNode=mesh
    assert.ok(mesh.frustumCulled)
    assert.equal(material.side,ctx.T.BackSide)
    assert.equal(material.depthWrite,false)
    assert.equal(geometry.index.count,36)
    assert.ok(!geometry.isInstancedBufferGeometry)
    assert.ok(material.uniforms.uCloud.value.isData3DTexture)
    assert.ok(material.userData.volumeSamples<last)
    assert.ok(material.userData.volumeSamples>=4)
    assert.match(material.fragmentShader,/particleDistance\(z\)\/viewRate/)
    last=material.userData.volumeSamples
    instances.push({instance,mesh})
  }
  const sources=new Set(instances.map(({mesh})=>mesh.material.uniforms.uCloud.value.source))
  assert.equal(sources.size,1)
  for(const {instance} of instances)instance.dispose()
})

test('height overrides legacy rise, speed changes growth and rewinding reproduces a pose',()=>{
  assert.equal((kindParams(kind).properties.height as import('../src/core/parameterTypes.js').ParameterSpec).maximum,8)
  const a=build({rise:3.7}),b=build({height:3.7,rise:1}),c=build({height:3.7,speed:2.6})
  assert.deepEqual(a.mesh.scale,b.mesh.scale)
  assert.ok(c.mesh.scale.y>b.mesh.scale.y)
  const pose=a.mesh.scale.clone()
  a.instance.update(.17)
  assert.notDeepEqual(a.mesh.scale,pose)
  a.instance.update(1.37)
  assert.deepEqual(a.mesh.scale,pose)
  a.instance.update(2.8)
  assert.equal(a.mesh.visible,false)
  for(const {instance} of [a,b,c])instance.dispose()
})

function checkVolume(fx){
  fx.update(1.31)
  const meshes=[]
  fx.group.traverse(o=>{if(o.isMesh)meshes.push(o)})
  assert.equal(meshes.length,1)
  assert.ok(meshes[0].material.uniforms.uCloud.value.isData3DTexture)
  assert.ok(meshes[0].material.uniforms.uTime.value>0)
  fx.dispose()
}

test('steam, dust and haze retain the same one-draw volume builder',()=>{
  for(const medium of ['steam','dust','haze']){
    checkVolume(createComposition({...doc,render:{kind,params:{medium}}}))
  }
})

test('standalone Three.js exports instantiate the same plume',async()=>{
  const text=renderModule(await makeTemplate([kind]),doc)
  const source=text.replaceAll('"three"',JSON.stringify(import.meta.resolve('three')))
  const module=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  checkVolume(module.createEffect())
})
