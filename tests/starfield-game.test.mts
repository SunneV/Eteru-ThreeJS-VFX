import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {SAVE_KEY} from '../src/survival/storage.js'
import {campaign,equip,load,persist,quote,resetCareer,settle,storageKey} from '../src/starfield/campaign.js'
import {configs,generators,levels,outfit,rewardFor,systems,weapons,yard} from '../src/starfield/catalog.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {navigate} from '../src/starfield/flight.js'
import {refitCost,overhaul} from '../src/starfield/shipyard.js'
import {bearing,cycle,degrees,facing,firingLine,impact,obstruction,powerTick,sectorAt} from '../src/starfield/tactics.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {bridge,updateBridge} from '../src/starfield/bridge.js'
import {port} from '../src/starfield/port.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
const dom=markup=>parseHTML('<main>'+markup+'</main>').document
const sortie=(index=0,ship=yard[0].key)=>battleFor(campaign({auto:false,cleared:index,ship,ships:[ship]}),index)
const cash=()=>campaign({credits:1e8})

test('a damaged campaign grants only recognized ships, owned equipment and valid upgrade levels',()=>{
  const base=campaign(),gun=Object.keys(weapons)[0],next=yard[1].key
  const save=campaign({ships:[base.ship,next,next,'ghost'],ship:'ghost',cores:['missing',base.core],
    credits:-1,wins:NaN,cleared:systems.length+1,core:'missing',fitted:{[gun]:1},tech:{drive:99,armor:-1,field:.25}})
  assert.deepEqual(save,campaign({ships:[base.ship,next]}))
  assert.equal(save.berths[next].core,'arc')
  assert.deepEqual(save.berths[next].tech,base.tech)
  assert.deepEqual(campaign(null),base)
})

test('storage round-trips the fleet independently of Survival and degrades safely on invalid or denied storage',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const rows=new Map([[SAVE_KEY,'untouched'],[storageKey,'invalid JSON']])
  const storage={getItem:k=>rows.get(k),setItem:(k,v)=>rows.set(k,v)}
  Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  assert.notEqual(storageKey,SAVE_KEY)
  const save=load()
  assert.deepEqual(save,campaign())
  assert.equal(persist(save),false)
  assert.equal(rows.get(storageKey),'invalid JSON')
  assert.ok(resetCareer(save))
  save.credits=1e8
  save.cleared=4
  for(const [category,key] of [['ship',yard.at(-1).key],['arm','beam'],['tech','field'],['core',Object.keys(generators).at(-1)]]){
    assert.ok(equip(save,category,key))
  }
  save.sound=save.auto=false
  settle(save,{index:0,done:'won'})
  assert.equal(persist(save),true)
  assert.deepEqual(load(),save)
  assert.equal(rows.get(SAVE_KEY),'untouched')
  storage.getItem=storage.setItem=()=>{throw Error('Storage disabled')}
  assert.equal(persist(save),false)
  assert.deepEqual(load(),campaign())
})

test('purchase is atomic, a ship or generator costs once and heavy gun variants can be switched back freely',()=>{
  const save=cash()
  save.cleared=systems.length
  save.patrol=8
  for(const [category,keys] of [['ship',yard.map(s=>s.key)],['core',Object.keys(generators)],['arm',Object.keys(weapons)]] as const){
    const before=structuredClone(save)
    assert.equal(equip(save,category,'unknown'),false)
    assert.deepEqual(save,before)
    for(const key of keys){
      const price=quote(save,category,key)
      if(price){
        const poor=campaign({credits:price-1}),copy=structuredClone(poor)
        assert.equal(equip(poor,category,key),false)
        assert.deepEqual(poor,copy)
      }
      const balance=save.credits
      assert.equal(equip(save,category,key),true)
      assert.equal(quote(save,category,key),0)
      if(category==='arm')assert.equal(save.fitted[key],1)
      else assert.equal(save[category],key)
      assert.equal(equip(save,category,key),true)
      assert.equal(save.credits,balance-price)
      if(category==='arm')assert.equal(save.fitted[key],0)
      else assert.equal(save[category+'s'].filter(k=>k===key).length,1)
    }
  }
  for(const [standard,heavy] of Object.values(weapons)){
    assert.ok(heavy.shield>standard.shield&&heavy.hull>standard.hull)
    assert.ok(heavy.energy>standard.energy&&heavy.delay>standard.delay)
  }
})

