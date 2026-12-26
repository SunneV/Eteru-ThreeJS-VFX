import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {combatConfig,combatLink,planCombat,readCombat} from '../src/api/index.js'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {classes} from '../src/combat/space/classes.js'
import {deployments,entries,limits,shuffleFleet,spaceWeapons,tactics} from '../src/combat/space/plan.js'
import {damageAt} from '../src/combat/damage.js'
import {buildCombatTracks} from '../src/ui/combatTracks.js'
import {createHandlers,tools} from '../mcp/tools.mjs'

const read=url=>readCombat(new URLSearchParams(url))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('the Space arena starts with mixed, armed fleets and old duel links remain duels',()=>{
  const fleet=read('?combat=space&seed=114')
  assert.equal(fleet.tactic,'line')
  assert.ok(fleet.returnFire&&fleet.attackers>2&&fleet.defenders>2&&fleet.screen>0)
  assert.ok(fleet.distance>=40)
  const plan=planCombat(fleet)
  for(const formation of [plan.left,plan.right]){
    assert.ok(new Set(formation.map(unit=>unit.weaponId)).size>=3)
    assert.ok(formation.every(unit=>unit.incoming.length>0&&unit.outgoing.length>0))
  }
  const direct=read('?combat=space&entry=none&salvos=3')
  assert.equal(direct.entry,'none')
  assert.equal(direct.salvos,3)
  assert.deepEqual(direct.rightWing,fleet.rightWing)
  for(const tactic of tactics){
    const c=read('?combat=space&tactic='+tactic)
    const match=Object.values(deployments).find(row=>row.tactic===tactic)
    assert.deepEqual(c,combatConfig(match))
  }
  const old=read('?combat=space&attacker=shrike&defender=caldera&seed=721')
  assert.equal(old.attackers+old.defenders,2)
  assert.ok(!old.returnFire)
  for(const input of Object.values(deployments)){
    const c=combatConfig(input)
    assert.deepEqual(read(combatLink(c)),c)
  }
})

test('seeded Shuffle rebuilds the same sequence of distinct configurations',()=>{
  const sample=seed=>{
    let c=read('?combat=space&seed='+seed)
    return Array.from({length:40},()=>{
      const next=shuffleFleet(c)
      assert.notEqual(c.weaponId,next.weaponId)
      c=next
      return c
    })
  }
  const first=sample(123)
  assert.deepEqual(first,sample(123))
  assert.notDeepEqual(first,sample(124))
  assert.ok(first.filter(c=>c.attackers+c.defenders>2).length>20)
})

test('formation, launches, side-specific weapons, contacts and recovery cover the whole timeline',()=>{
  for(const input of Object.values(deployments)){
    for(const entry of entries){
      const plan=planCombat({...input,entry})
      const {phases,rows}=buildCombatTracks(plan)
      let end=0
      for(const phase of phases){
        close(phase.start,end)
        assert.ok(phase.start<phase.end)
        end=phase.end
      }
      close(end,1)
      assert.equal(plan.entry===0,entry==='none')
      const flight=rows.filter(row=>row.tone==='attack')
      assert.equal(flight.length,input.returnFire?2:1)
      assert.equal(rows.filter(row=>row.tone==='target').length,plan.enemies.length)
      for(const shot of plan.shots){
        const source=plan.units[shot.source]
        assert.equal(source.weaponId,plan.batteries[shot.battery].weaponId)
        assert.notEqual(source.left,plan.units[shot.target].left)
        assert.ok(shot.launch>plan.entry&&shot.contact<plan.duration)
        assert.ok(flight[source.left?0:1].clips.some(clip=>clip.cue===shot.launch))
      }
    }
  }
})

test('changing tempo scales the clocks of the ships, launch, salvo and breach together',()=>{
  const slower=planCombat({...deployments.line,tempo:60})
  const faster=planCombat({...deployments.line,tempo:150})
  close(slower.duration,faster.duration*2.5)
  assert.equal(slower.events.length,faster.events.length)
  for(const [i,event] of faster.events.entries()){
    close(event.launch*2.5,slower.events[i].launch)
    close(event.contact*2.5,slower.events[i].contact)
    assert.equal(event.damage,slower.events[i].damage)
  }
})

test('an eliminated gun cannot begin another salvo and its armor stops drawing',()=>{
  const take=createSpaceCombat({...deployments.siege,defender:'kestrel',salvos:4,returnFire:true,entry:'none'})
  try{
    const target=take.plan.right[0]
    assert.ok(Number.isFinite(target.destroyed))
    assert.ok(take.plan.units.every(unit=>unit.salvos.every(shot=>shot.launch<=unit.destroyed)))
    const after=damageAt(take.plan,take.duration)
    assert.equal(after.enemies[0].hp,0)
    take.update(take.duration)
    assert.equal(take.ships.defender.group.visible,false)
    take.update(.34)
    assert.equal(take.ships.defender.group.visible,true)
  }finally{take.dispose()}
})

test('the editor and MCP share ship roles, hull slots, tactics, entry modes and limits',()=>{
  for(const name of ['vfx_preview','vfx_video']){
    const fields=tools.find(tool=>tool.name===name).inputSchema.properties.combat.properties
    assert.deepEqual(fields.entry.enum,entries)
    assert.deepEqual(fields.tactic.enum,tactics)
    for(const key of ['leftWing','rightWing'])assert.deepEqual(fields[key].items.enum,Object.keys(classes))
    for(const key of ['leftArms','rightArms'])assert.deepEqual(fields[key].items.enum,spaceWeapons.map(w=>w.id))
    for(const [key,[min,max]] of Object.entries(limits)){
      assert.equal(fields[key].minimum,min)
      assert.equal(fields[key].maximum,max)
    }
  }
})

