import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import '../src/runtime.js'
import {instantiate} from '../src/api/index.js'
import {poseSegment} from '../src/actors/poseCurve.js'
import {compileScene} from '../src/core/scene.js'
import {createCombat} from '../src/combat/runtime.js'
import {attacks} from '../src/combat/plan.js'
import {bladeEmbers} from '../src/combat/flight.js'

const load=id=>JSON.parse(readFileSync(new URL('../scenes/'+id+'.scene.json',import.meta.url),'utf8'))
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)

test('unequal pose keys share velocity, hold still and never overshoot a reversal',()=>{
  const before=u=>poseSegment(0,0,.2,1,u)(0,0,.8,1)
  const after=u=>poseSegment(0,.2,1,1.3,u)(0,.8,1,-1)
  for(let i=0;i<=100;i++){
    const u=i/100
    assert.ok(before(u)>=0&&before(u)<=.8)
    assert.ok(after(u)>=.8&&after(u)<=1)
    assert.equal(poseSegment(0,.2,1,1.3,u)(0,.8,.8,-1),.8)
  }
  const dt=1e-7
  const velocity=(before(1)-before(1-dt/.2))/dt
  assert.ok(velocity>.1)
  near(velocity,(after(dt/.8)-after(0))/dt,1e-5)
  near((after(1)-after(1-dt/.8))/dt,0,1e-5)
})

test('slow motion eases through adjacent rates without displacing events or reversing time',()=>{
  const timeWarp=[{at:[.2,.45],rate:.45},{at:[.45,.65],rate:1.4}]
  const plain=compileScene({duration:10,timeWarp})
  const clock=compileScene({duration:10,timeWarp:timeWarp.map(w=>({...w,rampSeconds:.15}))})
  near(plain.displayToSim(2.04),2+.04*.45)
  near(clock.simDuration,plain.simDuration)
  near(clock.displayToSim(11),clock.simDuration+1)
  for(const s of plain.timeWarp){
    const t=s.b*10,h=1e-7
    near(clock.displayToSim(t),s.simB)
    near((s.simB-clock.displayToSim(t-h))/h,clock.rateAt(t),1e-5)
    near((clock.displayToSim(t+h)-s.simB)/h,clock.rateAt(t),1e-5)
  }
  for(let i=1;i<=2000;i++){
    assert.ok(clock.displayToSim(i/200)>clock.displayToSim((i-1)/200))
    assert.ok(clock.rateAt(i/200)>0)
  }
})

for(const id of ['archmage-gothic-duel','meadow-aqueduct-duel']){
  test(id+' limits changes in displacement at 60 Hz within each shot',async t=>{
    const doc=load(id),fx=await instantiate(doc)
    t.after(()=>fx.dispose())
    const names=doc.actors.filter(a=>a.rig).flatMap(a=>['origin','head','hand_R','staff_orb'].map(k=>a.as+'.'+k))
    const history=new Map()
    function track(key,position,time,limit){
      assert.ok(position.every(Number.isFinite),key+' at '+time)
      const point=new Vector3(...position),prev=history.get(key)
      const step=prev&&point.clone().sub(prev.point)
      if(prev?.step)assert.ok(step.distanceTo(prev.step)<limit,key+' at '+time)
      history.set(key,{point,step})
    }
    let previous
    for(let i=0;i<=doc.duration*60;i++){
      const time=i/60,sim=fx.schedule.displayToSim(time)
      for(const name of names)track(name,fx.anchors.sample(name,sim),time,.21)
      const camera=fx.getCamera(time)
      for(const key of ['eye','aim']){
        if(camera.shot!==previous)history.delete(key)
        track(key,camera[key],time,.12)
      }
      previous=camera.shot
    }
  })
}

test('the casting wake follows the orb and replays identically across a seek',async t=>{
  const doc=load('meadow-aqueduct-duel'),fx=await instantiate(doc)
  t.after(()=>fx.dispose())
  const start=doc.actors.find(a=>a.as==='crimson_tracking_beam').at[0]*doc.duration
  const actor=fx.group.getObjectByName('ivory_mage')
  const fan:RenderNode=actor.getObjectByName('Staff sweep'),arc:RenderNode=actor.getObjectByName('Release arc')
  const sample=()=>{
    fx.update(start+.08)
    fx.group.updateMatrixWorld(true)
    assert.ok(fan.parent.visible&&fan.visible&&arc.visible)
    const point=fan.localToWorld(new Vector3().fromBufferAttribute(fan.geometry.attributes.position,2))
    assert.ok(point.distanceTo(new Vector3(...fx.anchors.get('ivory_mage.staff_orb')))<.002)
    return [arc.matrixWorld.toArray(),arc.material.opacity,...['position','color'].map(k=>fan.geometry.attributes[k].array.slice())]
  }
  const first=sample()
  fx.update(start+.35)
  assert.ok(!fan.parent.visible)
  fx.update(0)
  assert.deepEqual(sample(),first)
})

test('combat chains preserve both actors and the grip at the start of each approach',t=>{
  for(const type of Object.keys(attacks)){
    const fx=createCombat({type,count:3,motion:'dash',enemies:1,defenses:['shatter'],seed:179})
    t.after(()=>fx.dispose())
    const {hero,opponents}=fx.cast
    const points=time=>{
      fx.update(time)
      const hand=hero.rig.group.getObjectByName('dummy_hand_R').getWorldPosition(new Vector3())
      assert.ok(hand.distanceTo(hero.point('hand_R'))<1e-5,type+' grip at '+time)
      return [hero,...opponents].flatMap(o=>['origin','head','weapon_tip','hand_R'].map(k=>o.point(k)))
    }
    for(const beat of fx.plan.beats.slice(1)){
      const before=points(beat.start-1e-6),after=points(beat.start)
      assert.ok(after.every((v,i)=>v.distanceTo(before[i])<.001),type+' at '+beat.start)
      const next=Math.ceil(beat.start*60)
      const frame=points(next/60)
      if(type==='slash')assert.ok(frame[2].distanceTo(points((next-1)/60)[2])<.15)
      points(fx.duration)
      assert.deepEqual(points(next/60),frame)
    }
  }
})

test('a moving blade emits repeatable sparks while a stationary one emits none',()=>{
  const run=(time,distance)=>{
    const sparks=[]
    const emit=(p,v,...appearance)=>sparks.push([p.toArray(),v.toArray(),...appearance])
    const path=Array.from({length:11},(_,i)=>({tip:new Vector3(i*distance,2,0),base:new Vector3(0,1,0)}))
    bladeEmbers(emit,[0,1,2,3])(time,{i:1,cutStart:0,cutEnd:.2,path})
    return sparks
  }
  const active=run(.18,.2)
  assert.ok(active.length>0)
  assert.deepEqual(run(.18,0),[])
  assert.deepEqual(run(.6,.2),[])
  assert.deepEqual(run(.18,.2),active)
})
