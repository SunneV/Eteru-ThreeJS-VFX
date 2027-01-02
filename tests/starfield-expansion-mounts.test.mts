import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DoubleSide,Group,Raycaster,Vector3} from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {arsenal,fitMounts} from '../src/starfield/arsenal.js'
import {createBatteries} from '../src/starfield/batteries.js'
import {slotsFor,yard} from '../src/starfield/catalog.js'
import {gunOrigin} from '../src/starfield/discharge.js'
import {expansionMounts} from '../src/starfield/expansionMounts.js'
import {stations} from '../src/starfield/sockets.js'

const capacity={shrike:4,kestrel:5,manta:5,caldera:6,arbalest:6,vesper:7,
  aerie:8,rampart:9,eclipse:9,monolith:10,meridian:12}

test('every expansion appends a physical seat without borrowing a factory pivot or replay ID',()=>{
  for(const {key,slots} of yard){
    const extension=expansionMounts(key),all=slotsFor(key,capacity[key])
    assert.equal(slots.length,stations(key).length)
    assert.equal(all.length,capacity[key])
    assert.deepEqual(all.slice(slots.length),extension.map(rack=>({...rack,weapon:null})))
    assert.deepEqual(structuredClone(extension),extension)
    for(const [index,seat] of extension.entries()){
      assert.equal(seat.slot,index+slots.length)
      assert.ok(seat.expansion)
      assert.equal(seat.mounts.length,seat.broadside?2:1)
      for(const gun of seat.mounts){
        assert.equal(gun.slot,seat.slot)
        if(seat.broadside)assert.equal(gun.center,Math.sign(gun.pivot.z)*Math.PI/2)
        for(const other of all.flatMap(row=>row.mounts)){
          if(other.slot===gun.slot)continue
          const gap=new Vector3().copy(gun.pivot).distanceTo(other.pivot)
          assert.ok(gap>.375*(gun.size+other.size),key+' '+gun.slot+'/'+other.slot)
        }
      }
    }
  }
})

test('additional saddles reach solid plating and fire clear of both full and compact hulls',()=>{
  const ray=new Raycaster(),tip=new Vector3(),axis=new Vector3()
  for(const {key} of yard){
    const group=new Group()
    const plates=[false,true].map(compact=>buildShip(group,key,compact).armor)
    try{
      for(const mesh of plates)mesh.material.side=DoubleSide
      for(const gun of expansionMounts(key).flatMap(row=>row.mounts)){
        const {slot,pivot,flank,size,center,half}=gun
        const sign=Math.sign(flank?pivot.z:pivot.y)
        ray.set(tip.copy(pivot),axis.set(0,flank?0:-sign,flank?-sign:0))
        for(const plate of plates){
          const seat=ray.intersectObject(plate,false)[0]?.distance/size
          // The bottom of the rotating assembly seats into a .264 deep block.
          assert.ok(seat>.045&&seat<.264,key+' '+slot+' foot '+seat)
        }
        for(let i=0;i<=12;i++){
          const a=center-half+2*half*i/12
          ray.set(tip,axis.set(Math.cos(a),0,Math.sin(a)))
          assert.equal(ray.intersectObjects(plates,false).length,0,key+' '+slot+' traverse '+i)
        }
      }
    }finally{disposeTree(group)}
  }
})

test('an expanded ship still uses one draw, including all 16 independently recoiling Meridian tubes',()=>{
  let maximum=0
  for(const {key} of yard){
    const group=new Group(),unit={x:0,y:0,z:0,heading:0}
    const loadout=slotsFor(key,capacity[key]).map(seat=>{
      const weapon=Object.values(arsenal).find(([g])=>g.size===seat.size&&g.family==='torpedo')[1]
      return {...weapon,slot:seat.slot,id:'torpedo:'+seat.slot,mounts:fitMounts(seat,weapon)}
    })
    const bank=createBatteries(group,key,loadout),[mesh]=group.children
    let releases=0
    for(const item of [(mesh as RenderNode).geometry,(mesh as RenderNode).material])item.addEventListener('dispose',()=>releases++)
    try{
      assert.equal(group.children.length,1)
      const bearings=(mesh as RenderNode).material.uniforms.bearings.value
      assert.equal((mesh as RenderNode).material.defines.BEARING_COUNT,bearings.length)
      assert.ok((mesh as RenderNode).geometry.attributes.position.count/3<=5600)
      let barrel=0
      for(const gun of loadout)for(const [tube,mount] of gun.mounts.entries()){
        const angle=mount.center+Math.sign(mount.center||1)*.67*mount.half
        bank.update(angle,{[gun.id]:1})
        const visible=bank.muzzle(gun.id,angle,new Vector3(),tube)
        assert.ok(visible.distanceTo(gunOrigin(unit,gun,angle,tube))<1e-6,key+' '+gun.slot)
        assert.equal(bearings[++barrel].z,1)
        assert.equal(bearings.filter(v=>v.z).length,1)
      }
      maximum=Math.max(maximum,barrel)
    }finally{disposeTree(group)}
    assert.equal(releases,2)
  }
  assert.equal(maximum,16)
})
