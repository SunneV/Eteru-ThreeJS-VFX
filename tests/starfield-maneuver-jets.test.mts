import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {buildShip} from '../src/combat/space/ships.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {yard} from '../src/starfield/catalog.js'
import {formation} from '../src/starfield/formation.js'
import {maneuverJets} from '../src/starfield/maneuverJets.js'
import {pilotRig} from '../src/starfield/thrusters.js'

const vector=(...v)=>new T.Vector3(...v)
const identity={at(t,p,q){p.setScalar(0);q.identity()}}
const near=(a,b)=>assert.ok(a.distanceTo(b)<1e-5,a.toArray()+' vs '+b.toArray())

test('all maneuver jets fire from the actual outer armor on opposite sides of the hull',()=>{
  const ray=new T.Raycaster(),p=vector(),q=new T.Quaternion(),direction=vector()
  for(const {key} of yard){
    const parent=new T.Group()
    try{
      const actor=buildShip(parent,key,false,pilotRig(key))
      const half={...actor,livePose:identity,unit:{key,hp:100,id:0}}
      actor.armor.material.side=T.DoubleSide
      const jets=[],draw=maneuverJets(half,jets)
      assert.equal(jets.length,2,key)
      for(const sign of [-1,1]){
        half.unit.jetTurn=sign
        draw(3)
        for(const [i,{thrust}] of jets.entries()){
          assert.ok(thrust.mesh.visible,key)
          thrust.sample(3,p,q)
          const side=i?sign:-sign
          assert.equal(Math.sign(p.z),side,key)
          assert.equal(Math.sign(p.x),i?-1:1,key)
          near(direction.set(-1,0,0).applyQuaternion(q),vector(0,0,side))
          ray.set(p.addScaledVector(direction,20),direction.negate())
          const face=ray.intersectObject(actor.armor,false)[0]
          assert.ok(face&&Math.abs(face.distance-20)<.007,key+' seat '+i+' '+face?.distance)
        }
      }
    }finally{disposeTree(parent)}
  }
})

test('port and starboard corrections bank with the pilot and share the existing engine draw',()=>{
  for(const key of ['shrike','rampart','meridian']){
    const scene=new T.Scene()
    const battle=battleFor(campaign({ship:key,ships:[key]}),0)
    const unit=battle.units[0]
    const fleet=formation(scene,battle.units,0,battle,{level:'eco',density:1})
    try{
      const ship=fleet.actors[0],mesh=scene.getObjectByName('Ion exhaust')
      const {geometry}:RenderNode=mesh
      unit.heading=.71
      unit.boost=4.5
      fleet.update(.1,.016,[])
      const initial=geometry.drawRange.count
      assert.equal(scene.getObjectsByProperty('name','Ion exhaust').length,1)
      for(const sign of [1,-1]){
        unit.jetTurn=sign
        unit.turn=sign*unit.spec.turn*Math.PI/180
        fleet.update(.15,.05,[])
        assert.equal(geometry.drawRange.count,initial+2*18*6)
        const {heading,position}=geometry.attributes
        const base=fleet.actors.reduce((n,a)=>n+(a.thrust.flame===ship.thrust.flame?a.jets.length:0),0)
        for(let i=0;i<2;i++){
          const index=(base+i)*38
          const v=vector().fromBufferAttribute(heading,index)
          const p=vector().fromBufferAttribute(position,index)
          const side=i?sign:-sign
          near(v,vector(0,0,side).applyQuaternion(ship.group.quaternion))
          assert.equal(Math.sign(ship.group.worldToLocal(p).z),side)
        }
        unit.jetTurn=0
        fleet.update(.2,.05,[])
        assert.equal(geometry.drawRange.count,initial)
      }
      unit.jetTurn=1
      fleet.update(.3,.1,[],.35)
      assert.ok(geometry.drawRange.count<=initial)
      unit.hp=0
      fleet.update(.5,.2,[])
      assert.ok(geometry.drawRange.count<=initial)
    }finally{fleet.dispose()}
  }
})
