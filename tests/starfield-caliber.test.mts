import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {arsenal,fitMounts,massFactor,sizes} from '../src/starfield/arsenal.js'
import {createBatteries} from '../src/starfield/batteries.js'
import {canMount,shipFor,yard} from '../src/starfield/catalog.js'
import {gunOrigin} from '../src/starfield/discharge.js'
import {portModelKey} from '../src/starfield/formation.js'
import {hullResponse} from '../src/starfield/hullResponse.js'

function rack(weapon,seat){
  const group=new Group()
  const gun={...weapon,id:weapon.key,slot:seat.slot,mounts:fitMounts(seat,weapon)}
  const battery=createBatteries(group,'meridian',[gun])
  return {gun,group,battery,mesh:group.children[0]}
}

test('every mark fires from its physical barrel, also at the recoil stop',()=>{
  const {slots}=shipFor('meridian')
  const ship={x:11,y:.41,z:7,heading:.92}
  for(const gun of Object.values(arsenal).flat()){
    const seat=slots[gun.family==='broadside'?2:0]
    const {gun:fitted,battery,group,mesh}=rack(gun,seat)
    try{
      group.position.copy(ship)
      group.rotation.y=-ship.heading
      const {position,normal,socket,travel}=(mesh as RenderNode).geometry.attributes
      assert.ok(normal.array.every(Number.isFinite))
      for(const [index,mount] of fitted.mounts.entries()){
        const origin=new Vector3().copy(mount.pivot),mark=new Vector3()
        const aim=(mesh as RenderNode).material.uniforms.bearings.value[index+1]
        let end=0,kick
        for(let i=0;i<position.count;i++){
          if(socket.getW(i)!==index+1||!travel.getY(i))continue
          mark.fromBufferAttribute(position,i).sub(origin)
          if(mark.x>end&&Math.hypot(mark.y,mark.z)<1e-5){
            end=mark.x
            kick=travel.getX(i)
          }
        }
        assert.ok(end>0&&kick>0)
        for(const age of [0,.08,.42]){
          const pulse=Math.max(0,1-age*4.8)
          const yaw=mount.center+.6*mount.half
          battery.update(yaw,{[gun.key]:pulse})
          const emitted=battery.muzzle(gun.key,yaw,new Vector3(),index)
          const expected=gunOrigin(ship,fitted,yaw,index,age)
          const visible=group.localToWorld(mark.set(aim.x,0,aim.y).multiplyScalar(end-kick*pulse).add(origin))
          assert.ok(emitted.distanceTo(expected)<1e-6&&visible.distanceTo(expected)<2e-6,gun.model)
        }
      }
    }finally{disposeTree(group)}
  }
})

test('the maximum compatible mixture of mounts stays inside one draw and 2400 triangles per ship',()=>{
  const {slots}=shipFor('meridian')
  const counts=Object.values(arsenal).flat().map(gun=>{
    const triangles=[slots[0],slots[4]].map(seat=>{
      const {mesh,group}=rack(gun,seat)
      try{
        assert.equal(group.children.length,1)
        return (mesh as RenderNode).geometry.attributes.position.count/3/seat.mounts.length
      }finally{disposeTree(group)}
    })
    return {model:gun.model,triangles}
  })
  for(const {key,slots} of yard){
    let maximum=0
    for(const seat of slots){
      const legal=counts.filter(g=>canMount(key,seat.slot,g.model))
      for(const {emitter} of seat.mounts)maximum+=Math.max(...legal.map(g=>g.triangles[Number(!!emitter)]))
    }
    assert.ok(maximum>0&&maximum<=2400,key+' '+maximum)
  }
})

test('railgun shoulders and hull recoil grow with caliber, while the port distinguishes improved fittings',()=>{
  const seat=shipFor('meridian').slots[0]
  let width=0,rotation=0
  for(const size of sizes){
    const pair=Object.values(arsenal).find(([g])=>g.size===size&&g.family==='rail')
    const key=gun=>portModelKey({key:'meridian',loadout:[{...gun,slot:0}]})
    assert.notEqual(key(pair[0]),key(pair[1]))
    const {mesh,group}=rack(pair[0],seat)
    try{
      const {position,socket}=(mesh as RenderNode).geometry.attributes
      let cross=0
      for(let i=0;i<position.count;i++)if(socket.getW(i))cross=Math.max(cross,Math.abs(position.getZ(i)-socket.getZ(i)))
      assert.ok(cross>width,size)
      width=cross
      const response=hullResponse(group,{heading:0,radius:5},2)
      response.impulse({type:'shot',weapon:'rail',magnitude:massFactor(size)},{x:12,y:.8,z:0},{x:0,y:.8,z:0})
      const pitch=Math.abs(response.step(.045,0,0).z)
      assert.ok(pitch>rotation,size)
      rotation=pitch
    }finally{disposeTree(group)}
  }
})
