import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import * as english from '../src/i18n/en/index.js'
import {languages} from '../src/i18n/languages.js'
import {formatNumber,setLanguage,t} from '../src/i18n/runtime.js'
import * as data from '../src/survival/data.js'
import {DASH_POWERS} from '../src/survival/dashPowers.js'
import {departments,FORGE,OATHS,RELICS} from '../src/survival/forge.js'
import {moves,phases} from '../src/survival/patterns.js'
import {skillInfo} from '../src/survival/info.js'
import {STAT_META} from '../src/survival/stats.js'
import {createRun} from '../src/survival/simulation.js'
import {choose,levelUp,rebuild} from '../src/survival/progression.js'
import {localChoice,movementChoices,skillChoice,slashChoice} from '../src/survival/upgrades.js'
import {createOverlayLabels,dashHint} from '../src/survival/hudLabels.js'
import {giftNote,giftTitle,metricName,needCoins} from '../src/survival/words.js'
import {screenState} from '../src/survival/screenState.js'
import {fieldGuide} from '../src/survival/fieldGuide.js'
import {defaultSurvivalSave} from '../src/survival/storage.js'
import * as screens from '../src/survival/screens.js'

function check(domain,values){
  const messages=new Set(Object.values(english[domain]))
  for(const text of values)assert.ok(messages.has(text),domain+' needs a key for '+text)
}

function fields(collection,keys){
  return Object.values(collection).flatMap(entry=>keys.map(key=>entry[key]))
}

test('new Survival catalog entries must have dictionary keys',()=>{
  check('survivalHeroes',fields(data.HEROES,['name','title','summary']))
  for(const group of [data.WEAPONS,data.ULTIMATES,data.DASH_LEVELS,data.ELEMENTS,
    data.GUARD_MODS,data.EVOLUTIONS,DASH_POWERS]){
    check('survivalSkills',fields(group,['name','description']))
  }
  check('survivalForge',[
    ...fields(departments,['label','note']),...fields(FORGE,['name']),
    ...fields(OATHS,['name','goal']),...fields(RELICS,['name','description'])
  ])
  check('survivalWorld',[
    ...fields(data.STAGES,['name','subtitle','summary','bossName']),...fields(data.ENEMIES,['name']),
    ...fields(data.WAVES,['label']),...Object.values(moves),...fields(phases,['name'])
  ])
  check('survivalItems',[
    ...fields(data.UPGRADE_TIERS,['label']),...fields(data.PASSIVES,['name','summary']),
    ...fields(data.CHEST_TYPES,['name','description']),...fields(data.BARRIER_BOOST_POOL,['label']),
    ...fields(data.PICKUP_CATEGORIES,['label']),...fields(data.SLASH_UPGRADES,['summary']),
    ...Object.keys(data.SLASH_UPGRADES).map(key=>slashChoice(key,data.UPGRADE_TIERS.common).title)
  ])
  check('survivalStats',fields(STAT_META,['label']))
  for(const hero of data.HEROES){
    const run=createRun({heroId:hero.id,arena:false,ultimateId:'gravity'})
    run.dashLevel=3
    run.dashPowers={aftershock:1,undertow:1,collapse:1}
    run.element='fire'
    run.evolved[hero.startWeapon]=true
    rebuild(run)
    for(const id of Object.keys(run.profiles)){
      check('survivalStats',Object.keys(skillInfo(run,id).metrics))
    }
  }
})

