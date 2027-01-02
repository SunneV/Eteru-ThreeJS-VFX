import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign,equip,install,settle} from '../src/starfield/campaign.js'
import {outfit,weapons} from '../src/starfield/catalog.js'
import {duty,experience,guard,milestones,roster,stations} from '../src/starfield/crew.js'
import {moduleHit,repairMeter,repairModules} from '../src/starfield/damage.js'
import {allocation,marker} from '../src/starfield/diverter.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {popup} from '../src/starfield/orders.js'
import {clockRate,prepareRoute} from '../src/starfield/voyage.js'

const roundtrip=save=>campaign(JSON.parse(JSON.stringify(save)))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)

test('the debrief links the actual finishing weapon and foe, listing repeated effects once',()=>{
  const save=campaign({cleared:2,auto:false,racks:{shrike:['beam','beam']}})
  const b=battleFor(save,1)
  const [hero,first,last]=b.units
  first.hp=0;b.target=last.id;last.x=hero.x+16;last.z=hero.z
  last.shields=false;last.hp=1
  assert.ok(command(b,'fire',0))
  for(let i=0;i<20;i++)tick(b,1/60)
  assert.equal(b.done,'won')
  const render=()=>popup({battle:b,reward:78,dialog:'result'})
  const html=render()
  assert.equal(html.split('?fx='+weapons.beam[0].fx+'"').length,2)
  assert.ok(html.includes('defender='+last.key+'&amp;weaponId='+weapons.beam[0].fx))
  assert.ok(html.includes('seed='+b.seed+'"'))
  b.finisher.gun=weapons.torpedo[1]
  assert.ok(render().includes('weaponId='+weapons.torpedo[1].fx))
  b.done='lost';b.target=first.id
  b.finisher={source:last.id,target:0,gun:weapons.ion[1]}
  assert.ok(render().includes('defender='+last.key))
  assert.ok(render().includes('counterWeaponId='+weapons.ion[1].fx))
})

test('each duplicate emitter is bought separately and retains its own grade, arc and reload',()=>{
  const save=campaign({credits:1800,cleared:4,auto:false})
  const cost=weapons.beam[1].price
  assert.ok(install(save,0,'beam',1))
  assert.equal(save.credits,1800-cost)
  assert.ok(install(save,1,'beam',1))
  assert.equal(save.credits,1800-2*cost)
  assert.ok(install(save,1,'beam',0))
  assert.equal(save.credits,1800-2*cost-weapons.beam[0].price)
  const next=roundtrip(save)
  const {loadout:guns}=outfit(next)
  assert.deepEqual(guns.map(g=>g.grade),[1,0])
  assert.notDeepEqual(guns[0].mounts,guns[1].mounts)
  assert.equal(guns[0].energy,weapons.beam[1].energy)
  const battle=battleFor(next,0)
  const [pilot,enemy]=battle.units
  enemy.x=pilot.x+21
  assert.ok(command(battle,'fire',0))
  for(let n=0;n<24;n++)tick(battle,1/60)
  assert.ok(command(battle,'fire',1))
  assert.ok(pilot.wait.beam>pilot.wait['beam:1'])
  assert.deepEqual(battle.events.filter(e=>e.type==='shot').map(e=>e.station),['beam','beam:1'])
  assert.equal(battle.practice.energy,24+13)
})

test('lighter outfits save power, retain physical slot numbers and are per hull',()=>{
  const save=campaign({credits:9000,cleared:4,racks:{shrike:['pulse','beam']}})
  const stock=outfit(save)
  assert.ok(install(save,0,null))
  const light=outfit(save)
  assert.ok(light.output>stock.output)
  assert.equal(light.loadout[0].slot,1)
  assert.ok(equip(save,'ship','caldera'))
  assert.ok(install(save,1,'beam',1))
  assert.ok(equip(save,'ship','shrike'))
  assert.deepEqual(outfit(roundtrip(save)).slots.map(s=>s.weapon),[null,'beam'])
  assert.ok(install(save,1,null))
  const state=initial(save)
  const mission=createMission({state,audio:{play(){}},draw(){}})
  mission.action('proceed')
  assert.equal(state.view,'refit')
  assert.equal(state.battle,null)
  assert.equal(outfit(save).loadout.length,0)
  assert.ok(equip(save,'ship','caldera'))
  assert.equal(outfit(save).loadout[1].grade,1)
})

test('a malformed save cannot invent a hull, heavy license, weapon or crew rank',()=>{
  const save=campaign({ship:'unknown',credits:0,crew:{helm:-4,shields:'655',reactor:Infinity,repair:1e6},
    racks:{shrike:['misspelled','beam','pulse']},grades:{shrike:[1,1]},unlocked:{beam:-1}})
  assert.deepEqual(outfit(save).loadout.map(g=>[g.key,g.grade]),[['rail',0],['beam',0]])
  assert.deepEqual(save.crew,{helm:0,gunnery:0,shields:0,reactor:0,repair:milestones.at(-1)})
  const before=structuredClone(save)
  for(const args of [[0,'beam',1],[0,'beam',2],[0,null,1],[9,'pulse'],[0,'__proto__'],[0,'broadside']]){
    assert.equal(install(save,...args as [string,string,number?]),false)
  }
  assert.deepEqual(save,before)
  const old=campaign({unlocked:{pulse:1},fitted:{pulse:1}})
  assert.equal(outfit(old).loadout.find(g=>g.key==='pulse').grade,1)
})

