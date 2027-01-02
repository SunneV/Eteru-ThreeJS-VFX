import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES} from '../src/survival/data.js'
import {createRun} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {advanceAbilities} from '../src/survival/abilities.js'
import {castTarget,manualAim,sweepDirection} from '../src/survival/targeting.js'
import {flightTarget} from '../src/survival/ultimateFx/flight.js'
import {startReap,scytheLead} from '../src/survival/scythe.js'

const all=HEROES.map(h=>h.startWeapon)
const radial=new Set(['slash','aura','shield_parry','orbit'])
const direct=new Set(['orb','bolt','meteor','beam','wave','furrows'])

function setup(heroId){
  const r=createRun({heroId,arena:false,seed:991})
  Object.assign(r.input,{tx:1.75,tz:0,hasPointer:true})
  r.aimAngle=Math.PI/2
  const a=spawnEnemy(r,'zombie',-1,0),b=spawnEnemy(r,'zombie',1.8,0)
  return {r,a,b}
}

test('the starter alone owns aim for every hero and every evolved secondary',()=>{
  assert.equal(new Set(all).size,HEROES.length)
  for(const hero of HEROES){
    const {r,a,b}=setup(hero.id)
    // Put the starter last to catch code that uses display order.
    r.weapons=Object.fromEntries([...all.filter(w=>w!==hero.startWeapon),hero.startWeapon].map(w=>[w,4]))
    for(const evolved of [false,true]){
      for(const id of all)r.evolved[id]=evolved
      rebuild(r)
      for(const id of all){
        const label=hero.id+' / '+id
        const base=hero.startWeapon===id
        assert.equal(manualAim(r,id),base,label)
        const p=r.profiles[id]
        if(id==='aura'||id==='slash'){
          assert.equal(Math.sign(sweepDirection(r,id)),base?1:-1,label)
        }else if(!radial.has(id)){
          assert.equal(castTarget(r,id,p),base?direct.has(id)?r.cursorTarget:b:a,label)
        }
        if(!base)assert.ok(!p.release,label)
      }
    }
    const point=flightTarget(r,{})
    assert.equal(point.x,0)
    a.x=-5
    assert.equal(flightTarget(r,point).x,b.x)
    r.input.hasPointer=false
    assert.equal(manualAim(r,hero.startWeapon),false)
  }
})

test('secondary Soul Scythe opens toward the enemy behind the archer',()=>{
  const {r}=setup('ranger')
  r.weapons.aura=1
  rebuild(r)
  startReap(r,r.profiles.aura)
  assert.equal(r.reap.start,scytheLead-Math.PI/2)
})

test('the aimed pulse and orbit move their attack centre without moving the player',()=>{
  for(const [hero,id] of [['shinobi','orbit'],['warden','shield_parry']]){
    const {r}=setup(hero)
    r.cooldowns[id]=0
    for(let i=0;i<32;i++)advanceAbilities(r,1/90)
    assert.ok(r.attackCenter.x>0)
    if(id==='orbit'){
      const b=r.orbit[0]
      assert.equal(b.x,r.attackCenter.x+b.radius*Math.cos(b.angle))
    }else assert.ok(r.pulses[0].x>0)
    assert.equal(r.x,0)
    assert.equal(r.z,0)
  }
})
