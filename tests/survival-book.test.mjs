import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {debut,records,species} from '../src/survival/bestiary.js'
import {ENEMIES} from '../src/survival/data.js'
import {fieldGuide} from '../src/survival/fieldGuide.js'
import {hit} from '../src/survival/damage.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {ICONS} from '../src/survival/icons.js'
import {moves} from '../src/survival/patterns.js'
import {createRun} from '../src/survival/simulation.js'
import {createSpecimen} from '../src/survival/specimen.js'
import {loadSurvivalSave,resetSurvivalSave,settleRun} from '../src/survival/storage.js'

test('all specimens are discoverable, rotate independently and use actual debut stats',()=>{
  const source=createRun({heroId:'ranger'})
  const saved=structuredClone(source.bestiary)
  for(const enemy of species){
    const first=debut(enemy),def=ENEMIES[enemy]
    assert.ok(ICONS[enemy])
    const guide=parseHTML(fieldGuide(saved,enemy,null,'Heroes')).document
    assert.equal(guide.querySelector('.svIdentity h2').textContent,def.name)
    assert.equal(guide.querySelectorAll('.svSpecies').length,species.length)
    assert.deepEqual([...guide.querySelectorAll('.svMoves button')].map(e=>e.textContent),
      first.actions.map(name=>moves[name]))
    const scene=createSpecimen(source,{enemy},{})
    const specimen=scene.run.specimen
    assert.equal(specimen.hp,first.hp)
    assert.equal(specimen.speed,first.speed)
    assert.ok(scene.distance>0)
    scene.rotate(1.23)
    scene.step(.1)
    assert.equal(specimen.turn,1.23)
    assert.equal(scene.run.hero.id,'ranger')
    assert.equal(scene.run.enemies.length,1)
  }
  assert.deepEqual(source.bestiary,saved)
})

test('every demonstration fires the selected move, including phase two of the Count',()=>{
  const source=createRun()
  for(const enemy of species){
    for(const action of debut(enemy).actions){
      const scene=createSpecimen(source,{enemy,action},{})
      const r=scene.run,e=r.enemies[0]
      let witnessed=false
      for(let f=0;f<180;f++){
        scene.step(1/60)
        if(action==='orb')witnessed||=r.enemyOrbs.length>0
        else if(action==='chase')witnessed||=Math.hypot(e.x,e.z)<1.9
        else if(action==='split')witnessed||=r.enemies.some(m=>m.archetype==='mini_slime')
        else witnessed||=e.action===action&&e.windup>0
      }
      assert.ok(witnessed,enemy+' · '+action)
      assert.deepEqual(r.bestiary,{})
      const {document}=parseHTML(fieldGuide({},enemy,action,'Resume'))
      assert.equal(document.querySelector('.svMoves [aria-pressed=true]').textContent,moves[action])
      assert.ok(!document.querySelector('.svCounter').textContent.includes('undefined'))
    }
  }
  assert.equal(source.elapsed,0)
  assert.equal(source.kills,0)
})

test('seen, defeated and new flags merge once even after a retreat and ignore practice',()=>{
  resetSurvivalSave()
  const run=createRun(),bat=run.enemies[0]
  hit(run,bat,'slash',20,1,1)
  spawnEnemy(run,'bat',3,2)
  run.bestiary.bat.read=true
  const tally=records({},run)
  assert.deepEqual(tally.bat,{seen:2,kills:1,read:true})
  const save=settleRun(run)
  assert.deepEqual(save.bestiary,tally)
  assert.deepEqual(records(save.bestiary,run),tally)
  const trial=createRun()
  trial.practice=true
  spawnEnemy(trial,'boss_count',3,2)
  assert.deepEqual(records(save.bestiary,trial),tally)
  settleRun(trial)
  assert.deepEqual(loadSurvivalSave().bestiary,tally)
  assert.deepEqual(records({fake:{seen:37},slime:{seen:-1},zombie:{seen:2,kills:55}}),
    {zombie:{seen:2,kills:2,read:false}})
  resetSurvivalSave()
  assert.deepEqual(loadSurvivalSave().bestiary,{})
})
