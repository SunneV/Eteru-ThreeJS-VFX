import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,simulate} from '../src/survival/simulation.js'
import {hit} from '../src/survival/damage.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {raiseWard} from '../src/survival/enemyWard.js'
import {recordHit,ranking,series} from '../src/survival/score.js'
import {coinLedger} from '../src/survival/resultsGold.js'
import {results} from '../src/survival/results.js'
import {defaultSurvivalSave} from '../src/survival/storage.js'

test('the run plot records the same effective shield and health damage as the skill list',()=>{
  const r=createRun({arena:false,ultimateId:'angel'})
  const e=spawnEnemy(r,'zombie',1,1)
  raiseWard(e,5,0)
  e.hp=6
  r.stats.critChance=0
  hit(r,e,'slash',4,0,1)
  r.modal={modalType:'level_up'}
  for(let i=0;i<600;i++)simulate(r,1/30)
  assert.equal(r.elapsed,0)
  r.modal=null
  r.elapsed=11
  hit(r,e,'slash',12,0,1)
  assert.equal(r.damage,11)
  assert.equal(r.score.slash.best,12)
  assert.deepEqual(series(r,'damage').points.map(p=>p.value),[4,0,7])
  assert.deepEqual(series(r,'hits').points.map(p=>p.value),[1,0,1])
  assert.deepEqual(series(r,'kills').points.map(p=>p.value),[0,0,1])
  for(const key of ['hits','kills','damage','best']){
    assert.equal(ranking(r,key).total,r.score.slash[key])
  }
})

test('the report ranks each category independently and best hit is a maximum, not a sum',()=>{
  const r=createRun({arena:false})
  for(const [id,d,kill] of [['slash',20,false],['slash',18,false],['orb',23,true]])recordHit(r,id,d,d,kill)
  assert.equal(ranking(r,'hits').rows[0].id,'slash')
  assert.equal(ranking(r,'damage').total,61)
  assert.equal(ranking(r,'kills').rows[0].id,'orb')
  assert.equal(ranking(r,'best').total,23)
  assert.equal(series(r,'best').peak,23)
  assert.equal(series(r,'damage').peak,61)
})

test('a long duel folds complete bins together without losing totals or diluting best hits',()=>{
  const r=createRun({arena:false})
  for(let i=0;i<250;i++){
    r.elapsed=i*5
    recordHit(r,'orb',1,1+i,false)
  }
  r.elapsed+=2
  const {step,points}=series(r,'damage')
  assert.equal(step,15)
  assert.ok(points.length<=100)
  assert.equal(points.at(-1).end,r.elapsed)
  assert.equal(points.reduce((sum,p)=>sum+p.value,0),250)
  assert.equal(series(r,'best').peak,250)
})

test('the gross income ring, chest fees and one-time rewards reconcile with the deposit',()=>{
  const r=createRun({arena:false})
  Object.assign(r,{spent:60,waveBonus:366,comboBonus:392,trophyBonus:203,victoryBonus:392,
    runCoins:1959,receipt:{balance:1959,bonus:465,total:2424,net:1959,penalty:0,oaths:[]}})
  const {gross,items}=coinLedger(r)
  assert.equal(items[0][1],666)
  assert.equal(items.reduce((sum,[,n])=>sum+n,0),2484)
  assert.equal(gross-r.spent,r.receipt.total)
  const html=results(r,defaultSurvivalSave())
  assert.match(html,/2,484/)
  assert.match(html,/−60/)
  assert.match(html,/2,424/)
  assert.doesNotMatch(html,/NaN|Infinity|undefined/)
})

test('the empty, defeated and practice reports cannot invent data or deposit gold',()=>{
  const r=createRun({arena:false})
  const save=defaultSurvivalSave()
  r.lastHit='<script>'
  let html=results(r,save)
  assert.match(html,/No hits recorded/)
  assert.match(html,/&lt;script&gt;/)
  assert.doesNotMatch(html,/NaN|Infinity|undefined|<script>|svFlow/)
  r.practice=true
  html=results(r,save)
  assert.match(html,/Practice complete/)
  assert.match(html,/data-do="trial"/)
  assert.doesNotMatch(html,/Banked|Gold breakdown|Unlock Knight/)
})
