import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {bakeMasonry} from '../src/stage/cathedralBatches.js'
import {createDungeonHall} from '../src/stage/dungeonHall.js'
import {createMeadowAqueduct} from '../src/stage/meadowAqueduct.js'
import {makeCloudPanoramaTexture} from '../src/stage/meadowTextures.js'
import {disposeTree} from '../src/core/dispose.js'

test('pillars reuse local geometry, keep separate pivots, and dispose every instance once',()=>{
  const stage=createDungeonHall({breakAt:1,destructiblePillars:[2,3],ceilingShatterAt:2})
  const pillars=stage.group.children.filter(child=>child.name.startsWith('pillar_'))
  assert.equal(pillars.length,6)
  const ribs=pillars.flatMap(p=>p.children.filter(o=>o.geometry?.parameters?.radialSegments===6))
  assert.equal(ribs.length,36)
  assert.equal(new Set(ribs.map(o=>o.geometry)).size,1)
  const batches=[]
  stage.group.traverse(o=>{if(o.isInstancedMesh&&o.geometry.type==='DodecahedronGeometry')batches.push(o)})
  assert.equal(batches.length,4)
  assert.equal(new Set(batches.map(batch=>batch.geometry)).size,1)
  assert.equal(new Set(batches.map(batch=>batch.instanceMatrix)).size,batches.length)
  const upper=p=>p.children.find(child=>child.isGroup&&child.position.y>2.2)
  const intact=upper(pillars[0]),fractured=upper(pillars[2])
  stage.update(1.7)
  assert.notEqual(fractured.rotation.z,0)
  assert.equal(intact.rotation.z,0)
  const resources=[...batches,batches[0].geometry,ribs[0].geometry]
  const calls=resources.map(()=>0)
  for(const [i,resource] of resources.entries())resource.addEventListener('dispose',()=>calls[i]++)
  stage.dispose()
  assert.deepEqual(calls,resources.map(()=>1))
})

test('a moonlit hall releases every retained glass, shaft, pool and slate texture once',()=>{
  const stage=createDungeonHall({mood:'moonlit',hallScale:1.55})
  const maps=new Set(),materials=new Set(),geometries=new Set()
  stage.group.traverse(o=>{
    if(!o.material?.map)return
    maps.add(o.material.map)
    materials.add(o.material)
    geometries.add(o.geometry)
  })
  assert.equal(maps.size,5)
  const resources=[...maps,...materials,...geometries]
  const counts=resources.map(()=>0)
  resources.forEach((resource,i)=>resource.addEventListener('dispose',()=>counts[i]++))
  stage.dispose()
  assert.deepEqual(counts,resources.map(()=>1))
})

test('masonry merges retire only replaced shapes and preserve geometry shared with an unmerged pivot',()=>{
  const root=new T.Group(),pivot=new T.Group(),material=new T.MeshBasicMaterial()
  const retained=new T.BoxGeometry(),retired=new T.BoxGeometry()
  const mesh=geometry=>new T.Mesh(geometry,material)
  root.add(pivot,mesh(retained),mesh(retired),mesh(retired))
  pivot.add(mesh(retained))
  let retainedReleases=0,retiredReleases=0
  retained.addEventListener('dispose',()=>retainedReleases++)
  retired.addEventListener('dispose',()=>retiredReleases++)
  bakeMasonry(root,[material],new Set(),[pivot])
  assert.equal(retainedReleases,0)
  assert.equal(retiredReleases,1)
  assert.equal(pivot.children[0].geometry,retained)
  disposeTree(root)
  assert.equal(retainedReleases,1)
  assert.equal(retiredReleases,1)
})

