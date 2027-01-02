import type {DisposeSource,RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createAngelImpact} from '../src/combat/angelImpact.js'
import {STUDIO_FLOOR_Y} from '../src/engine/soundstage.js'

const point = new T.Vector3(3.5,1.3,-1.7)
function setup(compact=false){
  const scene=new T.Group()
  const colors=['#321c0d','#fda942','#ffd984','#fff7cc','#ffa329','#ffca54'].map(c=>new T.Color(c))
  const impact=createAngelImpact(scene,colors,compact)
  const mesh=name=>scene.getObjectByName(name)
  function sample(age,power='ultimate',blocked=false,missed=false){
    impact.update(age,point,power,blocked,missed)
    scene.updateMatrixWorld(true)
    const result=[]
    scene.traverseVisible((o:RenderNode)=>{
      if(!o.geometry)return
      const {geometry,material}:RenderNode=o
      const count=o.isInstancedMesh?o.count:geometry.instanceCount??1
      const baseRow={name:o.name,count,pose:o.matrixWorld.toArray(),uniforms:JSON.stringify(material.uniforms)}
      const row:typeof baseRow & {instances?:number[],colors?:number[]}=baseRow
      if(o.isInstancedMesh){
        row.instances=Array.from(o.instanceMatrix.array.subarray(0,count*16))
        row.colors=Array.from(o.instanceColor.array.subarray(0,count*3))
        assert.ok(row.instances.every(Number.isFinite))
        assert.ok(row.colors.every(Number.isFinite))
      }
      result.push(row)
    })
    return result
  }
  return {scene,colors,impact,mesh,sample}
}

test('the first warning, hot contact, airborne debris and cooling fissures replay exactly on random seeks',()=>{
  const {scene,sample,impact,mesh}=setup()
  assert.deepEqual(sample(-1),[])
  const snapshots=[-.19,.005,.17,.4,.82,1.11].map(t=>[t,sample(t)] as const)
  assert.ok(snapshots.every(([,v])=>v.length>0))
  assert.equal(snapshots[0][1].some(row=>row.name==='Solar column'),false)
  assert.ok(snapshots[2][1].some(row=>row.name==='Ejected basalt'))
  assert.ok(snapshots[5][1].some(row=>row.name==='Forked ground fissures'))
  assert.deepEqual(sample(1.32),[])
  for(const [t,expected] of snapshots.reverse()){
    sample(.16,'quick',true)
    assert.deepEqual(sample(t),expected)
  }
  const pos=mesh('Angelic Strike impact').position
  assert.deepEqual(pos.toArray(),[point.x,STUDIO_FLOOR_Y+.033,point.z])
  const resources=new Set<DisposeSource>()
  scene.traverse((o:RenderNode)=>{
    if(o.geometry){resources.add(o.geometry);resources.add(o.material)}
    if(o.isInstancedMesh)resources.add(o as import('three').InstancedMesh)
  })
  for(const resource of resources)resource.addEventListener('dispose',()=>resources.delete(resource))
  impact.dispose()
  assert.equal(resources.size,0)
  assert.equal(scene.children.length,0)
})

test('power expands the wave, column and fragment count with a bounded compact pass',()=>{
  const full=setup(),compact=setup(true)
  let width=0,altitude=0,pieces=0
  for(const [tier,duration] of Object.entries({quick:.78,normal:.96,heavy:1.15,ultimate:1.32})){
    const frame=full.sample(.16*duration,tier)
    const cheap=compact.sample(.16*duration,tier)
    assert.ok(frame.length<=8 && cheap.length<=8)
    const wave=full.mesh('Gilded pressure front').scale.x
    const height=full.mesh('Solar column').scale.y
    const count=full.mesh('Ejected basalt').count
    assert.ok(wave>width && height>altitude && count>pieces)
    width=wave;altitude=height;pieces=count
    assert.ok(compact.mesh('Ejected basalt').count<count)
    assert.ok((compact.mesh('Expanding dust bank') as RenderNode).geometry.instanceCount<(full.mesh('Expanding dust bank') as RenderNode).geometry.instanceCount)
    assert.ok((full.mesh('Expanding dust bank') as RenderNode).geometry.instanceCount<=51)
    assert.deepEqual(full.sample(duration,tier),[])
  }
  full.impact.dispose();compact.impact.dispose()
})

test('guards and misses never break terrain and the contact dims when damage is avoided',()=>{
  const {mesh,sample,impact,colors}=setup()
  sample(.05)
  const flash=(mesh('White contact') as RenderNode).material.uniforms.flash
  const peak=flash.value
  const blocked=sample(.05,'ultimate',true)
  const guarded=flash.value
  const missed=sample(.05,'ultimate',false,true)
  assert.ok(peak>guarded && guarded>flash.value)
  for(const frame of [blocked,missed]){
    assert.ok(frame.some(r=>r.name==='White contact'))
    for(const name of ['Forked ground fissures','Expanding dust bank','Ejected basalt','Solar column'])
      assert.equal(frame.some(r=>r.name===name),false)
  }
  const before=sample(.14)
  colors[1].setHex(0x55beef)
  assert.notDeepEqual(sample(.14),before)
  assert.deepEqual(sample(.8,'ultimate',true),[])
  impact.dispose()
})
