import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {bridge,updateBridge} from '../src/starfield/bridge.js'
import {campaign} from '../src/starfield/campaign.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {guide,tutorial} from '../src/starfield/manual.js'
import {clockRate} from '../src/starfield/voyage.js'

function firstFlight(auto=true){
  const save=campaign({auto})
  const state=initial(save)
  const mission=createMission({state,draw(){},notify(){},modal:key=>{state.dialog=key},
    stage:{lens:{}},audio:{play(){},pause(){}}})
  mission.action('view','map')
  mission.action('launch')
  mission.advance(4.81)
  mission.advance(state.intro)
  mission.advance(.24)
  state.battle.events.length=0
  state.dialog='tutorial'
  return {...mission,state,save,battle:state.battle}
}

test('the first order is explicit and explained even when touch hides keyboard tips',()=>{
  const {document}=parseHTML('<main>'+tutorial()+guide({battle:{}})+'</main>')
  const option=document.querySelector('[data-sf=engage]')
  assert.ok(option?.textContent.includes('+'))
  assert.ok(document.querySelector('[data-sf=dismiss]'))
  const note=document.querySelector('.sf-pursuit p').textContent
  const lines=document.querySelectorAll('.sf-guide-content .sf-guide-row')
  assert.ok([...lines].some(el=>!el.closest('.sf-key-only,.sf-callout')&&el.textContent.includes(note)))
})

test('pursuit and auto fire clear the first contract on a single order at phone and desktop rates',()=>{
  for(const hz of [20,30,60,90,120]){
    const {state,action,advance,save,battle}=firstFlight(hz!==30)
    assert.equal(battle.units[0].spec.loadout.length,1)
    action('engage')
    assert.ok(save.briefed&&save.auto&&battle.cruise&&battle.auto&&battle.acquired)
    assert.equal(state.dialog,'')
    assert.ok(!state.showPursuit)
    const {document}=parseHTML('<main>'+bridge(battle)+'</main>')
    updateBridge(document.querySelector('main'),state,false)
    for(const id of ['track','auto'])assert.ok(document.querySelector('[data-sf='+id+'][aria-pressed=true]'))
    let first=Infinity
    for(let i=0;i<150*hz&&!battle.done;i++){
      advance(clockRate(state)/hz)
      if(!Number.isFinite(first)&&battle.events.some(e=>e.type==='hit'&&e.target===1))first=i/hz
      battle.events.length=0
    }
    assert.ok(first<20,'first hit after '+first+' s at '+hz+' Hz')
    assert.equal(battle.done,'won',hz+' Hz')
  }
})

test('taking the helm preserves manual fire and removes the suggestion on a course or speed order',()=>{
  for(const [name,value] of [['speed',.64],['course',.8],['stop'],['holdRange',0],['track']]){
    const {action,save,battle,state}=firstFlight(false)
    action('dismiss')
    assert.equal(save.briefed,true)
    assert.ok(!battle.auto&&!save.auto&&!battle.cruise)
    assert.ok(state.showPursuit)
    action('engage')
    assert.ok(!battle.auto&&!battle.cruise)
    action(name,value)
    assert.ok(!state.showPursuit)
    assert.equal(battle.cruise,name==='track'||name==='holdRange')
  }
})

test('manual navigation always interrupts the pursuit started from the briefing',()=>{
  for(const [name,value] of [['speed',.64],['course',.8],['stop'],['track']]){
    const {action,battle}=firstFlight()
    action('engage')
    action(name,value)
    assert.equal(battle.cruise,false)
    assert.equal(battle.auto,true)
  }
})
