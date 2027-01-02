import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {eclipseRail} from '../src/combat/space/eclipse.js'
import {buildShip} from '../src/combat/space/ships.js'
import {machine} from '../src/combat/space/drydock.js'

// Triangle ceilings are for the batched hull and lamps, excluding the
// moving artillery and exhaust that the entire fleet draws together.
const budgets={
  shrike:[3,3504,1968],manta:[3,2944,1792],caldera:[4,4368,2416],
  arbalest:[3,3056,1776],vesper:[4,4768,2688],rampart:[6,9136,6832],meridian:[4,9696,4448],
  aerie:[6,10488,5440],kestrel:[3,2400,1688],monolith:[11,8408,3624],eclipse:[9,9328,6032],
  heron:[3,7300,2300],solstice:[3,14300,4100],aureole:[5,38200,10700],
  rivet:[2,2800,1600],anvil:[3,4700,2200],crucible:[6,9700,4200],
  lamprey:[2,6900,3200],thresher:[4,14600,6000],leviathan:[6,28000,9300],
  splinter:[3,700,450],prisma:[4,1900,950],cathedra:[5,4000,1500]
}

test('a mirrored armor plate stays closed with outward normals and a single fracture boundary',()=>{
  const p=new T.Vector3(),normal=new T.Vector3()
  for(const sign of [-1,1])for(const count of [3,4,5,6,8]){
    const batch=machine()
    const outline=Array.from({length:count},(_,i)=>{
      const angle=Math.PI*2*i/count
      return [Math.cos(angle),0,sign*Math.sin(angle)]
    })
    const offset=new T.Vector3(.08,.2,.04)
    batch.plate('#aabbcc',offset.toArray(),...outline)
    const geo=batch.shape()
    const {position,normal:n}=geo.attributes
    assert.deepEqual(batch.ends,[position.count])
    assert.equal(position.count,3*(4*count-4))
    const center=offset.multiplyScalar(.5)
    for(let i=0;i<position.count;i++){
      assert.ok(p.fromBufferAttribute(position,i).sub(center).dot(normal.fromBufferAttribute(n,i))>0)
    }
    geo.dispose()
  }
})

test('all hull plans keep the drive layout, mesh budget and shield clearance at both detail levels',()=>{
  assert.deepEqual(Object.keys(budgets).sort(),Object.keys(classes).sort())
  for(const [key,[jets,full,small]] of Object.entries(budgets)){
    const radii=new T.Vector3(...classes[key].radii)
    const point=new T.Vector3()
    let engines
    for(const compact of [false,true]){
      const ship=buildShip(new T.Group(),key,compact)
      assert.equal(ship.jets.length,jets,key)
      if(engines)assert.deepEqual(ship.jets,engines,key)
      engines=ship.jets
      assert.equal(ship.ends.at(-1),ship.armor.geometry.attributes.position.count,key)
      assert.ok(ship.ends.every((end,i)=>end%3===0&&end>(ship.ends[i-1]??0)),key)
      const meshes=ship.group.children.filter(child=>child.isMesh)
      assert.equal(meshes.length,2,key)
      let triangles=0
      for(const {geometry,material} of meshes){
        const {position,normal}=geometry.attributes
        triangles+=position.count/3
        assert.equal(position.count%3,0,key)
        for(let i=0;i<position.count;i++){
          assert.ok(point.fromBufferAttribute(position,i).divide(radii).lengthSq()<1,key)
          assert.ok(Math.abs(point.fromBufferAttribute(normal,i).lengthSq()-1)<.0001,key)
        }
        geometry.dispose()
        material.dispose()
      }
      assert.ok(triangles<=(compact?small:full),key+' '+triangles)
    }
  }
})

test('both Eclipse launch corridors clear the hull from the door to the forward tips',()=>{
  const [x,y,z]=eclipseRail
  for(const compact of [false,true]){
    const ship=buildShip(new T.Group(),'eclipse',compact)
    try{
      const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(1,0,0))
      ship.group.updateMatrixWorld()
      for(const side of [-1,1])for(const dy of [-.21,0,.21])for(const dz of [-.32,0,.32]){
        ray.ray.origin.set(x+.025,y+dy,side*z+dz)
        assert.equal(ray.intersectObject(ship.group,true).length,0)
      }
    }finally{
      for(const mesh of ship.group.children){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }
})
