import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {versionsOf} from '../src/catalog/versions.js'
import {records} from '../src/packs/insects/list.js'
import {choreographedPack} from '../src/core/choreography/catalog.js'
import {forms} from '../src/packs/insects/runtime.js'
import {flight} from '../src/packs/insects/bee/flight.js'
import {rig} from '../src/packs/insects/bee/rig.js'
import {disc,land,lift} from '../src/packs/insects/bee/score.js'
import {suite} from './lib/choreography.mjs'

suite({kind:'insects',term:'insecta',count:3,records,forms,textureOwners:[]})

test('there is one edition of every insect',()=>{
  records.forEach(({id})=>assert.deepEqual(versionsOf(id),[1]))
})

test('a later insect can skip the plant IDs without changing any saved variant',()=>{
  const catalog=next=>choreographedPack({key:'insects',title:'Insects',records:[...records,next]}).catalog()
  const nextId=records.at(-1).id+3
  const future={...records[0],id:nextId}
  assert.deepEqual(catalog(future).map(e=>[e.id,e.variant]),
    [...records,future].map((record,i)=>[record.id,i]))
  assert.throws(()=>catalog({...future,id:undefined}),/Missing catalog ID/)
})

const seeds=[0,1,7,11,13,5189,4294967295]
test('tarsi meet the flower without skating and do not tunnel during rebound',()=>{
  for(const seed of seeds){
    const plan=forms.honeybee.plan(seed)
    const {pose,uniforms:{uBones,uAttitude,uChest}}=rig(plan,flight(plan))
    const toe=new Vector3()
    for(let i=0;i<Math.ceil((lift-land+1)*60);i++){
      const t=land-.32+i/60,f=pose(t)
      for(let leg=0;leg<6;leg++){
        toe.copy(uBones.value[leg*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
        const gap=toe.y-(disc+f.stem-.112*(toe.x**2+toe.z**2))
        if(gap<-.00001)assert.fail('tunnel at '+t+' seed '+seed)
        if(t<land+1.4||t>lift||(leg>>1)===1)continue
        const reach=leg<2?.59:-.69,side=leg%2?1:-1,z=(leg<2?.46:.644)*side
        const x=(.949*(reach+.09*side)-.315*z)*plan.direction
        assert.ok(Math.abs(gap)<1e-5&&Math.abs(toe.x-x)<1e-5)
      }
    }
  }
})

test('two sweeps pack the baskets before the downstroke, independent of seed and load',()=>{
  for(const seed of seeds){
    const plan=forms.honeybee.plan(seed)
    for(const load of [.3,1.2]){
      const sample=flight({...plan,load})
      let previous=sample(land,{}),sweeps=0
      for(let i=1;i<=Math.round((lift-land)*60);i++){
        const next=sample(land+i/60,{})
        if(next.brush>.8&&previous.brush<=.8)sweeps++
        assert.ok(next.load>=previous.load)
        if(next.load-previous.load>.001)assert.ok(next.brush>.35)
        previous=next
      }
      assert.equal(sweeps,2)
      assert.ok(Math.abs(previous.load-load)<1e-6)
      const beat=sample(lift+.046,{})
      assert.ok(beat.drive>.99&&Math.abs(Math.cos(beat.phase)+1)<1e-5)
    }
  }
})

test('pollen delays clearance and angular response, the stalk keeps oscillating after liftoff',()=>{
  for(const seed of seeds){
    const plan=forms.honeybee.plan(seed)
    const light=flight({...plan,load:.3}),heavy=flight({...plan,load:1.1})
    assert.ok(heavy(lift-.13,{}).stem<light(lift-.13,{}).stem-.04)
    assert.ok(heavy(lift+.23,{}).stem>.059)
    assert.ok(heavy(lift+.32,{}).y<light(lift+.32,{}).y-.11)
    assert.ok(Math.abs(heavy(lift+1.72,{}).stem)<.007)
    function bankRate(run){
      let last=run(lift,{}).bank,maximum=0
      for(let i=1;i<=180;i++){
        const {bank}=run(lift+i/60,{})
        maximum=Math.max(maximum,Math.abs(bank-last)*60)
        last=bank
      }
      return maximum
    }
    assert.ok(bankRate(heavy)<bankRate(light),'bank speed for seed '+seed)
  }
})
