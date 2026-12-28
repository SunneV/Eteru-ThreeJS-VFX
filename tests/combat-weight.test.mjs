import test from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import '../src/runtime.js'
import {createCombat} from '../src/combat/runtime.js'
import {missilePoint} from '../src/combat/flight.js'
import {combatConfig,elements,flightPhase,gaits,pacePlan,planCombat} from '../src/combat/plan.js'

const base={type:'orb',variant:'direct',skin:'fire',motion:'stand',count:1,enemies:1,defenses:['hit'],seed:179}
const plan=input=>{
  const c=combatConfig({...base,...input})
  return pacePlan(planCombat(c),c.skin)
}

test('every element has a pace of its own that never turns back and lands on time',()=>{
  assert.deepEqual(Object.keys(gaits).sort(),['arrow',...Object.keys(elements)].sort())
  const middle=new Set()
  for(const [name,pace] of Object.entries(gaits)){
    assert.ok(Math.abs(pace(0))<1e-9&&Math.abs(pace(1)-1)<1e-9,name)
    for(let i=0,last=-1;i<=200;i++){
      const u=pace(i/200)
      assert.ok(u>last,`${name} goes back at ${i/200}`)
      last=u
    }
    middle.add(pace(.3).toFixed(3))
  }
  assert.equal(middle.size,Object.keys(gaits).length,'no two elements fly alike')
})

test('a heavy body arrives faster than it left, and only what has weight is paced',()=>{
  const combat=createCombat(base),[e]=combat.plan.events,at=(t,out=new Vector3())=>missilePoint(e,'orb',t,out),dt=e.flight*.05
  const first=at(e.launch+dt).distanceTo(at(e.launch)),last=at(e.contact).distanceTo(at(e.contact-dt))
  assert.ok(last>first*2.4,`${first} ${last}`)
  assert.equal(flightPhase(e,e.contact),1)
  for(const skin of Object.keys(elements))assert.equal(plan({skin}).events[0].gait,skin)
  combat.dispose()
  for(const input of [{type:'beam',variant:'channel'},{variant:'lob'},{type:'wave',variant:'furrows'}])
    assert.equal(plan(input).events[0].gait,undefined,JSON.stringify(input))
})

test('an arrow leaves fast, is slowed by the air and drops onto its target',()=>{
  for(const type of ['bow','crossbow']){
    const combat=createCombat({...base,type}),[e]=combat.plan.events,at=(t,out=new Vector3())=>missilePoint(e,type,t,out),dt=e.flight*.1
    assert.equal(e.gait,'arrow')
    assert.ok(Math.abs(e.drop-9.81*e.flight**2/8)<1e-9,'a free fall for the time it flies')
    assert.ok(at(e.launch+dt).distanceTo(at(e.launch))>at(e.contact).distanceTo(at(e.contact-dt)),'slower at the end')
    const u=.5,middle=at(e.launch+e.flight*u),line=e.origin.y+(e.end.y-e.origin.y)*flightPhase(e,e.launch+e.flight*u)
    assert.ok(middle.y>line,'above the straight line on its way')
    assert.ok(at(e.contact).distanceTo(e.end)<1e-6,'and still hits')
    combat.dispose()
  }
  assert.equal(plan({type:'bow',variant:'lob'}).events[0].drop,undefined)
})

test('the caster winds up, follows the spell and is kicked back by it',()=>{
  const combat=createCombat({...base,power:'ultimate'})
  const b=combat.plan.beats[0],body=combat.cast.hero.rig.group,q=new Quaternion(),up=new Vector3(),ahead=new Vector3(Math.sin(b.yaw),0,Math.cos(b.yaw))
  const lean=t=>{combat.update(t);return up.set(0,1,0).applyQuaternion(body.getWorldQuaternion(q)).dot(ahead)}
  const span=b.release-b.ready
  assert.ok(lean(b.ready+span*.75)<-.1,'leans back to wind up')
  assert.ok(lean(b.release)>.15,'goes with the throw')
  assert.ok(lean(b.release+.16)<0,'is thrown back')
  assert.ok(Math.abs(lean(b.release+1.1))<.02,'stands again')
  combat.dispose()
})
