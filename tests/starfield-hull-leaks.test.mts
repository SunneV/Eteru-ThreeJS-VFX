import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {createSparks} from '../src/starfield/sparks.js'
import {hullWounds} from '../src/starfield/hullWounds.js'
import {penetrationDelay} from '../src/starfield/impacts.js'

function fixture(t,density=1,seed=707){
  const scene=new Group(),group=new Group()
  t.after(()=>disposeTree(scene))
  const unit={hp:200,spec:{hp:200},heading:Math.PI*.5,velocity:3,climb:.2,turn:.24}
  const actor={group,unit}
  const sparks=createSparks(scene,seed,{density})
  const loose=(scene.getObjectByName('Ion spray and incandescent fragments') as RenderNode).geometry
  const ribbons=()=>scene.getObjectByName('Hull ruptures')
  const wound={contact:5,damage:16,intensity:1,normal:new Vector3(0,1,0),direction:new Vector3(1,-1,0),
    extent:1.6,seed:8,weapon:'rail'}
  const point=new Vector3(2,0,0)
  return {scene,actor,unit,sparks,loose,ribbons,wound,point}
}

test('a surface leak waits for actual penetration, stays on the wound and follows hull repair',t=>{
  const {actor,unit,sparks,loose,ribbons,point}=fixture(t)
  const wounds=hullWounds(unit,851)
  const hit={serial:5,time:1,weapon:'beam',type:'hit',broken:true,damage:20}
  const sites={count:1,points:[point],normals:[new Vector3(0,1,0)]}
  const source=new Vector3(1,4,0)
  wounds.strike(actor,{...hit,damage:0},source,sites,sparks)
  sparks.draw(1.001)
  assert.equal(ribbons(),undefined)
  unit.hp-=hit.damage
  wounds.strike(actor,hit,source,sites,sparks)
  wounds.update()
  const at=hit.time+penetrationDelay
  sparks.draw(at-1e-4)
  assert.equal(ribbons(),undefined)
  assert.equal(loose.instanceCount,0)
  sparks.draw(at)
  assert.ok(ribbons().visible)
  assert.ok(loose.instanceCount>0)
  const {start,drift}=loose.attributes
  assert.ok(Math.abs(drift.getZ(0)-3.48)<1e-5,'turning bow adds tangential velocity')
  const {foot,radiance}=(ribbons() as RenderNode).geometry.attributes
  const energy=radiance.getW(0)
  actor.group.position.x=4
  actor.group.rotation.y=Math.PI/2
  unit.hp+=10
  wounds.update()
  sparks.draw(at)
  assert.ok(Math.abs(foot.getX(0)-4)<1e-4)
  assert.ok(foot.getZ(0)<-1)
  assert.ok(radiance.getW(0)>0&&radiance.getW(0)<energy)
  assert.equal(start.getX(0),2,'detached metal stays in space')
  unit.hp+=10
  wounds.update()
  sparks.draw(at+.07)
  assert.equal(ribbons().visible,false)
  assert.ok(loose.instanceCount>0,'hot fragments finish their ballistic travel')
  sparks.draw(at+2)
  assert.equal(loose.instanceCount,0)
})

test('cooled records cannot reopen; a recycled slot observes the next delayed contact',t=>{
  const {actor,wound,point,sparks,ribbons}=fixture(t)
  sparks.breach(actor,{serial:2},wound,point)
  sparks.draw(5)
  const mesh:RenderNode=ribbons()
  assert.ok(mesh.visible)
  wound.contact=11
  wound.seed++
  wound.weapon='ion'
  sparks.draw(6)
  assert.equal(mesh.visible,false)
  sparks.breach(actor,{serial:4},wound,point)
  sparks.draw(10.98)
  assert.equal(mesh.visible,false)
  sparks.draw(11.02)
  assert.equal(ribbons(),mesh)
  assert.ok(mesh.visible)
  actor.unit.hp=0
  sparks.draw(11.03)
  assert.equal(mesh.visible,false)
  assert.equal(mesh.geometry.instanceCount,0)
})

