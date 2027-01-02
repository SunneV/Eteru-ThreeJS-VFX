import test from 'node:test'
import assert from 'node:assert/strict'
import {armKeys,arsenal,sizes} from '../src/starfield/arsenal.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {armQuote,campaign,equip,install} from '../src/starfield/campaign.js'
import {canMount,outfit} from '../src/starfield/catalog.js'
import {piercing,rockImpact} from '../src/starfield/penetration.js'
import {impact} from '../src/starfield/tactics.js'

const specials=Object.values(arsenal).flat().filter(gun=>gun.payload)
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b)

function lane(gun){
  const key=gun.size==='S'?'shrike':'meridian'
  const save=campaign({ship:key,ships:[key],credits:1e6,cleared:8,patrol:504,auto:false})
  equip(save,'core','stellar')
  const slot=gun.family==='broadside'?2:0
  assert.ok(install(save,slot,gun.model,gun.grade),gun.name)
  const battle=battleFor(save,0),[pilot,foe]=battle.units
  battle.rocks=[]
  const index=pilot.spec.loadout.findIndex(bank=>bank.slot===slot)
  const battery=pilot.spec.loadout[index]
  pilot.wait[battery.id]=0
  pilot.x=pilot.velocity=pilot.throttle=0
  foe.hp=1000
  foe.gate=Infinity
  const heading=battery.mounts[0].center
  const distance=Math.max(19,gun.min+3)
  foe.x=distance*Math.cos(heading)
  foe.z=distance*Math.sin(heading)
  return {battle,pilot,foe,index}
}

test('the starter can afford a tandem wing battery and every aperture gains five models',()=>{
  const save=campaign()
  assert.equal(armQuote(save,1,'flicker'),145)
  assert.ok(install(save,1,'flicker'))
  assert.deepEqual(outfit(save).loadout.map(g=>g.model),['rook','flicker'])
  const additions=armKeys.slice(60).map(id=>arsenal[id][0])
  for(const size of sizes)assert.equal(additions.filter(g=>g.size===size).length,5)
  for(const gun of additions){
    if(gun.size==='S')assert.ok(gun.at<=8&&canMount('shrike',1,gun.model))
    if(gun.payload==='tandem')assert.equal(gun.burst,2)
  }
})

test('every mark spends one charge and delivers its rated total through the physical mount',()=>{
  for(const gun of specials)for(const shield of [true,false]){
    const {battle,foe,index}=lane(gun)
    foe.shields=shield
    if(shield)foe.sectors.fill(1000)
    assert.ok(command(battle,'fire',index),gun.model)
    for(let i=0;i<60&&(battle.bursts.length||battle.pending.length);i++)tick(battle,.05)
    eq(battle.practice.energy,gun.energy)
    const shots=battle.events.filter(e=>e.type==='shot'&&!e.source)
    const hits=battle.events.filter(e=>e.type==='hit'&&!e.source)
    assert.equal(hits.length,gun.burst,gun.model)
    for(const events of [shots,hits]){
      assert.deepEqual(events.map(e=>[e.model,e.grade,e.round]),Array.from({length:gun.burst},(_,i)=>[gun.model,gun.grade,i]))
    }
    const values=hits.map(hit=>shield?hit.absorbed:hit.damage)
    eq(values.reduce((sum,n)=>sum+n,0),shield?gun.shield:gun.hull)
    if(gun.payload==='tandem')eq(values[0],shield?gun.shield*.85:gun.hull*.15)
  }
})

test('disabling the mount after the primer cancels the finisher without a refund',()=>{
  const gun=arsenal.flicker[0]
  const {battle,pilot,index}=lane(gun)
  assert.ok(command(battle,'fire',index))
  pilot.faults[pilot.spec.loadout[index].id]=3
  for(let i=0;i<20;i++)tick(battle,.05)
  const hits=battle.events.filter(event=>event.type==='hit'&&!event.source)
  assert.equal(hits.length,1)
  eq(hits[0].absorbed,gun.shield*.85)
  eq(battle.practice.energy,gun.energy)
})

test('quenching delays only the struck live sector and a light hit cannot clear it',()=>{
  const gun=arsenal.nimbus[0]
  const {foe,pilot}=lane(gun)
  foe.sectors.fill(100)
  impact(foe,pilot,gun,1,1)
  eq(foe.cool[1],7.2)
  assert.equal(foe.cool[0],0)
  impact(foe,pilot,arsenal.pulse[0],1,1)
  eq(foe.cool[1],7.2)
  foe.sectors[3]=0
  impact(foe,pilot,gun,1,3)
  eq(foe.cool[3],4.7)
})

test('the shipyard penetration limit is the first full-power contact threshold for every model',()=>{
  for(const gun of Object.values(arsenal).flat()){
    const km=piercing(gun)
    const testAt=depth=>rockImpact({weapon:gun.key,power:1},gun,depth,1,0).through
    assert.ok(Number.isFinite(km)&&km>=0)
    if(km>0)assert.ok(testAt(km-.0001),gun.model)
    assert.ok(!testAt(km+.0001),gun.model)
  }
})

test('a drill or shaped charge reaches the hull through one stone while demolition spends the round',()=>{
  for(const id of ['stiletto','borer','ember']){
    const {battle,foe,index}=lane(arsenal[id][0])
    battle.rocks=[{x:foe.x*.68,y:0,z:0,id:0,hp:8,spin:0,radius:1}]
    assert.ok(command(battle,'fire',index))
    for(let i=0;i<25;i++)tick(battle,.05)
    const rock=battle.events.find(event=>event.type==='rockHit')
    const hit=battle.events.find(event=>event.type==='hit')
    assert.deepEqual([rock.model,rock.grade,rock.round],[id,0,0])
    assert.equal(rock.through,id!=='ember')
    assert.equal(!!hit,rock.through)
    if(hit)assert.ok(hit.power>0&&hit.power<1)
    else assert.equal(rock.strength,3)
  }
})
