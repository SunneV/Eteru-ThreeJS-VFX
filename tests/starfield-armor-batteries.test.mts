import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {createBatteries} from '../src/starfield/batteries.js'
import {sockets} from '../src/starfield/sockets.js'
import {barrelProfile,turretAngle} from '../src/starfield/discharge.js'
import {yard} from '../src/starfield/catalog.js'

test('machined surfaces stay in barrel space while the muzzle turns and recoils',t=>{
  for(const key of ['shrike','rampart','meridian']){
    const group=new T.Group()
    t.after(()=>disposeTree(group))
    const {arms}=yard.find(row=>row.key===key)
    const guns=sockets(key,arms)
    const {update}=createBatteries(group,key,arms)
    assert.equal(group.children.length,1)
    const {geometry,material}:RenderNode=group.children[0]
    const {travel,socket,position,armor}=geometry.attributes
    assert.ok(material.lights)
    assert.equal(armor.count,position.count)
    assert.equal(armor.array.byteLength,position.count*4)
    assert.equal(travel.itemSize,4)
    const bearings=material.uniforms.bearings.value
    const saved=armor.array.slice()
    for(const direction of [-.47,0,1.31]){
      update(direction,{[arms[0]]:1})
      for(const [index,gun] of guns.entries()){
        const aim=bearings[index+1]
        const bore=barrelProfile[gun.weapon].bore
        if(gun.emitter)assert.ok(aim.w>bore)
        else assert.equal(aim.w,bore)
        assert.ok(Math.abs(aim.x-Math.cos(turretAngle(gun,direction)))<1e-8)
        assert.ok(Math.abs(aim.y-Math.sin(turretAngle(gun,direction)))<1e-8)
      }
    }
    assert.deepEqual(armor.array,saved)
    const centers=new Set()
    for(let i=0;i<position.count;i++){
      if(travel.getY(i)!==1)continue
      const slot=socket.getW(i)
      const dy=position.getY(i)-socket.getY(i),dz=position.getZ(i)-socket.getZ(i)
      const radius=Math.hypot(dy,dz)*travel.getW(i)/bearings[slot].w
      assert.ok(radius<1.18)
      if(radius<1e-4&&travel.getZ(i)===1)centers.add(slot)
    }
    assert.equal(centers.size,guns.length)
  }
})
