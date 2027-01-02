import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,DoubleSide,Group,Mesh,Raycaster,Vector3} from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {plate,preparePlates} from '../src/starfield/plate.js'
import {createOrdnance} from '../src/starfield/ordnance.js'
import {createSparks} from '../src/starfield/sparks.js'

function contact(actor,entry){
  const point=entry.clone(),normal=new Vector3()
  plate(actor,{count:1,points:[point],normals:[normal]})
  return {point,normal}
}

test('local armor acceleration matches triangle hits and resolves near lattice edges without crossing center',()=>{
  const ray=new Raycaster(),root=new Group()
  let open=0
  for(const key of ['shrike','aureole','leviathan','cathedra','splinter']){
    const actor=buildShip(root,key,false),radii=new Vector3(...classes[key].radii)
    const {geometry,material}=actor.armor
    const proxy=new Mesh(geometry,material)
    for(let i=0;i<24;i++){
      const a=i*Math.PI*(3-Math.sqrt(5))
      const entry=new Vector3(Math.cos(a),(i%7-3)*.08,Math.sin(a)).normalize().multiply(radii)
      const {point,normal}=contact(actor,entry)
      ray.ray.origin.copy(entry)
      ray.ray.direction.copy(entry).normalize().negate()
      ray.far=entry.length()-1e-6
      const direct=ray.intersectObject(proxy,false)[0]
      if(direct)assert.ok(direct.point.distanceTo(point)<1e-6,key)
      else{
        open++
        assert.ok(point.dot(entry)>0)
        assert.ok(entry.clone().multiplyScalar(.31).distanceTo(point)>1e-5)
      }
      assert.ok(normal.dot(entry)>=-1e-6&&Math.abs(normal.length()-1)<1e-5)
    }
    disposeTree(root)
    root.clear()
  }
  assert.ok(open>5)
})

test('plate index invalidates when armor moves in local space',()=>{
  const armor=new Mesh<BoxGeometry,import('three').MeshBasicMaterial>(new BoxGeometry(4,4,4))
  armor.material.side=DoubleSide
  const p=new Vector3(6,0,0),initial=preparePlates(armor.geometry)
  assert.equal(contact({armor},p).point.x,2)
  const copy=armor.geometry.attributes.position.clone()
  for(let i=0;i<copy.count;i++)copy.setX(i,copy.getX(i)+.25)
  armor.geometry.setAttribute('position',copy)
  assert.equal(contact({armor},p).point.x,2.25)
  armor.geometry.translate(.75,0,0)
  assert.notEqual(preparePlates(armor.geometry),initial)
  assert.equal(contact({armor},p).point.x,3)
  armor.geometry.translate(-6,0,0)
  assert.ok(contact({armor},p).point.x>0)
  disposeTree(armor)
})

test('only shield overflow produces a second jet and plate fragments under the same field',()=>{
  for(const damage of [0,5]){
    const root=new Group()
    const actors=['caldera','shrike'].map((key,id)=>{
      const group=new Group(),armor=new Mesh(new BoxGeometry(6,2,4))
      group.position.x=id?12:-12
      group.add(armor)
      root.add(group)
      return {group,armor,unit:{key,id},radii:new Vector3(5,2,3),fieldId:5017}
    })
    const sparks=createSparks(root,738)
    const fx=createOrdnance(root,actors,sparks)
    const shot={id:5039,serial:3,source:0,target:1,time:0,flight:1,power:1,from:new Vector3(-11,0,0)}
    fx.shot(shot)
    fx.update(.8)
    const sites=fx.hit({...shot,time:1,damage,shield:true,broken:true,absorbed:9})
    fx.update(1.02)
    sparks.draw(1.02)
    const {geometry}:RenderNode=root.getObjectByName('Ion spray and incandescent fragments')
    const turns=Array.from({length:geometry.instanceCount},(_,i)=>geometry.attributes.radiusB.getW(i))
    assert.ok(turns.some(turn=>turn>0))
    assert.equal(turns.some(turn=>turn<0),!!damage)
    assert.equal(turns.some(turn=>turn===0),!!damage)
    const chips=root.getObjectByName('Molten armor')
    assert.equal(chips.count,0)
    if(damage){
      const {start,drift}=geometry.attributes
      const jet=turns.findIndex(turn=>turn<0)
      const arrival=start.getW(jet)+drift.getW(jet)
      for(let i=0;i<turns.length;i++)if(turns[i]===0)assert.ok(start.getW(i)>=arrival-1e-6)
      fx.update(arrival+.01)
      assert.ok(chips.count>0)
    }
    assert.equal(Math.abs(sites.points[0].x+3)<1e-5,!!damage)
    const field=root.getObjectByName('Shield response · shrike')
    assert.ok(field.visible)
    const u=(field.getObjectByName('Contact star') as RenderNode).material.uniforms
    assert.ok(Math.abs(u.strikeSites.value[0].clone().divide(actors[1].radii).length()-1)<1e-5)
    fx.dispose()
    disposeTree(root)
  }
})
