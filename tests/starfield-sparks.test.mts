import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {createSparks} from '../src/starfield/sparks.js'
import {armorSpray} from '../src/starfield/impacts.js'

function fixture(density=1,seed=12){
  const root=new Group(),group=new Group()
  const baseActor={group,fieldId:5017,radii:new Vector3(4,2,3),
    unit:{id:1,key:'anvil',velocity:3,heading:Math.PI*.5,climb:.2,deadAt:7}}
  const actor:typeof baseActor & {unit:{hp?:number,faults?:Record<string,number>,repair?:{live:boolean,focus:string}}}=baseActor
  const sparks=createSparks(root,seed,{density})
  const mesh:RenderNode=root.children[0]
  const shot={seed:16,actor,point:new Vector3(4,0,0),contact:2,split:1,size:1}
  return {actor,sparks,mesh,root,geo:mesh.geometry,shot}
}

test('curved streams follow an ellipsoid, then detach tangentially on a breach',()=>{
  const {actor,geo,mesh,sparks,shot}=fixture()
  const p=new Vector3(6,7,9),q=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),.3)
  const speed=new Vector3(1,.2,3)
  for(const broken of [false,true]){
    sparks.field({...shot,broken},p,q,speed)
    sparks.draw(2)
    assert.equal(mesh.visible,true)
    const {start,radiusA:a,radiusB:b,drift}=geo.attributes
    for(let i=0;i<geo.instanceCount;i++){
      const read=attribute=>new Vector3().fromBufferAttribute(attribute,i)
      assert.ok(read(start).equals(p))
      const inv=q.clone().invert()
      const x=read(a).applyQuaternion(inv).divide(actor.radii)
      const y=read(b).applyQuaternion(inv).divide(actor.radii)
      assert.ok(Math.abs(x.length()-1.014)<1e-5)
      assert.ok(Math.abs(y.length()-1.014)<1e-5)
      assert.ok(Math.abs(x.dot(y))<1e-5)
      assert.ok(b.getW(i)>0)
      assert.equal(drift.getW(i)<a.getW(i),broken)
      assert.ok(read(drift).distanceTo(speed)<1e-6)
    }
    sparks.draw(4.5)
    assert.equal(mesh.visible,false)
    assert.equal(geo.instanceCount,0)
  }
})

test('salvo light is emitted at each confirmed local plate, inheriting carrier motion once',()=>{
  const {actor,root,geo,sparks}=fixture()
  const spray=armorSpray(root,sparks),group=new Group()
  const sites={count:2,delay:.3,points:[new Vector3(3,0,0),new Vector3(2,1,0)],
    normals:[new Vector3(1,0,0),new Vector3(1,0,0)]}
  const event={time:1,serial:47,power:1}
  spray.burst(event,actor,sites,group,[new Vector3(8,0,0),new Vector3(9,0,0)],1)
  sparks.draw(1)
  const {start,drift,radiusA,radiusB}=geo.attributes
  const n=geo.instanceCount
  assert.ok(n>12)
  assert.ok(Math.abs(start.getX(0)-3.025)<1e-4)
  assert.ok(radiusA.getX(0)>0)
  assert.equal(radiusB.getW(0),0)
  assert.equal(drift.getZ(0),3)
  actor.group.position.z=3
  actor.unit.velocity=4
  spray.draw(1.299)
  sparks.draw(1.299)
  assert.equal(geo.instanceCount,n)
  spray.draw(1.301)
  sparks.draw(1.301)
  assert.equal(geo.instanceCount,n*2)
  assert.equal(start.getZ(n),3)
  assert.equal(drift.getZ(n),4)
  assert.equal(start.getZ(0),0)
  assert.equal(drift.getZ(0),3)
  assert.ok(Math.abs(start.getW(n)-1.3)<1e-5)
})

test('damage vents move with the hit plate and stop spawning when its circuit is restored',()=>{
  const {actor,sparks,geo}=fixture()
  actor.unit.hp=24
  actor.unit.faults={drive:6}
  const sites={points:[new Vector3(3,0,0)],normals:[new Vector3(1,0,0)]}
  sparks.fault(actor,{time:5,serial:4,fault:'drive'},sites)
  sites.points[0].setScalar(-100)
  actor.group.position.x=12
  sparks.draw(5.2)
  assert.equal(geo.instanceCount,0)
  sparks.draw(5.5)
  const count=geo.instanceCount
  assert.ok(count>0)
  assert.equal(geo.attributes.start.getX(0),15)
  actor.unit.repair={live:true,focus:'drive'}
  sparks.draw(6)
  assert.ok(geo.instanceCount>count)
  assert.ok(geo.attributes.pigment.getZ(count)>.9)
  actor.unit.faults.drive=0
  sparks.draw(7.5)
  assert.equal(geo.instanceCount,0)
})

test('reactor spray respects seed and quality, stays bounded and reuses a single draw',()=>{
  function burst(scene,at=8){
    scene.sparks.reactor(scene.actor,{time:at,capital:true})
    scene.sparks.draw(at)
    const {geo}=scene
    return geo.attributes.start.data.array.slice(0,geo.instanceCount*20)
  }
  const scene=fixture(),first=burst(scene)
  assert.ok(first.length>burst(fixture(.35)).length)
  assert.deepEqual(first,burst(fixture()))
  assert.notDeepEqual(first,burst(fixture(1,13)))
  const {root,geo,mesh,sparks}=scene
  const buffer=geo.attributes.start.data
  const version=buffer.version
  sparks.draw(8.01)
  assert.equal(buffer.version,version)
  for(let i=0;i<8;i++)burst(scene,8.1+i*.11)
  assert.equal(root.children.length,1)
  assert.equal(geo.attributes.start.data,buffer)
  assert.equal(geo.instanceCount,buffer.count)
  assert.ok(buffer.array.every(Number.isFinite))
  sparks.draw(13)
  assert.equal(mesh.visible,false)
  let released=0
  for(const item of [geo,(mesh as RenderNode).material])item.addEventListener('dispose',()=>released++)
  disposeTree(root)
  assert.equal(released,2)
})