test('only a victory grants experience, once, and the same crew boards the new flagship',()=>{
  const save=campaign({credits:1000,crew:Object.fromEntries(stations.map(key=>[key,31]))})
  const battle=battleFor(save,0)
  assert.equal(settle(save,battle),0)
  assert.equal(settle(save,{...battle,done:'lost'}),0)
  assert.ok(Object.values(save.crew).every(x=>x===31))
  battle.done='won'
  const baseline=experience(battle)
  Object.assign(battle.practice,{distance:24,turn:3,energy:100,hits:21,blocks:4,faults:2})
  assert.ok(settle(save,battle))
  assert.equal(battle.promotions.length,5)
  for(const row of battle.promotions){
    assert.ok(row.advanced&&row.earned>baseline[row.key])
    assert.equal(duty(save.crew,row.key).level,2)
  }
  const paid=structuredClone(save)
  assert.equal(settle(save,battle),0)
  assert.deepEqual(save,paid)
  assert.ok(equip(save,'ship','caldera'))
  const ship=outfit(roundtrip(save))
  const recruit=outfit({...save,crew:roster()})
  assert.deepEqual(save.crew,paid.crew)
  assert.ok(ship.turn>recruit.turn&&ship.cycle<recruit.cycle&&ship.shield>recruit.shield)
  assert.ok(ship.output>recruit.output&&ship.training.repair>1)
  assert.ok(ship.training.reflect>0&&ship.training.surge>0)
})

test('trained shields can redirect a real projectile only once or regenerate the struck sector',()=>{
  for(const expected of ['reflect','surge']){
    const battle=battleFor(campaign({crew:{shields:606},auto:false}),0)
    const [ship,enemy]=battle.units
    const gun=enemy.spec.loadout[0]
    const event={type:'shot',id:gun.fx,source:1,target:0,weapon:gun.key,power:1,serial:1,origin:{x:enemy.x,y:0,z:0}}
    while(guard(ship,event,battle.seed)!==expected&&event.serial<400)event.serial++
    assert.ok(event.serial<400)
    assert.equal(guard(ship,{...event,ricochet:true},battle.seed),'')
    ship.shields=false
    assert.equal(guard(ship,event,battle.seed),'')
    ship.shields=true
    battle.serial=event.serial
    battle.pending.push({at:0,event,gun})
    tick(battle,1/60)
    const hit=battle.events.find(e=>e.type==='hit')
    assert.equal(hit.ability,expected)
    assert.equal(ship.hp,ship.spec.hp)
    if(expected==='reflect'){
      assert.ok(battle.pending[0].event.ricochet)
      assert.equal(battle.pending[0].event.target,enemy.id)
      assert.equal(ship.sectors[hit.side],ship.spec.shield)
      for(let n=0;n<110;n++)tick(battle,1/60)
      assert.ok(battle.events.some(e=>e.type==='hit'&&e.target===1))
      assert.equal(battle.events.filter(e=>e.ricochet).length,1)
    }else{
      assert.ok(ship.sectors[hit.side]>ship.spec.shield-gun.shield)
      assert.equal(ship.cool[hit.side],0)
    }
  }
})

test('all triangle detents are reversible and preserve the twelve reactor feeds',()=>{
  assert.deepEqual(allocation(0,1),[8,2,2])
  assert.deepEqual(allocation(.5,0),[2,8,2])
  assert.deepEqual(allocation(1,1),[2,2,8])
  for(let x=-3;x<=16;x++)for(let y=-2;y<=14;y++){
    const p=allocation(x/12,y/12)
    assert.equal(p.reduce((a,b)=>a+b),12)
    assert.ok(p.every(n=>n>=2&&n<=8))
    assert.deepEqual(allocation(...marker(p) as Parameters<typeof allocation>),p)
  }
})

test('displayed module repair time responds to power, priority and the wall clock',()=>{
  const battle=battleFor(campaign({crew:{repair:220}}),0)
  const ship=battle.units[0],id=moduleHit(ship,{side:3,damage:34})
  const state={battle,slow:false}
  const before=repairMeter(ship,id,clockRate(state))
  assert.equal(before.fraction,0)
  assert.ok(command(battle,'focusRepair',id))
  assert.ok(command(battle,'repair'))
  const fast=repairMeter(ship,id,clockRate(state))
  near(fast.seconds*3.2,before.seconds)
  state.slow=true
  near(repairMeter(ship,id,clockRate(state)).seconds,fast.seconds*2)
  repairModules(ship,fast.seconds*.25)
  near(repairMeter(ship,id,.5).fraction,.5)
  repairModules(ship,fast.seconds*.25)
  assert.deepEqual(repairMeter(ship,id,.5),{fraction:1,seconds:0})
  assert.equal(ship.repair.focus,null)
})

test('a new battery changes a range order and a manual course cancels it',()=>{
  const state=initial(campaign({racks:{shrike:['pulse','beam']}}))
  const battle=prepareRoute(state)
  Object.assign(state,{battle,view:'battle'})
  const {action}=createMission({state,audio:{play(){}},draw(){}})
  action('holdRange')
  const reach=battle.standoff.reach
  action('selectOwn','1')
  assert.ok(battle.standoff.reach>reach)
  assert.equal(battle.standoff.slot,1)
  action('course',.8)
  assert.equal(battle.standoff,null)
  assert.equal(battle.course,.8)
})
