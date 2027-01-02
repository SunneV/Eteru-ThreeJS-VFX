import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Color,Vector3} from 'three'
import {createExplosion} from '../src/combat/explosion.js'
import {elements} from '../src/combat/plan.js'
import {disposeTree} from '../src/engine/engine.js'

const event={end:new Vector3(3.43,1.12,-.85),contact:2.72,seed:137,blastRadius:3.4,variant:'detonate',defense:'hit'}
const fixture=()=>{
  const group=new Group(),colors=elements.fire.colors.map(c=>new Color(c)),pool=[]
  const blast=createExplosion(group,colors,(p,d,w,l,c,g)=>pool.push([...p,...d,w,l,c.getHex(),g]))
  const root=group.getObjectByName('Orb detonation')
  const wave=root.getObjectByName('Blast wave'),corona=root.getObjectByName('Stellar corona')
  const cloud:RenderNode=root.getObjectByName('Rolling fire cloud')
  function seek(age,e:typeof event & {groupWard?:{primary:boolean}}=event){
    pool.length=0
    blast(e.contact+age,{},[e])
    return {visible:root.visible,pool:pool.slice(),radius:wave.scale.x,corona:corona.visible,
      cloud:cloud.scale.toArray(),energy:cloud.material.uniforms.energy.value}
  }
  return {group,colors,seek,root,wave,cloud}
}

test('blast wave follows the 12 m/s secondary contacts and stops at the authored radius',()=>{
  const f=fixture()
  try{
    for(const [variant,blastRadius] of [['detonate',3.4],['supernova',6.3]] as const){
      for(const dt of [.13,.235,.425,.56,.675]){
        const frame=f.seek(dt,{...event,variant,blastRadius})
        assert.ok(Math.abs(frame.radius-Math.min(blastRadius,12*dt))<1e-6)
        assert.deepEqual(f.root.position,event.end)
        assert.ok(Math.abs(f.wave.getWorldPosition(new Vector3()).y-.041)<1e-6)
        assert.equal(frame.corona,variant==='supernova')
        assert.ok(frame.pool.length>0&&frame.pool.flat().every(Number.isFinite))
      }
    }
    const frame=f.seek(.182)
    f.seek(.62,{...event,variant:'supernova',seed:912})
    f.seek(-.3)
    assert.deepEqual(f.seek(.182),frame)
    f.colors[1].set('#a84fff')
    assert.equal((f.cloud as RenderNode).material.uniforms.body.value.getHexString(),'a84fff')
  }finally{disposeTree(f.group)}
})

test('an evade, a shared dome or the end of the 1.2 second lifetime suppresses the entire detonation',()=>{
  const f=fixture()
  try{
    assert.equal(f.seek(.2).visible,true)
    for(const frame of [f.seek(-.01),f.seek(.24,{...event,defense:'evade'}),
      f.seek(.18,{...event,defense:'ward',groupWard:{primary:true}}),f.seek(1.2)]){
      assert.equal(frame.visible,false)
      assert.equal(frame.pool.length,0)
    }
    assert.ok(f.seek(.42).energy>f.seek(1.06).energy)
  }finally{disposeTree(f.group)}
})
