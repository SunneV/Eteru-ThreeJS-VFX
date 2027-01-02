import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {buildScreen,rankedSkills} from '../src/survival/buildScreen.js'
import {HEROES,WEAPONS,ULTIMATES,UPGRADE_TIERS} from '../src/survival/data.js'
import {gather,levelUp,choose,rebuild} from '../src/survival/progression.js'
import {skillInfo} from '../src/survival/info.js'
import {localChoice} from '../src/survival/upgrades.js'
import {triggerUltimate} from '../src/survival/ultimate.js'
import {spawnChest} from '../src/survival/entities.js'

test('the first build opens on every hero, including movement and ultimates without evolution recipes',()=>{
  for(const hero of HEROES){
    const run=createRun({heroId:hero.id,ultimateId:'angel'})
    assert.equal(rankedSkills(run)[0],hero.startWeapon)
    for(const page of ['skills','attributes','history']){
      const html=buildScreen(run,page)
      assert.ok(html.includes('Your build'))
      assert.doesNotMatch(html,/undefined|NaN|Infinity/)
    }
    assert.ok(buildScreen(run,'skills','dash').includes('Next · Blink'))
    assert.ok(buildScreen(run,'skills','ultimate').includes('Boss damage'))
  }
})

test('rankings agree with effective damage, while evolution goals change as the build grows',()=>{
  const r=createRun({ultimateId:'angel'})
  r.weapons.bolt=3
  r.damage=400
  r.score={slash:{damage:100,hits:0,best:0,kills:0},bolt:{damage:300,hits:0,best:0,kills:0}}
  rebuild(r)
  assert.deepEqual(rankedSkills(r),['bolt','slash','ultimate','dash'])
  const html=buildScreen(r)
  assert.match(html,/Magic Arrow/)
  assert.match(html,/75%/)
  assert.match(html,/Find Soul Magnet/)
  r.passives.soul_magnet=1
  rebuild(r)
  assert.match(buildScreen(r),/Ready to draft · Starfall/)
  r.evolved.bolt=true
  rebuild(r)
  assert.match(buildScreen(r),/Awakened from Magic Arrow/)
  assert.doesNotMatch(buildScreen(r),/Find Soul Magnet/)
})

test('each skill lists its real timing and the log survives chest and draft changes',()=>{
  const r=createRun({arena:false,seed:3})
  for(const [id,def] of Object.entries(WEAPONS)){
    r.weapons[id]=def.maxLevel
    rebuild(r)
    const details=buildScreen(r,'skills',id)
    assert.ok(details.includes(def.name))
    const field=id==='shield_parry'?'One charge':id==='orbit'?'Hit interval':'Cooldown'
    assert.ok(details.includes(field+' <b>'+Number(r.profiles[id].cooldown.toFixed(2))+' s</b>'))
    assert.doesNotMatch(details,/undefined|NaN|Infinity/)
  }
  levelUp(r)
  r.modal.choices[0]=localChoice(r,'orb','count',UPGRADE_TIERS.rare)
  assert.equal(choose(r,0),true)
  assert.match(buildScreen(r,'history'),/Fire Orb · Adds one to this attack only/)
  for(const type of ['barrier','elite']){
    const c=spawnChest(r,type,0,0)
    c.barrierBroken=true
    gather(r,.01)
    assert.equal(c.opened,true)
  }
  const log=buildScreen(r,'history')
  assert.match(log,/Barrier chest/)
  assert.match(log,/Elite trophy/)
  assert.ok(log.indexOf('Elite trophy')<log.indexOf('Barrier chest'))
})

test('the ultimate readout uses cinematic seconds for the selected attack',()=>{
  for(const id of Object.keys(ULTIMATES)){
    const r=createRun({ultimateId:id})
    const info=skillInfo(r,'ultimate')
    r.ultimaCharge=100
    triggerUltimate(r)
    assert.equal(parseFloat(String(info.metrics.Impact)),Number(r.cast.impact.toFixed(2)))
    assert.equal(parseFloat(String(info.metrics.Film)),Number(r.cast.duration.toFixed(2)))
  }
})
