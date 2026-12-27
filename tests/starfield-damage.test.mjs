import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {focusRepair,hasFaults,moduleHit,moduleTime} from '../src/starfield/damage.js'
import {canRepair,limits,repairHull,routePower} from '../src/starfield/power.js'
import {cycle,obstruction,powerTick} from '../src/starfield/tactics.js'
import {lockWeapon} from '../src/starfield/targeting.js'

const encounter=(options={},index=0)=>battleFor(campaign({auto:false,cleared:index,...options}),index)
const twins=()=>encounter({racks:{shrike:['beam','beam']}})
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)

test('live pulses combine only through a breached sector, never through an intact shield',()=>{
  for(const breach of [false,true]){
    const battle=twins(),[ship,foe]=battle.units
    Object.assign(ship,{x:0,velocity:0,throttle:0})
    foe.x=20
    if(breach){ship.sectors[0]=0;ship.cool[0]=10}
    for(let n=0;n<360&&battle.events.filter(e=>e.type==='hit').length<2;n++)tick(battle,1/60)
    const [first,hit]=battle.events.filter(e=>e.type==='hit')
    assert.equal(first.fault,null)
    assert.equal(first.damage>0,breach)
    assert.equal(hit.target,0)
    assert.equal(hit.side,0)
    assert.equal(hit.damage>0,breach)
    assert.equal(hasFaults(ship),breach)
    assert.equal(battle.practice.faults,Number(breach))
    if(!breach)continue
    const [main,bow]=ship.spec.loadout
    assert.equal(hit.fault,bow.id)
    assert.equal(obstruction(ship,foe,bow),'fault')
    assert.ok(!command(battle,'fire',1))
    assert.ok(command(battle,'fire',0))
    assert.equal(battle.events.at(-1).station,main.id)
    assert.equal(ship.wait[bow.id],0)
    assert.ok(ship.wait[main.id]>0)
  }
})

test('damage follows gun placement, weakens drive or reactor and cannot disable the last gun',()=>{
  const ship=encounter({ship:'caldera',ships:['caldera']}).units[0]
  const base=limits(ship)
  const hit=side=>moduleHit(ship,{side,damage:ship.spec.hp*.12})
  assert.equal(hit(5),'ion')
  assert.equal(hit(1),'pulse')
  assert.equal(hit(0),'reactor')
  assert.equal(moduleTime(ship,'beam'),0)
  assert.ok(limits(ship).output<base.output)
  assert.equal(hit(3),'drive')
  assert.ok(limits(ship).speed<base.speed&&limits(ship).turn<base.turn)
  const timer=moduleTime(ship,'drive')
  assert.ok(timer>=5&&timer<=10)
  assert.equal(moduleHit(ship,{side:3,damage:50}),null)
  assert.equal(moduleTime(ship,'drive'),timer)
  for(const side of [-1,.5,6,NaN])assert.equal(hit(side),null)
  const single=encounter({racks:{shrike:['beam',null]}}).units[0]
  assert.equal(moduleHit(single,{side:0,damage:20}),'reactor')
  assert.equal(moduleTime(single,'beam'),0)
})

test('a damaged enemy rail loses its lock and recovers without player repair controls',()=>{
  const battle=encounter({},2),[hero,foe]=battle.units
  const gun=foe.spec.loadout.find(g=>g.key==='rail')
  assert.ok(lockWeapon(battle,foe,hero,gun))
  assert.equal(moduleHit(foe,{side:1,damage:foe.spec.hp*.12}),gun.id)
  assert.equal(foe.lock,null)
  assert.ok(!focusRepair(foe,gun.id))
  for(let i=0;i<100;i++)powerTick(foe,.1)
  assert.ok(!hasFaults(foe))
  assert.equal(moduleTime(foe,gun.id),0)
})

