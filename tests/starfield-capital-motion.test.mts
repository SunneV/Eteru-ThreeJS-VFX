import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {turbineRings,stoppedRings} from '../src/combat/space/rotors.js'
import {classes} from '../src/combat/space/classes.js'

function matrixAt(mesh,i){
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(i,matrix)
  return matrix
}

function turn(a,b){
  const x=new T.Vector3(1,0,0),normal=new T.Vector3(0,0,1).transformDirection(a)
  return x.clone().transformDirection(a).cross(x.transformDirection(b)).dot(normal)
}

for(const compact of [false,true])test('capital machinery stays attached and reverses with time, compact='+compact,t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const actors=['meridian','monolith','eclipse','rampart'].map((key,id)=>{
    const group=new T.Group()
    group.position.set(id*15,2,-9)
    group.rotation.set(.16,.42*id,.15)
    group.updateMatrix()
    return {group,unit:{key,id}}
  })
  const plan={config:{seed:529,compact},rate:.8}
  const tick=turbineRings(root,actors,plan)
  const drives:RenderNode=root.getObjectByName('Differential drive rings')
  const gear:RenderNode=root.getObjectByName('Fleet actuators')
  assert.equal(root.children.length,2)
  const count=mesh=>Array.from({length:mesh.count},(_,i)=>matrixAt(mesh,i))
  const vanes=compact?6:10,shoes=compact?20:32
  tick(0)
  assert.equal(drives.count,8)
  assert.equal(gear.count,vanes+shoes)
  const start=count(drives),fixed=count(gear)
  tick(.53)
  for(let i=0;i<8;i+=2){
    const outer=turn(start[i],matrixAt(drives,i))
    const inner=turn(start[i+1],matrixAt(drives,i+1))
    assert.ok(outer*inner<-.05,'each pair rotates in opposite directions')
  }
  for(const [i,m] of fixed.entries()){
    const moving=matrixAt(gear,i)
    assert.ok(!m.equals(moving))
    if(i<vanes){
      const hinge=matrix=>new T.Vector3(-.5,0,0).applyMatrix4(matrix)
      assert.ok(hinge(m).distanceTo(hinge(moving))<.00001)
    }else{
      const center=new T.Vector3().setFromMatrixPosition(moving)
      center.applyMatrix4(actors[3].group.matrix.clone().invert())
      assert.ok(Math.abs(Math.hypot(center.y,center.z)-.486)<.00001)
    }
  }
  for(let i=0;i<8;i++){
    tick(i*.87)
    for(let j=0;j<gear.count;j++){
      const actor=actors[j<vanes?2:3]
      const matrix=matrixAt(gear,j).premultiply(actor.group.matrix.clone().invert())
      const radius=new T.Vector3(...classes[actor.unit.key].radii)
      const point=new T.Vector3(),p=gear.geometry.attributes.position
      for(let k=0;k<p.count;k++)assert.ok(point.fromBufferAttribute(p,k).applyMatrix4(matrix).divide(radius).lengthSq()<1)
    }
  }
  actors[0].group.visible=actors[2].group.visible=false
  tick(2)
  assert.equal(drives.count,4)
  assert.equal(gear.count,shoes)
  actors[0].group.visible=actors[2].group.visible=true
  tick(0)
  assert.deepEqual(count(drives),start)
  assert.deepEqual(count(gear),fixed)

  const frozen=new T.Group()
  t.after(()=>disposeTree(frozen))
  stoppedRings(frozen,actors[0],plan)(0)
  assert.ok(drives.geometry.attributes.wellPart.array.includes(2))
  assert.ok((frozen.children[0] as RenderNode).geometry.attributes.wellPart.array.every(v=>v===0))
  assert.equal(stoppedRings(frozen,actors[2],plan),null)
})