test('preflight compilation adds no live draw and late salvo rounds cannot hide the first in Eco',t=>{
  const {actor,wound,point,sparks,ribbons,scene}=fixture(t,.39)
  sparks.prime()
  const mesh:RenderNode=ribbons()
  sparks.prime()
  assert.equal(scene.children.length,2)
  assert.equal(mesh.geometry.instanceCount,0)
  assert.equal(mesh.visible,false)
  const salvo=[0,1,2,3].map(i=>({...wound,seed:i,contact:5+.1*i}))
  for(const record of salvo)sparks.breach(actor,{time:4.9},record,point)
  sparks.draw(4.99)
  assert.equal(mesh.visible,false)
  sparks.draw(5.01)
  assert.equal(mesh.geometry.instanceCount,2)
  sparks.draw(5.11)
  assert.equal(mesh.geometry.instanceCount,4)
  salvo[2].seed++
  salvo[3].intensity=0
  salvo[0].intensity=0
  sparks.draw(5.31)
  assert.equal(mesh.geometry.instanceCount,2,'a stale or repaired round cannot replace a live vent')
  assert.equal(ribbons(),mesh)
})

test('large hull losses produce a stronger first pressure front than a glancing hit',t=>{
  const intensity=damage=>{
    const {actor,wound,point,sparks,ribbons}=fixture(t)
    sparks.breach(actor,{time:5},{...wound,damage},point)
    sparks.draw(5)
    return (ribbons() as RenderNode).geometry.attributes.radiance.getW(0)
  }
  assert.ok(intensity(90)>intensity(2)*1.25)
})

test('seven damage families use repeatable, distinct material and motion signatures in Eco',t=>{
  function emission(weapon,seed){
    const {actor,wound,point,sparks,ribbons,loose}=fixture(t,.39,seed)
    sparks.breach(actor,{},Object.assign(wound,{weapon}),point)
    sparks.draw(5.1)
    const {geometry,visible}:RenderNode=ribbons()
    assert.ok(visible)
    const {foot}=geometry.attributes
    assert.ok(foot.data.array.every(Number.isFinite))
    const {start}=loose.attributes
    const free=start.data.array
    assert.ok(free.every(Number.isFinite))
    return [...foot.data.array.slice(0,geometry.instanceCount*12),...free.slice(0,20)]
  }
  const keys=['beam','pulse','rail','ion','broadside','torpedo','collision']
  const all=keys.map(key=>JSON.stringify(emission(key,9)))
  assert.equal(new Set(all).size,keys.length)
  assert.deepEqual(emission('ion',9),emission('ion',9))
  assert.notDeepEqual(emission('ion',9),emission('ion',10))
})

test('many damaged ships share a fixed plume buffer; a wreck stops all new emission',t=>{
  const {actor,wound,point,sparks,ribbons,scene,loose}=fixture(t)
  const fleet=Array.from({length:12},()=>{const value={...actor};return value as typeof value & {wreck?:()=>void}})
  for(const ship of fleet)for(let i=0;i<32;i++){
    sparks.breach(ship,{}, {...wound,weapon:'torpedo',seed:i,contact:i*.001},point)
  }
  sparks.draw(1)
  const mesh:RenderNode=ribbons(),buffer=mesh.geometry.attributes.foot.data
  assert.equal(scene.children.length,2)
  assert.ok(mesh.geometry.instanceCount>0&&mesh.geometry.instanceCount<=96)
  assert.equal(buffer.count,96)
  for(let i=1;i<=360;i++)sparks.draw(1+i/30)
  assert.ok(mesh.visible)
  assert.equal(mesh.geometry.attributes.foot.data,buffer)
  assert.equal(buffer.updateRanges.length,1)
  assert.ok(loose.instanceCount<=1536)
  for(const ship of fleet)ship.wreck=()=>{}
  sparks.draw(15.2)
  assert.equal(mesh.visible,false)
  assert.equal(loose.instanceCount,0)
  let released=0
  for(const resource of [mesh.geometry,mesh.material])resource.addEventListener('dispose',()=>released++)
  disposeTree(scene)
  assert.equal(released,2)
})
