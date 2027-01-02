import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {Group} from 'three'
import {battleFor} from '../src/starfield/battle.js'
import {bridge,updateBridge} from '../src/starfield/bridge.js'
import {campaign,equip,install} from '../src/starfield/campaign.js'
import {launchIssue,outfit} from '../src/starfield/catalog.js'
import {pilot} from '../src/starfield/flight.js'
import {formation,portModelKey} from '../src/starfield/formation.js'
import {gunRange} from '../src/starfield/instruments.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {port} from '../src/starfield/port.js'

function yard(save){
  const state=initial(save)
  const {action}=createMission({state,draw(){},notify(){},audio:{play(){},pause(){}}})
  const render=()=>parseHTML('<main>'+port(state)+'</main>').document
  return {state,action,render}
}

test('none of the active batteries can discharge until the yard fits a viable generator',()=>{
  const save=campaign({ship:'rampart',ships:['rampart'],cleared:8,patrol:504,credits:1e6,core:'arc'})
  for(const gun of outfit(save).loadout)assert.ok(install(save,gun.slot,null))
  assert.equal(launchIssue(outfit(save)),'needGun')
  assert.ok(install(save,1,'vulcan',1))
  assert.equal(launchIssue(outfit(save)),'weakCore')
  const {state,action,render}=yard(save)
  action('proceed')
  assert.equal(state.view,'refit')
  assert.equal(state.tab,'core')
  assert.equal(state.battle,null)
  assert.ok(render().querySelector<HTMLButtonElement>('[data-sf=proceed]').disabled)
  action('core','stellar')
  assert.equal(launchIssue(outfit(save)),'')
  assert.ok(!render().querySelector<HTMLButtonElement>('[data-sf=proceed]').disabled)
  action('proceed')
  assert.equal(state.view,'departure')
})

test('the range opens on the fitted mark, retains an explicit demo and follows a different socket',()=>{
  const save=campaign({revision:2,unlocked:{beam:1},fitted:{beam:1},racks:{shrike:['pulse','beam']},grades:{shrike:[0,1]}})
  const {action,render}=yard(save)
  const sample=()=>{
    const {weapon,grade}=render().querySelector<HTMLElement>('[data-range-sample]').dataset
    return [weapon,grade]
  }
  action('view','refit')
  assert.deepEqual(sample(),['beam','1'])
  action('demo',0)
  assert.deepEqual(sample(),['beam','0'])
  action('rack',1)
  assert.deepEqual(sample(),['pulse','0'])
  action('rack',0)
  assert.deepEqual(sample(),['beam','1'])
  action('bank','rook')
  assert.deepEqual(sample(),['rook','0'])
  action('bank','beam')
  assert.deepEqual(sample(),['beam','1'])
  assert.deepEqual(save.grades.shrike,[1,0])
})

test('changing scanned contacts of the same class refreshes count, mark and range',()=>{
  const save=campaign({cleared:8,patrol:504}),battle=battleFor(save,3,7)
  const state={...initial(save),view:'battle',battle}
  const {document}=parseHTML('<main>'+bridge(battle)+'</main>')
  const root=document.querySelector('main'),target=root.querySelector<HTMLElement>('.sf-telemetry')
  let previous
  for(const id of [2,3,2]){
    const foe=battle.units[id]
    battle.target=id
    foe.scanned=8
    updateBridge(root,state,false)
    const buttons=target.querySelectorAll('[data-sf=selectGun]')
    assert.equal(target.dataset.key,'thresher')
    assert.equal(target.dataset.contact,String(id))
    assert.equal(buttons.length,id===2?1:2)
    assert.ok((buttons[0] as HTMLElement).title.includes(gunRange(foe.spec.loadout[0])+' km'))
    const key=target.querySelector<HTMLElement>('[data-sf=cycleGun]').dataset.value
    assert.notEqual(key,previous)
    previous=key
  }
})

test('point defense changes the docked mesh only on installation or removal',()=>{
  const save=campaign({credits:1e5})
  const inspect=()=>{
    const spec=outfit(save),actor=formation(new Group(),[pilot(spec,0,0)],0)
    try{
      const count=actor.root.getObjectByName('Point defense')?.count??0
      return {id:portModelKey(spec),count}
    }finally{actor.dispose()}
  }
  const bare=inspect()
  assert.equal(bare.count,0)
  assert.ok(equip(save,'flak',1))
  const armed=inspect()
  assert.equal(armed.count,3)
  assert.notEqual(bare.id,armed.id)
  assert.ok(equip(save,'flak',2))
  assert.deepEqual(inspect(),armed)
  assert.ok(equip(save,'flak',0))
  assert.deepEqual(inspect(),bare)
})
