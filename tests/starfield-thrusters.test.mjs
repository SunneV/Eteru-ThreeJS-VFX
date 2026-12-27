import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {yard} from '../src/starfield/catalog.js'
import {shipMotion} from '../src/starfield/shipMotion.js'
import {pilotRig} from '../src/starfield/thrusters.js'

// The laser slice walks the original (unindexed) vertices. Every edge
// of one rigid addition must be paired with exactly one reversed edge.
function closed(geometry,start,end,radii,key){
  const {position,normal}=geometry.attributes
  const p=new T.Vector3(),pending=new Set()
  const at=i=>p.fromBufferAttribute(position,i).toArray().join(',')
  for(let i=start;i<end;i+=3)for(let k=0;k<3;k++){
    const a=at(i+k),b=at(i+(k+1)%3)
    const edge=a+'|'+b
    assert.notEqual(a,b,key)
    assert.ok(!pending.has(edge),key)
    if(!pending.delete(b+'|'+a))pending.add(edge)
    assert.ok(p.fromBufferAttribute(position,i+k).divide(radii).lengthSq()<1,key)
    assert.ok(Math.abs(p.fromBufferAttribute(normal,i+k).lengthSq()-1)<1e-4,key)
  }
  assert.equal(pending.size,0,key)
}

test('drive trim fits within the shield and remains part of the original closed armor and light draws',()=>{
  for(const {key} of yard){
    const parent=new T.Group()
    try{
      const base=buildShip(parent,key,false)
      const ship=buildShip(parent,key,false,pilotRig(key))
      const [armor,lamps]=ship.group.children
      const old=base.group.children[1]
      assert.equal(ship.group.children.length,2,key)
      assert.deepEqual(ship.jets,base.jets,key)
      assert.equal(old.material.uniforms.drive,undefined)
      assert.ok(lamps.material.uniforms.drive,key)
      assert.equal(armor.geometry.attributes.position.count,ship.ends.at(-1),key)
      const radii=new T.Vector3(...classes[key].radii)
      let start=base.ends.at(-1)
      for(const end of ship.ends.slice(base.ends.length)){
        closed(armor.geometry,start,end,radii,key)
        start=end
      }
      const n=old.geometry.attributes.position.count
      closed(lamps.geometry,n,lamps.geometry.attributes.position.count,radii,key)
      const nozzle=lamps.geometry.attributes.nozzle
      assert.deepEqual(nozzle.array.subarray(0,n*4),old.geometry.attributes.nozzle.array,key)
      for(let i=n;i<nozzle.count;i++)assert.equal(nozzle.getW(i),2,key)
      const extra=(start-base.ends.at(-1)+nozzle.count-n)/3
      assert.ok(extra>0&&extra<=(key==='monolith'?416:144),key)
    }finally{disposeTree(parent)}
  }
  assert.equal(pilotRig('heron'),null)
})

test('helm signs follow the bank, while idle berths and dark jump approaches leave no plume',()=>{
  for(const key of ['shrike','vesper','monolith']){
    const unit=battleFor(campaign({ship:key,ships:[key]}),0).units[0]
    const model=buildShip(new T.Group(),key,false,pilotRig(key))
    try{
      const {pose}=shipMotion(model,unit)
      const {value}=model.group.children[1].material.uniforms.drive
      unit.velocity=unit.throttle=0
      pose(0,null,.1)
      assert.equal(model.thrust.mesh.visible,false)
      assert.equal(model.thrust.motor.w,0)
      unit.velocity=unit.spec.speed
      unit.throttle=1
      pose(.2,null,.2)
      assert.ok(model.thrust.motor.w>0)
      pose(-1,true,.1)
      assert.equal(value.w,0)
      assert.equal(model.thrust.motor.w,0)
      pose(-.64,true,.1)
      assert.ok(value.w>0)
      assert.equal(model.thrust.motor.w,0)
      for(const [i,sign] of [-1,0,1].entries()){
        unit.turn=sign*unit.spec.turn*Math.PI/180
        pose(i,true,1)
        assert.ok(Math.abs(value.z-sign)<1e-7)
        assert.ok(value.w>0)
        assert.ok(model.thrust.motor.w>0)
      }
    }finally{disposeTree(model.group)}
  }
})

test('drive vanes spool at the commanded power and hold their phase on a paused frame',()=>{
  const fighter=pilotRig('shrike'),heavy=pilotRig('monolith')
  const shaft=rig=>rig.drive.uniforms.shaft.value
  for(const rig of [fighter,heavy]){
    rig.steer(0,0,.03)
    assert.equal(shaft(rig),0)
    rig.steer(0,.5,.04)
    const first=shaft(rig)
    rig.steer(1,1,0)
    assert.equal(shaft(rig),first)
    rig.steer(1,1,.04)
    assert.ok(first>0&&Math.abs(shaft(rig)-first*3)<1e-8)
  }
  assert.ok(shaft(fighter)>shaft(heavy))
})
