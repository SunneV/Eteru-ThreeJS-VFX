import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector2} from 'three'
import {layPlant,CARD_FLOATS,thin} from '../src/packs/grove/cards.js'
import {leanAt,sampleMotion} from '../src/packs/grove/motion.js'
import {growPlant} from '../src/packs/grove/plant.js'
import {species} from '../src/packs/grove/species.js'
import {plantFor} from '../src/packs/grove/variants.js'
import {defaultState} from '../src/api/state.js'

const grow=(plant,extra={})=>{
  const group=new Group()
  return {group,tick:growPlant(group,plant,{colors:plant.colors,density:1,lod:0,...extra})}
}
const uniforms=(group,name)=>group.children.find(m=>m.name===name).material.uniforms
const finite=array=>array.every(Number.isFinite)

test('the catalog seed keeps the authored plants, card for card',()=>{
  species.forEach((plant,i)=>{
    assert.equal(plantFor(i,defaultState(plant.seed).seed),plant)
    assert.equal(plantFor(i,undefined),plant)
  })
  // Card and particle counts of the three originals.
  assert.deepEqual(species.map(p=>layPlant(p).cards.length/CARD_FLOATS),[1826,2710,1694])
  assert.deepEqual(species.map(p=>layPlant(p).motes.length/8),[336,364,348])
})

test('other seeds grow different plants of the same cost, and the same seed grows the same one',()=>{
  for(let i=0;i<species.length;i++){
    const shapes=new Set(),limbs=new Set(),authored=layPlant(species[i]).cards.length
    for(let seed=0;seed<60;seed++){
      const plant=plantFor(i,seed),{cards,motes}=layPlant(plant)
      assert.ok(finite(cards)&&finite(motes),'seed '+seed)
      assert.ok(cards.length<authored*1.12&&cards.length>authored*.88,'cards of seed '+seed)
      for(const [,y,,rx,ry,rz] of plant.lobes)assert.ok(y>0&&rx>.3&&ry>.2&&rz>.3)
      // A person fits under the lowest leaves of a tree.
      if(plant.wood)assert.ok(Math.min(...plant.lobes.map(l=>l[1]-l[4]))>1.95,'clearance of seed '+seed)
      shapes.add(plant.lobes.map(l=>l.slice(0,3).map(v=>v.toFixed(2))).join())
      limbs.add(plant.limbs.length+'/'+plant.twigs.length+'/'+plant.lobes.length)
    }
    assert.equal(shapes.size,60)
    assert.ok(limbs.size>2,'number of boughs or mounds varies')
    const first=JSON.stringify(plantFor(i,7))
    for(let seed=100;seed<120;seed++)plantFor(i,seed)
    assert.equal(JSON.stringify(plantFor(i,7)),first)
  }
})

test('the wind loop closes and the plant swings back past its rest pose',()=>{
  for(const {motion} of species){
    const a=sampleMotion(motion,0,1),b=sampleMotion(motion,10,1)
    for(const key of Object.keys(a))assert.ok(Math.abs(a[key]-b[key])<1e-6,key)
    const swing=Array.from({length:200},(_,i)=>leanAt(motion,i/20))
    assert.ok(Math.max(...swing)>1&&Math.min(...swing)<-.1)
  }
})

test('a pointer pushes the crown, which settles once it has left',()=>{
  const plant=species[0],{group,tick}=grow(plant),push=uniforms(group,'Foliage')
  const camera=new PerspectiveCamera(42,1,.1,100)
  camera.position.set(0,4,12);camera.lookAt(0,4,0);camera.updateMatrixWorld()
  const strength=()=>push.shove.value.reduce((sum,v)=>sum+Math.abs(v.w),0)
  tick(0,2.4,0)
  assert.equal(strength(),0)
  group.userData.aimRay(camera,new Vector2(0,0))
  for(let t=0;t<.6;t+=1/60)tick(t,2.4,0)
  assert.ok(strength()>.05)
  group.userData.aimRay(camera,null)
  for(let t=.6;t<2.6;t+=1/60)tick(t,2.4,0)
  assert.equal(strength(),0)
})

test('the crown opens smoothly for a body behind it and closes afterwards',()=>{
  for(const plant of species){
    const {group,tick}=grow(plant),{gate}=uniforms(group,'Foliage')
    let last=0,widest=0
    const run=(from,to)=>{for(let t=from;t<to;t+=1/60){tick(t,2.4,0);widest=Math.max(widest,Math.abs(gate.value-last));last=gate.value}}
    run(0,.2);assert.equal(gate.value,0)
    group.userData.revealAt([0,1,-1]);run(.2,1);assert.equal(gate.value,1)
    group.userData.revealAt(null);run(1,2.2);assert.equal(gate.value,0)
    assert.ok(widest<.08,'no jump between two frames')
  }
})

test('distance keeps whole patches of the crown',()=>{
  const {cards}=layPlant(species[1])
  assert.equal(thin(cards,1),cards)
  const share=thin(cards,.72).length/cards.length
  assert.ok(share>.70&&share<.74)
})
