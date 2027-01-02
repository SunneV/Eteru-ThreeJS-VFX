import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatteries} from '../src/starfield/batteries.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {canMount,outfit,slotsFor,weapons,yard} from '../src/starfield/catalog.js'
import {degrees,firingLine,firingMount,obstruction,powerTick,wrap} from '../src/starfield/tactics.js'
import {disposeTree} from '../src/core/dispose.js'

const saveFor=(ship,row?,extras={})=>campaign({ship,ships:[ship],racks:{[ship]:row},auto:false,...extras})

test('fixed seats survive refits, including mixed grades, holes and duplicate feed names',()=>{
  const save=saveFor('arbalest',[null,'beam','beam','beam'],{
    unlocked:{beam:1},fitted:{beam:1},grades:{arbalest:[0,1,0,1]}
  })
  const spec=outfit(save)
  assert.deepEqual(spec.arms,['beam','beam','beam'])
  assert.deepEqual(spec.loadout.map(g=>g.id),['beam','beam:1','beam:2'])
  assert.deepEqual(spec.loadout.map(g=>g.slot),[1,2,3])
  assert.deepEqual(spec.loadout.map(g=>g.fx),[5029,5030,5029])
  assert.deepEqual(spec.slots.map(s=>s.weapon),[null,'beam','beam','beam'])
  assert.deepEqual(structuredClone(spec),spec)
  const base=slotsFor('arbalest')
  for(const gun of spec.loadout){
    assert.deepEqual(gun.mounts,base[gun.slot].mounts)
    assert.equal(gun.mounts,spec.slots[gun.slot].mounts)
    assert.equal(gun.arc,gun.mounts[0].arc)
  }
  assert.deepEqual(base.map(s=>s.weapon),['rail','ion','torpedo',null])
  assert.equal(outfit(saveFor('arbalest',['beam'])).loadout[0].fx,5030)
})

test('only paired flanks accept a broadside; all other guns can occupy every seat',()=>{
  assert.equal(canMount('ghost',0,null),false)
  for(const invalid of [-1,.5,999,'0'])assert.equal(canMount('shrike',invalid,'ion'),false)
  for(const invalid of ['constructor','ghost',undefined,[],['ion']])assert.equal(canMount('aerie',0,invalid),false)
  assert.ok(slotsFor(yard[1].key).length>=3)
  for(const {key} of yard){
    const places=slotsFor(key)
    const normal=outfit(saveFor(key))
    assert.ok(normal.loadout.some(g=>firingLine(g,0)),key)
    for(const seat of places){
      assert.ok(canMount(key,seat.slot,null))
      for(const type of Object.keys(weapons)){
        const paired=seat.mounts.length===2&&seat.mounts.every(m=>Math.abs(m.center)===Math.PI/2)
        assert.equal(canMount(key,seat.slot,type),type!=='broadside'||paired)
      }
    }
    const empty=outfit(saveFor(key,places.map(()=>null)))
    const root=new T.Group()
    const guns=createBatteries(root,key,empty.loadout)
    guns.update(0)
    assert.equal(guns.muzzle('beam',0,new T.Vector3()),null)
    assert.equal(root.children.length,0)
    assert.equal(empty.idle,0)
  }
})

test('every rack follows the union of its wrapped physical limits, through the stern seam',()=>{
  for(const {key} of yard){
    const spec=outfit(saveFor(key,slotsFor(key).map(()=>'rail')))
    for(const gun of spec.loadout){
      for(const m of gun.mounts){
        for(const d of [-m.half,0,m.half])assert.ok(firingLine(gun,m.center+d))
        assert.ok(Math.abs(m.arc*degrees-2*m.half)<1e-8)
      }
      for(let deg=-360;deg<=360;deg++){
        const angle=deg*degrees
        const seen=gun.mounts.filter(m=>Math.abs(wrap(angle-m.center))<m.half+1e-8)
        const found=firingMount(gun,angle)
        assert.equal(!!found,seen.length>0,key+' at '+deg)
        if(found)assert.ok(seen.includes(found))
      }
    }
  }
})

test('the first of three repeated batteries reloads without blocking its sister or firing aft',()=>{
  const b=battleFor(saveFor('arbalest',[null,'beam','beam','beam']),0)
  const [pilot,enemy]=b.units,[a,c,stern]=pilot.spec.loadout
  Object.assign(pilot,{x:0,z:0,velocity:0,throttle:0})
  Object.assign(enemy,{x:17,z:0})
  pilot.wait[c.id]=pilot.wait[stern.id]=0
  assert.ok(command(b,'fire',0))
  assert.equal(obstruction(pilot,enemy,a),'reload')
  assert.equal(obstruction(pilot,enemy,c),'')
  assert.equal(obstruction(pilot,enemy,stern),'turn')
  for(let i=0;i<8;i++)tick(b,.05)
  assert.ok(command(b,'fire',1))
  assert.deepEqual(b.events.filter(e=>e.type==='shot').map(e=>e.station),['beam','beam:1'])
  assert.ok(pilot.wait[c.id]>pilot.wait[a.id]&&pilot.wait[a.id]>0)
  pilot.heading=Math.PI
  pilot.faults[stern.id]=2
  assert.equal(obstruction(pilot,enemy,stern),'fault')
  powerTick(pilot,2.1)
  assert.equal(obstruction(pilot,enemy,stern),'')
  assert.equal(obstruction(pilot,enemy,a),'turn')
})

test('a linked bow and stern share the trigger but recoil cannot jump ends during a turn',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const {loadout}=outfit(saveFor('meridian'))
  const unit=createBatteries(root,'meridian',loadout)
  const bearings=(root.children[0] as RenderNode).material.uniforms.bearings.value
  const out=new T.Vector3()
  unit.update(0,{torpedo:1})
  assert.ok(unit.muzzle('torpedo',0,out).x>0)
  const bow=bearings.find(v=>v.z===1)
  assert.ok(bow)
  unit.update(Math.PI,{torpedo:.66})
  assert.equal(bow.z,.66)
  assert.equal(bearings.filter(v=>v.z).length,1)
  unit.update(Math.PI,{})
  unit.update(Math.PI,{torpedo:1})
  assert.equal(bow.z,0)
  assert.ok(unit.muzzle('torpedo',Math.PI,out).x<0)
  assert.equal(bearings.filter(v=>v.z).length,1)
})
