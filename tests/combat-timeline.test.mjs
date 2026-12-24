import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createTimeline} from '../src/ui/timeline.js'
import {buildCombatTracks} from '../src/ui/combatTracks.js'
import {combatConfig,planCombat,attacks} from '../src/combat/plan.js'
import {applyGroupWard} from '../src/combat/groupWard.js'
import {createCombat} from '../src/combat/runtime.js'

const multi=combatConfig({type:'volley',count:6,shots:24,enemies:4,defenses:['guard','ward','hit','evade']})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y)

test('Storm cloud names the spell and shows the HP threshold on dome breach',()=>{
  const plan=applyGroupWard(planCombat({type:'lightning',variant:'cloud',count:3,protector:1,wardHp:60,durability:'hp'}))
  const {rows}=buildCombatTracks(plan)
  assert.ok(rows[0].clips.some(x=>x.title==='Cast · Storm cloud'))
  const dome=rows.find(row=>row.tone==='dome')
  assert.match(dome.clips[0].detail,/60 HP/)
  assert.equal(dome.clips[1].title,'Break · 60 HP')
  assert.ok(rows[3].clips.some(x=>x.title.includes('Dome break · 60 HP')))
})

test('Combat tracks use actual blade strokes, beam holds and attack boundaries for every attack',()=>{
  for(const type of Object.keys(attacks)){
    const c=combatConfig({...multi,type,count:2,shots:6,aim:'focus',focus:3})
    const take=createCombat(c)
    try{
      const {plan}=take
      const {rows,phases}=buildCombatTracks(plan,c)
      assert.equal(rows.filter(row=>row.target).length,c.enemies)
      assert.equal(phases[0].start,0)
      assert.equal(phases.at(-1).end,1)
      phases.forEach((p,i)=>{
        if(i)near(p.start,phases[i-1].end)
        assert.ok(p.end>p.start)
      })
      const b=plan.beats[0],e=plan.events[0]
      near(rows[0].clips[0].end,b.ready)
      // A time dodge stretches a melee windup until the sword passes the defender.
      near(rows[1].clips[0].end,b.release+(type==='slash'?e.slow:0))
      const attack=rows[2].clips.find(x=>x.type!=='band')
      near(attack.start,type==='slash'?b.cutStart:e.launch)
      near(attack.end,type==='slash'?b.cutEnd:e.contact+e.hold)
      near(rows[3].clips[0].cue,e.contact)
      assert.match(rows[3].clips[0].detail,/Miss/)
      const firstTarget=rows.find(row=>row.target)
      assert.equal(firstTarget.clips.some(x=>x.type==='pin'),type==='meteor')
      assert.ok(rows.at(-1).clips.some(x=>x.title==='Time dodge'))
    }finally{take.dispose()}
  }
})

test('One meteor has one launch and impact, four NPC pins and synchronized camera cues',()=>{
  const plan=planCombat({type:'meteor',variant:'cataclysm',enemies:4,count:1,camera:'cinema'})
  const rows=buildCombatTracks(plan).rows
  const meteor=plan.events[0],beat=plan.beats[0]
  const launches=rows[2].clips.filter(x=>x.type==='launch')
  assert.equal(launches.length,1)
  assert.equal(rows[3].clips.length,1)
  assert.equal(rows[3].clips[0].count,4)
  assert.ok(rows[3].clips[0].right>meteor.strike)
  for(const row of rows.filter(r=>r.target))assert.ok(row.clips.some(x=>x.type==='pin'&&x.start===meteor.strike))
  const camera=rows.find(r=>r.tone==='camera').clips
  assert.deepEqual(camera.map(x=>x.start),[beat.start,beat.release-.13,meteor.launch+.84*(meteor.strike-meteor.launch),meteor.strike])
  assert.equal(camera.at(-1).end,plan.duration)
  assert.ok(!buildCombatTracks(plan,{camera:'side'}).rows.some(r=>r.tone==='camera'))
})

