import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {attacks,combatConfig,combatLink,elements,maxShots,movements,planCombat,readCombat} from '../src/api/index.js'
import {approach,flightPhase} from '../src/combat/plan.js'
import {combatSettings,createCombat} from '../src/combat/runtime.js'
import {missilePoint} from '../src/combat/flight.js'
import {createHandlers,tools} from '../mcp/tools.mjs'

const defenses=['hit','guard','ward','evade']
const setup={enemies:4,defenses,count:4,seed:731,impact:'launch',force:180}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
function near(a,b,label){
  const gap=a.distanceTo(b)
  assert.ok(gap<1e-6,label+' off by '+gap+' m')
}
const torso=o=>o.torso.localToWorld(new T.Vector3(0,.63,0))
const decode=url=>readCombat(new URLSearchParams(url))

test('combat links round-trip all controls and visual edits leave the seeded fight intact',()=>{
  for(const [type,skin] of Object.keys(attacks).map((k,i)=>[k,Object.keys(elements)[i]])){
    const c=combatConfig({...setup,type,skin,aim:'scatter',focus:3,motion:'teleport',wave:'cross',
      shots:19,seed:0,power:'heavy',colors:['#AcD112','#010203']})
    const link=combatLink(c)
    assert.deepEqual(decode(link),c)
    assert.equal(combatLink(decode(link)),link)
    const p=planCombat(c)
    assert.deepEqual(planCombat(decode(link)),p)
    assert.deepEqual(planCombat({...c,skin:'lunar',colors:['#ff0088']}),p)
    const rerolled=planCombat({...c,seed:1})
    assert.notDeepEqual(rerolled.enemies.map(o=>o.home),p.enemies.map(o=>o.home))
    assert.notDeepEqual(rerolled.events.map(e=>e.seed),p.events.map(e=>e.seed))
    assert.equal(combatSettings(c,{rate:3,energy:5}).duration,p.duration)
  }
})

test('links and direct inputs enforce safe counts, valid colors and available targets',()=>{
  const hostile=decode('?combat=volley&enemies=999&focus=8&count=12&force=500&shots=999&seed=3000000000&motion=constructor&defenses=guard,invalid,hit,ward,evade&colors=00ddff,bad')
  assert.deepEqual([hostile.enemies,hostile.focus,hostile.count,hostile.shots,hostile.force,hostile.seed],[10,8,6,24,180,2147483647])
  assert.deepEqual(hostile.defenses,['guard','hit','hit','ward','evade','hit','hit','hit','hit','hit'])
  assert.equal(hostile.motion,'step')
  assert.equal(hostile.colors[0],'#00ddff')
  assert.equal(hostile.colors[1],elements[hostile.skin].colors[1])
  assert.equal(planCombat(hostile).events.length,6*maxShots)
  const low=combatConfig({type:'__proto__',enemies:0,focus:-2,count:-1,shots:0,seed:-1,force:0})
  assert.deepEqual([low.type,low.enemies,low.focus,low.count,low.shots,low.force,low.seed],['wave',1,0,1,1,30,0])
  assert.deepEqual(Reflect.apply(combatConfig,undefined,[{type:['slash'],motion:['dash'],colors:[['#010203']]}]),combatConfig())
})

test('approach modes land at the planned stance and combos keep consecutive targets',()=>{
  for(const motion of Object.keys(movements)){
    const p=planCombat({...setup,type:'slash',motion,count:6})
    assert.deepEqual(p.events.map(e=>e.target),[0,1,2,3,0,1])
    assert.equal(new Set(p.beats.slice(0,3).map(b=>b.clip)).size,3)
    for(const [i,b] of p.beats.entries()){
      assert.equal(b.start,i?p.beats[i-1].end:0)
      assert.deepEqual(b.from,i?p.beats[i-1].stance:p.start)
      assert.ok(b.start<b.ready&&b.ready<b.release&&p.events[i].contact<b.end)
      for(const [t,pos] of [[b.start,b.from],[b.ready,b.stance]]){
        const {p,visibility}=approach(b,t,motion)
        p.forEach((value,k)=>close(value,pos[k]))
        close(visibility,1)
      }
      const mid=approach(b,(b.start+b.ready)/2,motion)
      close(mid.visibility,motion==='blink'||motion==='teleport'?0:1)
    }
    assert.ok(p.duration>p.beats.at(-1).end)
  }
  const input={...setup,type:'volley',count:2,shots:7}
  assert.deepEqual(planCombat(input).events.map(e=>e.target),Array.from({length:14},(_,i)=>i%4))
  assert.ok(planCombat({...input,aim:'focus',focus:2}).events.every(e=>e.target===2))
})

