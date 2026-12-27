import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {slotsFor,yard} from '../src/starfield/catalog.js'
import {rackLayout,rackHit} from '../src/starfield/rackPlan.js'

// Both schematic scales derive from the same top-down projection as
// createDiagram. Exercise the upper and lower hull together.
test('fully extended decks have distinct clickable labels while every firing arc keeps its physical origin',()=>{
  for(const {key,generator} of yard){
    const slots=slotsFor(key,99)
    const loadout=slots.map(({slot})=>({slot}))
    const ship=buildShip(new Group(),key,false)
    try{
      const positions=ship.armor.geometry.attributes.position
      let longest=0
      for(let i=0;i<positions.count;i++)longest=Math.max(longest,Math.hypot(positions.getX(i),positions.getZ(i)))
      const mounts=slots.flatMap(seat=>seat.mounts)
      for(const deck of [true,false]){
        const scale=(deck?.815:.756)*140/144/longest
        const plan=rackLayout({slots,loadout,generator},scale,deck)
        const {marks}=plan
        assert.equal(marks.length,mounts.length)
        if(key==='meridian')assert.equal(marks.length,16)
        assert.equal(rackHit(plan,plan.generator.x,plan.generator.y),-2)
        for(const [i,m] of marks.entries()){
          const mount=mounts[i]
          assert.equal(m.pivot.x,mount.pivot.z*scale)
          assert.equal(m.pivot.y,-mount.pivot.x*scale)
          assert.ok(Math.hypot(m.x-m.pivot.x,m.y-m.pivot.y)<.16,key)
          assert.ok(Math.hypot(m.x-plan.generator.x,m.y-plan.generator.y)>(deck?.19:.17),key)
          for(const n of marks.slice(i+1)){
            assert.ok(Math.hypot(m.x-n.x,m.y-n.y)>(deck?.18:.15),key)
          }
          assert.equal(rackHit(plan,m.x,m.y),m.slot,key)
          assert.equal(rackHit(plan,m.side*.825,m.line),m.slot,key)
          assert.equal(rackHit(plan,m.side*1.047,m.line-(deck?.035:0)),m.slot,key)
          if(deck)assert.equal(rackHit(plan,m.side*.994,m.line+.087),m.slot,key)
        }
      }
    }finally{disposeTree(ship.group)}
  }
})
