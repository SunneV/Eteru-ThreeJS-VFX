import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLightning} from '../src/combat/lightning.js'
import {elements} from '../src/combat/plan.js'

const point=(x,y,z)=>new T.Vector3(x,y,z)
const muzzle=point(-4,1.9,-1),beat={ready:.25,release:1,power:1}
function event(variant,origin,end,launch=1,index=0){
  return {variant,origin,end,launch,contact:launch+.16,flight:.16,slow:0,hold:.23,
    defense:'hit',radius:1,seed:42+index,index}
}
function setup(){
  const group=new T.Group(),sparks=[]
  const update=createLightning(group,elements.lunar.colors.map(c=>new T.Color(c)),(position,axis,r,l,color,power)=>{
    assert.ok([...position,...axis,r,l,power].every(Number.isFinite))
    sparks.push(position.clone())
  })
  assert.equal(group.children.length,1)
  const [mesh]=group.children,geo=(mesh as RenderNode).geometry
  const draw=(t,shots,source=muzzle)=>{
    sparks.length=0
    update(t,beat,source,shots)
    assert.equal(mesh.visible,geo.drawRange.count>0)
    const indices=geo.index.array.slice(0,geo.drawRange.count)
    const vertices=indices.length?indices.at(-1)+1:0
    const positions=geo.attributes.position.array.slice(0,vertices*3)
    assert.ok(positions.every(Number.isFinite))
    const has=v=>positions.some((x,i)=>i%6===0&&Math.hypot(x-v.x,positions[i+1]-v.y,positions[i+2]-v.z)<1e-5)
    return {has,vertices,positions,indices}
  }
  return {draw,mesh,geo,sparks}
}

test('Arc charges at the moving staff, advances before landing and rewinds exactly',()=>{
  const {draw,sparks,geo}=setup()
  const e=event('arc',muzzle,point(6,1,1))
  assert.equal(draw(.1,[e]).vertices,0)
  const moved=point(-4,2.4,-.9)
  const charge=draw(.9,[e],moved)
  assert.ok(charge.has(moved)&&!charge.has(e.end))
  const partial=draw(1.09,[e],moved)
  assert.ok(partial.has(moved)&&!partial.has(e.end))
  const contact=draw(e.contact,[e],moved)
  assert.ok(contact.has(moved)&&contact.has(e.end))
  assert.ok(contact.vertices>partial.vertices)
  assert.ok(sparks.length>0)
  assert.equal(draw(2,[e]).vertices,0)
  const replay=draw(e.contact,[e],moved)
  assert.deepEqual(replay.positions,contact.positions)
  assert.deepEqual(replay.indices,contact.indices)
  assert.ok(geo.attributes.position.array.length>replay.positions.length)
})

test('Chain links start on the prior contact and respect their own release times',()=>{
  const {draw}=setup()
  const a=event('chain',muzzle,point(3,1,1))
  const b=event('chain',a.end,point(5,1.1,-2),a.contact+.046,1)
  const c=event('chain',b.end,point(4,1.2,3),b.contact+.046,2)
  const shots=[a,b,c]
  assert.equal(draw(a.contact,shots).has(b.end),false)
  const link=draw(b.contact,shots)
  assert.ok(link.has(a.end)&&link.has(b.end)&&!link.has(c.end))
  const last=draw(c.contact,shots)
  assert.ok(last.has(b.end)&&last.has(c.end))
  assert.ok(!last.has(muzzle))
})

test('Four overhead strikes retain all sky origins and impacts in one mesh without overflow',()=>{
  const {draw,mesh,geo}=setup()
  const shots=Array.from({length:4},(_,i)=>event('thunder',point(i,13,i*2-3),point(i+1,1,i*2-3),1,i))
  const snapshot=draw(1.2,shots)
  for(const e of shots)assert.ok(snapshot.has(e.origin)&&snapshot.has(e.end))
  assert.ok(!snapshot.has(muzzle))
  assert.ok(snapshot.vertices<geo.attributes.position.count)
  assert.ok(geo.drawRange.count<geo.index.count)
  assert.ok((mesh as RenderNode).material.forceSinglePass)
  assert.equal(draw(1.2,[]).vertices,0)
})

test('A missed arc leaves the vacated point without an impact corona',()=>{
  const {draw}=setup()
  const e=event('arc',muzzle,point(4,1.2,1))
  const locked=draw(1.26,[e])
  const miss=draw(1.26,[{...e,defense:'evade'}])
  assert.ok(miss.vertices<locked.vertices)
})