test('time dodge slows the middle of flight and resolves on the exact contact frame',()=>{
  for(const type of Object.keys(attacks)){
    const p=planCombat({type,enemies:1,defenses:['evade'],seed:0,count:6})
    for(const e of p.events){
      assert.ok(e.slow>0)
      close(e.contact-e.launch,e.flight+e.slow)
      close(flightPhase(e,e.launch),0)
      if(e.flight){
        close(flightPhase(e,e.launch+.48*e.flight),.48)
        close(flightPhase(e,e.launch+.62*e.flight+e.slow),.62)
      }else close(flightPhase(e,e.contact-.001),0)
      close(flightPhase(e,e.contact),1)
    }
  }
})

for(const type of Object.keys(attacks)){
  test(type+' anchors every release and contact to the posed actors, including after a backward seek',t=>{
    const take=createCombat({...setup,type,shots:8,motion:'dash',power:type==='slash'?'heavy':'normal'})
    t.after(()=>take.dispose())
    const {hero,opponents,destination}=take.cast
    const seen=new Set()
    for(const e of [...take.plan.events].reverse()){
      const o=opponents[e.target],label=type+' '+e.defense+' '+e.id
      seen.add(e.defense)
      take.update(e.contact)
      near(e.end,destination(o),label)
      const body=torso(o)
      if(e.defense==='hit')near(e.end,body,label)
      if(e.defense==='guard'){
        near(e.end,o.point('weapon_mid').addScaledVector(o.front,.035),label)
        assert.ok(e.end.distanceTo(body)>.15)
      }
      if(e.defense==='ward'){
        assert.ok(o.defending&&o.guardWeight>.99)
        near(e.end,o.ward,label)
        assert.ok(e.end.distanceTo(body)>.5)
      }
      if(e.defense==='evade'){
        assert.ok(o.evading&&e.end.distanceTo(body)>1,label)
        assert.ok(!take.getLights().some(l=>new T.Vector3(...l.position).distanceTo(e.end)<1e-6))
      }
      if(type==='slash'){
        const base=hero.point('weapon_base'),tip=hero.point('weapon_tip')
        near(base.clone().lerp(tip,.85),e.end,label)
        if(o.evading){
          const edge=new T.Line3(base,tip)
          const closest=edge.closestPointToPoint(body,true,new T.Vector3())
          assert.ok(edge.distance()>.5&&closest.distanceTo(body)>.5)
        }
      }else{
        near(missilePoint(e,type,e.contact,new T.Vector3()),e.end,label)
        if(o.evading)close(missilePoint(e,type,e.contact+.1,new T.Vector3()).distanceTo(e.end),1.2)
      }
      take.update(e.launch)
      if(type!=='slash')near(missilePoint(e,type,e.launch,new T.Vector3()),e.origin,label)
      if(type==='beam'||type==='orb'){
        near(e.origin,hero.point('staff_orb'),label)
        const axis=hero.point('staff_orb').sub(hero.point('hand_R')).normalize()
        near(axis,e.end.clone().sub(e.origin).normalize(),label)
      }
      if(type==='wave')near(e.origin,hero.point('weapon_tip'),label)
      if(type==='volley')assert.ok(e.origin.y>hero.point('head').y+.3,label)
      take.update(e.contact)
      near(torso(o),body,label)
    }
    assert.deepEqual(seen,new Set(defenses))
  })
}

test('beam holds the hit, then force scales direct knockback without launching a blocking NPC',()=>{
  function displacement(impact,force,defense='hit'){
    const take=createCombat({type:'beam',impact,force,enemies:1,defenses:[defense]})
    try{
      const [e]=take.plan.events
      const {position}=take.cast.opponents[0].rig.group
      take.update(e.contact)
      const before=position.clone()
      take.update(e.contact+e.hold*.5)
      near(position,before,'beam hold')
      take.update(e.contact+e.hold+.25)
      const travel=position.clone().sub(before)
      return {forward:travel.dot(e.heading),rise:travel.y}
    }finally{take.dispose()}
  }
  const push=displacement('push',180)
  assert.ok(push.forward>displacement('push',30).forward)
  assert.ok(push.forward>displacement('recoil',180).forward)
  close(push.rise,0)
  assert.ok(displacement('launch',180).rise>1)
  for(const defense of ['guard','ward']){
    close(displacement('launch',180,defense).rise,0)
    assert.ok(displacement('push',180,defense).forward<push.forward*.2)
  }
})

