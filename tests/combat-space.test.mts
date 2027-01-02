import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {combatConfig,combatLink,planCombat,readCombat} from '../src/api/index.js'
import {classes} from '../src/combat/space/classes.js'
import {spaceCharge,spaceConfig,spaceFields,spacePlan,spaceResponses,spaceWeapons} from '../src/combat/space/plan.js'
import {attackDamage,calculateDamage,damageAt,initialHP} from '../src/combat/damage.js'
import {combatSettings,createCombat} from '../src/combat/runtime.js'
import {buildCombatTracks} from '../src/ui/combatTracks.js'
import {combatPage} from '../src/ui/combatPanel.js'
import {languages} from '../src/i18n/languages.js'
import {setLanguage,t} from '../src/i18n/runtime.js'
import {createHandlers,tools} from '../mcp/tools.mjs'

const duel={type:'space',attacker:'arbalest',defender:'manta',weaponId:5039,fieldId:5018,response:'break',seed:0}
const read=url=>readCombat(new URLSearchParams(url))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('space links canonicalize ship classes, effect IDs, controls and palette separately from fantasy',()=>{
  const config=combatConfig({...duel,compact:true,colors:['#a4Ddf0','#001122','#223344'],force:138,camera:'side'})
  const url=combatLink(config)
  assert.deepEqual(read(url),config)
  assert.equal(combatLink(read(url)),url)
  assert.doesNotMatch(url,/motion=|mist=|defenses=|skin=/)
  const bad=read('?combat=space&attacker=__proto__&defender=constructor&fieldId=1&weaponId=-2&distance=0&colors=oops&seed=-10')
  assert.deepEqual(bad,combatConfig({type:'space',distance:12,seed:0}))
  assert.equal(read('?combat=slash&weaponId=5039').type,'slash')
  assert.equal(combatSettings(config,{scale:3,size:7,height:8}).duration,planCombat(config).duration)
})

test('the timeline and damage meters distinguish field contact from a later hull strike',()=>{
  for(const response of spaceResponses){
    const c={...duel,response},plan=calculateDamage(planCombat(c)),first=plan.shots[0],last=plan.shots.at(-1)
    const tracks=buildCombatTracks(plan)
    const row=tone=>tracks.rows.find(row=>row.tone===tone).clips
    assert.equal(plan.shots.length,6)
    assert.deepEqual(row('contact').map(clip=>clip.cue),plan.shots.map(e=>e.contact))
    assert.equal(tracks.phases.at(-1).end,1)
    assert.equal(damageAt(plan,first.contact-.001).ward.remaining,plan.groupWard.hp)
    assert.equal(damageAt(plan,first.contact).enemies[0].hp,initialHP)
    assert.equal(plan.events.reduce((sum,e)=>sum+e.damage+e.absorbed,0),attackDamage(c))
    const after=damageAt(plan,plan.duration)
    if(response==='break'){
      assert.deepEqual(row('target').map(clip=>clip.cue),plan.strikes.map(e=>e.contact))
      const before=damageAt(plan,plan.strikes[0].contact-.001)
      assert.ok(before.ward.broken&&!before.enemies[0].blocked)
      assert.equal(before.enemies[0].hp,initialHP)
      assert.ok(after.enemies[0].hp<initialHP)
      assert.equal(after.ward.remaining,0)
    }else{
      assert.equal(after.enemies[0].hp,initialHP)
      assert.ok(damageAt(plan,last.contact).ward.remaining<after.ward.max)
      if(response==='absorb')assert.equal(after.ward.remaining,after.ward.max-attackDamage(c))
      if(response==='impact')assert.equal(after.ward.remaining,after.ward.max)
      if(response==='raise')assert.equal(after.ward.remaining+damageAt(plan,0).ward.remaining,0)
    }
  }
})

