import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {levelUp,choose,rebuild} from '../src/survival/progression.js'
import {localChoice,previewBuild} from '../src/survival/upgrades.js'
import {createPreview} from '../src/survival/preview.js'
import {UPGRADE_TIERS} from '../src/survival/data.js'
import {STARTER_ATTACKS} from '../src/survival/spellbook.js'
import {hurt} from '../src/survival/damage.js'
import {spawnEnemy} from '../src/survival/entities.js'

test('the first two levels rotate through the three starting weapons with Blink and Aegis available immediately',()=>{
  for(const heroId of ['knight','mage','ranger']){
    for(let seed=1;seed<=80;seed++){
      const r=createRun({heroId,seed,arena:false})
      if(seed===1)r.draftRng=()=>0
      const first=levelUp(r)
      assert.equal(first.length,3)
      assert.ok(STARTER_ATTACKS.includes(first[0].id))
      assert.notEqual(first[0].id,r.hero.startWeapon)
      assert.equal(first[1].id,'dash')
      assert.equal(first[1].nextLevel,2)
      assert.equal(first[2].id,'shield_parry')
      assert.equal(choose(r,seed%3),true)
      r.discoveryRng=()=>.99
      const second=levelUp(r)
      const weapon=second.find(c=>STARTER_ATTACKS.includes(c.id))
      assert.deepEqual(new Set([r.hero.startWeapon,first[0].id,weapon.id]),new Set(STARTER_ATTACKS))
      if(seed===1)assert.ok(second.some(c=>c.id==='echo_duplicator'))
    }
  }
})

function guard(){
  const r=createRun({arena:false,seed:14})
  r.weapons.shield_parry=3
  rebuild(r)
  r.invuln=0
  r.stats.critChance=0
  return r
}

const boost=(r,field)=>localChoice(r,'shield_parry',field,UPGRADE_TIERS.common)

test('Aegis modifications change real recovery, burst impulse or counter damage separately',()=>{
  const r=guard(),p=r.profiles.shield_parry
  for(const [field,key] of [['repair','cooldown'],['repulse','breakForce'],['reprisal','damage']]){
    const next=previewBuild(r,boost(r,field)).profiles.shield_parry
    for(const k of ['cooldown','breakForce','damage']){
      if(k!==key)assert.equal(next[k],p[k])
      else assert.ok(k==='cooldown'?next[k]<p[k]:next[k]>p[k])
    }
  }
  function breakShell(enhanced){
    const run=guard()
    if(enhanced){
      run.tuning.shield_parry={repulse:.47}
      rebuild(run)
    }
    run.stats.critChance=0
    run.shieldHits=1
    const e=spawnEnemy(run,'zombie',2.45,0)
    assert.equal(hurt(run,2,'Orb',1,0,null,true),'broken')
    return e.kx
  }
  assert.ok(breakShell(true)>breakShell(false))
})

test('the three shield previews show a refill, burst or reflection in the first loop, without consuming a live charge',()=>{
  const r=guard()
  for(const field of ['repair','repulse','reprisal']){
    const demo=createPreview(r,boost(r,field),{})
    let restored=false,reflected=false
    const original=demo.run.shieldHits
    for(let i=0;i<195;i++){
      demo.step(1/60)
      restored||=demo.run.shieldHits>original
      reflected||=demo.run.enemyOrbs.some(p=>p.reflected)
    }
    assert.ok(demo.run.blocks>0,field)
    if(field==='repair')assert.ok(restored)
    if(field==='repulse')assert.ok(demo.run.score.shield_parry.hits>=2)
    if(field==='reprisal')assert.ok(reflected&&demo.run.score.shield_parry.hits>=1)
  }
  assert.equal(r.shieldHits,4)
  assert.equal(r.shieldCd,0)
  assert.equal(r.blocks,0)
})