test('the rendered blade trail follows the tip through the cut and a beam spans the crystal and defender',t=>{
  for(const type of ['slash','beam']){
    const take=createCombat({type,count:1,enemies:1,defenses:['ward']})
    t.after(()=>take.dispose())
    const {hero}=take.cast
    const [e]=take.plan.events
    for(const delta of type==='slash'?[-.04,0,.06]:[0,.13]){
      take.update(e.contact+delta)
      // Both are bent into place by a shader, so the test reads what it is given.
      const at=v=>new T.Vector3(v.x,v.y,v.z)
      if(type==='beam'){
        const {uFrom,uTo}=(take.group.getObjectByName('Beam shaft') as RenderNode).material.uniforms
        assert.ok(uFrom.value.some((from,i)=>from.w>0&&at(from).distanceTo(hero.point('staff_orb'))<1e-5&&at(uTo.value[i]).distanceTo(e.end)<1e-5))
        continue
      }
      const {uTipNow,uSwing,uPath}=(take.group.getObjectByName('Swing face') as RenderNode).material.uniforms
      const tip=hero.point('weapon_tip')
      assert.ok(at(uTipNow.value).distanceTo(tip)<1e-5)
      // The recorded way passes through the blade at the same moment.
      const {data,width}=uPath.value.image,steps=width/2
      const x=(e.contact+delta-uSwing.value.y)/uSwing.value.z*(steps-1),i=Math.min(Math.floor(x),steps-2)
      const note=k=>new T.Vector3().fromArray(data,(uSwing.value.x*steps+k)*8+4)
      assert.ok(note(i).lerp(note(i+1),x-i).distanceTo(tip)<.08)
    }
  }
})

test('a fast volley keeps release order and independently orders NPC reactions by arrival',t=>{
  const take=createCombat({type:'volley',seed:1,count:2,shots:maxShots,enemies:1,defenses:['evade']})
  t.after(()=>take.dispose())
  const shots=take.plan.events,arrivals=take.cast.opponents[0].events
  assert.ok(shots.every((e,i)=>!i||e.launch>shots[i-1].launch))
  assert.deepEqual(arrivals.map(e=>e.id),[...shots].sort((a,b)=>a.contact-b.contact).map(e=>e.id))
  const frame=take.plan.beats[0]
  assert.equal(new Set(shots.filter(e=>e.beat===frame.i).map(e=>e.origin.toArray().join(','))).size,maxShots)
})

test('MCP renders a standalone combat plan with matching frame times and a reusable link',async()=>{
  const calls=[]
  const api=createHandlers({renderer:()=>({async render(request){
    calls.push(request)
    const {width,height,times}=request
    return times.map(()=>({width,height,data:new Uint8Array(width*height*4)}))
  }})})
  const combat=combatConfig({...setup,type:'orb',motion:'blink',seed:0})
  const p=planCombat(combat),times=[p.events[0].launch,p.events[0].contact]
  const result=await api.vfx_preview({combat,times,size:96,transparent:true})
  const [request]=calls
  assert.deepEqual(request.doc,{combat})
  assert.equal(request.actor,'off')
  assert.equal(request.transparent,true)
  assert.deepEqual(request.times,times)
  assert.equal(result.data.seconds,p.duration)
  assert.deepEqual(decode(result.data.previewUrl),combat)
  assert.equal(result.data.width,192)
  assert.equal(result.images[0].mimeType,'image/png')
  for(const extra of [{actor:'auto'},{doc:{}},{ref:1},{distance:7},{settings:{}},{weapon:'bow'},{scenario:'passive'}]){
    await assert.rejects(api.vfx_preview({combat,...extra}),{code:'invalid'})
  }
  assert.equal(calls.length,1)
  const sheet=await api.vfx_preview({combat,frames:5,size:96})
  assert.equal(sheet.data.times.length,5)
  assert.deepEqual([sheet.data.width,sheet.data.height],[384,192])
  assert.match(sheet.text,/5 frames at/)
  const spec=tools.find(tool=>tool.name==='vfx_preview').inputSchema.properties.times
  assert.deepEqual([spec.minItems,spec.maxItems],[1,8])
  for(const times of [[],[NaN],[-.2],[p.duration+.1],[null],['0.5'],Array(9).fill(0)]){
    await assert.rejects(api.vfx_preview({combat,times}),{code:'invalid'})
  }
  for(const extra of [{frames:NaN},{size:34.5}])await assert.rejects(api.vfx_preview({combat,...extra}),{code:'invalid'})
  assert.equal(calls.length,2)
})