test('translated offers and run history keep skill IDs, progress and previous rewards',async()=>{
  const save=defaultSurvivalSave()
  const run=createRun({seed:37,arena:false,ultimateId:'angel'})
  const rare=data.UPGRADE_TIERS.rare
  run.weapons.orb=1
  run.weapons.shield_parry=1
  run.dashLevel=2
  run.dashPowers={aftershock:1}
  rebuild(run)
  levelUp(run)
  run.modal.choices[0]=localChoice(run,'orb','count',rare)
  assert.ok(choose(run,0))
  levelUp(run)
  const choices=[
    skillChoice(run,'vital_heart',rare),
    localChoice(run,'shield_parry','repair',rare),
    movementChoices(run,rare).find(c=>c.id==='aftershock')
  ]
  run.modal.choices=choices
  const snapshot=JSON.stringify([save,run.hero,run.history,run.modal,run.profiles])
  try{
    for(const {code} of languages){
      await setLanguage(code)
      assert.equal(giftTitle(choices[0]),t('survivalItems.vitalHeart'))
      assert.equal(giftNote(choices[1]),t('survivalSkills.guardRepairDescription'))
      assert.equal(giftNote(choices[2]),t('survivalItems.improvePower',{power:t('survivalSkills.aftershock')}))
      assert.equal(skillInfo(run,'orb').name,t('survivalSkills.orb'))
      assert.equal(metricName('Charge','ultimate'),t('survivalStats.ultimateGain'))
      assert.equal(metricName('Charge','moon_crown'),t('survivalStats.charge'))
      const history=screens.buildScreen(run,'history')
      assert.ok(history.includes(t('survivalSkills.orb')+' · '+t('survivalItems.extraSummary')))
      const draft=screens.draft(run)
      assert.match(draft,/data-do="choose\/2"/)
      const html=[screens.lobby(save,run),screens.settings(save,false,{}),screens.pause(run,save),
        screens.newGame(save),screens.results(run,save),fieldGuide({},'boss_count','tide',t('survival.resume')),
        screens.buildScreen(run,'attributes'),screens.buildScreen(run,'skills','dash'),history,draft,
        ...choices.map(c=>screens.previewDescription(run,c)),
        ...Object.keys(departments).map(key=>screens.shop(save,key))]
      for(const page of html){
        assert.doesNotMatch(page,/\bsurvival[A-Z]\w*\.\w+|\{\w+\}|undefined|NaN|Infinity/,code)
      }
      assert.equal(JSON.stringify([save,run.hero,run.history,run.modal,run.profiles]),snapshot,code)
    }
  }finally{await setLanguage('en')}
})

test('a language switch keeps the selected results tab, chart and scroll offset',async()=>{
  const {document}=parseHTML('<main></main>')
  const root=document.querySelector('main'),run=createRun({arena:false}),save=defaultSurvivalSave()
  run.score.slash={damage:12.34,kills:5,hits:7,best:3}
  root.innerHTML=screens.results(run,save)
  screens.selectReport(root,'rewards')
  screens.selectMetric(root,run,'hits')
  root.querySelector('.svEarnings').scrollTop=21
  const state=screenState(root,run)
  try{
    await setLanguage('pl')
    root.innerHTML=screens.results(run,save)
    state.restore()
    assert.equal(root.querySelector<HTMLElement>('.svSummary').dataset.view,'rewards')
    assert.equal(root.querySelector('[data-do="metric/hits"]').getAttribute('aria-pressed'),'true')
    assert.equal(root.querySelector('.svEarnings').scrollTop,21)
    assert.equal(root.querySelector('.svDamageChart header span').textContent,t('survivalResults.totalHits'))
  }finally{await setLanguage('en')}
})

test('HUD labels format numbers and plural categories without affecting obstacle identities',async()=>{
  const message={key:'hit',value:4.7,big:true}
  const obstacle={blocked:'Wall',valid:false}
  try{
    for(const code of ['en','pl','de','ja','uk','ru']){
      await setLanguage(code)
      const overlay=createOverlayLabels()
      assert.equal(overlay.hit(message),formatNumber(4.7)+'!')
      const title=dashHint(data.DASH_LEVELS[1],obstacle)
      assert.ok(title.includes(t('survivalHud.pathBlocked',{obstacle:t('survivalHud.wall')})))
      assert.equal(obstacle.blocked,'Wall')
      for(const count of [1,2,5,21]){
        assert.equal(needCoins(count),t('survivalHud.needCoins',{count:formatNumber(count)},count))
      }
    }
  }finally{await setLanguage('en')}
})
