import test from 'node:test'
import assert from 'node:assert/strict'
import {accuracy,accuracyLimit,dispersion} from '../src/starfield/accuracy.js'
import {arsenal} from '../src/starfield/arsenal.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {training} from '../src/starfield/crew.js'

const weapons=Object.values(arsenal).flat()
const veteran={training:training({gunnery:1e6})}
const origin={x:2,y:1,z:0},target={x:41,y:3,z:-9,radius:5}

function sample(gun,spec,seed=1431,n=1000){
  const unit={id:0,spec},misses=[]
  let last=0
  for(let serial=1;serial<=n;serial++){
    const miss=dispersion({seed},unit,target,gun,{origin,serial})
    if(!miss)continue
    assert.ok(serial>last+1,'Two adjacent misses from '+gun.model)
    const dx=miss.x-origin.x,dz=miss.z-origin.z
    const cross=dx*(target.z-origin.z)-dz*(target.x-origin.x)
    const clearance=Math.abs(cross)/Math.hypot(dx,dz)
    assert.ok(clearance>target.radius)
    assert.equal(miss.y,target.y)
    misses.push(serial)
    last=serial
  }
  return misses
}

test('the bridge breaks down base, hardware and trained aim in percentage points, capped at 99%',()=>{
  assert.equal(accuracyLimit,99)
  assert.deepEqual(accuracy({},arsenal.rook[0]),{base:70,weapon:17,crew:0,total:87})
  assert.deepEqual(accuracy(veteran,arsenal.rook[1]),{base:70,weapon:20,crew:10,total:99})
  for(const [one,two] of Object.values(arsenal)){
    const early=accuracy({},one),end=accuracy(veteran,two)
    assert.ok(early.total>=84&&early.total<=96)
    assert.equal(end.weapon,early.weapon+3)
    assert.equal(end.total,Math.min(99,early.total+13))
  }
})

test('the whole catalogue tracks its displayed hit rate within one round in a thousand',()=>{
  for(const gun of weapons){
    for(const spec of [{},veteran]){
      const missed=sample(gun,spec)
      const expected=10*(100-accuracy(spec,gun).total)
      assert.ok(Math.abs(missed.length-expected)<=1,gun.model+' '+gun.grade+': '+missed.length+' / '+expected)
    }
  }
})

test('replays keep their scatter but a changed seed moves the misses',()=>{
  const gun=arsenal.rook[0]
  assert.deepEqual(sample(gun,{},12),sample(gun,{},12))
  assert.notDeepEqual(sample(gun,{},12),sample(gun,{},89))
})

test('different mounts on one hull cannot roll adjacent misses, including across simultaneous volleys',()=>{
  const unit={id:0,spec:{}}
  const guns=weapons.slice(0,12).map((g,slot)=>({...g,slot,id:'station-'+slot}))
  let last=0,misses=0
  for(let i=1;i<=12000;i++){
    const miss=dispersion({seed:7452},unit,target,guns[i%guns.length],{origin,serial:i})
    if(!miss)continue
    assert.ok(i-last>1)
    last=i
    misses++
  }
  const expected=guns.reduce((n,g)=>n+10*(100-accuracy({},g).total),0)
  assert.ok(Math.abs(misses-expected)<=guns.length)
})

test('a miss is a real projectile, spends charge and never queues damage to the locked hull',()=>{
  const b=battleFor(campaign({auto:false}),0)
  b.rocks=[]
  const [pilot,foe]=b.units,gun=pilot.spec.loadout[0]
  Object.assign(pilot,{x:0,z:0,velocity:0,throttle:0})
  Object.assign(foe,{x:39,z:0,velocity:0,throttle:0,gate:9999})
  // Hold a stationary range exercise. Discard pending impacts after
  // checking their schedules so the same target survives all triggers.
  for(let i=0;i<100;i++){
    pilot.wait[gun.id]=0
    pilot.energy=pilot.spec.capacity
    pilot.gate=0
    assert.ok(command(b,'fire',0))
    for(let n=0;n<3;n++)tick(b,.1)
    Object.assign(foe,{x:39,z:0,velocity:0})
    const fired=b.events.slice(-gun.burst)
    assert.deepEqual(b.pending.map(p=>p.event),fired.filter(e=>!e.miss))
    b.pending.length=0
  }
  const shots=b.events.filter(e=>e.type==='shot'&&e.source===0)
  const missed=shots.filter(e=>e.miss)
  assert.equal(shots.length,100*gun.burst)
  assert.ok(Math.abs(missed.length-gun.burst*13)<=1)
  assert.equal(b.practice.energy,gun.energy*100)
  assert.equal(foe.hp,foe.spec.hp)
  for(const shot of missed){
    assert.ok(shot.flight>0&&shot.origin)
    assert.ok(!b.events.some(e=>e.type==='hit'&&e.serial===shot.serial))
  }
})
