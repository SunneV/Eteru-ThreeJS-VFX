import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {UPGRADE_TIERS} from '../src/survival/data.js'
import {DASH_POWERS} from '../src/survival/dashPowers.js'
import {createPreview} from '../src/survival/preview.js'
import {applyUpgradeChoice,movementChoices,previewBuild} from '../src/survival/upgrades.js'
import {advanceMovement,prepareDash,releaseDash} from '../src/survival/movement.js'
import {advancePulses} from '../src/survival/shockwaves.js'
import {skillInfo} from '../src/survival/info.js'
import {giftSymbol} from '../src/survival/draft.js'

const gifts=r=>movementChoices(r,UPGRADE_TIERS.common)
const pick=(r,id)=>gifts(r).find(c=>c.id===id)
function setup(level,mods=[],element?){
  const r=createRun({arena:false,seed:31})
  Object.assign(r,{dashLevel:level,element,weapons:{}})
  for(const key of mods)applyUpgradeChoice(r,pick(r,key))
  rebuild(r)
  r.stats.critChance=0
  r.input.x=1
  return r
}

function dummy(r,x,z=0){
  const e=spawnEnemy(r,'zombie',x,z)
  e.maxHp=e.hp=100
  e.stun=0
  return e
}

function step(r,dt){
  advanceMovement(r,dt)
  advancePulses(r,dt)
}

test('offensive effects are offered after Blink, independent of the trail, with a guarded final recipe',()=>{
  const base=setup(1)
  assert.equal(gifts(base).length,1)
  for(const id in DASH_POWERS)applyUpgradeChoice(base,{optionType:'dash_power',id})
  assert.deepEqual(base.dashPowers,{})
  const b=setup(2)
  const u=pick(b,'undertow')
  assert.equal(u.rarity,'rare')
  const s=previewBuild(b,u)
  assert.ok(s.profiles.dash.undertow)
  assert.equal(b.profiles.dash.undertow,undefined)
  assert.deepEqual(b.dashPowers,{})
  const both=previewBuild(s,pick(s,'aftershock'))
  assert.ok(!pick(both,'collapse'))
  const gate=previewBuild(both,pick(both,'dash'))
  assert.equal(pick(gate,'collapse').rarity,'epic')
  const finished=previewBuild(gate,pick(gate,'collapse'))
  assert.deepEqual(gifts(finished).map(c=>c.id),[...Object.keys(DASH_POWERS),'fire','ice','earth'])
  const info=skillInfo(finished,'dash')
  assert.equal(info.metrics.Walls,'Pass through')
  assert.match(String(info.metrics.Collapse),/2 ×/)
  assert.doesNotMatch(JSON.stringify(info),/NaN|undefined/)
  const demo=createPreview(gate,pick(gate,'collapse'),{})
  for(let i=0;i<50;i++)demo.step(1/60)
  assert.ok(demo.run.dashPreview.crossing)
})

test('portal gift rehearses a real obstacle while the source stays frozen',()=>{
  const b=setup(2),c=pick(b,'dash')
  const scene=createPreview(b,c,{})
  assert.match(giftSymbol(c),/Through walls/)
  const preview=scene.run
  const wall=preview.walls[0]
  assert.equal(wall.site,'gate')
  assert.ok(preview.dashPreview.crossing)
  for(let i=0;i<76;i++)scene.step(1/60)
  assert.ok(preview.x>wall.x+wall.hx&&preview.z<wall.z-wall.hz)
  assert.equal(b.walls.length,0)
  assert.equal(b.dashLevel,2)
  assert.equal(b.x,0)
})

test('unmodified teleports do not hurt, even on contact at both endpoints',()=>{
  for(const level of [2,3]){
    const r=setup(level)
    const a=dummy(r,0),b=dummy(r,r.profiles.dash.distance)
    prepareDash(r)
    releaseDash(r)
    for(let i=0;i<80;i++)step(r,1/60)
    assert.equal(r.score.dash,undefined)
    assert.equal(a.hp+b.hp,200)
    assert.equal(r.pulses.length,0)
  }
})

