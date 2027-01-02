import test from 'node:test'
import assert from 'node:assert/strict'
import {armQuote,campaign,equip,install,quote,settle} from '../src/starfield/campaign.js'
import {canMount,outfit,previewMount,systems,yard} from '../src/starfield/catalog.js'
import {armKeys,arsenal,families,familyGuns,gauge,massFactor,sizes,tier} from '../src/starfield/arsenal.js'
import {fieldTypes} from '../src/starfield/fieldTypes.js'
import {contractTotal,inspectProject,projectId,research} from '../src/starfield/research.js'
import {battleFor} from '../src/starfield/battle.js'

interface ArsenalState {
  tab?:string
  sample?:number
  rack?:number
  bank?:string
  fieldPreview?:string
}


const restore=save=>campaign(JSON.parse(JSON.stringify(save)))
const career=(n,key='meridian')=>campaign({ship:key,ships:[key],credits:1e8,
  cleared:Math.min(systems.length,n),patrol:Math.max(n-systems.length,0)})

test('a new Shrike carries one bow railgun and a matching empty wing slot',()=>{
  const save=campaign(),ship=outfit(save)
  assert.deepEqual(ship.slots.map(({slot,weapon,size})=>[slot,size,weapon]),[[0,'S','rook'],[1,'S',null]])
  assert.deepEqual(ship.loadout.map(g=>[g.family,g.id,g.slot,g.burst]),[['rail','rail',0,3]])
  assert.equal(ship.loadout[0].mounts[0].center,0)
  assert.deepEqual(save.stock,{rook:[1,0]})
  assert.deepEqual(restore(save),save)
  assert.equal(armQuote(save,1,'rook'),155)
  assert.equal(armQuote(save,1,'pulse'),135)
  assert.equal(armQuote(save,1,'rook',1),null)
  assert.equal(armQuote(save,1,'beam'),null)
})

test('the armory contains unique, attainable projects with size-limited mounts',()=>{
  assert.equal(armKeys.length,80)
  assert.deepEqual(new Set(families.flatMap(k=>familyGuns[k])),new Set(armKeys))
  assert.equal(new Set(Object.values(arsenal).flat().map(projectId)).size,160)
  assert.equal(fieldTypes.length,15)
  assert.ok(sizes.every((s,i)=>!i||massFactor(s)>massFactor(sizes[i-1])))
  for(const ship of yard){
    for(const seat of ship.slots){
      assert.ok(sizes.includes(gauge(ship.key,seat.slot)))
      assert.ok(canMount(ship.key,seat.slot,seat.weapon))
      for(const key of armKeys){
        const [gun]=arsenal[key]
        const ok=tier(gun.size)<=tier(seat.size)&&(gun.family!=='broadside'||seat.broadside)
        assert.equal(canMount(ship.key,seat.slot,key),ok,ship.key+' '+seat.slot+' '+key)
      }
    }
  }
  for(const [a,b] of Object.values(arsenal)){
    assert.equal(a.size,b.size)
    assert.ok(a.at<b.at&&b.at<=contractTotal)
    assert.ok(a.price>0&&a.price<b.price&&a.energy<b.energy)
    assert.ok(a.delay<b.delay&&a.hull<b.hull&&a.shield<b.shield)
    assert.ok(yard.some(ship=>ship.slots.some(s=>canMount(ship.key,s.slot,a.model))))
  }
})

test('there is no free duplicate when a gun is mounted or when a requested upgrade is locked',()=>{
  const save=campaign()
  assert.ok(install(save,1,'rook'))
  assert.equal(save.credits,5)
  assert.deepEqual(save.stock.rook,[2,0])
  assert.deepEqual(outfit(save).loadout.map(g=>g.id),['rail','rail:1'])
  const old=structuredClone(save)
  for(const request of [[1,'rook'],[0,'rook',1],[0,'daybreak'],[1,'pulse'],[2,'rook'],[1,'toString']]){
    assert.equal(install(save,...request as [string,string,number?]),false)
    assert.deepEqual(save,old)
  }
  assert.ok(install(save,0,null))
  assert.ok(install(save,0,'rook'))
  assert.deepEqual(save,old)
  assert.deepEqual(restore(save),save)
})