test('upgrades change only the active hull and a complete refit earns one yard credit',()=>{
  const save=cash()
  for(const ship of yard)equip(save,'ship',ship.key)
  for(const [key,prices] of Object.entries(levels)){
    const before=save.ships.map(ship=>outfit(save,ship))
    for(let i=0;i<prices.length;i++){
      const price=refitCost(yard.at(-1),key,i)
      const balance=save.credits
      assert.equal(quote(save,'tech',key),price)
      assert.equal(equip(save,'tech',key),true)
      assert.equal(save.credits,balance-price)
    }
    const last=structuredClone(save)
    assert.equal(quote(save,'tech',key),null)
    assert.equal(equip(save,'tech',key),false)
    assert.deepEqual(save,last)
    for(const prior of before){
      const now=outfit(save,prior.key)
      if(prior.key!==save.ship){
        assert.deepEqual(now,prior)
        continue
      }
      const changes={drive:['speed','turn'],armor:['hp'],field:['shield']}
      for(const field of changes[key])assert.ok(now[field]>prior[field])
    }
  }
  assert.equal(save.fund,overhaul(yard.at(-1),save).total)
})

test('only an available victory pays, once per battle, and replay leaves the next route unlocked',()=>{
  const save=campaign()
  assert.equal(initial(save).index,0)
  assert.throws(()=>battleFor(save,-1))
  assert.throws(()=>battleFor(save,systems.length))
  for(let i=0;i<systems.length;i++){
    const balance=save.credits,first=rewardFor(save,i)
    if(i+1<systems.length){
      assert.throws(()=>battleFor(save,i+1))
      assert.equal(settle(save,{done:'won',index:i+1}),0)
    }
    const battle=battleFor(save,i)
    assert.equal(settle(save,battle),0)
    assert.equal(settle(save,{...battle,done:'lost'}),0)
    battle.done='won'
    assert.equal(settle(save,battle),first)
    assert.equal(settle(save,battle),0)
    assert.equal(save.credits,balance+first)
    assert.equal(save.cleared,i+1)
    const repeat=rewardFor(save,i)
    assert.ok(repeat>0&&repeat<first)
    assert.equal(settle(save,{index:i,done:'won'}),repeat)
    assert.equal(save.cleared,i+1)
    assert.equal(initial(save).index,(i+1)%systems.length)
    assert.equal(initial(save).tour,i===systems.length-1?1:0)
  }
  assert.equal(save.wins,systems.length*2)
})

test('port controls follow affordability and route locks, and neither arrival nor pause accepts fire orders',()=>{
  const save=campaign({credits:0}),state=initial(save)
  const {action,advance}=createMission({state,draw(){},notify(){},modal:key=>{state.dialog=key},
    stage:{lens:{cinema:false}},audio:{pause(){},play(){}}})
  action('view','hangar')
  action('preview',yard.find(s=>s.price>0).key)
  assert.ok(dom(port(state)).querySelector<HTMLButtonElement>('[data-sf=ship]').disabled)
  action('view','refit')
  for(const tab of ['arm','core','tech']){
    action('tab',tab)
    const query=tab==='arm'?'[data-sf=install][data-value$="/1"]':'[data-sf='+tab+']'
    const offers=[...dom(port(state)).querySelectorAll<HTMLButtonElement>(query)]
    assert.ok(offers.length&&offers.every(el=>el.disabled))
  }
  action('view','map')
  action('system','1')
  assert.ok(dom(port(state)).querySelector<HTMLButtonElement>('[data-sf=launch]').disabled)
  action('launch')
  assert.equal(state.battle,null)
  action('system','0')
  assert.equal(dom(port(state)).querySelector<HTMLButtonElement>('[data-sf=launch]').disabled,false)
  action('launch')
  assert.equal(state.view,'departure')
  advance(4.81)
  const {battle}=state
  const untouched=structuredClone(battle)
  action('scan')
  action('fire','0')
  assert.deepEqual(battle,untouched)
  advance(state.intro)
  action('pause')
  action('scan')
  assert.deepEqual(battle,untouched)
  action('dismiss')
  action('scan')
  assert.equal(battle.units[0].scan,0)
  battle.units[1].shields=false
  action('scan')
  assert.equal(battle.units[0].scan,0,'an unshielded contact still needs to be selected')
  action('nextTarget')
  battle.units[1].shields=true
  action('scan')
  assert.equal(battle.units[0].scan,0,'selection cannot bypass a shield')
  battle.units[1].shields=false
  action('scan')
  assert.ok(battle.units[0].scan>0)
})

