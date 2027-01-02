import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {plan,duration,hit} from '../src/packs/insects/spinners/glowworm/score.js'
import {coils,pull,rig} from '../src/packs/insects/spinners/glowworm/motion.js'

const seeds=[0,1,7,10,14,5223,4294967295]
const powers=[.4,1,1.6]
test('the midge stays on the loaded thread through all six grips above the water',()=>{
  const sides=new Set(),last=new Vector3()
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),actor=rig(p,pull(p,power))
    sides.add(p.direction)
    const {uHook,uEnd,uMouth,uMidge}=actor.uniforms
    const end=uEnd.value,hook=uHook.value
    let travel=0,clamped=false,grips=0
    actor.pose(hit-1e-5)
    last.copy(uMidge.value)
    actor.pose(hit)
    assert.ok(last.distanceTo(end)<.0001,'jump while attaching the midge')
    for(let i=0;i<=Math.floor((duration-hit)*120);i++){
      const t=hit+i/120,f=actor.pose(t)
      assert.ok(Math.abs(end.distanceTo(hook)-f.length)<1e-7)
      assert.ok(last.distanceTo(end)<.065,'discontinuous pendulum at '+t)
      assert.ok(end.y-.237>.168,'trailing fibre touches a wave')
      assert.ok(f.travel>=travel-1e-7,'thread slipped through the mouth')
      assert.ok(end.equals(last.copy(uMidge.value)),'the prey slid along the line')
      if(f.grip>.5){
        if(!clamped)grips++
        const mouth=uMouth.value
        assert.ok(Math.hypot(mouth.x-hook.x,mouth.y-hook.y,mouth.z-hook.z)<.013)
      }
      clamped=f.grip>.5
      travel=f.travel
    }
    assert.equal(grips,coils)
    assert.equal(travel,1)
    assert.ok(Math.abs(end.distanceTo(hook)-.186)<.02)
  }
  assert.equal(sides.size,2)
})

test('increased load stretches the thread and delays the last pull, even after seeking',()=>{
  for(const seed of seeds){
    const p=plan(seed),light=pull(p,.4),heavy=pull(p,1.6)
    const a:{length?:number,travel?:number}={},b:{length?:number,travel?:number}={}
    light(hit+.104,a)
    heavy(hit+.104,b)
    assert.ok(b.length>a.length)
    light(11.234,a)
    heavy(11.234,b)
    assert.ok(b.travel<a.travel)
    const actor=rig(p,heavy)
    actor.pose(7.927)
    const saved=actor.uniforms.uEnd.value.clone()
    actor.pose(duration)
    actor.pose(hit-.4)
    actor.pose(7.927)
    assert.deepEqual(actor.uniforms.uEnd.value,saved)
  }
})
