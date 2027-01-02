import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {stages} from '../src/packs/insects/wasps/stages.js'
import {studyOf} from '../src/packs/insects/wasps/actions.js'
import {flight,high} from '../src/packs/insects/hornet/motion.js'
import {rig} from '../src/packs/insects/hornet/rig.js'
import {contactTrace} from '../src/packs/insects/hornet/pond.js'
import {land,lift,plan,pull,skim,water,waterPass} from '../src/packs/insects/hornet/score.js'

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
        const pass=waterPass(leg%2?1:-1)
        const wet=leg>=4&&t>=pass.start&&t<=pass.end
        assert.equal(Math.abs(toe.y-water)<1e-5,wet,'toe '+leg+' at '+t+' seed '+seed)
        if(t<=land||t>=lift)continue
        const gap=toe.y-high(toe.x*own.direction,toe.z,f)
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
      const far=waterPass(-1),near=waterPass(1),u=i/(points.length-1)
      actor.pose(far.start+u*far.duration)
      actor.foot(-1,a)
      actor.pose(near.start+u*near.duration)
      actor.foot(1,b)
      assert.deepEqual(v.toArray(),[a.x,a.z,b.x,b.z])
      assert.ok(Math.abs(a.y-water)<1e-5&&Math.abs(b.y-water)<1e-5)
      assert.ok(b.z-a.z>.54)
    })
    assert.deepEqual(contactTrace(actor),points)
  }
})

test('the free reed tip follows the stem with a delay, the two contacts straddle the skim',()=>{
  const front=waterPass(1),back=waterPass(-1)
  assert.equal(front.start,skim)
  assert.equal(back.end,pull)
  assert.ok(front.end<back.end-.03&&front.start<back.start-.03)
  for(const seed of seeds){
    const sample=flight(plan(seed),1)
    const impact=sample(land+.058,{}),returning=sample(lift+.162,{}),quiet=sample(lift+2.01,{})
    assert.ok(impact.stem<0&&impact.curl>.05)
    assert.ok(returning.curl<-.037)
    assert.ok(Math.abs(quiet.curl)<.009)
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

test('paired tarsi take the weight in three steps and the hind pair leaves last',()=>{
  const toe=new Vector3()
  for(const form of ['hornet',...Object.keys(stages)]){
    const study=form==='hornet'?undefined:studyOf(form)
    const catchAt=study?.land??land,push=study?.lift??lift
    for(const seed of [0,11,4294967295]){
      const p=(stages[form]?.plan??plan)(seed),sample=flight(p,1.6,study)
      const actor=rig(p,sample,study),{uBones,uAttitude,uChest}=actor.uniforms
      const contacts=t=>{
        const f=actor.pose(t),rows=[]
        for(let i=0;i<6;i++){
          toe.copy(uBones.value[i*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
          const gap=toe.y-high(toe.x*p.direction,toe.z,f)
          assert.ok(gap>=-1e-6)
          if(gap<1e-6)rows.push(i)
        }
        return rows
      }
      assert.deepEqual(contacts(catchAt-.063),[0,1])
      assert.deepEqual(contacts(catchAt-.029),[0,1,2,3])
      assert.deepEqual(contacts(catchAt),[0,1,2,3,4,5])
      assert.deepEqual(contacts(push+.021),[2,3,4,5])
      assert.deepEqual(contacts(push+.047),[4,5])
      assert.deepEqual(contacts(push+.069),[])
      assert.deepEqual(contacts(catchAt-.063),[0,1])
    }
  }
})