test('three seeds reproduce ingress, exchange, moving contacts, battle damage and pullback after a reverse seek',()=>{
  for(const seed of [0,731,2147483647]){
    const take=createSpaceCombat({...deployments.line,seed,compact:true})
    const {plan,ships}=take
    const frames=[.45,plan.entry,plan.beats[0].release,plan.shots[0].contact+.07,plan.strikes.at(-1).contact+.09,take.duration-.1]
    const sample=t=>{
      take.update(t)
      const camera=take.getCamera(t)
      const poses=ships.actors.map(actor=>[...actor.group.position,...actor.group.quaternion])
      const contacts=ships.packets.flatMap(packet=>packet.contacts.points.map(p=>p.toArray()))
      for(const row of [...poses,...contacts,camera.eye,camera.aim])assert.ok(row.every(Number.isFinite))
      return {poses,contacts,camera,damage:damageAt(plan,t)}
    }
    const before=frames.map(sample)
    assert.deepEqual(frames.toReversed().map(sample).reverse(),before)
    const p=new T.Vector3()
    for(const actor of ships.actors){
      const attr=actor.armor.geometry.attributes.position
      for(let i=0;i<attr.count;i++)assert.ok(p.fromBufferAttribute(attr,i).divide(actor.radii).lengthSq()<1)
    }
    take.dispose()
  }
})

test('MCP returns the same fleet plans, searches localized hull names and preserves page cursors',async()=>{
  const api=createHandlers({})
  const {data:first}=await api.vfx_search({scope:'fleets',limit:3})
  const {data:rest}=await api.vfx_search({scope:'fleets',cursor:first.next})
  assert.equal(first.total,Object.keys(deployments).length)
  assert.equal(rest.next,null)
  const rows=[...first.items,...rest.items]
  assert.deepEqual(rows.map(row=>row.id),Object.keys(deployments).map(key=>'space-'+key))
  for(const item of rows){
    assert.deepEqual(read(item.previewUrl),item.combat)
    assert.equal(item.seconds,planCombat(item.combat).duration)
    assert.ok(item.tags.includes(item.combat.tactic))
  }
  const {data:carriers}=await api.vfx_search({scope:'attacks',query:'lotniskowiec',filters:{type:'space'}})
  assert.deepEqual(carriers.items.map(item=>item.id),['space-line','space-carrierWing','space-eclipse','space-armada'])
  const {data:cutters}=await api.vfx_search({scope:'fleets',query:'#5042',filters:{element:'Air'}})
  assert.ok(cutters.items.some(item=>item.id==='space-siege'))
})

test('in-flight weapons follow drifting wreckage without reactivating a destroyed shield or engine',()=>{
  const take=createSpaceCombat({...deployments.siege,seed:143,salvos:4})
  try{
    const {plan,ships}=take
    const unit=plan.right[0],hull=ships.actors[unit.id]
    const wreck=take.group.getObjectByName(classes[unit.key].name+' · wreck')
    const late=unit.incoming.find(s=>s.contact>unit.destroyed)
    assert.ok(late&&late.launch<unit.destroyed&&unit.destroyed<plan.duration)
    assert.equal(plan.beats.length,3)
    const plate=ships.packets[late.id].contacts.destinations[0]
    const after=late.strikes[0].contact
    take.update(after)
    assert.ok(wreck.visible)
    close(wreck.position.distanceTo(hull.group.position),0)
    assert.ok(plate.distanceTo(wreck.position)<hull.radii.x*.2)
    assert.ok(!hull.group.visible&&!hull.thrust.mesh.visible)
    assert.equal(hull.charge,0)
    assert.equal(take.getLights()[1].intensity,0)
    const observed=plate.clone()
    take.update(unit.destroyed-.2)
    assert.ok(!wreck.visible&&hull.group.visible)
    take.update(after)
    close(plate.distanceTo(observed),0)
  }finally{take.dispose()}
})

test('cinema clears the live hulls through arrival, chase, breach and the return to formation',()=>{
  const body={group:new T.Object3D()},nose=new T.Vector3(),eye=new T.Vector3(),q=new T.Quaternion()
  for(const key of ['duel','carrierWing','wing','line','barrage']){
    const take=createSpaceCombat({...deployments[key],compact:true})
    try{
      for(const [aspect,range] of [[1.6,100],[2.25,65],[.5,120]]){
        take.plan.config.cameraRange=range
        for(let i=0;i<75;i++){
          const t=i*take.duration/74
          const camera=take.getCamera(t,aspect)
          for(const actor of take.ships.actors){
            if(t<actor.unit.arrival-.365/take.plan.rate||t>=actor.unit.destroyed)continue
            actor.flight(t,body,nose)
            eye.fromArray(camera.eye).sub(body.group.position)
              .applyQuaternion(q.copy(body.group.quaternion).invert()).divide(actor.radii)
            assert.ok(eye.length()>1,key+' at '+t)
          }
        }
      }
    }finally{take.dispose()}
  }
})
