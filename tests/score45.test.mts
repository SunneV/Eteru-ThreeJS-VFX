import test from 'node:test'
import assert from 'node:assert/strict'
import {effects,durationFor,byId} from '../src/catalog/collection.js'
import {phaseScore} from '../src/catalog/score.js'
import {shotPlan,integrityAt} from '../src/effects/ballistics/plan.js'

const actor=(id,changes={})=>({...effects[id-1],seed:id,main:true,...changes})
test('every action track is English, continuous and normalised',()=>{
  for(const s of effects){
    const a=phaseScore(s)
    const label='#'+s.id
    assert.equal(a[0].start,0,label)
    assert.equal(a.at(-1).end,1,label)
    for(const [i,slot] of a.entries()){
      assert.equal(slot.end,a[i+1]?.start??1,label)
      assert.ok(slot.start<slot.end,label)
      assert.ok(slot.title.length>0&&slot.title.length<40,label)
      assert.ok(slot.detail.length>3&&slot.detail!==slot.title,label)
      assert.doesNotMatch(slot.title+slot.detail,/[<>]|undefined|NaN|\[object Object\]/,label)
      assert.doesNotMatch(slot.title+slot.detail,/[ąćęłńóśźż]/iu,label)
    }
  }
})
test('incantation, focus, flight, impacts and the separate water strikes follow the authored clock',()=>{
  const arc=actor(4561),beam=phaseScore(arc)
  assert.ok(beam.some(x=>x.title==='Incantation'))
  assert.match(beam.find(slot=>slot.end===arc.cine.launch).detail,/charge the beam/)
  assert.equal(beam.find(slot=>slot.start===arc.cine.hit).title,'Impact')
  const drop=actor(4767)
  const seconds=phaseScore(drop).map(slot=>+(slot.start*drop.duration).toFixed(2))
  assert.ok(seconds.includes(7.29)&&seconds.includes(7.85))
  assert.deepEqual(phaseScore(actor(2733)).map(x=>+(x.start*5.2).toFixed(2)),[0,1.26,1.72,1.9,3.26,3.9])
})
test('volleys use physical launch, contact, local breach and pass-through times after retiming',()=>{
  for(const [count,flightSpeed] of [[1,1],[9,1],[24,1.77]]){
    const s=actor(4549,{count,flightSpeed})
    s.duration=durationFor(s)
    const paths=shotPlan(s),timeline=phaseScore(s)
    const at=tag=>timeline.find(slot=>slot.title===tag)?.start
    const broken=paths.find(p=>!p.passes&&integrityAt(s,p.hit,...p.uv as [number,number])<=0)
    const pass=paths.find(p=>p.passes)
    assert.equal(timeline[1].start,paths[0].launch/s.duration)
    assert.equal(at('Shield hit'),paths[0].hit/s.duration)
    assert.equal(at('Breach'),broken&&broken.hit/s.duration)
    assert.equal(at('Pass-through'),pass&&pass.hit/s.duration)
  }
  assert.equal(phaseScore(actor(4549,{target:'none'})).some(x=>x.title==='Breach'),false)
})
test('barrier mode switches replace the score and disabled main layers have no contacts',()=>{
  const score=shieldMode=>phaseScore(actor(4501,{shieldMode}))
  assert.equal(score('still').length,1)
  assert.ok(score('powered').every(s=>s.title!=='Contact'))
  assert.equal(score('impact').find(s=>s.title==='Contact').start,.36)
  assert.equal(score('break').find(s=>s.title==='Incoming lance').start,.36-1.04/byId.get(4501).duration)
  assert.equal(score('impact').at(-1).title,'Repair')
  assert.equal(score('break').at(-1).title,'Debris')
  assert.equal(phaseScore(actor(4549,{main:false})).length,1)
})

test('electric cues cover all twenty circuits and keep the first stroke and lateral arrival in sync',async()=>{
  const {electricCatalog}=await import('../src/packs/electric/catalog.js')
  const rows=electricCatalog()
  assert.equal(rows.length,20)
  for(const s of rows){
    const sequence=phaseScore(s)
    assert.deepEqual(sequence.map(slot=>slot.start),s.phases.map(p=>p[0]))
    assert.ok(sequence.every(slot=>slot.detail.length>10))
  }
  assert.equal(phaseScore(rows[0]).find(s=>s.title==='First strike').start,.30)
  assert.equal(phaseScore(rows[6]).find(s=>s.title==='Contact').start,.55)
})
