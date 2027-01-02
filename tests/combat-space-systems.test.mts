import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {deployments} from '../src/combat/space/command.js'

function run(input,fn){
  const scene=createSpaceCombat(input)
  try{fn(scene,scene.ships)}finally{scene.dispose()}
}

function tip(scene,actor,gun){
  const mesh=scene.group.getObjectByName('Tracking batteries')
  let index=gun.slot
  for(const a of scene.ships.actors){
    if(a===actor)break
    if(a.group.visible)index+=a.guns.length
  }
  assert.ok(index<mesh.count)
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(index,matrix)
  const pulse=mesh.geometry.attributes.pulse.getX(index)
  return new T.Vector3(1-.185*pulse,0,0).applyMatrix4(matrix)
}

test('barrels and accelerating projectiles share the same world-space launch, including ventral mounts',()=>{
  for(const key of ['broadside','raid','line','eclipse','carrierWing']){
    run({...deployments[key],seed:269,compact:true},(scene,{packets})=>{
      for(const {salvo,gun,attacker,path,from} of packets){
        if(!gun)continue
        for(const shot of salvo.shots){
          scene.update(shot.launch)
          if(!attacker.group.visible)continue
          const at=tip(scene,attacker,gun)
          assert.ok(at.distanceTo(from)<.00001,key+' #'+shot.id+' '+at.distanceTo(from))
          if(path)assert.ok(at.distanceTo(path.releases[shot.index])<.00001)
        }
      }
    })
  }
})

test('salvo routes bind to the shot time and cockpit, running lights and jets rewind together',()=>{
  run({...deployments.duel,attacker:'aerie',weaponId:5039},(scene,{actors,packets})=>{
    const packet=packets[0],{attacker,defender,path}=packet
    const light=attacker.group.getObjectByName('Aerie · running lights')
    scene.update(attacker.unit.arrival)
    assert.equal(light.material.uniforms.gain.value,0)
    assert.equal(attacker.thrust.motor.w,0)
    const points=path.releases.map(v=>v.clone())
    assert.ok(points[0].distanceTo(points.at(-1))>.01)
    for(const shot of packet.salvo.shots){
      scene.update(shot.contact)
      assert.ok(packet.contacts.points[shot.index].distanceTo(path.intercepts[shot.index])<.00001)
      assert.ok(attacker.drive>0&&defender.drive>0)
      assert.equal(attacker.drive,light.material.uniforms.gain.value)
    }
    scene.update(0)
    assert.deepEqual(path.releases,points)
    assert.equal(actors.length,2)
  })
})

test('the Monolith races turn independently and one instanced mount group follows the fleet',()=>{
  run(deployments.raid,scene=>{
    const rings=scene.group.getObjectByName('Differential drive rings')
    const snapshot=t=>{
      scene.update(t)
      assert.equal(rings.count,4)
      return Array.from(rings.instanceMatrix.array)
    }
    const a=snapshot(2),b=snapshot(3)
    assert.notDeepEqual(a,b)
    assert.deepEqual(snapshot(2),a)
    assert.ok(a.every(Number.isFinite))
  })
})

test('support fire uses real gun tips for hits and misses and never flies after the shooter is lost',()=>{
  run({...deployments.line,salvos:4},(scene,{actors,secondary})=>{
    for(const outcome of ['miss','shield','hull'])assert.ok(secondary.some(s=>s.outcome===outcome))
    for(const shot of secondary){
      const actor=actors.find(a=>a.guns.some(g=>g.support?.orders.includes(shot)))
      const gun=actor.guns[shot.pilot.index]
      assert.ok(shot.launch<actor.unit.destroyed)
      scene.update(shot.launch)
      assert.ok(shot.from.distanceTo(tip(scene,actor,gun))<.00001)
    }
  })
})

test('the first reactor vent starts on the fatal plate and glowing pieces inherit the wreck motion',()=>{
  run({...deployments.siege,salvos:4,seed:143},(scene,{defender,packets})=>{
    const {destroyed,lethal}=defender.unit
    scene.update(destroyed+.32)
    const wreck=scene.group.getObjectByName('Meridian · wreck')
    const jet=wreck.getObjectByName('Magazine and reactor vents')
    const spray=wreck.getObjectByName('Disintegrating plate spray')
    const point=new T.Vector3().fromBufferAttribute(jet.geometry.attributes.origin,0)
    assert.ok(point.distanceTo(packets[lethal.battery].anchors[lethal.index])<.00001)
    assert.ok(spray.visible&&spray.geometry.instanceCount>100)
    assert.ok(spray.geometry.attributes.eject.array.every(Number.isFinite))
    scene.update(destroyed-.01)
    assert.ok(!wreck.visible)
  })
})

function coating(actor){
  const program={...T.ShaderLib.standard,uniforms:{} as Record<string,import('three').IUniform>}
  actor.armor.material.onBeforeCompile(program)
  assert.ok(program.fragmentShader.includes('uniform vec4 breaches[6]'))
  return program.uniforms
}

test('a penetrating salvo paints only real hull hits in local space and cools identically on reverse seek',()=>{
  run({...deployments.siege,weaponId:5039,salvos:4,seed:143},(scene,{defender,packets})=>{
    const {woundCount,breaches}=coating(defender)
    const {unit}=defender
    const read=t=>{
      scene.update(t)
      return breaches.value.slice(0,woundCount.value).map(x=>x.toArray())
    }
    const first=unit.damage[0]
    const point=packets[first.battery].anchors[first.index].toArray()
    assert.deepEqual(read(first.contact-.002),[])
    assert.deepEqual(read(first.contact),[[...point,0]])
    const time=first.contact+.017
    assert.deepEqual(read(time),[[...point,(time-first.contact)*scene.plan.rate]])
    const multiple=read(unit.damage[8].contact+.002)
    assert.equal(multiple.length,6)
    assert.deepEqual(read(unit.destroyed+.15),[])
    assert.deepEqual(read(unit.damage[8].contact+.002),multiple)
    assert.deepEqual(read(0),[])
    assert.deepEqual(read(first.contact),[[...point,0]])
  })
})

test('an intact field keeps the hull clean and the orbit light points at the star',()=>{
  run({...deployments.raid,seed:269,response:'absorb'},(scene,{defender})=>{
    const {woundCount,sunVector,planetVector}=coating(defender)
    scene.update(scene.duration-.5)
    assert.equal(woundCount.value,0)
    assert.ok(Math.abs(sunVector.value.length()-1)<1e-8)
    assert.ok(sunVector.value.distanceTo(planetVector.value)<1e-8)
  })
})