test('repair teams can prioritize a module and recover without energy or spare hull parts',()=>{
  const battle=twins(),[ship]=battle.units
  ship.repair.stock=0
  const hit={damage:ship.spec.hp*.12}
  const gun=moduleHit(ship,{side:0,...hit})
  const engine=moduleHit(ship,{side:3,...hit})
  assert.ok(canRepair(ship))
  assert.ok(!command(battle,'focusRepair','missing'))
  assert.ok(command(battle,'focusRepair',gun))
  assert.ok(command(battle,'repair'))
  const charge=ship.energy
  for(let i=0;i<25;i++)repairHull(ship,.1)
  near(ship.energy,charge-10)
  assert.equal(ship.repair.focus,null)
  assert.equal(moduleTime(ship,gun),0)
  assert.ok(moduleTime(ship,engine)>0)
  ship.energy=0
  for(let i=0;i<50;i++)repairHull(ship,.1)
  assert.equal(ship.energy,0)
  assert.ok(!hasFaults(ship)&&!canRepair(ship)&&!ship.repair.manual)
})

test('training accelerates both kinds of repair and extra shield power helps clear a fault',()=>{
  function work(repair,routing,manual){
    const ship=encounter({crew:{repair}}).units[0]
    ship.hp=25
    ship.repair.manual=manual
    const id=moduleHit(ship,{side:3,damage:ship.spec.hp*.12})
    const time=moduleTime(ship,id)
    assert.ok(routePower(ship,routing))
    repairHull(ship,.25)
    return {hp:ship.hp-25,work:time-moduleTime(ship,id)}
  }
  for(const manual of [true,false]){
    const basic=work(0,[8,2,2],manual)
    const trained=work(606,[8,2,2],manual)
    const focused=work(606,[2,8,2],manual)
    assert.ok(trained.hp>basic.hp&&trained.work>basic.work)
    assert.ok(focused.work>trained.work)
  }
})

test('only recent hull damage in the same sector counts and freshly repaired modules have a grace period',()=>{
  const ship=twins().units[0]
  const hit=(side,share)=>moduleHit(ship,{side,damage:ship.spec.hp*share})
  const advance=seconds=>{for(let i=0;i<seconds*10;i++)repairHull(ship,.1)}
  assert.equal(hit(0,.07),null)
  assert.equal(hit(3,.07),null)
  advance(3)
  assert.equal(hit(0,.02),null)
  advance(2.1)
  assert.equal(hit(0,.08),null)
  assert.equal(hit(0,.02),'beam:1')
  assert.equal(hit(3,.05),null)
  advance(5)
  assert.ok(!hasFaults(ship))
  assert.equal(hit(0,.18),null)
  assert.equal(hit(3,.12),'drive')
  advance(2.1)
  assert.equal(hit(0,.11),null)
  assert.equal(hit(0,.01),'beam:1')
})

test('a concentrated burst needs three penetrations for the lower nine percent threshold',()=>{
  const ship=twins().units[0]
  const hit=(side,share)=>moduleHit(ship,{side,damage:ship.spec.hp*share})
  assert.equal(hit(3,.05),null)
  assert.equal(hit(3,.04),null)
  assert.equal(hit(0,.03),null)
  repairHull(ship,1.8)
  assert.equal(hit(0,.03),null)
  repairHull(ship,1.8)
  assert.equal(hit(0,.03),'beam:1')
  assert.equal(moduleTime(ship,'drive'),0)
  assert.equal(hit(3,.01),'drive')
})

test('a power triangle order validates atomically and preserves both independent reload fractions',()=>{
  const battle=twins(),[ship]=battle.units
  const [a,b]=ship.spec.loadout
  ship.wait[a.id]=cycle(ship,a)*.17
  ship.wait[b.id]=cycle(ship,b)*.79
  const before=structuredClone(ship)
  for(const bad of [null,{},[],[2,2],[4,4,4,0],[1,1,10],[4,0,8],[4,4,3],[4,4.5,3.5],[4,,4],['4',4,4]]){
    assert.equal(command(battle,'route',bad),false)
    assert.deepEqual(ship,before)
  }
  for(const [mode,feeds] of [['custom',[4,4,4]],['green',[8,2,2]],['red',[2,2,8]],['yellow',[3,6,3]]]){
    const input=[...feeds]
    assert.ok(command(battle,'route',input))
    input.fill(0)
    assert.deepEqual(ship.routing,feeds)
    assert.equal(ship.alert,mode)
    near(ship.wait[a.id]/cycle(ship,a),.17)
    near(ship.wait[b.id]/cycle(ship,b),.79)
  }
})
