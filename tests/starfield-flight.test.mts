import type {ScreenPoint} from '../src/core/frameTypes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign,equip,install,quote,settle} from '../src/starfield/campaign.js'
import {systems,weapons} from '../src/starfield/catalog.js'
import {distance,facing} from '../src/starfield/tactics.js'
import {lockWeapon,release} from '../src/starfield/targeting.js'
import {director} from '../src/starfield/camera.js'

test('a frigate refit funds a carrier with nine fighters and point defense before Helion without replays',()=>{
  const upgrades=[['tech','armor'],['tech','field'],['tech','drive']]
  const journey=[[],[['ship','caldera']],[['core','capacitor']],upgrades,
    [['core','flux'],...upgrades],upgrades,[['ship','aerie'],['hangar',2],['flak',1]],
    [['core','flux'],['hangar',3],...upgrades,...upgrades]]
  const save=campaign()
  assert.equal(journey.length,systems.length)
  for(const [index,orders] of journey.entries()){
    for(const [category,key] of orders)assert.ok(equip(save,category,key),String(key))
    if(index===6)assert.ok(install(save,0,'sirocco'))
    assert.ok(quote(save,'ship','meridian')>save.credits)
    const battle=battleFor(save,index),hero=battle.units[0]
    command(battle,'alert','red')
    assert.ok(command(battle,'track'))
    for(let n=0;n<60*90&&!battle.done;n++){
      const target=battle.units[battle.target]
      if(n%12===0){
        if(!hero.scan&&target.scanned<.96&&distance(hero,target)<=39)command(battle,'scan')
        const sector=facing(hero,target)
        if(hero.energy>33&&hero.sectors[sector]<hero.spec.shield*.63)command(battle,'reinforce',sector)
      }
      tick(battle,1/60)
      battle.events.length=0
    }
    assert.equal(battle.done,'won',systems[index].name)
    assert.ok(settle(save,battle)>0)
  }
  assert.equal(save.wins,systems.length)
  assert.equal(save.cleared,systems.length)
  assert.equal(save.ship,'aerie')
  assert.equal(save.hangar,3)
})

test('a heavy battery commits to its predicted path, charges energy on release and respects its firing cone',()=>{
  const gun=weapons.rail[0]
  function setup(){
    const battle=battleFor(campaign({cleared:2}),2),[hero,foe]=battle.units
    hero.velocity=0
    assert.ok(lockWeapon(battle,foe,hero,gun))
    return {hero,foe}
  }
  const {hero,foe}=setup()
  const energy=foe.energy
  assert.ok(foe.lock.at>1)
  hero.z+=hero.radius*3
  const solution=release(foe,hero,foe.lock.at)
  assert.ok(solution.endpoint)
  assert.ok(Math.abs(solution.endpoint.z)<.001)
  assert.ok(solution.endpoint.x<hero.x)
  assert.equal(foe.energy,energy-gun.energy)
  assert.equal(foe.lock,null)
  const steady=setup()
  assert.equal(release(steady.foe,steady.hero,steady.foe.lock.at).endpoint,null)
  const lost=setup()
  lost.foe.heading+=Math.PI/2
  assert.equal(release(lost.foe,lost.hero,lost.foe.lock.at),null)
  assert.equal(lost.foe.energy,energy)
})

test('a fast lateral turn lets a fighter clear the telegraphed rail shot without receiving a hit',()=>{
  const battle=battleFor(campaign({cleared:2,auto:false}),2),[hero,foe]=battle.units
  // The target dodges a locked shot in open space. A blocked firing run
  // would turn the gunner away before the lock can even start.
  battle.rocks=[]
  let miss,foundHit=false
  for(let n=0;n<360;n++){
    if(foe.lock&&!miss){command(battle,'course',Math.PI/2);command(battle,'speed',1)}
    tick(battle,1/60)
    for(const event of battle.events){
      if(event.type==='shot'&&event.weapon==='rail'&&event.miss)miss=event
      if(miss&&event.serial===miss.serial&&event.type==='hit')foundHit=true
    }
    battle.events.length=0
  }
  assert.ok(miss)
  assert.ok(battle.time>miss.time+miss.flight)
  assert.ok(hero.hp>0)
  assert.equal(foundHit,false)
})

test('tactical framing includes escorts above the controls, with a reversible course projection',()=>{
  const lens=director(),pos:ScreenPoint={}
  lens.chart()
  const battle=battleFor(campaign({ships:['meridian'],ship:'meridian',cleared:7}),7)
  for(const [width,height,top,bottom] of [[1920,1080,110,220],[1280,720,92,170],[390,840,70,230]]){
    lens.resize(width,height,{x:0,y:top,width,height:height-top-bottom})
    lens.tactical(battle,1/60,0)
    for(const unit of battle.units){
      for(const [x,z] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const px=unit.x+unit.radius*x,pz=unit.z+unit.radius*z
        lens.project(px,0,pz,pos)
        assert.ok(pos.visible&&pos.y>top&&pos.y<height-bottom)
        assert.ok(pos.x>0&&pos.x<width)
        const point=lens.world(pos.x,pos.y)
        assert.ok(Math.hypot(point.x-px,point.z-pz)<.0001)
      }
    }
  }
})
