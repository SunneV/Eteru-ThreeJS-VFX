import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {combatConfig,planCombat,offset} from '../src/combat/plan.js'
import {combatLink,readCombat} from '../src/combat/links.js'
import {chooseDefense,moveEnemy,randomizeEnemies} from '../src/combat/behavior.js'
import {createCombat} from '../src/combat/runtime.js'

const base={type:'slash',behavior:'random',count:6,enemies:4,brainSeed:0,seed:37}
const units=n=>Array.from({length:n},(_,i)=>({i,home:[4,0,i],phase:0,defense:'hit'}))
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const beat={i:2,main:0,start:0,release:1.75}
function sample(enemy,t,drift=1,covered=false){
  const yaw=-Math.PI*.5+.35*Math.sin(t)
  const pos=offset(enemy.home,yaw,.24*drift,.32*drift)
  return moveEnemy({enemy,covered},t,beat,pos,drift,yaw)
}

test('scripted formation and hand-authored defenses are untouched',()=>{
  const enemies=units(4)
  enemies.forEach((o,i)=>{o.defense=['hit','guard','fracture','shatter'][i]})
  const original=structuredClone(enemies)
  randomizeEnemies({...base,behavior:'scripted'},enemies)
  assert.deepEqual(enemies,original)
  for(const enemy of enemies){
    assert.equal(chooseDefense(enemy,beat),enemy.defense)
    const p=[3.9,.13,1.2]
    assert.deepEqual(moveEnemy({enemy},1,beat,p,.7,.5),[3.9,.13,1.2])
  }
})

test('fixed brain seeds replay both random modes, independently of palette and attack seed',()=>{
  assert.equal(combatConfig({seed:37}).brainSeed,37)
  const a=planCombat(base)
  const b=planCombat({...base,behavior:'wild',skin:'ice'})
  assert.deepEqual(b.enemies,a.enemies)
  assert.deepEqual(b.events,a.events)
  assert.deepEqual(planCombat({...base,seed:15}).enemies,a.enemies)
  assert.notDeepEqual(planCombat({...base,brainSeed:1}).enemies,a.enemies)
  assert.deepEqual(planCombat(readCombat(new URLSearchParams(combatLink(base)))),a)
  assert.ok(a.enemies.every(e=>e.brain))
  for(const e of a.events)assert.equal(e.defense,chooseDefense(a.enemies[e.target],e.beat))
})

test('bounded feints keep separate lanes and settle at the anchor before any impact',()=>{
  const actions=new Set()
  let varied=0
  for(let brainSeed=0;brainSeed<80;brainSeed++){
    const enemies=randomizeEnemies({...base,brainSeed},units(4))
    for(const enemy of enemies){
      const choices=Array.from({length:6},(_,i)=>chooseDefense(enemy,i))
      if(new Set(choices).size>1)varied++
      for(const d of choices){
        actions.add(d)
        if(d==='guard')assert.equal(enemy.defense,'guard')
        if(d==='evade')assert.ok(enemy.i===0||enemy.i===3)
      }
      assert.deepEqual(sample(enemy,1.3,0),enemy.home)
      const before=sample(enemy,.59)
      sample(enemy,13.7)
      assert.deepEqual(sample(enemy,.59),before)
      assert.notDeepEqual(sample(enemy,1.23),before)
    }
    for(let i=0;i<60;i++){
      const positions=enemies.map(e=>sample(e,i*.071))
      for(let j=1;j<positions.length;j++)assert.ok(distance(positions[j],positions[j-1])>.88)
    }
  }
  assert.deepEqual(actions,new Set(['evade','guard','ward','hit']))
  assert.ok(varied>80)
  const leader=randomizeEnemies({...base,protector:2},units(4))[1]
  assert.equal(chooseDefense(leader,beat),'ward')
  assert.ok(distance(leader.home,sample(leader,.7,1,true))<.055)
})

test('random meteor formations leave separate radial paths for knockback',()=>{
  for(const n of [3,4])for(let brainSeed=0;brainSeed<24;brainSeed++){
    const enemies=randomizeEnemies({...base,brainSeed,type:'meteor'},units(n))
    const center=enemies.reduce((p,e)=>p.add(new T.Vector3(...e.home)),new T.Vector3()).divideScalar(n)
    const paths=enemies.map(e=>new T.Vector3(...e.home).sub(center).normalize())
    for(const [i,p] of paths.entries())for(const other of paths.slice(i+1))assert.ok(p.dot(other)<.3)
  }
})

for(const type of ['slash','beam','volley']){
  test(type+' randomized responses preserve actual weapon and impact locations after backward seeks',t=>{
    const take=createCombat({...base,type,shots:4,motion:'blink'})
    t.after(()=>take.dispose())
    for(const e of [...take.plan.events].reverse()){
      const o=take.cast.opponents[e.target]
      take.update(e.contact)
      assert.equal(o.defense,e.defense)
      assert.ok(take.cast.destination(o).distanceTo(e.end)<1e-6)
      const torso=o.torso.localToWorld(new T.Vector3(0,.63,0))
      if(e.defense==='hit')assert.ok(torso.distanceTo(e.end)<1e-6)
      if(e.defense==='evade')assert.ok(o.evading&&torso.distanceTo(e.end)>1)
      if(e.defense==='guard')assert.equal(o.rig.weapon,'shield')
      if(e.defense==='ward')assert.ok(o.defending)
      if(type==='slash'){
        const {hero}=take.cast
        const touch=hero.point('weapon_base').lerp(hero.point('weapon_tip'),.85)
        assert.ok(touch.distanceTo(e.end)<1e-6)
      }
    }
  })
}
