import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {weapons} from '../src/starfield/catalog.js'
import {createBatteries} from '../src/starfield/batteries.js'
import {formation} from '../src/starfield/formation.js'
import {createOrdnance} from '../src/starfield/ordnance.js'
import {bearing,distance,facing} from '../src/starfield/tactics.js'

const vector=p=>new T.Vector3().copy(p)
const close=(a,b,tolerance=1e-6)=>assert.ok(vector(a).distanceTo(b)<tolerance,JSON.stringify([a,b]))

function duel(key,grade=0){
  const flank=key==='broadside',ship=flank?'vesper':'shrike'
  const rack=flank?[null,null,key,null]:[key,null]
  const save=campaign({ship,ships:[ship],auto:false,racks:{[ship]:rack},
    unlocked:{[key]:1},grades:{[ship]:rack.map(()=>grade)}})
  const battle=battleFor(save,0),[pilot,foe]=battle.units
  Object.assign(pilot,{x:flank?0:-20,z:flank?-20:0,velocity:0,throttle:0})
  Object.assign(foe,{x:0,z:0,velocity:0})
  foe.wait.pulse=100
  const gun=pilot.spec.loadout[0]
  assert.equal(gun.fx,weapons[key][grade].fx)
  assert.ok(command(battle,'fire',0))
  const shot=battle.events[0]
  return {battle,pilot,foe,gun,shot}
}

function until(battle,filter){
  for(let n=0;n<200;n++){
    const event=battle.events.find(filter)
    if(event)return event
    tick(battle,1/60)
  }
  assert.fail('Expected a combat event')
}

test('all twelve loadouts use the actual tube and only continuous effects follow the moving gun',()=>{
  for(const key of Object.keys(weapons))for(const grade of [0,1]){
    const {battle,pilot,foe,gun,shot}=duel(key,grade)
    const group=new T.Group(),rack=createBatteries(group,pilot.key,pilot.spec.loadout)
    group.position.copy(pilot)
    const angle=bearing(pilot,foe)
    rack.update(angle,{[gun.id]:1})
    close(shot.origin,rack.muzzle(gun.id,angle,new T.Vector3()))
    const launch=structuredClone(shot.origin)
    assert.equal(Object.getPrototypeOf(shot.origin),Object.prototype)
    pilot.x=-pilot.x
    pilot.z=-pilot.z
    const hit=until(battle,e=>e.type==='hit')
    const linked=key==='beam'||key==='ion'&&!grade||key==='rail'&&grade
    assert.deepEqual(shot.origin,launch)
    assert.notEqual(facing(foe,pilot),facing(foe,launch))
    assert.equal(hit.side,facing(foe,linked?pilot:launch),key+' '+grade)
    assert.equal(hit.side,facing(foe,hit.origin))
    if(!linked)assert.deepEqual(hit.origin,launch)
    assert.ok(foe.sectors[hit.side]<foe.spec.shield)
    disposeTree(group)
  }
})

function visuals(t,battle,shot){
  const scene=new T.Scene()
  const actors=battle.units.map(unit=>{
    const group=new T.Group()
    group.position.copy(unit)
    group.rotation.y=-unit.heading
    scene.add(group)
    const armor=new T.Mesh(new T.BoxGeometry(6,2,4),new T.MeshBasicMaterial())
    group.add(armor)
    const guns=createBatteries(group,unit.key,unit.spec.loadout)
    return {unit,group,armor,guns,radii:new T.Vector3(5,2,3),fieldId:unit.spec.fieldId}
  })
  const fx=createOrdnance(scene,actors)
  t.after(()=>{fx.dispose();disposeTree(scene)})
  fx.shot({...shot,from:vector(shot.origin)})
  const round=scene.getObjectByName('Battery discharge')
  const u=(round.getObjectByName('Muzzle and payload') as RenderNode).material.uniforms
  const world=p=>p.clone().multiplyScalar(round.scale.x).add(round.position)
  return {actors,fx,u,world}
}

test('a live beam tracks the turning carriage and recoil, not a rigid offset on the ship',t=>{
  const {battle,shot,pilot,foe}=duel('beam')
  const {actors,fx,u,world}=visuals(t,battle,shot)
  const source=actors[0]
  pilot.z=10
  source.group.position.copy(pilot)
  const angle=bearing(pilot,foe)
  source.guns.update(angle,{beam:.33})
  fx.update(.14)
  const tip=source.guns.muzzle('beam',angle,new T.Vector3(),shot.tube)
  close(world(u.releases.value[0]),tip)
  close(world(u.launch.value),tip)
  assert.ok(tip.distanceTo(vector(shot.origin).add(new T.Vector3(0,0,10)))>.01)
})

