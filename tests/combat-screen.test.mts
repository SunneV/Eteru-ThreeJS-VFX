import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {screenFlights} from '../src/combat/space/screenFlight.js'
import {deployments} from '../src/combat/space/plan.js'
import {launchRail} from '../src/combat/space/carrier.js'
import {ruinMaterial} from '../src/combat/space/wreck.js'

function run(input,check){
  const scene=createSpaceCombat(input)
  try{return check(scene,scene.group.getObjectByName('Fighter screen'))}
  finally{scene.dispose()}
}

const transforms=wing=>wing.children.filter(m=>m.isInstancedMesh)
const finite=values=>assert.ok(values.every(Number.isFinite))
function take(c,wing,t){
  c.update(t)
  const shots=wing.getObjectByName('Wingtip tracers and jet trails')
  const rows=transforms(wing).map(m=>{
    const values=m.instanceMatrix.array.slice(0,m.count*16)
    finite(values)
    return values
  })
  const trails=Object.values<import('three').BufferAttribute>(shots.geometry.attributes).map(a=>a.array.slice())
  trails.forEach(finite)
  return [...rows,...trails]
}

test('the 32-ship screen needs just four instanced batches and a single wake buffer',()=>{
  run(deployments.duel,(_,wing)=>assert.equal(wing,undefined))
  const config={...deployments.line,attackers:6,defenders:6,screen:16}
  run(config,(c,wing)=>{
    assert.equal(c.plan.units.length,12)
    assert.equal(wing.children.length,5)
    assert.equal(wing.visible,false)
    const mid=c.duration*.48
    const frame=take(c,wing,mid)
    for(const m of transforms(wing))assert.equal(m.count,16)
    const wake=wing.children.at(-1).geometry
    assert.ok(wake.index.array.every(i=>i<wake.attributes.position.count))
    const energy=wake.attributes.wake.array.filter((_,i)=>i%4===3)
    assert.ok(energy.some(x=>x<0)&&energy.some(x=>x>0))
    take(c,wing,c.duration)
    take(c,wing,.3)
    assert.equal(wing.visible,false)
    for(const m of transforms(wing))assert.equal(m.count,0)
    assert.deepEqual(take(c,wing,mid),frame)
  })
})

test('each catapult starts inside the moving Aerie hangar, and banking follows the tangent',()=>{
  run({...deployments.carrierWing,screen:16,compact:true},c=>{
    const pilots=screenFlights(c.plan,c.ships.actors)
    const deck=c.ships.attacker
    const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion()
    const heading=new T.Vector3()
    assert.equal(pilots.length,32)
    for(const pilot of pilots){
      const {launch,sample}=pilot
      if(pilot.left){
        c.update(launch)
        sample(launch,p)
        const [,y,z]=launchRail
        const local=a.copy(p).sub(deck.group.position).applyQuaternion(q.copy(deck.group.quaternion).invert())
        assert.ok(local.distanceTo(b.set(-.72,y+.19,pilot.index%2?z:-z))<1e-5)
      }
      for(let i=0;i<=24;i++){
        const t=launch+(c.duration-launch)*i/24
        sample(t,p,q)
        sample(Math.max(launch,t-.008),a)
        sample(Math.min(c.duration,t+.008),b)
        const dir=heading.set(1,0,0).applyQuaternion(q)
        finite([...p,...q])
        assert.ok(Math.abs(q.length()-1)<1e-5)
        assert.ok(dir.dot(b.sub(a).normalize())>.9999)
      }
    }
  })
})

test('flights replay by seed and traverse the same path when tempo changes',()=>{
  const pose=(seed,tempo)=>run({...deployments.barrage,screen:4,seed,tempo,compact:true},(c,w)=>{
    const rows=take(c,w,c.duration*.325)
    return Array.from(rows[0])
  })
  const first=pose(7,100)
  assert.deepEqual(first,pose(7,100))
  assert.notDeepEqual(first,pose(8,100))
  const fast=pose(7,160)
  assert.ok(first.every((v,i)=>Math.abs(v-fast[i])<.0001))
})

test('a destroyed carrier separates at the authored seams, cools and rewinds',()=>{
  run({...deployments.siege,salvos:4,seed:143},c=>{
    const target=c.ships.defender
    const death=target.unit.destroyed
    assert.ok(death<c.duration)
    const wreck=c.group.getObjectByName('Meridian · wreck')
    const {geometry,material}=wreck.getObjectByName('Tumbling hull sections')
    const {hub,burst,twist,position}=geometry.attributes
    for(const a of [hub,burst,twist]){
      assert.equal(a.count,position.count)
      finite(a.array)
    }
    assert.equal(position.count,target.ends.at(-1))
    let begin=0
    for(const end of target.ends){
      for(const field of [hub,burst,twist]){
        assert.deepEqual(field.array.slice(begin*4,begin*4+4),field.array.slice(end*4-4,end*4))
      }
      begin=end
    }
    c.update(death-.01)
    assert.equal(target.group.visible,true)
    assert.equal(wreck.visible,false)
    c.update(death)
    assert.ok(wreck.position.distanceTo(target.group.position)<1e-6)
    assert.equal(wreck.visible,true)
    assert.equal(target.group.visible,false)
    c.update(death+.37)
    const after=wreck.position.clone()
    assert.ok(Math.abs(material.userData.ruin.clock.value-.37)<1e-6)
    c.update(c.duration)
    c.update(0)
    assert.equal(wreck.visible,false)
    c.update(death+.37)
    assert.deepEqual(wreck.position,after)
  })
})

test('a wreck keeps the hull patch it was built with, so a later wrap of the hull runs once',()=>{
  const base=new T.MeshStandardMaterial()
  let own=0,wrapped=0
  base.onBeforeCompile=()=>{own++}
  const ruin=ruinMaterial(base,{clock:{value:0}})
  base.onBeforeCompile=()=>{wrapped++}
  ruin.onBeforeCompile({uniforms:{},vertexShader:'',fragmentShader:''})
  assert.deepEqual([own,wrapped],[1,0])
})