test('all weapon marks use their actual quote, keep the same aperture and survive reboarding',()=>{
  for(const gun of Object.values(arsenal).flat()){
    const slot=gun.family==='broadside'?2:0
    const save=career(gun.at)
    const actual=outfit(save),before=structuredClone(actual)
    const preview=previewMount(actual,slot,gun.model)
    const cost=armQuote(save,slot,gun.model,gun.grade)
    const original=save.credits
    assert.deepEqual(actual,before)
    const changed=install(save,slot,gun.model,gun.grade)
    if(!changed)assert.equal(cost,0)
    assert.equal(original-save.credits,cost)
    const mounted=outfit(save).loadout.find(g=>g.slot===slot)
    assert.equal(mounted.model,gun.model)
    assert.equal(mounted.grade,gun.grade)
    assert.deepEqual(mounted.mounts,preview.slots[slot].mounts)
    assert.ok(install(save,slot,null))
    assert.equal(armQuote(save,slot,gun.model,gun.grade),0)
    assert.ok(install(save,slot,gun.model,gun.grade))
    assert.equal(original-save.credits,cost)
    assert.ok(equip(save,'ship','shrike'))
    assert.deepEqual(save.stock,{rook:[1,0]})
    assert.ok(equip(save,'ship','meridian'))
    assert.deepEqual(restore(save),save,projectId(gun))
  }
})

test('shield designs are purchased per hull, while milestones follow the commander',()=>{
  for(const field of fieldTypes.slice(1)){
    const save=career(field.at)
    assert.equal(quote(career(field.at-1),'field',field.key),null)
    assert.equal(quote(save,'field',field.key),field.price)
    assert.ok(equip(save,'field',field.key))
    assert.equal(quote(save,'field',field.key),0)
    const model=outfit(save)
    assert.equal(model.fieldId,field.fx)
    assert.equal(battleFor(save,0).units[0].sectors.length,6)
    assert.ok(equip(save,'ship','shrike'))
    assert.equal(quote(save,'field',field.key),field.price)
    assert.equal(outfit(save).fieldType,'standard')
    assert.ok(equip(save,'ship','meridian'))
    assert.deepEqual(restore(save),save)
  }
})

test('the project card previews only the intended hardware, with no charge or phantom installation',()=>{
  const projects=[...fieldTypes,...Object.values(arsenal).flat()].filter(p=>p.at)
  const collected=new Set()
  for(let n=0;n<=contractTotal;n++){
    const save=career(n),copy=structuredClone(save)
    const {offers,next,recent}=research(save)
    assert.equal(next,projects.filter(p=>p.at>n).sort((a,b)=>a.at-b.at)[0]?.at)
    for(const part of offers){
      assert.equal(part.at,next)
      const baseState={save}
      const state:typeof baseState & ArsenalState=baseState
      inspectProject(state,projectId(part))
      if(part.family){
        assert.equal(state.tab,'arm')
        assert.equal(state.sample,part.grade)
        assert.ok(canMount(save.ship,state.rack,state.bank))
        if(part.name)assert.equal(armQuote(save,state.rack,state.bank,state.sample),null)
      }else{
        assert.equal(state.tab,'field')
        assert.equal(state.fieldPreview,part.key)
        assert.equal(quote(save,'field',part.key),null)
      }
    }
    assert.deepEqual(save,copy)
    for(const item of recent)collected.add(projectId(item))
  }
  assert.deepEqual(collected,new Set(projects.map(projectId)))
})

test('repeating a mission pays a bounty without unlocking other designs',()=>{
  const save=campaign()
  for(const first of [true,false]){
    const battle=battleFor(save,0)
    battle.done='won'
    assert.ok(settle(save,battle)>0)
    assert.equal(battle.firstClear,first)
    assert.equal(research(save).cleared,1)
    assert.equal(settle(save,battle),0)
  }
})