test('The dome reports the caster and breach, and remains active when its capacity is not exhausted',()=>{
  const config={type:'volley',shots:20,enemies:4,protector:2,fortitude:12}
  const plan=applyGroupWard(planCombat(config))
  const {rows}=buildCombatTracks(plan)
  const dome=rows.find(row=>row.tone==='dome')
  assert.match(dome.clips[0].title,/NPC 2/)
  assert.match(dome.clips[1].title,/Hit #12/)
  near(dome.clips[0].end,plan.groupWard.breach)
  near(dome.clips[1].cue,plan.groupWard.breach)
  const contact=rows[3].clips.find(c=>c.title.includes('Dome break #12'))
  near(contact.cue,plan.groupWard.breach)
  const held=applyGroupWard(planCombat({...config,fortitude:22}))
  const holding=buildCombatTracks(held).rows.find(row=>row.tone==='dome')
  assert.equal(holding.clips.length,1)
  near(holding.clips[0].end,held.duration)
})

test('Six volleys retain all 144 launches and contacts in display order, with defense per opponent',()=>{
  const plan=planCombat(multi)
  const {rows}=buildCombatTracks(plan,multi)
  const launches=rows[2].clips.filter(x=>x.type==='launch')
  assert.equal(launches.length,144)
  assert.deepEqual(launches.map(x=>x.cue),plan.events.map(e=>e.launch))
  assert.deepEqual(rows[3].clips.map(x=>x.cue),plan.events.map(e=>e.contact).sort((a,b)=>a-b))
  for(const [i,row] of rows.slice(4).entries()){
    const cues=row.clips.filter(x=>x.type==='pin')
    assert.deepEqual(cues.map(x=>x.cue),plan.events.filter(e=>e.target===i).map(e=>e.contact).sort((a,b)=>a-b))
    assert.ok(cues.every(x=>x.detail.includes('NPC '+(i+1))))
    assert.ok(row.clips.some(x=>x.type==='response'))
  }
})

test('Shared score seeks, loops, zooms and restores the previous document on exit',()=>{
  const {document}=parseHTML('<html><body><main></main></body></html>')
  globalThis.document=document
  const get=selector=>document.querySelector(selector)
  const sought=[],played=[]
  const btn=(name,label,tip,cls,attrs)=>'<button data-act="'+name+'" class="'+cls+'" title="'+tip+'" '+attrs+'>'+label+'</button>'
  const state={id:1,repeat:true,duration:5,hz:0}
  const timeline=createTimeline({hud:get('main'),btn,esc:x=>x,state:()=>state,seek:x=>sought.push(x),play:x=>played.push(x),notify(){}})
  get('main').innerHTML=timeline.template()
  timeline.connect()
  const doc={level:'scene',name:'Previous'}
  timeline.rebuild(state,5,doc)
  timeline.loopWindow([.2,.9])
  timeline.action('zoomMore')
  const score=get('#score')
  const plan=planCombat(multi),duration=plan.duration
  timeline.setCombat(plan,multi)
  assert.equal(get('#score'),score)
  assert.equal(timeline.range,null)
  assert.equal(get('#zoomAll').textContent,'100%')
  assert.equal(get('#score #scrub').max,String(duration))
  assert.equal(document.querySelectorAll('#roll .ctTrack').length,8)
  const first=plan.events[0]
  get('#roll .ct-attack .launch').click()
  near(sought.at(-1),first.launch)
  const impact=get('#roll .ct-contact .impact')
  impact.click()
  near(sought.at(-1),first.contact)
  timeline.sync(state,first.contact,duration,true)
  assert.equal(impact.getAttribute('aria-current'),'step')
  assert.match(impact.title,/NPC 1 · Block/)
  timeline.action('nleMode')
  assert.equal(timeline.compact,false)
  assert.equal(timeline.nle,true)
  assert.equal(get('#nleHost').hidden,true)
  get('#roll .ct-target .pin').click()
  near(sought.at(-1),first.contact)
  timeline.action('foldTime')
  assert.ok(score.classList.contains('collapsed'))
  timeline.action('foldTime')
  timeline.action('zoomMore')
  assert.equal(get('#roll').style.width,'200%')
  timeline.sync(state,1,duration,false)
  timeline.action('markIn')
  timeline.sync(state,3,duration,false)
  timeline.action('markOut')
  timeline.action('rangeLoop')
  near(played.at(-1),1)
  near(timeline.range[1],3/duration)
  timeline.setCombat(plan,multi)
  assert.equal(document.querySelectorAll('#roll .ctTrack').length,8)
  near(timeline.range[1],3/duration)
  timeline.action('rangeClear')
  timeline.sync(state,first.launch,duration,false)
  timeline.action('rangeLoop')
  near(played.at(-1),first.launch)
  timeline.setCombat(null)
  timeline.rebuild(state,5,doc)
  timeline.sync(state,2,5,false)
  assert.deepEqual(timeline.range,[.2,.9])
  assert.equal(timeline.compact,true)
  assert.equal(timeline.nle,false)
  assert.equal(get('#roll').style.width,'200%')
  assert.equal(get('.ctTrack'),null)
  assert.match(get('#effectsLane').textContent,/Previous/)
  assert.equal(get('#phaseName').dataset.act,'phases')
})
