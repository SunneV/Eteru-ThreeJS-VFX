import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {flight,high} from '../src/packs/insects/hornet/motion.js'
import {rig} from '../src/packs/insects/hornet/rig.js'
import {contactTrace} from '../src/packs/insects/hornet/pond.js'
import {land,lift,plan,pull,skim,water} from '../src/packs/insects/hornet/score.js'

const seeds=[0,7,9,13,5191,14649,4294967295]

test('hornet holds an alternating tripod, clears the reed and draws with just the hind tarsi',()=>{
  const toe=new Vector3()
  for(const seed of seeds)for(const weight of [.4,1,1.6]){
    const own=plan(seed),actor=rig(own,flight(own,weight))
    const {uBones,uAttitude,uChest}=actor.uniforms
    const last=Array.from({length:6},()=>new Vector3())
    for(let i=0;i<790;i++){
      const t=1.61+i/120,f=actor.pose(t)
      let feet=0
      for(let leg=0;leg<6;leg++){
        toe.copy(uBones.value[leg*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
        if(toe.y<water-.00001)assert.fail('under water '+t)
        if(t>=skim&&t<=pull)assert.equal(Math.abs(toe.y-water)<1e-5,leg>=4)
        if(t<=land||t>=lift)continue
        const gap=toe.y-high(toe.x*own.direction,toe.z,f.stem)
        if(gap<-.00001)assert.fail('through reed '+t)
        if(gap<.00001){
          if(last[leg].y===1){
            assert.ok(Math.abs(last[leg].x-toe.x)<.001,'sliding in x')
            assert.ok(Math.abs(last[leg].z-toe.z)<.001,'sliding in z')
          }
          feet++
        }
        last[leg].set(toe.x,gap<.00001?1:0,toe.z)
      }
      if(t>land&&t<lift)assert.ok(feet>=3)
    }
  }
})

test('the two ripples start at the world positions of the toes and survive a seek',()=>{
  for(const seed of seeds){
    const p=plan(seed),actor=rig(p,flight(p,1)),a=new Vector3(),b=new Vector3()
    const points=contactTrace(actor)
    actor.pose(11.671)
    points.forEach((v,i)=>{
      actor.pose(skim+i*(pull-skim)/(points.length-1))
      actor.foot(-1,a)
      actor.foot(1,b)
      assert.deepEqual(v.toArray(),[a.x,a.z,b.x,b.z])
      assert.ok(Math.abs(a.y-water)<1e-5&&Math.abs(b.y-water)<1e-5)
      assert.ok(b.z-a.z>.54)
    })
    assert.deepEqual(contactTrace(actor),points)
  }
})

test('wings fold after landing and the extra mass delays the launch',()=>{
  for(const seed of seeds){
    const own=plan(seed),light=flight(own,.4),heavy=flight(own,1.6)
    assert.equal(light(land,{}).fold,0)
    assert.equal(light(land+.61,{}).fold,1)
    assert.equal(light(land+.61,{}).drive,0)
    assert.equal(heavy(lift,{}).fold,0)
    assert.ok(Math.abs(Math.cos(light(lift+.039,{}).phase)+1)<.00001)
    assert.ok(heavy(lift-.073,{}).stem<light(lift-.073,{}).stem-.05)
    assert.ok(heavy(lift+.321,{}).y<light(lift+.321,{}).y-.119)
  }
})
