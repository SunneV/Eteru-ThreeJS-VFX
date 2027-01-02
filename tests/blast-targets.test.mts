import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {actionPlan,isBlast} from '../src/api/actions.js'
import {createActionPreview} from '../src/actors/preview.js'
import {createBlastTargets} from '../src/actors/blastTargets.js'
import {effects} from '../src/catalog/collection.js'
import {byKey} from '../src/catalog/identity.js'
import {stateFor} from '../src/core/document/state.js'
import {takeOf} from '../src/core/forms.js'

const row=key=>stateFor(byKey(key))
const bone=(g,name)=>g.getObjectByName('Blast targets · dummy_'+name)
function point(mesh,i,y=0){
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(i,matrix)
  return new T.Vector3(0,y,0).applyMatrix4(matrix)
}

test('meteor opponents use the same local impact clock as the renderer, after incantation',()=>{
  const items=effects.filter(isBlast)
  assert.ok(items.length>=56)
  for(const record of items){
    const s=stateFor(record),plan=actionPlan(s,'auto',8,null,'blast')
    const group=new T.Group()
    const target=createBlastTargets(plan,s,group)
    try{
      const release=plan.events[0]
      // A form may begin before the take of its kind and end after it.
      const {lead,tail}=takeOf(s),own=s.cine?.hit??(s.ringMeteor?.326:s.influence?.56:.41)
      const expected=(lead+own*(s.duration-lead-tail))/s.duration
      assert.ok(Math.abs(target.hit-release-(1-release)*expected)<1e-9,s.short)
      assert.equal(bone(group,'head').count,4)
      assert.ok(group.children[0].children.length<=15)
      target.update(1)
      assert.ok(bone(group,'torso').instanceMatrix.array.every(Number.isFinite))
    }finally{target.dispose()}
    assert.equal(group.children.length,0)
  }
})

test('four independent radial impulses have gravity, hand lag, a ground bounce and a stable resting pose',()=>{
  const s={...row('bolide:heart-of-the-asteroid'),scale:1.28}
  const plan=actionPlan(s,'auto',8,null,'blast'),group=new T.Group()
  const targets=createBlastTargets(plan,s,group)
  const torso=bone(group,'torso'),left=bone(group,'hand_L'),right=bone(group,'hand_R')
  const at=t=>targets.update(targets.hit+t/s.duration)
  const body=i=>point(torso,i,.49)
  try{
    const standing=torso.instanceMatrix.array.slice()
    const handL=left.instanceMatrix.array.slice(),handR=right.instanceMatrix.array.slice()
    at(0)
    assert.deepEqual(torso.instanceMatrix.array,standing)
    const start=Array.from({length:4},(_,i)=>body(i))
    at(.06)
    assert.notDeepEqual(torso.instanceMatrix.array,standing)
    assert.deepEqual(right.instanceMatrix.array,handR)
    assert.deepEqual(left.instanceMatrix.array,handL)
    at(.092)
    assert.notDeepEqual(left.instanceMatrix.array,handL)
    assert.deepEqual(right.instanceMatrix.array,handR)
    const matrix=new T.Matrix4(),v=new T.Vector3()
    const parts=group.children[0].children.filter(m=>!m.name.includes('shadow'))
    const samples=[[],[],[],[]]
    for(let n=0;n<160;n++){
      at(n*.01)
      for(let i=0;i<4;i++){
        const center=body(i)
        samples[i].push(center)
        if(n%4)continue
        for(const mesh of parts){
          const positions=(mesh as RenderNode).geometry.attributes.position
          ;(mesh as RenderNode).getMatrixAt(i,matrix)
          for(let j=0;j<positions.count;j++){
            v.fromBufferAttribute(positions,j).applyMatrix4(matrix)
            if(v.y<-.001)assert.fail(mesh.name+' intersects ground at '+n*.01+'s')
          }
        }
        for(const hand of [left,right])assert.ok(center.distanceTo(point(hand,i))<s.scale)
      }
    }
    for(const [i,sample] of samples.entries()){
      const rise=sample[30].y-start[i].y
      assert.ok(rise>.3*s.scale,'body did not lift')
      const accel=(sample[40].y-2*sample[30].y+sample[20].y)/(.01*s.scale)
      assert.ok(Math.abs(accel+9.81)<.1,'vertical acceleration '+accel)
      const radial=start[i].clone().setY(0).normalize()
      assert.ok(sample.at(-1).clone().sub(start[i]).dot(radial)>2*s.scale)
      assert.ok(sample.slice(85,125).some((p,j)=>p.y>sample[84+j].y+.001),'no bounce')
      assert.deepEqual(sample.at(-1),sample.at(-2),'residual sliding')
    }
    const settled=torso.instanceMatrix.array.slice()
    at(.32);at(.08);at(1.59)
    assert.deepEqual(torso.instanceMatrix.array,settled)
    at(-.1)
    assert.deepEqual(torso.instanceMatrix.array,standing)
  }finally{targets.dispose()}
})

test('blast preview creates and removes all targets without touching solo previews',()=>{
  const s=row('vault:meteor-heart')
  for(const scenario of ['solo','blast']){
    const plan=actionPlan(s,'auto',8,null,scenario)
    const preview=createActionPreview(plan,s)
    const targets=bone(preview.group,'torso')
    assert.equal(!!targets,scenario==='blast')
    const fx={group:new T.Group()}
    preview.update(.84,fx,new T.PointLight())
    preview.dispose()
    assert.equal(bone(preview.group,'torso'),undefined)
  }
})
