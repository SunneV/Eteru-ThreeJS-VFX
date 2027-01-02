import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {ULTIMATES,UPGRADE_TIERS} from '../src/survival/data.js'
import {restoreCharge} from '../src/survival/damage.js'
import {spawnPickup} from '../src/survival/entities.js'
import {applyUpgradeChoice,previewBuild,ultimateChoices} from '../src/survival/upgrades.js'
import {rollLevelUpChoices} from '../src/survival/rewards.js'
import {levelUp,choose,gather,rebuild} from '../src/survival/progression.js'
import {triggerUltimate} from '../src/survival/ultimate.js'
import {lobby,draft,previewDescription,rewardBadge} from '../src/survival/screens.js'
import {defaultSurvivalSave} from '../src/survival/storage.js'
import {rankedSkills} from '../src/survival/buildScreen.js'

test('all four heroes need to earn an ultimate in each run, even with Dawn seal',()=>{
  for(const heroId of ['knight','mage','ranger','witch']){
    const run=createRun({heroId,relic:'crown',spells:['angel']})
    const html=lobby({...defaultSurvivalSave(),ultimateId:'pillar'},run)
    assert.doesNotMatch(html,/school\/|Choose your ultimate|undefined/)
    assert.equal(run.ultimateId,null)
    assert.ok(!rankedSkills(run).includes('ultimate'))
    simulate(run,.05)
    restoreCharge(run,90)
    assert.equal(run.ultimaCharge,0)
    run.ultimaCharge=100
    assert.equal(triggerUltimate(run),false)
    run.ultimaCharge=0
    run.level=4
    const list=levelUp(run)
    assert.equal(list.filter(c=>c.target==='ultimate').length,1)
    const choice=list.find(c=>c.target==='ultimate')
    assert.equal(choice.rarity,'rare')
    assert.match(draft(run),/New ultimate/)
    assert.doesNotMatch(previewDescription(run,choice),/undefined|NaN/)
    const preview=previewBuild(run,choice)
    assert.equal(preview.profiles.ultimate.level,2)
    assert.equal(run.ultimateId,null)
    choose(run,list.indexOf(choice))
    assert.equal(run.ultimateLevel,2)
    assert.equal(run.ultimateId,choice.id)
    assert.equal(run.ultimaCharge,100)
    assert.ok(triggerUltimate(run))
    assert.equal(run.cast.id,choice.id)
  }
})

test('a seal discovers an unlocked Rare attack, and cannot replace a known attack',()=>{
  const seen=new Set()
  for(let seed=1;seed<42;seed++){
    const r=createRun({seed,spells:Object.keys(ULTIMATES)})
    const collect=()=>{spawnPickup(r,'ultima_seal',r.x,r.z);gather(r,.02)}
    collect()
    seen.add(r.ultimateId)
    assert.equal(r.profiles.ultimate.level,1)
    assert.equal(r.history.at(-1).rarity,'rare')
    r.ultimaCharge=3
    collect()
    assert.equal(r.ultimaCharge,100)
    assert.equal(r.history.length,1)
    const options=ultimateChoices(r,UPGRADE_TIERS.common)
    assert.equal(options.length,1)
    assert.equal(options[0].id,r.ultimateId)
    assert.equal(options[0].nextLevel,2)
    applyUpgradeChoice(r,options[0]);rebuild(r)
    assert.equal(r.profiles.ultimate.level,2)
    assert.equal(rewardBadge(options[0])[1],'Ultimate')
  }
  assert.deepEqual(seen,new Set(Object.keys(ULTIMATES)))
})

test('specific banishments and rarity floors hold for the whole draft',()=>{
  const run=createRun({spells:Object.keys(ULTIMATES)})
  run.level=5
  for(const key of Object.keys(ULTIMATES))if(key!=='pillar')run.banished.add('ultimate/'+key)
  for(let i=0;i<30;i++){
    const cards=rollLevelUpChoices(run,3,{rng:run.draftRng})
    const picks=cards.filter(c=>c.target==='ultimate')
    assert.equal(picks.length,1)
    assert.equal(picks[0].id,'pillar')
    assert.equal(picks[0].rarity,'rare')
  }
  run.banished.add('ultimate/pillar')
  spawnPickup(run,'ultima_seal',0,0)
  gather(run,.01)
  assert.equal(run.ultimateId,null)
  assert.equal(run.runCoins,25)
})
