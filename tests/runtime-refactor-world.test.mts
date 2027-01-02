import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {worldBatches} from '../src/engine/worldBatches.js'
import {HighlandBatch} from '../src/engine/highlandBatch.js'
import {createBackdrop} from '../src/engine/backdrop.js'
import {makeHighlands} from '../src/engine/highlands.js'
import {disposeTree} from '../src/core/dispose.js'

test('growing the land batch preserves UV projection, colours and normals across chunk boundaries',()=>{
  const group=new T.Group()
  const {land}=worldBatches(group,5,()=>.5)
  const color=new T.Color(.125,.375,.625)
  for(let i=0;i<513;i++)land.tri([0,0,0],[0,0,5],[5,0,0],color)
  const mesh=land.bake(new T.MeshLambertMaterial(),true,false)
  const {position,uv,normal,color:tint}=mesh.geometry.attributes
  for(const a of [position,uv,normal,tint]){
    assert.equal(a.count,1539)
    assert.equal(a.array.byteLength,a.array.buffer.byteLength)
  }
  assert.deepEqual([...uv.array.slice(-6)],[.5,.5,.5,0,1,.5])
  assert.deepEqual([...normal.array.slice(-3)],[0,1,0])
  assert.deepEqual([...tint.array.slice(-3)],color.toArray())
  disposeTree(group)
})

test('indexed batches grow through the 16-bit restart sentinel without losing triangle order',()=>{
  const batch=new HighlandBatch((_,geometry)=>geometry,2)
  for(let i=0;i<65536;i++)batch.vertex(i,0,0,.25,.5)
  for(let i=0;i<3;i++)batch.quad(0,1,2,65535)
  const geometry=batch.bake('wide',null,false)
  assert.ok(geometry.index.array instanceof Uint32Array)
  assert.deepEqual([...geometry.index.array.slice(-6)],[0,1,65535,1,2,65535])
  assert.equal(geometry.index.count,18)
  assert.equal(geometry.attributes.position.getX(65535),65535)
  assert.equal(geometry.attributes.uv.getY(65535),.5)
  geometry.dispose()
})

test('the backdrop owns every highland material, the three shared maps and the dais',()=>{
  const scene=new T.Scene(),backdrop=createBackdrop(scene,{shadowMap:{}})
  const highlands=backdrop.selectWorld(true)
  const all=new Set<DisposeSource>(),textures=new Set<DisposeSource>()
  for(const root of [highlands.group,backdrop.studio,backdrop.dais])root.traverse(o=>{
    if(!o.geometry)return
    all.add(o.geometry)
    all.add(o.material)
    for(const uniform of Object.values<import('three').IUniform>(o.material.uniforms??{}))
      if(uniform.value?.isTexture)textures.add(uniform.value)
  })
  assert.equal(textures.size,3)
  assert.equal(highlands.group.children.length,8)
  assert.equal((backdrop.dais.children[0] as RenderNode).geometry.attributes.position.count,12048)
  const counts=new Map()
  for(const resource of [...all,...textures]){
    counts.set(resource,0)
    resource.addEventListener('dispose',()=>counts.set(resource,counts.get(resource)+1))
  }
  const grade=highlands.group.children[0].material.uniforms
  backdrop.applyBackdrop('night',true)
  assert.equal(grade.zenith.value.getHex(),0x0b1626)
  backdrop.applyBackdrop('studio',false)
  assert.equal(highlands.group.visible,false)
  backdrop.dispose()
  for(const count of counts.values())assert.equal(count,1)
  assert.equal(scene.children.length,0)
})

test('every ridge of the highlands has a far side, so a flight over it finds whole mountains',()=>{
  const {group}=makeHighlands(new T.Scene()),{position,uv}=(group.children.find(m=>m.name==='Ridge') as RenderNode).geometry.attributes,W=832
  for(const ring of [0,1,2]){
    const own=[];for(let i=0;i<position.count;i++)if(uv.getX(i)===ring)own.push(i)
    const row=k=>own.slice(k*W,(k+1)*W),mean=(ids,f)=>ids.reduce((a,i)=>a+f(i),0)/ids.length,high=i=>position.getY(i),far=i=>Math.hypot(position.getX(i),position.getZ(i))
    const rows=own.length/W,crest=row(15),again=row(16),foot=row(rows-1)
    // The valley sees the crest as before: the far side starts on vertices of its own at the same places.
    for(let i=0;i<W;i+=97)assert.ok(Math.abs(high(crest[i])-high(again[i]))<1e-5&&Math.abs(far(crest[i])-far(again[i]))<1e-4)
    assert.ok(foot.every(i=>high(i)<-4.9),'it reaches down below the valley')
    assert.ok(mean(foot,far)>mean(crest,far)+6,'and lies outside')
  }
})
