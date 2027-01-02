import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createCombat} from '../src/combat/runtime.js'
import {wingMotions} from '../src/combat/plan.js'
import {wingStroke} from '../src/combat/wingSkeleton.js'
import {clipPlan} from '../mcp/video.mjs'
import {qualityStatus} from '../mcp/review.mjs'

test('one launch stroke, two slow corrective beats and a delayed wrist in every motion',()=>{
  const dips=list=>list.filter((x,i)=>x<-.25&&x<=list[i-1]&&x<list[i+1]).length
  for(const style of Object.keys(wingMotions)){
    const sample=(open,rise,hang)=>wingStroke({open,rise,hang},style)
    const sequence=fn=>Array.from({length:201},(_,i)=>fn(i/200))
    assert.equal(dips(sequence(u=>sample(u,0,0).top)),0)
    assert.equal(dips(sequence(u=>sample(1,u,0).top)),1)
    assert.equal(dips(sequence(u=>sample(1,1,u).top)),2)
    assert.ok(sample(1,.16,0).tip>sample(1,.16,0).fore)
  }
})

test('the articulated wings remain on the back, pitch forward, clear the ground and replay on seek',t=>{
  for(const wingMotion of Object.keys(wingMotions)){
    const take=createCombat({type:'special',power:'ultimate',seed:733,wingMotion,wingPitch:32})
    t.after(()=>take.dispose())
    const b=take.plan.beats[0],root=take.angel.roots[0],mesh:RenderNode=root.children[0]
    const bones=[]
    mesh.traverse((o:RenderNode)=>{if(o.isBone)bones.push(o)})
    assert.equal(bones.length,6)
    for(let i=1;i<bones.length;i++)assert.equal(bones[i].parent,bones[i-1])
    const axis=new Vector3(Math.sin(b.yaw),0,Math.cos(b.yaw))
    const v=new Vector3(),m=new Matrix4()
    for(let i=0;i<180;i++){
      const time=b.end*i/180
      take.update(time)
      if(!root.visible)continue
      const frame=take.cast.hero.backFrame()
      assert.ok(root.position.distanceTo(frame.left)<1e-6)
      if(time>b.angel.lift+.14&&time<b.release-.12){
        assert.ok(v.set(0,1,0).applyQuaternion(frame.quaternion).dot(axis)>-.02)
        assert.ok(bones[0].rotation.x>.3)
      }
      mesh.updateWorldMatrix(true,false)
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,m)
        const bend=mesh.material.uniforms.uBend.value*(.35+.65*mesh.instanceColor.getX(j))*(1-.6*mesh.instanceColor.getY(j))
        v.set(.35,1,.06+bend).applyMatrix4(m)
        assert.ok(v.x>=-.02,wingMotion+' crosses the spine at '+time)
        assert.ok(v.applyMatrix4(mesh.matrixWorld).y>-.02,wingMotion+' below floor at '+time)
      }
    }
    take.update(1.48)
    const pose=mesh.instanceMatrix.array.slice()
    take.update(b.release)
    take.update(1.48)
    assert.deepEqual(mesh.instanceMatrix.array,pose)
  }
})

test('the rising impact reveals four widening halos in order, never before contact',t=>{
  const take=createCombat({type:'special',seed:733})
  t.after(()=>take.dispose())
  const halos:RenderNode=take.group.getObjectByName('Angelic target halos'),hit=take.plan.events[0]
  for(const [age,n] of [[-.5,0],[0,0],[.08,1],[.12,2],[.28,3],[.68,4]]){
    take.update(hit.contact+age)
    assert.equal(halos.count,n)
  }
  let last=0
  for(const [i,y] of [3,4,5,10].entries()){
    const m=new Matrix4()
    halos.getMatrixAt(i,m)
    const center=new Vector3().setFromMatrixPosition(m)
    const r=new Vector3().setFromMatrixScale(m).x
    assert.ok(r>last)
    last=r
    assert.equal(center.y,y)
    assert.ok(Math.abs(center.x-hit.end.x)+Math.abs(center.z-hit.end.z)<1e-5)
  }
  take.update(take.duration)
  assert.equal(halos.visible,false)
})

test('delivery distinguishes missing GPU measurements, excess cost and review warnings',()=>{
  const report={gpu:{available:true},backend:{software:false},summary:{budget:{} as {timeExceeded?:boolean},overdraw:{onCovered:1}}}
  assert.equal(qualityStatus([],report),'measured')
  assert.equal(qualityStatus([{code:'touches-edge'}],report),'needs-review')
  assert.equal(qualityStatus([{code:'empty'}],report),'revise')
  report.gpu.available=false
  assert.equal(qualityStatus([],report),'gpu-unverified')
  report.summary.budget.timeExceeded=true
  assert.equal(qualityStatus([],report),'budget-exceeded')
  assert.equal(clipPlan('portrait',undefined,7.24).times.length,435)
  assert.equal(clipPlan('wide720',[.2,1.2],5).times.length,30)
  assert.throws(()=>clipPlan('landscape',undefined,16))
  assert.throws(()=>clipPlan('unknown',[0,1],3))
})