test('every weapon and field uses the moving ellipsoid and every hull fits inside it',()=>{
  const keys=Object.keys(classes)
  assert.ok(keys.length>=4)
  for(const [i,weapon] of spaceWeapons.entries()){
    const c={...duel,weaponId:weapon.id,fieldId:spaceFields[i%spaceFields.length].id,
      attacker:keys[Math.floor(i/keys.length)%keys.length],defender:keys[i%keys.length],
      compact:i%2===1,seed:32+i,force:180,distance:i%3===0?50:12}
    const take=createCombat(c)
    try{
      const {defender,from,to,point,normal,radii}=take.ships
      const {position,quaternion}=defender.group
      const p=new T.Vector3()
      for(const mesh of defender.group.children.filter(child=>child.geometry)){
        const vertices=mesh.geometry.attributes.position
        for(let j=0;j<vertices.count;j++)assert.ok(p.fromBufferAttribute(vertices,j).divide(radii).lengthSq()<1,c.defender)
      }
      for(const time of [0,take.plan.shots[0].launch,...take.plan.events.map(hit=>hit.contact),take.duration-.9]){
        take.update(time)
        close(p.subVectors(point,position).applyQuaternion(quaternion.clone().invert()).divide(radii).length(),1)
        close(from.distanceTo(point)+point.distanceTo(to),from.distanceTo(to))
        assert.ok(normal.dot(p.subVectors(from,point))>0)
        close(normal.length(),1)
        assert.ok(take.getLights().every(l=>l.position.every(Number.isFinite)&&Number.isFinite(l.intensity)))
      }
    }finally{take.dispose()}
  }
})

test('salvo spread follows a banked shield and can be dialled down to a single impact',()=>{
  for(const weaponId of [5037,5039,5044])for(const spread of [0,82,100]){
    const config={...duel,weaponId,response:'raise',spread}
    assert.equal(read(combatLink(config)).spread,spread)
    const take=createCombat(config)
    try{
      const {contacts,point,defender,radii}=take.ships
      const {position,quaternion}=defender.group
      const {shots}=take.plan
      assert.equal(contacts.count,shots.length)
      for(const {contact,index} of shots){
        take.update(contact)
        const hits=contacts.points
        const local=hits[index].clone().sub(position).applyQuaternion(quaternion.clone().invert()).divide(radii)
        close(local.length(),1)
        const expectedNormal=local.divide(radii).normalize().applyQuaternion(quaternion)
        close(expectedNormal.dot(contacts.normals[index]),1)
        close(point.distanceTo(hits[0]),0)
        if(spread&&index>0)assert.ok(hits[index].distanceTo(point)>0.8)
        if(!spread)close(hits[index].distanceTo(point),0)
        close(hits[index].distanceTo(new T.Vector3(...take.getPostFx().contact)),0)
        const sample=hits.map(p=>p.toArray())
        take.update(0)
        take.update(contact)
        assert.deepEqual(hits.map(p=>p.toArray()),sample)
      }
      const last=shots.at(-1).contact
      const charge=t=>damageAt(calculateDamage(take.plan),t).ward.remaining
      assert.equal(charge(last),charge(last+.72))
      assert.ok(charge(last+1.4)<charge(last))
      assert.equal(charge(last+2),0)
    }finally{take.dispose()}
  }
})

test('a scrub reproduces the exhaust, moving sockets, camera recoil and drifting fragments exactly',()=>{
  function sample(seed){
    const take=createCombat({...duel,seed})
    const {from,point,normal,to}=take.ships
    const trail:RenderNode=take.group.getObjectByName('Ion exhaust')
    const pieces:RenderNode=take.group.getObjectByName('Molten armor')
    const time=take.plan.strikes[0].contact+.1
    function snapshot(at){
      take.update(at)
      return structuredClone({camera:take.getCamera(at),lights:take.getLights(),post:take.getPostFx(),
        sockets:[from,point,normal,to].map(v=>v.toArray()),ribbon:trail.geometry.attributes.position.array,
        fragments:pieces.instanceMatrix.array.slice(0,pieces.count*16)})
    }
    const a=snapshot(time)
    assert.ok(a.camera.kick&&a.fragments.length)
    assert.notDeepEqual(snapshot(time+.16).ribbon,a.ribbon)
    snapshot(0)
    assert.deepEqual(snapshot(time),a)
    const colors=['#46d8fa','#fc55fe','#fee9ba']
    take.recolor(colors)
    take.framing.mode='side'
    assert.deepEqual(JSON.parse(take.previewKey),combatConfig({...duel,seed,colors,camera:'side'}))
    assert.equal(take.getCamera(time).kick,null)
    let disposals=0
    trail.geometry.addEventListener('dispose',()=>disposals++)
    take.dispose();take.dispose()
    assert.equal(disposals,1)
    return a
  }
  const first=sample(24)
  assert.deepEqual(first,sample(24))
  assert.notDeepEqual(first.sockets,sample(25).sockets)
})

