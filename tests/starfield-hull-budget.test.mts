import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,equip,quote,settle} from '../src/starfield/campaign.js'
import {levels,shipFor,systems,yard} from '../src/starfield/catalog.js'
import {overhaul} from '../src/starfield/shipyard.js'
import {initial} from '../src/starfield/voyage.js'

// Isolate purchasing power from the pilot. The career measurement tests
// actual victories on both the carrier and battleship routes.
function saveFor(save,...order){
  const price=quote(save,...order as [string,string?])
  assert.notEqual(price,null)
  while(save.credits<price&&save.wins<30){
    const {index,tour}=initial(save)
    assert.ok(settle(save,{index,tour,done:'won'})>0)
  }
  assert.ok(save.credits>=price)
  return price
}

test('saving for a hull creates distinct steps after the first frigate without a route lock',()=>{
  const save=campaign()
  let last=0
  for(const ship of yard){
    const price=saveFor(save,'ship',ship.key)
    if(ship.price>shipFor('caldera').price)assert.ok(save.wins>last,ship.key)
    if(ship.key==='aerie'||ship.key==='rampart')assert.ok(save.wins<systems.length)
    if(ship.key==='meridian')assert.ok(save.wins>2*systems.length)
    last=save.wins
    const starter=campaign({credits:price})
    assert.ok(equip(starter,'ship',ship.key))
    assert.equal(starter.credits,0)
  }
})

test('completing both refits leaves a titan in reach on flights 20 to 30 without replay income',()=>{
  for(const escort of ['aerie','rampart']){
    const save=campaign()
    for(const key of ['caldera',escort]){
      saveFor(save,'ship',key)
      assert.ok(equip(save,'ship',key))
      assert.equal(save.fund,0)
      for(const [part,steps] of Object.entries(levels)){
        for(let i=0;i<steps.length;i++){
          saveFor(save,'tech',part)
          assert.ok(equip(save,'tech',part))
        }
      }
      assert.equal(save.fund,overhaul(shipFor(key),save).total)
    }
    saveFor(save,'ship','meridian')
    assert.ok(save.wins+1>=20&&save.wins+1<=30,escort)
    assert.ok(equip(save,'ship','meridian'))
    assert.equal(save.fund,0)
  }
})
