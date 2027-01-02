import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {BIRD,birdFlights,birdPlace} from '../src/core/formKit/birdPath.js'
import {birdPoint,birdSeconds} from '../src/combat/phoenix.js'
import {combatConfig,planCombat} from '../src/combat/plan.js'
import {createCombat} from '../src/combat/runtime.js'
import {combatToCreativeDoc} from '../src/catalog/creativeRecipes.js'

const summon={type:'special',variant:'phoenix',seed:419}

test('a summoned phoenix is one body that hits everybody at the same moment',()=>{
  const {beats:[beat],events}=planCombat(summon),config=combatConfig(summon)
  assert.equal(config.skin,'fire')
  assert.equal(config.wingMotion,undefined)
  assert.equal(events.length,3)
  assert.equal(new Set(events.map(e=>e.contact)).size,1)
  assert.equal(beat.release,events[0].launch)
  assert.ok(Math.abs(birdSeconds(events[0],events[0].strike)-BIRD.hits)<1e-9)
  assert.ok(Math.abs(birdSeconds(events[0],beat.ready))<1e-9)
  assert.equal(combatConfig({type:'special'}).variant,'angelic')
  const length=power=>planCombat({...summon,power}).duration
  assert.ok(length('quick')<length('normal')&&length('normal')<length('heavy')&&length('heavy')<length('ultimate'))
})

test('the bird rises out of the circle and its way ends in the middle of the formation',()=>{
  const at=(seconds,turn,prey)=>birdPlace(seconds,turn,prey,new T.Vector3())
  for(const heading of [-1,1])for(const climb of [0,1,2])for(const dive of [0,1,2])for(const prey of [new T.Vector3(),new T.Vector3(9,0,-2)]){
    const turn={heading,climb,dive}
    assert.ok(at(BIRD.rises,turn,prey).y<0)
    assert.ok(at(BIRD.opens,turn,prey).y>5)
    assert.ok(at(BIRD.shows,turn,prey).y>20,'it shows itself high in the sky')
    assert.ok(at(BIRD.hits,turn,prey).distanceTo(prey)<.5)
    // It tears round the valley, has the last metres to stop in and hangs there.
    const fast=s=>at(s,turn,prey).distanceTo(at(s+1/60,turn,prey))*60
    assert.ok(fast((BIRD.climbs+BIRD.stops)/2)>22&&fast(BIRD.stops-.25)>30&&fast(BIRD.stops+.1)<7,'it does not stop dead')
    for(let s=BIRD.rises;s<BIRD.hits;s+=1/60)assert.ok(at(s,turn,prey).distanceTo(at(s+1/60,turn,prey))<1.1,'jumps at '+s)
  }
  const fight=createCombat(summon),[e]=fight.plan.events
  assert.ok(birdPoint(e,e.strike,new T.Vector3()).distanceTo(e.landing)<.5)
  fight.dispose()
})

test('the wings have weight: they trail in the dive and never jump',()=>{
  const here=new T.Vector3(),there=new T.Vector3(9,0,-2),flights=birdFlights({heading:1,pairs:[[1.18,1,2.25,1],[.22,.96,1.4,.8],[0,0,0,0]],reach:1.24,tall:1.1},[here])
  const {bodyMap,wingMap}=flights.to(here),{width,data}=wingMap.image
  assert.equal(flights.to(here.clone()).wingMap,wingMap)
  assert.notEqual(flights.to(there).wingMap,wingMap)
  // Nodes of an arm of the great pair in the frame of the body, its head up.
  const node=(seconds,j)=>{const i=((j*width)+Math.round((seconds-2.4)*60))*4;return new T.Vector3(...[0,1,2].map(k=>T.DataUtils.fromHalfFloat(data[i+k])))}
  assert.ok(node(BIRD.shows+1.2,5).x>4,'wide open in front of the sun')
  assert.ok(node(BIRD.hits-.3,5).y<node(BIRD.hits-.3,0).y-3,'the tips trail behind the falling body')
  // On its way round and where it stops dead they are thrown harder.
  const most=s=>s>BIRD.climbs&&s<BIRD.stops+.2?1.9:1.4
  for(let s=BIRD.opens+.2;s<BIRD.hits-.1;s+=1/60)assert.ok(node(s,5).distanceTo(node(s+1/60,5))<most(s),'a wing jumps at '+s)
  assert.ok(bodyMap.image.data.every(Number.isFinite))
  // Whatever way it takes up and down, nothing tears a wing off.
  for(const climb of [0,1,2])for(const dive of [0,1,2]){
    const other=birdFlights({heading:-1,climb,dive,pairs:[[1.18,1,2.25,1],[.22,.96,1.4,.8],[0,0,0,0]],reach:1.24,tall:1.1},[here]),{image}=other.to(here).wingMap
    const tip=seconds=>{const i=(5*image.width+Math.round((seconds-2.4)*60))*4;return new T.Vector3(...[0,1,2].map(k=>T.DataUtils.fromHalfFloat(image.data[i+k])))}
    for(let s=BIRD.opens+.2;s<BIRD.hits-.1;s+=1/60)assert.ok(tip(s).distanceTo(tip(s+1/60))<most(s),`way ${climb}, dive ${dive}: a wing jumps at ${s}`)
    other.dispose()
  }
  let gone=0
  for(const map of [wingMap,flights.to(there).wingMap])map.addEventListener('dispose',()=>gone++)
  flights.dispose()
  assert.equal(gone,2)
})

test('a fight with the phoenix repeats, survives seeking and lands on a dome',()=>{
  const fight=createCombat({...summon,count:2}),seen=t=>{
    fight.update(t)
    const root=fight.group.getObjectByName('Phoenix'),out=[root.visible,...root.position.toArray()]
    root.traverse((o:RenderNode)=>out.push(o.visible,o.material?.uniforms?.life?.value??0))
    return JSON.stringify(out)
  }
  const [first,second]=fight.plan.beats,late=seen(second.release),early=seen(first.release)
  assert.notEqual(early,late)
  assert.equal(seen(second.release),late)
  seen(second.release+.5)
  assert.equal(seen(first.release),early)
  for(let t=0;t<fight.duration;t+=.1){
    const {eye,aim}=fight.getCamera(t)
    assert.ok([...eye,...aim].every(Number.isFinite)&&eye[1]>0,'camera at '+t)
  }
  fight.recolor(['#001122','#113355','#2266aa','#ffffff','#2266aa','#113355'])
  fight.update(first.release+.1)
  fight.group.getObjectByName('Phoenix').traverse((o:RenderNode)=>{if(o.material?.uniforms?.deep)assert.equal(o.material.uniforms.deep.value.getHexString(),'113355')})
  fight.dispose()
  const dome=createCombat({...summon,protector:2,fortitude:3}),[e]=dome.plan.events
  assert.ok(e.landing.y>2)
  dome.update(e.strike+.3)
  dome.dispose()
})

test('Creative Studio gets a playable document of the summoning',()=>{
  const doc=combatToCreativeDoc(combatConfig(summon))
  assert.ok(doc.layers.length>=4)
})
