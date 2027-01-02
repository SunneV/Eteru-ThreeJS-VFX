import test from 'node:test'
import assert from 'node:assert/strict'
import {armQuote,campaign,equip,install,isStale,load,persist,powerCheck,quote,resetCareer,storageKey} from '../src/starfield/campaign.js'
import {outfit,previewMount,slotsFor,socketStatus,yard} from '../src/starfield/catalog.js'
import {standbyDraw} from '../src/starfield/crew.js'
import {spareCopies} from '../src/starfield/locker.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {serializeCareer} from '../src/starfield/storageQueue.js'
import {bayLimit} from '../src/starfield/shipyard.js'

const career=(ship='shrike',data={})=>campaign({ship,ships:[ship],cleared:8,patrol:504,credits:1e6,...data})
const reload=save=>campaign(JSON.parse(JSON.stringify(save)))
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} differs from ${y}`)
function expand(save){
  const {base,max}=socketStatus(save)
  for(let i=base;i<max;i++)assert.ok(equip(save,'socket',i))
}

test('buy only the next physical aperture without arming it or changing a factory rack',()=>{
  const counts=[4,5,5,6,6,7,8,9,9,10,12]
  const bays=[1,1,2,2,2,3,8,5,8,6,8]
  for(const [i,ship] of yard.entries()){
    const save=career(ship.key)
    const stock=outfit(save),base=ship.slots.length
    assert.equal(bayLimit(ship),bays[i])
    assert.equal(socketStatus(save).max,counts[i])
    for(let n=base;n<counts[i];n++){
      const {price,next,bought,total,seat}=socketStatus(save)
      assert.equal(next,n)
      assert.equal(total,n)
      assert.equal(bought,n-base)
      assert.ok(seat.expansion&&seat.slot===n&&!seat.weapon)
      assert.ok(price>0&&price===quote(save,'socket',n))
      const before=structuredClone(save)
      for(const invalid of [n-1,n+1,n+.5,String(n),null])assert.equal(equip(save,'socket',invalid),false)
      assert.equal(armQuote(save,n,'rook'),null)
      assert.equal(install(save,n,'rook'),false)
      assert.deepEqual(save,before)
      assert.ok(equip(save,'socket',n))
      const model=outfit(save)
      assert.equal(save.credits,before.credits-price)
      assert.equal(slotsFor(ship.key).length,base)
      assert.equal(model.slots.length,n+1)
      assert.deepEqual(model.slots[n],seat)
      assert.deepEqual(model.loadout,stock.loadout)
      assert.equal(model.idle,stock.idle)
      assert.equal(previewMount(model,n,'rook').slots[n].weapon,'rook')
      assert.equal(model.slots[n].weapon,null)
    }
    assert.equal(socketStatus(save).next,null)
    assert.equal(quote(save,'socket',counts[i]),null)
    assert.deepEqual(reload(save),save)
  }
})

test('twelve identical guns retain their own feeds, spare copies and berth across reloads',()=>{
  const save=career('meridian')
  assert.ok(equip(save,'core','stellar'))
  expand(save)
  for(let n=0;n<12;n++)assert.ok(install(save,n,'rook'))
  const ship=outfit(save)
  assert.equal(ship.loadout.length,12)
  assert.equal(new Set(ship.loadout.map(g=>g.id)).size,12)
  assert.equal(ship.loadout.filter(g=>g.expansion).length,7)
  const [base,extra]=[ship.loadout[0],ship.loadout[11]]
  near(standbyDraw(extra)-standbyDraw(base),2.4)
  assert.equal(spareCopies(save,'rook',0),0)
  assert.ok(install(save,8,null))
  assert.equal(spareCopies(save,'rook',0),1)
  assert.equal(armQuote(save,8,'rook'),0)
  near(outfit(save).idle,ship.idle-standbyDraw(extra))
  assert.ok(equip(save,'ship','shrike'))
  assert.equal(socketStatus(save).bought,0)
  assert.equal(socketStatus(save,'meridian').bought,7)
  const restored=reload(save)
  assert.deepEqual(restored,save)
  assert.ok(equip(restored,'ship','meridian'))
  assert.deepEqual(restored.stock.rook,[12,0])
  assert.ok(install(restored,8,'rook'))
  assert.deepEqual(outfit(restored),ship)
})

test('a core swap, hangar, new battery and flak cannot exhaust the protected 22% reserve',()=>{
  const save=career('meridian')
  assert.ok(equip(save,'core','stellar'))
  expand(save)
  for(let n=0;n<12;n++)assert.ok(install(save,n,'rook'))
  assert.ok(equip(save,'hangar',3))
  assert.ok(equip(save,'flak',1))
  assert.ok(powerCheck(save).ok)
  const before=structuredClone(save)
  for(const [part,key] of [['core','flux'],['flak',2],['hangar',4]]){
    assert.notEqual(quote(save,part,key),null)
    const check=powerCheck(save,part,key)
    assert.equal(check.ok,false)
    near(check.available,.78*check.gross)
    near(check.shortage,check.required-check.available)
    assert.ok(check.shortage>0)
    assert.equal(equip(save,part,key),false)
  }
  assert.ok(armQuote(save,11,'rail',1)>0)
  assert.equal(powerCheck(save,'install','rail',11,1).ok,false)
  assert.equal(install(save,11,'rail',1),false)
  assert.deepEqual(save,before)
  assert.ok(install(save,11,null))
  assert.ok(install(save,10,null))
  assert.ok(equip(save,'core','flux'))
  assert.ok(outfit(save).output>=.22*outfit(save).gross)
})

test('an overloaded older kit loses nothing and can recover one component at a time',()=>{
  const save=career('meridian',{core:'arc',bays:5,defenses:3,stock:{rail:[0,5]},
    racks:{meridian:Array(5).fill('rail')},grades:{meridian:Array(5).fill(1)}})
  assert.equal(save.sockets,0)
  assert.deepEqual(save.stock.rail,[1,5])
  assert.equal(outfit(save).loadout.length,5)
  assert.equal(powerCheck(save).ok,false)
  assert.deepEqual(reload(save),save)
  assert.ok(install(save,2,null))
  assert.ok(!powerCheck(save).ok)
  assert.ok(equip(save,'hangar',0))
  assert.ok(equip(save,'core','flux'))
  assert.ok(powerCheck(save).ok)
  assert.ok(install(save,2,'rail',1))
  assert.deepEqual(reload(save),save)
})

function storage(t,raw=null){
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const disk={getItem:()=>raw,setItem:(key,data)=>{assert.equal(key,storageKey);raw=data}}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:disk})
  t.after(()=>prior?Object.defineProperty(globalThis,'localStorage',prior):delete globalThis.localStorage)
  return ()=>raw
}

test('the shipyard commits one new rack through the career queue, rejects a double click and a short balance',t=>{
  const raw=storage(t)
  const save=career(),{next,price}=socketStatus(save)
  assert.ok(install(save,1,'rook'))
  save.credits=price-1
  const state=initial(save)
  const mission=createMission({state,serialize:serializeCareer,audio:{play(){}},draw(){}})
  state.view='refit'
  mission.action('socket',String(next))
  assert.equal(raw(),null)
  save.credits++
  mission.action('socket',String(next))
  mission.action('socket',String(next))
  assert.equal(state.rack,next)
  assert.equal(save.credits,0)
  assert.equal(JSON.parse(raw()).revision,1)
  assert.deepEqual(save.racks.shrike,['rook','rook',null])
  assert.deepEqual(load(),save)
})

test('a stale purchase cannot replace another berth or resurrect equipment after a reset',t=>{
  const raw=storage(t,JSON.stringify({...career(),revision:17}))
  const first=load(),second=load()
  assert.ok(equip(first,'socket',2))
  assert.ok(install(first,2,'rook'))
  assert.ok(serializeCareer(()=>persist(first)))
  const committed=raw()
  assert.ok(equip(second,'ship','meridian'))
  assert.ok(equip(second,'socket',5))
  assert.equal(serializeCareer(()=>persist(second)),false)
  assert.ok(isStale(second))
  assert.equal(raw(),committed)
  assert.deepEqual(load(),first)
  assert.ok(serializeCareer(()=>resetCareer(first)))
  assert.equal(serializeCareer(()=>persist(second)),false)
  assert.deepEqual(load(),campaign())
})

test('a saved row cannot create unpaid apertures, even with licensed spare copies',()=>{
  for(const sockets of [undefined,-1,1.5,3,'2']){
    const save=career('shrike',{sockets,stock:{rook:[4,0]},racks:{shrike:['rook',null,'rook','rook']}})
    assert.equal(socketStatus(save).bought,0)
    assert.deepEqual(save.racks.shrike,['rook',null])
    assert.equal(spareCopies(save,'rook',0),3)
    assert.equal(armQuote(save,2,'rook'),null)
    assert.ok(equip(save,'socket',2))
    assert.equal(outfit(save).slots[2].weapon,null)
    assert.deepEqual(reload(save),save)
  }
})