test('an invalid blink cannot trigger Undertow, spend a charge or create an echo',()=>{
  const r=setup(2,['undertow'])
  r.walls.push({x:.68,z:0,hx:.26,hz:2,height:1})
  prepareDash(r)
  assert.equal(releaseDash(r),false)
  assert.equal(r.dashCharges,1)
  assert.equal(r.pulses.length,0)
})

test('shockwaves use actual arrival time, hit once per front and preserve pull and push',()=>{
  for(const hz of [15,30,60,165]){
    const r=setup(3,['undertow','aftershock','collapse'])
    const p=r.profiles.dash
    const a=dummy(r,1.9),b=dummy(r,p.distance+1.9)
    prepareDash(r)
    assert.ok(r.dashPreview.undertow&&r.dashPreview.aftershock&&r.dashPreview.collapse)
    releaseDash(r)
    assert.equal(r.pulses.length,1)
    for(let j=0;j<hz*1.3;j++){
      step(r,1/hz)
      if((j+1)/hz<p.transfer*p.duration)assert.equal(b.hp,100)
      if((j+1)/hz>.39&&(j+1)/hz<.59)assert.ok(a.kx<0&&b.kx>0)
    }
    assert.equal(r.score.dash.hits,4)
    assert.equal(r.pulses.length,0)
    assert.ok(Math.abs((200-a.hp-b.hp)-(p.undertow.damage+p.aftershock.damage+p.collapse.damage*2))<.035)
  }
})

test('each elemental shock applies its own status even away from the straight trail',()=>{
  for(const element of ['earth','ice','fire']){
    const r=setup(2,['aftershock'],element)
    const b=dummy(r,r.profiles.dash.distance,1.6)
    prepareDash(r)
    releaseDash(r)
    for(let j=0;j<40;j++)step(r,1/60)
    if(element==='earth')assert.ok(b.stun>0)
    if(element==='ice')assert.equal(b.slowMult,.35)
    if(element==='fire')assert.equal(b.burnSource,'dash')
    assert.equal(r.score.dash.hits,1)
  }
})

test('traversal, departure, landing and the twin echo have independent ranks and accurate previews',()=>{
  const r=setup(2)
  let distance=r.profiles.dash.distance
  for(const key of ['longstep','undertow','aftershock','dash','collapse']){
    const count=DASH_POWERS[key]?.maxRank||1
    for(let i=1;i<=count;i++){
      const before=r.profiles.dash,card=pick(r,key)
      const next=previewBuild(r,card).profiles.dash
      assert.equal(r.profiles.dash,before)
      assert.equal(card.nextLevel,key==='dash'?3:i)
      if(key==='longstep'){
        distance+=1.05
        assert.ok(Math.abs(next.distance-distance)<1e-6)
      }else if(key==='dash'){
        assert.ok(next.gate&&next.distance>distance)
      }else{
        assert.equal(next[key].rank,i)
        if(i>1){
          for(const k of ['range','damage','force'])assert.ok(next[key][k]>before[key][k])
        }
      }
      applyUpgradeChoice(r,card)
      rebuild(r)
      assert.deepEqual(next,r.profiles.dash)
    }
    assert.ok(!pick(r,key))
  }
  const metrics=skillInfo(r,'dash').metrics
  for(const k of ['Landing','Launch','Pull','Impulse','Distance'])assert.ok(metrics[k])
  const p=r.profiles.dash
  assert.ok(Math.abs(p.distance-11.4)<.001)
  prepareDash(r)
  assert.ok(Math.abs(r.dashPreview.bx-p.distance)<.001)
  releaseDash(r)
  for(let j=0;j<90&&r.dash;j++)step(r,1/60)
  assert.ok(!r.dash)
  assert.ok(Math.abs(r.x-p.distance)<.001)
})
