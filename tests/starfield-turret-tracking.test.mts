import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {campaign} from '../src/starfield/campaign.js'
import {battleFor} from '../src/starfield/battle.js'
import {formation} from '../src/starfield/formation.js'
import {bearing} from '../src/starfield/tactics.js'
import {turretAngle,recordOrigin} from '../src/starfield/discharge.js'

function engagement(t){
  const scene=new Scene()
  const battle=battleFor(campaign({ship:'meridian',ships:['meridian'],cleared:8}),6)
  const [pilot,bow,flank,rear]=battle.units
  const sites=[[0,0],[33,4],[-6,22],[-28,-5]]
  battle.auto=true
  sites.forEach(([x,z],i)=>Object.assign(battle.units[i],{x,y:0,z,heading:0,velocity:0}))
  const fleet=formation(scene,battle.units,0,battle)
  t.after(()=>fleet.dispose())
  const actor=fleet.actors[0]
  const aim=actor.group.getObjectByName('Starfield batteries').material.uniforms.bearings.value
  const [beam,,side,,torpedo]=pilot.spec.loadout
  function check(index,gun,tube,unit,amount?){
    const mount=gun.mounts[tube]
    const angle=turretAngle(mount,bearing(pilot,unit))
    const v=aim[index]
    assert.ok(Math.abs(v.x-Math.cos(angle))<1e-6&&Math.abs(v.y-Math.sin(angle))<1e-6,gun.key+' '+tube)
    if(amount!=null)assert.equal(v.z,amount)
  }
  function shot(gun,unit){
    const baseEvent={type:'shot',source:0,target:unit.id,power:1,flight:.61,time:0,id:gun.fx,
      serial:++battle.serial,station:gun.id,weapon:gun.key}
    const event:typeof baseEvent & {tube?:number}=baseEvent
    recordOrigin(event,gun,pilot,unit)
    return event
  }
  return {fleet,pilot,bow,flank,rear,battle,actor,scene,beam,side,torpedo,check,shot}
}

test('enabled banks seek valid secondary bearings without moving the selected contact',t=>{
  const {fleet,battle,bow,flank,rear,side,beam,torpedo,check}=engagement(t)
  fleet.update(0,0,[])
  check(1,beam,0,bow)
  check(3,side,0,flank)
  check(7,torpedo,1,bow)
  battle.enabled[2]=false
  fleet.update(.02,.02,[])
  check(3,side,0,bow)
  battle.auto=false
  battle.volley={target:rear.id,slots:[2,4]}
  fleet.update(.04,.02,[])
  check(7,torpedo,1,rear)
  check(3,side,0,flank)
  assert.equal(battle.target,bow.id)
  battle.volley=null
  fleet.update(.06,.02,[])
  check(3,side,0,bow)
  check(7,torpedo,1,bow)
})

test('in-frame shots leave separate recoiling tubes and arrive at their own moving shields',t=>{
  const {fleet,scene,battle,actor,pilot,bow,flank,rear,side,beam,torpedo,check,shot}=engagement(t)
  const events=[shot(beam,bow),shot(torpedo,rear),shot(side,flank)]
  fleet.update(0,0,events)
  check(1,beam,0,bow,1)
  check(3,side,0,flank,1)
  check(4,side,1,flank,0)
  check(6,torpedo,0,rear,0)
  check(7,torpedo,1,rear,1)
  const rounds=scene.getObjectsByProperty('name','Battery discharge')
  assert.equal(rounds.length,events.length)
  for(const [i,event] of events.entries()){
    const target=battle.units[event.target]
    const tip=actor.guns.muzzle(event.station,bearing(pilot,target),new Vector3(),event.tube)
    assert.ok(rounds[i].position.distanceTo(tip)<1e-6)
  }
  battle.auto=false
  battle.target=flank.id
  bow.z=-3
  fleet.update(.31,.31,[])
  check(1,beam,0,bow,0)
  check(3,side,0,flank,0)
  const signal=(rounds[0].getObjectByName('Muzzle and payload') as RenderNode).material.uniforms
  const muzzle=actor.guns.muzzle(beam.id,bearing(pilot,bow),new Vector3(),0)
  assert.ok(rounds[0].localToWorld(signal.launch.value.clone()).distanceTo(muzzle)<1e-6)
  const contact=rounds[0].localToWorld(signal.contact.value.clone())
  const defender=fleet.actors[bow.id]
  assert.ok(Math.abs(defender.group.worldToLocal(contact).divide(defender.radii).length()-1)<1e-6)
  fleet.update(.84,.53,[])
  check(1,beam,0,flank,0)
})

test('the simulation tube wins over a delayed aim crossing the ship centerline',t=>{
  const {fleet,side,flank,check,shot}=engagement(t)
  const entry=shot(side,flank)
  assert.equal(entry.tube,0)
  flank.z*=-1
  fleet.update(0,0,[entry])
  check(3,side,0,flank,1)
  check(4,side,1,flank,0)
  fleet.update(.07,.07,[])
  check(3,side,0,flank,1-.07*4.8)
  check(4,side,1,flank,0)
})
