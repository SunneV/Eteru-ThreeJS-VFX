import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {beginApproach,trackedContact} from '../src/starfield/approach.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {bankStatus,repairTarget} from '../src/starfield/batteryStatus.js'
import {bridge,updateBridge} from '../src/starfield/bridge.js'
import {campaign} from '../src/starfield/campaign.js'
import {activityXP} from '../src/starfield/crew.js'
import {moduleHit,repairModules} from '../src/starfield/damage.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {message} from '../src/starfield/instruments.js'
import {cycle} from '../src/starfield/tactics.js'

function flight(){
  const save=campaign({cleared:7,racks:{shrike:['beam','pulse']}}),state=initial(save)
  const battle=battleFor(save,1)
  Object.assign(state,{view:'battle',battle})
  const {document}=parseHTML('<main>'+bridge(battle)+'</main>')
  const root=document.querySelector('main')
  const sync=()=>updateBridge(root,state,false)
  const {action}=createMission({state,audio:{play(){}}})
  return {state,action,battle,hero:battle.units[0],root,sync}
}

test('the three bridge stations keep the contact empty until a lock, an order, or sensor range',()=>{
  const {root,battle,sync,action}=flight()
  beginApproach(battle)
  sync()
  const scope=root.querySelector('.sf-telemetry')
  assert.deepEqual([...root.querySelector('.sf-console').children].map(el=>el.className.split(' ')[0]),
    ['sf-telemetry','sf-fire','sf-energy'])
  assert.equal(trackedContact(battle),null)
  assert.ok(scope.classList.contains('is-searching'))
  assert.equal(scope.querySelector('.sf-acquire strong').textContent,message('selectTarget'))
  assert.equal(scope.querySelector('.sf-target b').textContent,'')
  assert.equal(root.querySelectorAll('canvas[data-plan=deck]').length,1)
  assert.equal(root.querySelectorAll('.sf-watch .sf-post').length,5)
  action('nextTarget')
  sync()
  assert.equal(trackedContact(battle),battle.units[1])
  assert.ok(!scope.classList.contains('is-searching'))
  action('nextTarget')
  assert.equal(trackedContact(battle),battle.units[2])
  assert.ok(scope.querySelector('.sf-target b').textContent.includes('km'))
  assert.equal(command(battle,'target',0),false)
  for(const order of ['track','holdRange','target','automatic']){
    const leg=beginApproach(battleFor(campaign(),0))
    if(order==='automatic'){
      for(let i=0;i<500;i++)tick(leg,1/60)
    }else command(leg,order,order==='target'?1:0)
    assert.equal(trackedContact(leg),leg.units[1],order)
  }
})

test('timer, selected mount and emergency button follow the faulty circuit through recovery',()=>{
  const {root,state,battle,sync,hero,action}=flight()
  const [a,b]=hero.spec.loadout
  const quick=root.querySelector<HTMLElement>('.sf-quick')
  sync()
  assert.ok(quick.hidden)
  hero.wait[a.id]=cycle(hero,a)*.25
  const first=bankStatus(hero,a,battle.time)
  assert.equal(first.loaded,.75)
  assert.equal(first.repair,null)
  hero.gate=battle.time+cycle(hero,a)*.5
  assert.equal(bankStatus(hero,a,battle.time).loaded,.5)
  assert.equal(moduleHit(hero,{side:1,damage:hero.spec.hp*.12}),b.id)
  battle.practice.faults++
  assert.equal(activityXP(battle).repair,0)
  const before=bankStatus(hero,b,battle.time)
  assert.equal(before.loaded,0)
  sync()
  assert.ok(!quick.hidden)
  assert.equal(quick.dataset.value,b.id)
  action('quickRepair',quick.dataset.value)
  sync()
  assert.equal(state.systems,false)
  assert.equal(hero.repair.focus,b.id)
  assert.equal(quick.getAttribute('aria-pressed'),'true')
  const boosted=bankStatus(hero,b,battle.time)
  assert.ok(Math.abs(before.repair.seconds/boosted.repair.seconds-1.6)<1e-8)
  repairModules(hero,boosted.repair.seconds*.5)
  assert.ok(Math.abs(bankStatus(hero,b,battle.time).loaded-.5)<1e-8)
  assert.equal(activityXP(battle).repair,3)
  hero.faults[a.id]=1
  assert.equal(repairTarget(hero,0),a.id)
  assert.equal(repairTarget(hero,1),b.id)
  repairModules(hero,boosted.repair.seconds*.5)
  sync()
  assert.equal(activityXP(battle).repair,6)
  assert.equal(hero.repair.focus,null)
  assert.ok(quick.hidden)
  assert.equal(bankStatus(hero,b,battle.time).repair,null)
})

test('a failed reactor reduces actual net output and quick orders work with no spare parts',()=>{
  const {hero,root,sync,action}=flight()
  const value=()=>Number.parseFloat(root.querySelector('.sf-generator small').textContent)
  sync()
  const before=value()
  hero.repair.stock=hero.energy=0
  hero.faults.reactor=3
  sync()
  const row=root.querySelector('.sf-generator')
  assert.ok(row.classList.contains('sf-fault'))
  assert.ok(value()<before&&value()>0)
  const quick=root.querySelector<HTMLElement>('.sf-quick')
  assert.equal(quick.dataset.value,'reactor')
  action('quickRepair',quick.dataset.value)
  assert.equal(hero.repair.focus,'reactor')
  repairModules(hero,2)
  sync()
  assert.ok(quick.hidden)
  assert.equal(value(),before)
})
