import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {actionPlan,previewSettings} from '../src/api/actions.js'
import {createActionPreview} from '../src/actors/preview.js'
import {createVolleyTargets} from '../src/actors/volleyTargets.js'
import {byKey} from '../src/catalog/identity.js'
import {stateFor} from '../src/core/document/state.js'
import {planPaths} from '../src/core/ballistics.js'
import {createVFX} from '../src/engine/engine.js'

function fixture(key,scenario,edits={}){
  const raw={...stateFor(byKey(key)),style:'cinematic',height:.31,scale:1.26,
    size:.91,stretch:1.14,girth:.81,lod:0,...edits}
  const s=previewSettings(raw,'auto',scenario)
  const plan=actionPlan(s,'auto',8,null,scenario)
  assert.equal(s.target,'none')
  return {s,plan}
}

for(const [key,scenario,count,payload] of [
  ['volley:ember-arrow-x10','crowd',10,'native'],
  ['volley:golden-arsenal-x10','passive',12,'icicle'],
  ['combinations:falcon-downpour','crowd',20,'orb'],
  ['combinations:forest-archers','crowd',24,'dagger']
]){
  test(scenario+' '+key+' reaches the actual torso mesh at each contact and resets after seeking',()=>{
    const {s,plan}=fixture(key,scenario,{count,payload})
    const fx=createVFX(s),preview=createActionPreview(plan,s),glow=new T.PointLight()
    const primary=fx.group.children[0].children[0]
    const torso:RenderNode=preview.group.getObjectByName('Volley targets · dummy_torso')
    const n=scenario==='crowd'?10:1
    assert.ok(torso.isInstancedMesh)
    assert.equal(torso.count,n)
    const paths=planPaths(s)
    const read=new T.Matrix4(),local=new T.Vector3(),world=new T.Vector3(),shade=new T.Color()
    function seek(time){
      fx.update(time,[1.7,-.3])
      preview.update(time/s.duration,fx,glow)
      preview.group.updateMatrixWorld(true)
      fx.group.updateMatrixWorld(true)
    }
    try{
      const points=torso.geometry.attributes.position
      const seen=new Set()
      for(const path of paths.toReversed()){
        seek(path.hit)
        const index=path.i%n
        torso.getMatrixAt(index,read)
        torso.getColorAt(index,shade)
        assert.ok(shade.r>1&&shade.g<.2)
        seen.add(index)
        const layers=primary.children.filter((node:RenderNode)=>node.geometry?.attributes.actorTarget)
        assert.ok(layers.length>=6)
        for(const node of layers){
          const attr=(node as RenderNode).geometry.attributes.actorTarget
          assert.equal(attr.getW(path.i),1)
          world.fromBufferAttribute(attr,path.i).applyMatrix4(node.matrixWorld)
          let min=Infinity
          for(let i=0;i<points.count;i++){
            local.fromBufferAttribute(points,i).applyMatrix4(read).applyMatrix4(torso.matrixWorld)
            min=Math.min(min,local.distanceToSquared(world))
          }
          assert.ok(Math.sqrt(min)<1e-5,'missed NPC '+index+' by '+Math.sqrt(min)+' m')
        }
      }
      assert.equal(seen.size,n)
      const pose=torso.instanceMatrix.array.slice()
      seek(0)
      torso.getColorAt(0,shade)
      assert.ok(shade.g>.5)
      assert.notDeepEqual(torso.instanceMatrix.array,pose)
      seek(paths[0].hit)
      assert.deepEqual(torso.instanceMatrix.array,pose)
    }finally{
      preview.dispose()
      for(const layer of primary.children){
        const attr=(layer as RenderNode).geometry?.attributes.actorTarget
        if(attr)assert.ok(attr.array.every(v=>v===0))
      }
      fx.dispose()
    }
  })
}

test('one and ten targets have equal draw counts and clear the previous bindings on LOD change',()=>{
  const parent=new T.Group(),counts=[]
  const primary=new T.Group(),secondary=new T.Group()
  let first,second
  primary.userData.setVolleyTargets=v=>{first=v}
  secondary.userData.setVolleyTargets=v=>{second=v}
  for(const mode of ['passive','crowd','solo']){
    const {s,plan}=fixture('volley:ember-arrow-x10',mode)
    const stage=createVolleyTargets(plan,s,parent)
    stage.update(.1,primary)
    if(mode==='solo'){
      assert.equal(first,null)
      assert.equal(parent.children.length,0)
    }else{
      assert.equal(first.length,s.count)
      counts.push(parent.children[0].children.length)
      stage.update(.1,secondary)
      assert.equal(first,null)
      assert.equal(second.length,s.count)
    }
    stage.dispose()
    assert.equal(second,null)
    assert.equal(parent.children.length,0)
  }
  assert.equal(counts[0],counts[1])
  assert.ok(counts[0]<=15)
})