test('settled rubble skips uploads and recomputes trajectories on gravity changes and seeks',()=>{
  const stage=createDungeonHall({seed:8135,mood:'moonlit',hallScale:1.55,
    gravityField:true,ceilingShatterAt:.8,pillarGrazeAt:.3,breakAt:.62})
  const batch=stage.group.getObjectByName('ceiling_boulders').children[0]
  const gravity={center:[0,1.9,-1],pullAt:1.2,releaseAt:2.1}
  const frame=t=>stage.update(t,null,[],gravity)
  const snapshot=()=>batch.instanceMatrix.array.slice()
  frame(2.6)
  const release=snapshot()
  gravity.center[0]=1.25
  frame(2.6)
  assert.notDeepEqual(snapshot(),release)
  gravity.center[0]=0
  frame(15)
  const landed=snapshot(),version=batch.instanceMatrix.version
  frame(30)
  assert.equal(batch.instanceMatrix.version,version)
  gravity.center[2]=3
  frame(30)
  assert.notDeepEqual(snapshot(),landed)
  gravity.center[2]=-1
  frame(0)
  assert.equal(batch.visible,false)
  frame(1.55)
  assert.equal(batch.count,40)
  assert.ok(batch.visible)
  frame(2.6)
  assert.deepEqual(snapshot(),release)
  frame(16)
  assert.deepEqual(snapshot(),landed)
  stage.dispose()
})

test('the meadow reuses three live light arrays and preserves snapshots across cuts',()=>{
  const stage=createMeadowAqueduct({seed:4042})
  const live=()=>stage.getLights({live:true})
  const daylight=live()
  const morning=stage.getLights()
  assert.equal(morning[0].color,'#ffba74')
  assert.notEqual(morning[0].position,daylight[0].position)
  stage.update(17)
  assert.equal(live(),daylight)
  assert.equal(daylight[0].color,'#ff5a48')
  assert.equal(morning[0].color,'#ffba74')
  stage.update(20.2)
  const fire=live(),snapshot=stage.getLights()
  const intensity=snapshot[0].intensity
  assert.equal(snapshot,stage.getLights())
  stage.update(21.3)
  assert.equal(live(),fire)
  assert.notEqual(fire[0].intensity,intensity)
  assert.equal(snapshot[0].intensity,intensity)
  stage.update(45)
  const ash=live()
  assert.equal(ash.length,1)
  stage.update(20.2)
  assert.deepEqual(stage.getLights(),snapshot)
  const arrays=new Set()
  for(let i=0;i<1200;i++){
    stage.update(i/20)
    arrays.add(live())
  }
  assert.equal(arrays.size,3)
  const plants=[]
  stage.group.traverse(o=>{if(o.isInstancedMesh)plants.push(o)})
  const grass=plants.find(o=>o.count===9800),occlusion=plants.find(o=>o.count===10900)
  assert.ok(!grass.visible&&!occlusion.visible)
  const root=grass.instanceMatrix.array.slice(12,15)
  stage.update(0)
  assert.ok(grass.visible&&occlusion.visible)
  assert.deepEqual(grass.instanceMatrix.array.slice(12,15),root)
  assert.equal(occlusion.instanceMatrix.array[12],root[0])
  stage.dispose()
})

test('the seeded cloud panorama retains its RGBA samples and wraps across the horizon',t=>{
  const previous=globalThis.document
  t.after(()=>{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  })
  globalThis.document={createElement(type){
    assert.equal(type,'canvas')
    return {getContext(){
      const canvas=this
      return {
        createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),
        putImageData:image=>{canvas.pixels=image.data}
      }
    }}
  }}
  const texture=makeCloudPanoramaTexture()
  const {pixels,width,height}=texture.image
  assert.equal(width,1536)
  assert.equal(height,256)
  const rgba=(x,y)=>Array.from(pixels.subarray((y*width+x)*4,(y*width+x+1)*4))
  assert.deepEqual(rgba(0,0),[66,78,113,0])
  assert.deepEqual(rgba(128,23),[105,104,127,138])
  assert.deepEqual(rgba(335,77),[133,124,143,116])
  assert.deepEqual(rgba(744,199),[152,130,130,247])
  assert.deepEqual(rgba(1,254),rgba(1535,254))
  assert.equal(texture.wrapS,T.RepeatWrapping)
  texture.dispose()
})
