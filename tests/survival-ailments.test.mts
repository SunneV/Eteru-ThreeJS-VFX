import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {prepareDash,releaseDash} from '../src/survival/movement.js'
import {chill,freezeTime,frostTick} from '../src/survival/conditions.js'
import {openSegments,touchesTrail} from '../src/survival/dashGround.js'
import {advancePulses,pulse} from '../src/survival/shockwaves.js'
import {rebuild} from '../src/survival/progression.js'

function match(element,up=false){
  const r=createRun({arena:false})
  Object.assign(r,{weapons:{},element,dashPowers:{aftershock:up},dashLevel:2})
  rebuild(r)
  r.stats.critChance=0
  r.input.x=1
  assert.ok(prepareDash(r)&&releaseDash(r))
  r.input.x=0
  return r
}

function dummy(r,x,z=0,id='skeleton'){
  const e=spawnEnemy(r,id,x,z)
  e.maxHp=e.hp=1000
  e.teleCd=60
  e.speed=0
  return e
}

test('two cold ticks freeze a normal target, but heavy units retain at least half speed',()=>{
  for(const fps of [20,60,165]){
    const r=match('ice')
    const e=dummy(r,1.92),heavy=dummy(r,4.7,0,'elite_skeleton')
    heavy.ward=0
    const tick=n=>{for(let i=0;i<Math.round(fps*n);i++)simulate(r,1/fps)}
    tick(.2)
    assert.equal(e.slowMult,.35)
    assert.equal(e.frozen,0)
    assert.equal(heavy.slowMult,.5)
    tick(.41)
    assert.ok(e.frozen>0&&e.stun>0)
    assert.equal(heavy.frozen,0)
    const x=e.x
    tick(.43)
    assert.equal(e.x,x)
    tick(.53)
    assert.equal(e.frozen,0)
    assert.ok(e.thaw>0)
    tick(2)
    assert.equal(e.slowMult,1)
  }
})

test('shields resist new conditions, and unrelated slows do not count as frost stacks',()=>{
  const r=match('ice')
  const e=dummy(r,2)
  e.ward=45
  chill(e,1,.1)
  assert.equal(e.rime,0)
  e.ward=0
  e.slow=1
  chill(e,1,.1)
  assert.equal(e.frozen,0)
  chill(e,1,.1)
  assert.equal(e.frozen,freezeTime)
  frostTick(e,.33)
  chill(e,1,.1)
  assert.ok(e.frozen<freezeTime)
})

test('fire persists after leaving the trail and stops after the burn runs out',()=>{
  const r=match('fire'),e=dummy(r,2)
  for(let i=0;i<12;i++)simulate(r,1/60)
  assert.equal(e.burnSource,'dash')
  assert.ok(e.burnTimer>2.8)
  const hp=e.hp
  e.z=5
  for(let i=0;i<192;i++)simulate(r,1/60)
  assert.ok(e.hp<hp)
  assert.equal(e.burnDps,0)
  const final=e.hp
  for(let i=0;i<70;i++)simulate(r,1/60)
  assert.equal(e.hp,final)
})

test('a gate crosses a wall without depositing fire in the slab or hitting through a side wall',()=>{
  const baseD={ax:0,az:0,bx:8,bz:0,crossing:true,element:'fire',radius:.8}
  const d:typeof baseD & {segments?:unknown[]}=baseD
  const wall={hx:.3,hz:2,x:3,z:0,height:2}
  const wall2={hx:1,hz:.1,x:6.5,z:.44,height:1}
  const walls=[wall,wall2]
  d.segments=openSegments(walls,d)
  const probe=(x,z)=>touchesTrail(walls,d,{x,z,hp:1,radius:.1})
  assert.equal(d.segments.length,2)
  assert.equal(probe(3,0),false)
  assert.equal(probe(1,0),true)
  assert.equal(probe(6.5,.7),false)
  assert.equal(probe(6.5,-.7),true)
})

test('Aftershock unloads once, launches survivors and respects cover and body mass',()=>{
  const distances=[]
  for(const fps of [20,60,165]){
    const r=match(null,true),b=r.profiles.dash.aftershock
    r.dashes=[];r.dash=null
    const e=dummy(r,1),h=dummy(r,-1,0,'elite_skeleton'),covered=dummy(r,0,1.21)
    const center=dummy(r,0,0)
    h.ward=0
    r.walls=[{x:0,z:.6,hx:.64,hz:.075,height:2}]
    pulse(r,0,0,'aftershock',b)
    advancePulses(r,.12)
    assert.ok(e.airborne>0&&e.kx>8)
    assert.ok(Math.hypot(center.kx,center.kz)>0)
    assert.equal(h.airborne,0)
    assert.equal(covered.hp,1000)
    center.hp=0
    for(let i=0;i<fps*.6;i++){
      simulate(r,1/fps)
      if(i===Math.floor(fps*.2))assert.ok(e.lift>.41)
    }
    assert.equal(e.lift,0)
    assert.ok(e.x>2.46)
    distances.push(e.x)
  }
  assert.ok(Math.max(...distances)-Math.min(...distances)<.1)
})
