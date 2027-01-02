import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {createSurvivalCamera} from '../src/survival/camera.js'
import {hallAxis} from '../src/survival/passage.js'
import {advancePortrait,createPortraitRail,portraitTrip} from '../src/survival/portraitRail.js'

function portrait(heroId){
  const run=createRun({heroId,arena:false})
  run.x=run.z=hallAxis
  return run
}

function harness(width=1366,height=768){
  const calls=[]
  const rig=createSurvivalCamera()
  rig.resize(width,height)
  const record=action=>state=>calls.push([action,state?.hero.id])
  const rail=createPortraitRail({
    rig,
    reset:(mode,run)=>calls.push([mode,run.hero.id]),
    fx:{beginPortrait:record('enter'),endPortrait:record('end'),progress:record('reuse')},
    mist:{emitField(){},emitLight(){},step(){}}
  })
  function step(dt,leaving=false){
    const run=rail.frame(dt,leaving)
    rig.update(run,dt,'portrait',false)
    return run
  }
  return {rail,rig,step,calls}
}

test('the portrait camera crosses adjacent bays in either direction and comes to rest',()=>{
  const a=portrait('knight'),b=portrait('mage')
  const go=portraitTrip(a,b,1.8),back=portraitTrip(b,a,1.8)
  assert.ok(go.span>0)
  assert.equal(back.span,-go.span)
  let last=0
  for(let i=1;i<=68;i++){
    advancePortrait(go,.01)
    advancePortrait(back,.01)
    assert.ok(go.blend>last)
    assert.equal(go.offset,-back.offset)
    if(i===34){
      assert.ok(Math.abs(go.blend-.5)<.00001)
      assert.ok(go.swell>.999)
    }
    last=go.blend
  }
  assert.ok(advancePortrait(go,1/60))
  assert.equal(go.blend,1)
  assert.ok(Math.abs(go.offset)<1e-8)
})

test('camera projects both actors into the viewport midway, including on narrow phones',()=>{
  for(const [w,h] of [[320,568],[390,844],[768,1024],[1024,768],[1920,1080],[2560,1080]]){
    const {rig,rail,step}=harness(w,h)
    rail.select(portrait('knight'))
    const before=step(0)
    const center=rig.project(before.x,1.1,before.z).clone()
    rail.select(portrait('mage'))
    const next=step(0),trip=next.trip
    const start=rig.project(trip.x,1.1,trip.z).clone()
    assert.ok(center.distanceTo(start)<1e-4,'the old actor stays put at the start of the pan')
    step(.34)
    const first=rig.project(trip.x,1.1,trip.z).clone()
    const second=rig.project(next.x,1.1,next.z).clone()
    assert.ok(first.x>w*.05&&first.x<second.x&&second.x<w*.95,w+'px: '+first.x+', '+second.x)
    assert.ok(first.y>0&&first.y<h&&second.y>0&&second.y<h)
    assert.ok(rig.post.portraitPull>0)
    step(.35)
    assert.equal(rail.moving,false)
    assert.equal(rig.post.portraitPull,0)
    assert.ok(rig.project(next.x,1.1,next.z).distanceTo(center)<.03)
  }
})

test('rapid hero selection queues only the last choice and reuses an unchanged hero',()=>{
  const {rail,step,calls}=harness()
  rail.select(portrait('knight'))
  step(.1)
  rail.select(portrait('knight'))
  assert.equal(rail.moving,false)
  rail.select(portrait('mage'))
  const from=step(.02)
  rail.select(portrait('knight'))
  rail.select(portrait('ranger'))
  assert.equal(step(.02),from)
  const last=step(.36)
  assert.equal(last.hero.id,'ranger')
  assert.equal(last.trip.from.hero.id,'mage')
  assert.equal(step(.38,true),last)
  assert.equal(rail.moving,false)
  assert.deepEqual(calls.map(c=>c[0]),['portrait','reuse','enter','end','enter','end'])
  rail.clear()
  rail.select(portrait('knight'))
  assert.equal(step(0).trip??null,null)
})

test('a reduced-motion preference skips the pan without starting a second actor',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'matchMedia')
  t.after(()=>previous?Object.defineProperty(globalThis,'matchMedia',previous):Reflect.deleteProperty(globalThis,'matchMedia'))
  Object.assign(globalThis,{matchMedia:()=>({matches:true})})
  const {rail,calls}=harness()
  rail.select(portrait('knight'))
  rail.select(portrait('mage'))
  assert.equal(rail.moving,false)
  assert.deepEqual(calls,[['portrait','knight'],['portrait','mage']])
})
