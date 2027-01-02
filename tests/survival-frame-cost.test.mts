import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {uploadChanged} from '../src/combat/uploads.js'
import {HEROES} from '../src/survival/data.js'
import {createHeroActor} from '../src/survival/heroes.js'
import {fuseRigid,rigidSets} from '../src/survival/heroes/fuse.js'
import {createFrameCost} from '../src/survival/frameCost.js'

test('a pool is written to the GPU only when its live part changes',()=>{
  const pool=new T.InstancedBufferAttribute(new Float32Array(12),3)
  const flush=count=>{const {version}=pool;uploadChanged(pool,count);return pool.version-version}
  pool.array.set([1,2,3,4,5,6])
  assert.deepEqual([flush(2),flush(2),flush(1),flush(0)],[1,0,0,0])
  pool.setX(1,9)
  assert.equal(flush(1),0)
  assert.equal(flush(2),1)
  // Two flushes before one frame: the second replaces the first, so what
  // only the first one held has to be sent again.
  pool.setX(0,7)
  assert.equal(flush(1),1)
  assert.equal(flush(2),1)
  assert.deepEqual(pool.updateRanges,[{start:0,count:6}])
})

test('fused parts of every hero are rigid in all poses and look the same',t=>{
  for(const {id} of HEROES){
    const scene=new T.Scene(),actor=createHeroActor(scene,id)
    t.after(()=>actor.dispose())
    // The angel's blade joins later and is hidden outside its ultimate.
    assert.deepEqual(rigidSets(actor.rig.group).filter(([{parent}])=>parent.name!=='Angelic blade'),[],id)
    const meshes=[]
    actor.rig.group.traverse((o:RenderNode)=>{if(o.isMesh&&!o.name&&o.parent!==actor.rig.group)meshes.push(o)})
    const state=()=>meshes.map(m=>{m.updateMatrix();return m.visible+m.matrix.elements.join()})
    const rest=state()
    let elapsed=0
    const play=options=>{
      for(let i=0;i<14;i++)actor.update({dt:1/20,elapsed:elapsed+=1/20,x:elapsed,z:0,vx:2,vz:1,aimAngle:elapsed,...options})
      assert.deepEqual(state(),rest,id)
    }
    play({})
    actor.triggerSlash();play({})
    actor.triggerCast();play({})
    actor.triggerDash();play({dashing:true})
    play({parryActive:true,shieldUnlocked:true})
    play({ultimaActive:true})
    actor.setProgress({stats:{armor:9,might:3},level:30,ultimateLevel:3,weapons:{},passives:{},evolved:{}});play({})
  }
  const root=new T.Group(),limb=new T.Group(),steel=new T.MeshBasicMaterial()
  root.add(limb)
  for(let i=0;i<3;i++){
    const part=new T.Mesh(new T.BoxGeometry(),steel)
    part.position.x=i*2
    part.rotation.z=i
    limb.add(part)
  }
  const bounds=()=>new T.Box3().setFromObject(root,true)
  const before=bounds(),triangles=3*36
  const parts=limb.children.length
  fuseRigid(root)
  assert.equal(parts-limb.children.length,2)
  assert.equal((limb.children[0] as RenderNode).geometry.index.count,triangles)
  const after=bounds()
  assert.ok(before.min.distanceTo(after.min)+before.max.distanceTo(after.max)<1e-5)
})

test('frame cost stays silent until asked and never nests a timer',()=>{
  const calls=[]
  const gl={TIME:1,getExtension:()=>({TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2}),createQuery:()=>({}),
    beginQuery(){calls.push('begin')},endQuery(){calls.push('end')},deleteQuery(){calls.push('delete')},
    QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getQueryParameter:(q,name)=>name===3?true:4e6,getParameter:()=>false}
  const timing=createFrameCost(gl)
  timing.begin();timing.end()
  assert.deepEqual(calls,[])
  timing.watch(true)
  timing.begin();timing.end()
  timing.begin()
  timing.begin();timing.end()
  assert.deepEqual(calls,['begin','end','begin','end','begin','end'])
  assert.equal(timing.cost.gpu,4)
  assert.ok(timing.cost.cpu>=0)
  timing.dispose()
  const plain=createFrameCost({getExtension:()=>null})
  plain.watch(true)
  plain.begin();plain.end()
  assert.equal(plain.cost.gpu,0)
})