test('all forward arcs and both broadside arcs include their own limits and reject shots beyond them',()=>{
  for(const gun of Object.values(weapons).flat()){
    const broadside=gun.key==='broadside',half=gun.arc*degrees/2
    for(const center of broadside?[-Math.PI/2,Math.PI/2]:[0]){
      assert.ok(firingLine(gun,center))
      for(const sign of [-1,1]){
        assert.ok(firingLine(gun,center+half*sign))
        assert.ok(!firingLine(gun,center+(half+.001)*sign))
      }
    }
    assert.equal(firingLine(gun,0),!broadside)
    assert.equal(firingLine(gun,Math.PI),false)
  }
  near(bearing({x:0,z:0,heading:Math.PI-.1},{x:-1,z:-Math.tan(.1)}),.2)
})

test('torpedoes need clearance, a valid bearing, energy and a reloaded bank',()=>{
  const gun=weapons.torpedo[0]
  assert.ok(gun.min>0&&gun.range>gun.min)
  const unit={x:0,z:0,heading:0,wait:{torpedo:0},energy:gun.energy}
  const target={x:gun.min-.01,z:0,hp:1}
  const issue=()=>obstruction(unit,target,gun)
  assert.equal(issue(),'near')
  target.x=gun.min;assert.equal(issue(),'')
  target.x=gun.range;assert.equal(issue(),'')
  target.x+=.01;assert.equal(issue(),'far')
  target.x=-gun.range;assert.equal(issue(),'turn')
  unit.heading=Math.PI
  unit.wait.torpedo=.1;assert.equal(issue(),'reload')
  unit.wait.torpedo=0
  unit.energy=0;assert.equal(issue(),'power')
  target.hp=0;assert.equal(issue(),'noTarget')
})

test('a shield hit uses exactly one of six local sectors, then spills only residual damage through the breach',()=>{
  const {units:[hero]}=sortie()
  const gun=hero.spec.loadout[0],step=Math.PI/3
  hero.heading=Math.PI-.29
  assert.equal(hero.sectors.length,6)
  for(let i=0;i<6;i++){
    for(const offset of [-.499,.499])assert.equal(sectorAt((i+offset)*step),i)
    const a=hero.heading+i*step,from={x:hero.x+5*Math.cos(a),z:hero.z+5*Math.sin(a)}
    assert.equal(facing(hero,from),i)
    hero.sectors.fill(gun.shield*1.5)
    hero.hp=gun.hull*3
    const blocked=impact(hero,from,gun,1)
    assert.equal(blocked.damage,0)
    assert.equal(blocked.broken,false)
    const breach=impact(hero,from,gun,1)
    assert.ok(breach.broken&&breach.shield)
    near(breach.damage,gun.hull*.5)
    near(hero.sectors[i],0)
    assert.ok(hero.sectors.every((value,k)=>k===i||value===gun.shield*1.5))
    const bare=impact(hero,from,gun,1)
    assert.equal(bare.shield,false)
    near(bare.damage,gun.hull)
  }
})

test('shield and scan buttons enforce the same limits as simulation commands',()=>{
  const battle=sortie(),hero=battle.units[0],enemy=battle.units[1]
  const root=dom(bridge(battle)),refresh=()=>updateBridge(root,{battle,slot:0,intro:0},false)
  const scan=root.querySelector<HTMLButtonElement>('[data-sf=scan]'),sectors=[...root.querySelectorAll<HTMLButtonElement>('[data-sf=reinforce]')]
  assert.equal(sectors.length,6)
  const check=(scanDisabled,sectorDisabled)=>{
    refresh()
    assert.equal(scan.disabled,scanDisabled)
    assert.ok(sectors.every(el=>el.disabled===sectorDisabled))
  }
  const energy=hero.energy
  hero.energy=0;check(true,true)
  assert.equal(command(battle,'scan'),false)
  assert.equal(command(battle,'reinforce',0),false)
  hero.energy=energy;check(true,false)
  assert.equal(command(battle,'scan'),false)
  enemy.sectors[facing(enemy,hero)]=0
  check(false,false)
  for(const id of [-1,.5,6])assert.equal(command(battle,'reinforce',id),false)
  hero.sectors[1]=0
  assert.ok(command(battle,'reinforce',1))
  assert.ok(hero.sectors[1]>0&&hero.energy<energy)
  check(false,true)
  assert.equal(command(battle,'reinforce',0),false)
  assert.ok(command(battle,'scan'))
  assert.ok(hero.scan>0&&enemy.scanned>0)
  check(true,true)
  assert.equal(command(battle,'scan'),false)
  enemy.shields=false
  const gun=hero.spec.loadout[0]
  assert.ok(impact(enemy,hero,gun,1).damage>gun.hull)
  powerTick(enemy,enemy.scanned+.1)
  near(impact(enemy,hero,gun,1).damage,gun.hull)
  powerTick(hero,Math.max(hero.boost,hero.scan)+.1)
  check(false,false)
  assert.ok(command(battle,'shields'))
  check(false,true)
  assert.equal(command(battle,'shields'),false)
  assert.equal(command(battle,'reinforce',1),false)
  powerTick(hero,hero.warm+.1)
  assert.ok(command(battle,'shields'))
  check(false,false)
})

