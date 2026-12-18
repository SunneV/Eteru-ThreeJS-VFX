import test from 'node:test'
import assert from 'node:assert/strict'
import {combatPlayer} from '../src/combat/player.js'
import {planCombat} from '../src/combat/plan.js'
import {createCombat} from '../src/combat/runtime.js'
import {chargeEnergy,eddy} from '../src/combat/volume.js'
import {Vector3} from 'three'

test('WASD moves in the chase-camera basis. Attacks begin at the player and retain their targets.',t=>{
  for(const type of ['slash','wave','orb','volley','beam']){
    const c={type,count:2,enemies:3,motion:'step',power:'heavy'}
    const plan=planCombat(c)
    const p=combatPlayer(plan)
    const old=p.position.slice()
    assert.ok(p.key('KeyD',true))
    for(let i=0;i<6;i++)p.advance(.016,{plan},0)
    assert.ok(p.position[2]>old[2])
    p.key('KeyD',false)
    p.key('KeyW',true)
    for(let i=0;i<10;i++)p.advance(.016,{plan},0)
    assert.ok(p.position[0]>old[0])
    p.cancel()
    const take=createCombat(c,p)
    t.after(()=>take.dispose())
    assert.deepEqual(take.plan.start,p.position)
    assert.deepEqual(take.plan.enemies,plan.enemies)
    take.update(0)
    assert.equal(take.getCamera(0).fov,51)
    p.active=true
    const e=take.plan.events[0]
    take.update(e.contact)
    const o=take.cast.opponents[e.target]
    assert.ok(e.end.distanceTo(take.cast.destination(o))<1e-5)
    p.press()
    assert.ok(p.queued)
    p.release()
    p.finish(take)
    assert.equal(p.request,true)
    assert.equal(p.active,false)
    assert.equal(p.position[0],take.plan.beats.at(-1).stance[0])
    p.cancel()
    assert.equal(p.request,false)
  }
})

test('the staff winds up and stays aligned for the whole beam, including reversed seeks',t=>{
  const take=createCombat({type:'beam',power:'heavy',defenses:['ward','hit']})
  t.after(()=>take.dispose())
  const b=take.plan.beats[0],e=take.plan.events[0]
  const axis=at=>{
    take.update(at)
    const h=take.cast.hero
    return h.point('staff_orb').sub(h.point('hand_R')).normalize()
  }
  assert.ok(axis((b.ready+b.release)*.5).angleTo(e.heading)>.32)
  for(const time of [e.contact+.31,e.launch,e.contact+.63]){
    const ray=axis(time)
    const from=take.cast.hero.point('staff_orb')
    assert.ok(ray.distanceTo(e.end.clone().sub(from).normalize())<1e-6)
  }
})

test('NixieFX samples a coherent field independent of seek order and differentiates seeds',()=>{
  const sample=(t,seed)=>{
    const p=new Vector3(1,.2,-.7)
    eddy(p,t,seed,.2)
    return p
  }
  const q=sample(.45,1)
  assert.ok(sample(.45,2).distanceTo(q)>.001)
  assert.ok(sample(.451,1).distanceTo(q)<.01)
  assert.deepEqual(sample(.45,1),q)
  assert.equal(chargeEnergy(0),0)
  assert.ok(chargeEnergy(.9)>chargeEnergy(.5))
})