test('delayed launches freeze independently and a rolling shield keeps the entire salvo in the resolved sector',t=>{
  const {battle,pilot,foe,shot}=duel('torpedo',1)
  const {actors,fx,u,world}=visuals(t,battle,shot)
  const [source,target]=actors
  const firstContact=world(u.contact.value)
  pilot.z=14
  source.group.position.copy(pilot)
  source.guns.update(bearing(pilot,foe))
  fx.update(.13)
  const second=world(u.releases.value[1])
  close(world(u.releases.value[0]),shot.origin)
  close(world(u.contact.value),firstContact)
  assert.ok(distance(second,shot.origin)>10)
  pilot.z=32
  source.group.position.copy(pilot)
  source.guns.update(bearing(pilot,foe))
  fx.update(.26)
  close(world(u.releases.value[1]),second)
  assert.ok(distance(world(u.releases.value[2]),second)>10)
  const hit=until(battle,e=>e.type==='hit')
  target.group.position.copy(foe)
  target.group.rotation.set(.49,-foe.heading,-.24,'YXZ')
  fx.hit(hit)
  fx.update(hit.time)
  assert.notEqual(hit.side,facing(foe,pilot))
  for(let i=0;i<u.count.value;i++){
    const p=world(u.salvoSites.value[i])
    assert.equal(facing(foe,p),hit.side)
    const local=target.group.worldToLocal(p).divide(target.radii)
    assert.ok(Math.abs(local.length()-1)<1e-6)
  }
})

test('even a reflected beam is released once at the shield, without borrowing an unrelated gun',t=>{
  const battle=battleFor(campaign({cleared:1,auto:false}),1)
  const [pilot,enemy,escort]=battle.units
  escort.hp=0
  Object.assign(pilot,{x:-20,z:0,velocity:0,throttle:0})
  Object.assign(enemy,{x:0,z:0,velocity:0})
  pilot.spec.training.reflect=1
  enemy.wait.beam=0
  const bounce=until(battle,e=>e.ricochet)
  const first=battle.events.find(e=>e.ability==='reflect')
  assert.equal(bounce.weapon,'beam')
  assert.deepEqual(bounce.origin,first.deflection)
  assert.ok(distance(bounce.origin,pilot)>1)
  const {actors,fx,u,world}=visuals(t,battle,bounce)
  pilot.x=20
  actors[0].group.position.copy(pilot)
  fx.update(bounce.time+.1)
  close(world(u.releases.value[0]),bounce.origin)
  const hit=until(battle,e=>e.serial===bounce.serial&&e.type==='hit')
  assert.equal(hit.side,facing(enemy,bounce.origin))
  assert.notEqual(hit.side,facing(enemy,pilot))
  assert.equal(battle.events.filter(e=>e.ricochet).length,1)
})

test('a hole in the near armor cannot transfer an impact to the opposite flank',t=>{
  const {battle,shot,foe}=duel('rail')
  foe.shields=false
  const {actors,fx,u,world}=visuals(t,battle,shot)
  // Only a plate behind the center of the hull intersects the incoming ray.
  actors[1].armor.geometry.translate(-4.3,0,0)
  const hit=until(battle,e=>e.type==='hit')
  actors[1].group.position.copy(foe)
  actors[1].group.rotation.y=-foe.heading
  fx.hit(hit)
  fx.update(hit.time)
  const point=world(u.contact.value)
  assert.equal(hit.shield,false)
  assert.equal(facing(foe,point),hit.side)
  assert.ok(point.x<foe.x)
})

test('the first fighter fixes the strike direction even after its carrier turns away',t=>{
  const battle=battleFor(campaign({ship:'aerie',ships:['aerie'],auto:false}),0)
  const [carrier,foe]=battle.units
  foe.wait.pulse=100
  carrier.sortie=0
  const shot=until(battle,e=>e.type==='shot'&&e.wing)
  const scene=new T.Scene(),fleet=formation(scene,battle.units,0,battle)
  t.after(()=>fleet.dispose())
  fleet.update(battle.time,1/60,[shot])
  const round=scene.getObjectByName('Battery discharge')
  assert.ok(distance(shot.origin,carrier)>10)
  assert.ok(distance(shot.origin,round.position)<.5)
  carrier.x=foe.x+22
  const hit=until(battle,e=>e.type==='hit'&&e.serial===shot.serial)
  assert.equal(hit.side,facing(foe,shot.origin))
  assert.notEqual(hit.side,facing(foe,carrier))
})