test('all languages expose each weapon, shield, reaction and ship class',async ctx=>{
  ctx.after(()=>setLanguage('en'))
  const config=combatConfig(duel)
  for(const {code} of languages){
    await setLanguage(code)
    const pages=[0,1,2,3].map(i=>combatPage(config,i))
    assert.equal(pages[0].match(/data-battle="weaponId:/g).length,spaceWeapons.length)
    assert.equal(pages[1].match(/data-battle="fieldId:/g).length,spaceFields.length)
    assert.equal(pages[1].match(/data-battle="response:/g).length,spaceResponses.length)
    assert.equal(pages[2].match(/data-battle="attacker:/g).length,Object.keys(classes).length)
    assert.equal(pages[2].match(/data-battle="defender:/g).length,Object.keys(classes).length)
    assert.ok(pages[0].includes(t('editorTerms.spread')))
    assert.ok(pages[2].includes(t('combat.fleet_leftFleet')))
    assert.doesNotMatch(pages.join(''),/undefined|NaN|combat\.[a-z]/)
  }
})

test('MCP preview and video expose the same fleet choices and reusable seeded link',async()=>{
  for(const name of ['vfx_preview','vfx_video']){
    const props=tools.find(tool=>tool.name===name).inputSchema.properties.combat.properties
    assert.ok(props.type.enum.includes('space'))
    assert.equal(props.spread.maximum,100)
    assert.deepEqual(props.response.enum,spaceResponses)
    assert.deepEqual(props.attacker.enum,Object.keys(classes))
    assert.deepEqual(props.fieldId.enum,spaceFields.map(entry=>entry.id))
    assert.deepEqual(props.weaponId.enum,spaceWeapons.map(entry=>entry.id))
  }
  const api=createHandlers({renderer:()=>({async render({doc,width,height,times}){
    assert.deepEqual(doc.combat,combatConfig(duel))
    return times.map(()=>({width,height,data:new Uint8Array(width*height*4)}))
  }})})
  const result=await api.vfx_preview({combat:duel,size:96,frames:2})
  assert.deepEqual(read(result.data.previewUrl),combatConfig(duel))
  assert.match(result.text,/Space Combat · Kestrel Swarm \/ Viridian Bow · break/)
})

test('a hidden shield survives the first salvos, a shield in view breaks on the first',()=>{
  const base={...duel,response:'break',salvos:4,attacker:'shrike',defender:'monolith'}
  const hidden=spacePlan(base),open=spacePlan({...base,veil:0})
  assert.equal(hidden.config.veil,100)
  assert.equal(spaceConfig({...base,veil:340}).veil,100)
  const [a,b]=[hidden,open].map(plan=>plan.units[0])
  assert.ok(a.incoming.length>2&&a.fall>0&&b.fall===0)
  const second=a.incoming[1].contact-.01
  assert.equal(spaceCharge(open,second),0)
  assert.ok(spaceCharge(hidden,second)>0)
  assert.equal(spaceCharge(hidden,a.incoming[a.fall].contact+.8),0)
  assert.deepEqual(hidden.strikes.map(x=>x.contact),open.strikes.map(x=>x.contact))
})
