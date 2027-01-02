import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRun} from '../src/survival/simulation.js'
import {PASSIVES,WEAPONS,UPGRADE_TIERS} from '../src/survival/data.js'
import {skillChoice,movementChoices,ultimateChoices} from '../src/survival/upgrades.js'
import {createPreview} from '../src/survival/preview.js'
import {createGiftFx} from '../src/survival/giftFx.js'
import {previewDescription} from '../src/survival/screens.js'

const rare=UPGRADE_TIERS.rare
const heroes=['knight','mage','ranger','witch']

test('each passive previews its own stat effect without any cast, attack, or target',()=>{
  const parent=new T.Group(),fx=createGiftFx(parent)
  for(const heroId of heroes){
    const r=createRun({heroId})
    const before=r.hp
    for(const id of Object.keys(PASSIVES)){
      const option=skillChoice(r,id,rare)
      const demo=createPreview(r,option,{})
      assert.equal(demo.id,id)
      for(let f=0;f<105;f++){
        demo.step(1/30)
        const state=demo.run
        assert.equal(state.gift,id)
        assert.deepEqual(state.weapons,{})
        assert.equal(state.enemies.length,0)
        assert.equal(!!(state.cast||state.basic||state.reap.active||state.dash),false)
        assert.equal(state.swings.length+state.needles.length+state.shieldHits,0)
        assert.equal(state.passives[id],1)
        if(f%25===0){
          fx.sync(state,f%3)
          let visible=0
          parent.traverseVisible((mesh:RenderNode)=>{
            if(!mesh.isInstancedMesh)return
            visible+=mesh.count
            assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
          })
          assert.ok(visible>0,id)
        }
      }
      if(id==='vital_heart'){
        assert.equal(demo.run.stats.maxHp,r.maxHp+2)
        assert.ok(Math.abs(demo.run.stats.hpRegen-r.stats.hpRegen-.08)<1e-6)
        const text=previewDescription(r,option)
        assert.match(text,/Max HP/)
        assert.match(text,/HP Regen/)
      }
    }
    assert.equal(r.hp,before)
    assert.deepEqual(r.passives,{})
    assert.equal(r.elapsed,0)
  }
  fx.dispose()
  assert.equal(parent.children.length,0)
})

test('weapon, dash and ultimate rewards demonstrate only their selected skill for every hero',()=>{
  for(const heroId of heroes){
    const r=createRun({heroId})
    for(const id of Object.keys(WEAPONS)){
      const option=skillChoice(r,id,rare)
      const demo=createPreview(r,option,{})
      assert.deepEqual(Object.keys(demo.run.weapons),[id])
      assert.equal(demo.run.profiles[id].level,option.nextLevel)
      for(let f=0;f<90;f++){
        demo.step(1/45)
        if(r.hero.startWeapon!==id)assert.equal(demo.run.basic,null)
      }
    }
    const dash=createPreview(r,movementChoices(r,rare)[0],{})
    assert.equal(dash.run.dashLevel,2)
    assert.deepEqual(dash.run.weapons,{})
    for(const choice of ultimateChoices({...r,spells:['angel','pillar','meteors','gravity']},rare)){
      const demo=createPreview(r,choice,{})
      for(let f=0;f<33;f++)demo.step(1/60)
      assert.equal(demo.run.cast.id,choice.id)
      assert.deepEqual(demo.run.weapons,{})
    }
  }
})
