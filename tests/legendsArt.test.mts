import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {legends} from '../src/packs/legends/art/index.js'
import {legendsCatalog} from '../src/packs/legends/pack.js'

const peaks=[.34,.48,.40,.47,.58,.53,.46,.43,.53]

function build(record,patch={}){
  const group=new T.Group()
  const tick=legends(group,{...record,style:'cinematic',seed:record.id,...patch})
  const [solid,light,mist]=group.children
  assert.equal(group.children.length,[2,3].includes(record.variant)?2:3)
  if(mist){
    assert.ok((mist as RenderNode).material.transparent&&!(mist as RenderNode).material.depthWrite)
    assert.equal((mist as RenderNode).material.blending,T.NormalBlending)
    assert.ok((mist as RenderNode).material.userData.softDistance>0)
  }
  assert.ok((solid as RenderNode).material.depthWrite)
  assert.ok((light as RenderNode).material.transparent&&!(light as RenderNode).material.depthWrite)
  assert.ok((light as RenderNode).material.userData.softDistance>0)
  return {group,tick}
}

// Only the indexed prefix is live. A prior cast can have used more of the allocation.
function assertBounds(mesh){
  const g=mesh.geometry
  const p=g.attributes.position
  const ink=g.attributes.ink
  const vertices=p.updateRanges[0].count/3
  const {count}=g.drawRange
  const {min,max}=g.boundingBox,{center,radius}=g.boundingSphere
  const pos=new T.Vector3()
  assert.ok(count>0&&count%3===0&&count<=g.index.count)
  assert.ok(radius>0&&radius<10)
  for(let i=0;i<count;i++){
    if(g.index.getX(i)>=vertices)assert.fail('an index points outside the current pose')
  }
  for(let i=0;i<vertices;i++){
    pos.fromBufferAttribute(p,i)
    const uv=g.attributes.uv
    const extent=ink.getW(i)*(ink.getZ(i)>.5?Math.hypot(uv.getX(i),uv.getY(i)):1)
    if(!(pos.distanceTo(center)+extent<=radius+1e-5))assert.fail('the sphere clips a moving vertex')
    for(const axis of ['x','y','z']){
      if(pos[axis]-extent<min[axis]-1e-5||pos[axis]+extent>max[axis]+1e-5)assert.fail('the box clips a moving vertex')
    }
  }
}

test('all nine clips keep solid relief, contact light and bounded dynamic geometry at each LOD',()=>{
  const records=legendsCatalog()
  assert.equal(records.length,peaks.length)
  for(const record of records)for(let lod=0;lod<4;lod++){
    const {group,tick}=build(record,{density:2,lod})
    const buffers=group.children.map((m:RenderNode)=>m.geometry.attributes.position.array)
    tick(3*peaks[record.variant],2,-1)
    for(const mesh of group.children){
      assertBounds(mesh)
      assert.ok(mesh.frustumCulled)
    }
    const relief=(group.children[0] as RenderNode).geometry.boundingBox.getSize(new T.Vector3())
    assert.ok(Math.min(relief.x,relief.y,relief.z)>.1,record.short)
    for(let i=0;i<=24;i++)tick(i/8,2,-1)
    group.children.forEach((mesh:RenderNode,i)=>{
      assert.equal(mesh.geometry.attributes.position.array,buffers[i])
      assert.equal(mesh.geometry.drawRange.count,0)
      assert.equal(mesh.geometry.boundingSphere.radius,0)
    })
  }
})

test('hit, rewind, and a longer take reproduce the same star at contact',()=>{
  const star=legendsCatalog().find(record=>record.variant===7)
  const {group,tick}=build(star)
  const snapshot=group=>group.children.map(mesh=>{
    const {attributes:{position},drawRange}=mesh.geometry
    return {count:drawRange.count,points:position.array.slice(0,drawRange.count?position.updateRanges[0].count:0)}
  })
  tick(.78)
  const {ink,uv}=(group.children[1] as RenderNode).geometry.attributes
  let large=0
  for(let i=0;i<ink.updateRanges[0].count/4;i++){
    if(ink.getZ(i)<.5||ink.getW(i)<=.2)continue
    large++
    assert.ok(Math.abs(Math.hypot(uv.getX(i),uv.getY(i))-1.0823922)<1e-6)
  }
  assert.ok(large>0&&large%8===0)
  const contact=snapshot(group)
  tick(1.7)
  assert.notEqual((group.children[0] as RenderNode).geometry.drawRange.count,contact[0].count)
  tick(.78)
  assert.deepEqual(snapshot(group),contact)
  const retimed=build(star,{duration:10})
  retimed.tick(2.6)
  assert.deepEqual(snapshot(retimed.group),contact)
})

test('all studies deform in depth, pause without uploads and scrub deterministically',()=>{
  for(const record of legendsCatalog()){
    const {group,tick}=build(record)
    const sample=3*peaks[record.variant]
    tick(sample)
    const snapshots=()=>group.children.map(({geometry:g}:RenderNode)=>{
      const positions=g.attributes.position
      return positions.array.slice(0,positions.updateRanges[0].count)
    })
    const before=snapshots()
    const versions=()=>group.children.map((m:RenderNode)=>m.geometry.attributes.position.version)
    const uploads=versions()
    tick(sample)
    assert.deepEqual(versions(),uploads)
    tick(sample+.112)
    const after=snapshots()
    const prev=before[0],next=after[0]
    let changes=0
    for(let i=2;i<Math.min(prev.length,next.length);i+=3){
      if(Math.abs(prev[i]-next[i])>.015)changes++
    }
    assert.ok(changes>24,record.short+' has no motion along the depth axis')
    tick(sample)
    assert.deepEqual(snapshots(),before,record.short)
  }
})

test('a wide arc just above the view passes sphere culling but skips the draw until the camera returns',()=>{
  const fire=legendsCatalog()[0]
  const {group,tick}=build(fire)
  tick(.34*3)
  const [mesh]=group.children
  const {geometry}:RenderNode=mesh
  const {boundingBox,drawRange}=geometry
  const count=drawRange.count
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,30)
  camera.position.z=6
  camera.updateMatrixWorld()
  group.position.y=1.03-boundingBox.min.y
  group.updateMatrixWorld(true)
  const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  assert.ok(new T.Frustum().setFromProjectionMatrix(clip).intersectsObject(mesh))
  Reflect.apply(mesh.onBeforeRender,mesh,[null,null,camera,geometry])
  assert.equal(drawRange.count,0)
  Reflect.apply(mesh.onAfterRender,mesh,[])
  assert.equal(drawRange.count,count)
  camera.position.y=group.position.y+boundingBox.getCenter(new T.Vector3()).y
  camera.updateMatrixWorld()
  Reflect.apply(mesh.onBeforeRender,mesh,[null,null,camera,geometry])
  assert.equal(drawRange.count,count)
  Reflect.apply(mesh.onAfterRender,mesh,[])
})
