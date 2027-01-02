import test from 'node:test'
import assert from 'node:assert/strict'
import {attackDamage,calculateDamage,damageAt} from '../src/combat/damage.js'
import {planCombat,variants} from '../src/combat/plan.js'
import {applyBarriers} from '../src/combat/defenses.js'
import {applyGroupWard} from '../src/combat/groupWard.js'

const resolve=config=>calculateDamage(applyBarriers(applyGroupWard(planCombat(config))))
const amount=(type,variant,power='normal',event={})=>attackDamage({type,variant,power},event)
import {points} from '../src/ui/combatMeters.js'

test('Combat damage distinguishes every attack variant and each power tier',()=>{
  for(const [type,options] of Object.entries(variants)){
    const values=Object.keys(options).map(variant=>{
      const levels=['quick','normal','heavy','ultimate'].map(p=>amount(type,variant,p))
      assert.ok(levels.every((v,i)=>Number.isInteger(v)&&v>0&&(!i||v>levels[i-1])),type+' '+variant)
      return levels[1]
    })
    assert.equal(new Set(values).size,values.length,type)
  }
  assert.equal(amount('bow','direct'),15)
  assert.equal(amount('volley','crown'),8)
  assert.ok(amount('meteor','cataclysm','heavy')>=120)
  assert.ok(amount('beam','pillar')>amount('beam','channel'))
  assert.notEqual(amount('lightning','cloud'),amount('lightning','arc'))
  assert.ok(amount('lightning','chain','normal',{index:2})<amount('lightning','chain'))
  const shock=flight=>amount('orb','detonate','heavy',{flight,secondary:true,blastRadius:4})
  assert.ok(shock(.25)<shock(.1)&&shock(.1)<amount('orb','detonate','heavy'))
})

test('A direct hit costs HP, defense blocks damage, and a dodge absorbs nothing',()=>{
  const plan=resolve({type:'bow',enemies:4,count:4,defenses:['guard','ward','evade','hit']})
  assert.deepEqual(plan.events.map(e=>e.rawDamage),[15,15,15,15])
  assert.deepEqual(plan.events.map(e=>e.damage),[0,0,0,15])
  assert.deepEqual(plan.events.map(e=>e.absorbed),[15,15,0,0])
  const initial=damageAt(plan,0)
  assert.equal(initial.ward,null)
  assert.ok(initial.enemies.every(x=>x.hp===150&&!x.total&&!x.flash))
  const state=damageAt(plan,plan.events.at(-1).contact)
  assert.deepEqual(state.enemies.map(x=>x.blocked),[true,true,false,false])
  assert.deepEqual(state.enemies[3],{total:15,hp:135,lastHit:15,flash:1,blocked:false})
})

test('Uncapped practice totals and latest impact remain deterministic when rewinding or overtaking',()=>{
  const plan=resolve({type:'meteor',variant:'cataclysm',power:'heavy',count:3,enemies:1,defenses:['hit']})
  const [a,b,c]=plan.events
  assert.deepEqual(damageAt(plan,c.contact).enemies[0],{total:450,hp:0,flash:1,lastHit:150,blocked:false})
  const midway=damageAt(plan,b.contact+.1)
  assert.ok(midway.enemies[0].flash>0&&midway.enemies[0].flash<1)
  assert.equal(midway.enemies[0].total,300)
  assert.equal(damageAt(plan,a.contact-.001).enemies[0].total,0)
  plan.events.reverse()
  assert.deepEqual(damageAt(plan,b.contact+.1),midway)
  assert.deepEqual(plan.events,[c,b,a])
  assert.equal(damageAt(plan,plan.duration).enemies[0].flash,0)
})

test('Shared dome then personal shield absorb independent contacts before NPC damage begins',()=>{
  const plan=resolve({type:'bow',count:5,enemies:1,defenses:['shatter'],protector:1,fortitude:2,durability:'hits'})
  const [a,b]=plan.events
  assert.deepEqual(damageAt(plan,a.contact).ward,{owner:0,max:2,remaining:1,broken:false,unit:'hits',flash:1})
  assert.equal(damageAt(plan,b.contact).ward.broken,true)
  assert.deepEqual(plan.events.map(e=>e.damage),[0,0,0,0,15])
  assert.equal(damageAt(plan,plan.duration).ward.remaining,0)
  assert.equal(damageAt(plan,a.contact-.001).ward.remaining,2)
})

test('A held beam charges the HP dome once, then breaks it on the scheduled frame',()=>{
  const plan=resolve({type:'beam',variant:'vortex',count:2,enemies:1,protector:1,durability:'hp',wardHp:50})
  const [first,second]=plan.events
  assert.ok(first.hold>0)
  assert.equal(damageAt(plan,first.contact).ward.broken,false)
  assert.equal(damageAt(plan,first.contact+first.hold).ward.broken,true)
  assert.equal(damageAt(plan,second.contact).enemies[0].total,second.rawDamage)
  assert.equal(damageAt(plan,0).ward.remaining,50)
})

test('An HP dome counts a shared meteor once and reports the scheduled breach',()=>{
  const plan=resolve({type:'meteor',variant:'cataclysm',power:'heavy',count:2,enemies:4,protector:2,durability:'hp'})
  const breach=plan.events.at(-1).contact
  assert.equal(plan.events.filter(e=>e.groupWard.primary).length,2)
  const first=damageAt(plan,plan.events[0].contact)
  assert.deepEqual(first.ward,{owner:1,unit:'HP',remaining:90,max:240,broken:false,flash:1})
  assert.ok(first.enemies.every(e=>e.hp===150&&e.total===0))
  assert.equal(damageAt(plan,breach-.001).ward.broken,false)
  assert.deepEqual(damageAt(plan,breach).ward,{...first.ward,remaining:0,broken:true})
  assert.deepEqual(damageAt(plan,plan.events[0].contact),first)
})

test('The meters show whole points, and a ship that lives never reads zero',()=>{
  assert.deepEqual([146.72000000000003,2665.4,910.5999999999999,.2,0].map(points),[147,2665,911,1,0])
})
