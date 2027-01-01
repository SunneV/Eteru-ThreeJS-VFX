import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {flight,leafHeight} from '../src/packs/insects/ladybird/motion.js'
import {rig} from '../src/packs/insects/ladybird/rig.js'
import {plan,lift,land,unlock,spread} from '../src/packs/insects/ladybird/score.js'

const seeds=[0,1,7,9,24,5190,4294967295]

test('wing covers clear the folded fan before the inner and outer hinges open in order',()=>{
  for(const seed of seeds){
    const sample=flight(plan(seed),1)
    const closed=sample(unlock-.1,{}),armed=sample(spread,{}),open=sample(lift,{}),partial=sample(spread+.247,{})
    assert.equal(closed.sweep,0)
    assert.ok(armed.left>.9&&armed.right>.9)
    assert.ok(partial.inner>partial.outer+.3&&partial.drive===0)
    assert.ok(Math.abs(open.outer-1)<.01&&Math.abs(open.inner-1)<.01)
    assert.ok(Math.abs(Math.cos(sample(lift+.05,{}).phase)+1)<1e-5)
  }
})

test('ladybird feet hold alternating tripods, then clear the rebound under every load',()=>{
  const toe=new Vector3()
  for(const seed of seeds)for(const weight of [.4,1,1.6]){
    const own=plan(seed),s={own,uniforms:{}},pose=rig(s,flight(own,weight))
    const {uBones,uAttitude,uChest}=s.uniforms
    for(let i=0;i<930;i++){
      const t=1.02+i/120,f=pose(t)
      let contacts=0
      for(let leg=0;leg<6;leg++){
        toe.copy(uBones.value[leg*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
        const gap=toe.y-leafHeight(toe.x*own.direction,toe.z,f.stem)
        if(gap<-.00001)assert.fail('through blade at '+t+' seed '+seed)
        if(gap<.00001)contacts++
      }
      if(t>land&&t<lift)assert.ok(contacts>=(t>5.4?6:3))
    }
  }
})

test('the centre of mass alternates with planted tripods and the shell stays closed on the walk',()=>{
  for(const seed of seeds){
    const p=plan(seed),sample=flight(p,1)
    let peak=-Infinity,trough=Infinity
    for(let i=0;i<200;i++){
      const f=sample(3.21+i/100,{})
      peak=Math.max(peak,f.bank)
      trough=Math.min(trough,f.bank)
      assert.ok(Math.max(f.left,f.right)<.013)
      const phase=f.walk%1
      if(phase>.19&&phase<.26)assert.ok(f.z>0)
      if(phase>.69&&phase<.76)assert.ok(f.z<0)
    }
    assert.ok(peak>.048&&trough<-.048)
  }
})

test('a heavier beetle depresses the leaf more and cannot climb as fast',()=>{
  for(const seed of seeds){
    const own=plan(seed),light=flight(own,.4),heavy=flight(own,1.6)
    assert.ok(heavy(lift-.06,{}).stem<light(lift-.06,{}).stem-.05)
    assert.ok(heavy(lift+.34,{}).y<light(lift+.34,{}).y-.16)
    assert.ok(heavy(lift+.28,{}).stem>.08)
    assert.ok(Math.abs(heavy(lift+2,{}).stem)<.007)
  }
})