test('alert priorities favor speed, shield recovery or reload without generating excess energy',()=>{
  const modes:Record<string,{speed:number,shield:number,delay:number}>={}
  for(const alert of Object.keys(configs)){
    const battle=sortie(),ship=battle.units[0]
    assert.equal(command(battle,'alert','missing'),false)
    assert.ok(command(battle,'alert',alert))
    assert.ok(command(battle,'speed',1))
    navigate(battle,.08)
    ship.sectors.fill(0)
    ship.cool[1]=1
    powerTick(ship,.1)
    assert.equal(ship.sectors[1],0)
    modes[alert]={speed:ship.velocity,shield:ship.sectors[0],delay:cycle(ship,ship.spec.loadout[0])}
    ship.shields=false
    powerTick(ship,1)
    assert.equal(ship.sectors[1],0)
    assert.ok(ship.energy<=ship.spec.capacity)
    ship.energy=0;ship.shields=true
    for(let i=0;i<100;i++){
      powerTick(ship,.1)
      assert.ok(ship.energy>=0&&ship.energy<=ship.spec.capacity)
      assert.ok(ship.sectors.every(p=>p>=0&&p<=ship.spec.shield))
    }
  }
  const {red,green,yellow}=modes
  assert.ok(green.speed>red.speed&&green.speed>yellow.speed)
  assert.ok(yellow.shield>green.shield&&yellow.shield>red.shield)
  assert.ok(red.delay<green.delay&&red.delay<yellow.delay)
})

test('an accepted manual shot consumes energy once, lands after flight and stops combat on the final kill',()=>{
  const battle=sortie(),[hero,foe]=battle.units,gun=hero.spec.loadout[0]
  Object.assign(hero,{x:0,z:0,heading:0})
  Object.assign(foe,{x:(gun.min+gun.range)/2,z:0,shields:false,hp:gun.hull*.01})
  const balance=hero.energy
  assert.equal(command(battle,'fire',hero.spec.loadout.length),false)
  assert.ok(command(battle,'fire',0))
  assert.equal(command(battle,'fire',0),false)
  near(hero.energy,balance-gun.energy)
  const shot=battle.events[0]
  assert.equal(shot.type,'shot')
  assert.equal(shot.id,gun.fx)
  assert.ok(Number.isFinite(shot.flight)&&shot.flight>0)
  const frames=Math.ceil(shot.flight*60)
  for(let i=0;i<frames&&battle.time+1/60<shot.flight;i++)tick(battle,1/60)
  assert.equal(battle.events.some(e=>e.type==='hit'),false)
  tick(battle,1/60)
  const hit=battle.events.find(e=>e.type==='hit')
  assert.equal(hit.serial,shot.serial)
  assert.equal(hit.target,shot.target)
  assert.equal(battle.done,'won')
  assert.equal(command(battle,'auto'),false)
  assert.equal(battle.pending.length,0)
  const n=battle.events.length
  tick(battle,1/60)
  assert.equal(battle.events.length,n)
})

test('course, speed, target cycling and broadside mode reject invalid orders and skip a defeated enemy',()=>{
  const index=systems.findIndex(s=>s.foes.length>=2)
  const battle=sortie(index),hero=battle.units[0]
  for(const n of [NaN,Infinity]){
    assert.equal(command(battle,'speed',n),false)
    assert.equal(command(battle,'course',n),false)
  }
  command(battle,'speed',-1);assert.equal(hero.throttle,0)
  command(battle,'speed',2);assert.equal(hero.throttle,1)
  assert.equal(command(battle,'target',0),false)
  assert.equal(command(battle,'target',battle.units.length),false)
  assert.ok(command(battle,'next'))
  assert.equal(battle.target,2)
  battle.units[1].hp=0
  assert.equal(command(battle,'target',1),false)
  command(battle,'next');assert.notEqual(battle.target,1)
  for(const row of yard){
    const scene=sortie(0,row.key)
    assert.equal(command(scene,'flank'),row.arms.includes('broadside'))
    assert.ok(command(scene,'course',.5))
    assert.ok(!scene.broadside&&!scene.cruise)
    assert.ok(command(scene,'track'))
    assert.ok(scene.cruise&&!scene.broadside&&scene.course===null)
  }
})
