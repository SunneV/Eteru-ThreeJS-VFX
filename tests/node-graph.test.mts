import {readFileSync} from 'node:fs'
import {compileScene} from '../src/core/scene.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {buildGraphModel,createNodeGraphDrawer} from '../src/ui/nodeGraph.js'

const scene:import('../src/core/editorPorts.js').Project={
  level:'scene',name:'Trial',duration:10,
  stage:{preset:'meadow'},
  actors:[
    {as:'mage',rig:{weapon:'staff',motions:[{clip:'cast_beam',at:[.3,.5]}]}},
    {as:'target',rig:{weapon:'shield'}},
    {as:'strike:blue',at:[.4,.65],effect:{render:{kind:'beam',params:{from:'mage.staff_orb',to:'target.front_guard'}}}},
    {as:'ground',anchor:'stage.impact'}
  ],
  shots:[{as:'opening',at:[0,.5],eyeAnchor:'mage.face',aim:'target.chest'},{as:'cut',at:[.5,1],aim:'target.chest'}]
}

test('scene wires track actual source, target, stage and camera sockets without duplicate shots',()=>{
  const graph=buildGraphModel(scene)
  const wire=(from,to,label)=>graph.edges.filter(e=>e.fromNode===from&&e.toNode===to&&e.label===label).length
  assert.equal(wire('actor:mage','actor:strike:blue','From · staff_orb'),1)
  assert.equal(wire('actor:strike:blue','actor:target','To · front_guard'),1)
  assert.equal(wire('stage:main','actor:ground','impact'),1)
  assert.equal(wire('actor:mage','camera:postfx','Eye · face'),1)
  assert.equal(wire('actor:target','camera:postfx','Aim · chest'),1)
  assert.ok(graph.nodes.every(n=>n.x+n.width<=graph.width&&n.y+n.height<=graph.height))
})

test('rig cues map simulation timestamps back to displayed seconds under slow motion',()=>{
  const graph=buildGraphModel(scene,'auto',{duration:10,timeWarp:[
    {a:0,b:.2,rate:1,simA:0,simB:2},{a:.2,b:1,rate:.5,simA:2,simB:6}
  ]})
  assert.equal(graph.byId.get('actor:mage').motions[0].displayAt,.4)
  assert.equal(graph.byId.get('actor:strike:blue').at[0],.4)
})

function setup(doc=scene,overrides={}){
  const {document,window}=parseHTML('<main></main>')
  globalThis.document=document
  const get=selector=>document.querySelector(selector)
  const calls={seek:[],toggle:[],docs:[]}
  const drawer=createNodeGraphDrawer({
    stageEl:get('main'),getDoc:()=>doc?{raw:doc,resolved:doc}:null,
    getDuration:()=>10,getTime:()=>1,onSeek:t=>calls.seek.push(t),
    onMutateDoc:next=>{doc=next;calls.docs.push(next)},
    onToggleStateLayer:(name,mod)=>calls.toggle.push([name,mod]),...overrides
  })
  drawer.setOpen(true)
  function search(text){
    const field=get('[aria-label="Find node"]')
    field.value=text
    field.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  return {drawer,get,calls,search,window}
}

test('selection preserves playback, and seek, mute and solo use the complete node id',async()=>{
  const {drawer,get,calls,search}=setup()
  search('strike')
  assert.equal(get('.ngItem[aria-current="true"]').dataset.nodeId,'actor:strike:blue')
  assert.equal(calls.seek.length,0)
  assert.equal(document.querySelectorAll('.ngPeer').length,2)
  get('[data-ng="jump:actor:strike:blue"]').click()
  assert.deepEqual(calls.seek,[4])
  get('[data-ng="mute:actor:strike:blue"]').click()
  await Promise.resolve()
  assert.equal(calls.docs[0].actors[2].mute,true)
  assert.equal(scene.actors[2].mute,undefined)
  get('[data-ng="solo:actor:strike:blue"]').click()
  await Promise.resolve()
  assert.equal(calls.docs[1].actors[2].solo,true)
  assert.equal(get('.ngItem[aria-current="true"]').dataset.nodeId,'actor:strike:blue')
  search('missing')
  assert.equal(get('.ngIndex .ngEmpty').hidden,false)
  search('cast beam')
  assert.equal(get('.ngItem[aria-current="true"]').dataset.nodeId,'actor:mage')
  drawer.dispose()
})

test('timing rejects reversed ranges and applies valid seconds only to the selected node',()=>{
  const {get,search,window,calls}=setup()
  search('strike')
  get('[data-ng="timing:actor:strike:blue"]').click()
  const form=get('form')
  const [start,end]=form.querySelectorAll('input')
  start.value='6'
  end.value='5'
  form.dispatchEvent(new window.Event('submit'))
  assert.equal(calls.docs.length,0)
  assert.match(form.querySelector('[role=status]').textContent,/before end/)
  end.value='9'
  form.dispatchEvent(new window.Event('submit'))
  assert.deepEqual(calls.docs[0].actors[2].at,[.6,.9])
  assert.deepEqual(scene.actors[2].at,[.4,.65])
})

test('preview graph presents weapon, action, contact and separate layer controls',()=>{
  const {get,search,calls}=setup(null,{
    getState:()=>({short:'Blade',kind:'slash',mods:['sparks']}),
    getPreviewBinding:()=>({rig:{weapon:'katana',motions:[{clip:'sword_thrust',at:[.1,.4]}]},bindMode:'blade_sweep',socket:'weapon_mid',target:true,events:[.2]})
  })
  assert.match(get('.ngPeer').textContent,/katana/)
  assert.match(get('.ngPeer').textContent,/weapon_base → weapon_tip/)
  assert.match(get('.ngPeer[data-node-id="preview:target"]').textContent,/Contact/)
  get('[data-ng="peek"]').click()
  assert.equal(get('[data-ng="peek"]').getAttribute('aria-pressed'),'true')
  get('[data-ng="peek"]').click()
  assert.match(get('[data-cue]').textContent,/2.00s · Contact 1/)
  assert.equal(get('[data-ng="solo:layer:Blade"]'),null)
  get('[data-ng="mute:layer:Blade"]').click()
  search('sparks')
  get('[data-ng="remove:layer:sparks"]').click()
  assert.deepEqual(calls.toggle,[['Blade',false],['sparks',true]])
})

test('environmental preview keeps the independent effect out of the character hierarchy',()=>{
  const {get}=setup(null,{
    getState:()=>({short:'Rain',kind:'rain'}),
    getPreviewBinding:()=>({rig:{weapon:'none',motions:[{clip:'idle_ready'}]},bindMode:'world',profile:{action:'world'}})
  })
  assert.equal(get('[data-node-id="preview:actor"]'),null)
  assert.equal(get('[data-cue]'),null)
  assert.ok(get('[data-node-id="layer:Rain"]'))
})

test('Meadow shows BREAK only on the barrier at the scheduled contact in cut 26',()=>{
  const doc=JSON.parse(readFileSync(new URL('../scenes/meadow-aqueduct-duel.scene.json',import.meta.url),'utf8'))
  const schedule=compileScene(structuredClone(doc))
  const barrier=doc.actors.find(a=>a.as===doc.outcome.barrier)
  assert.deepEqual(buildGraphModel(doc).byId.get('outcome:gate').at,barrier.at)
  const model=buildGraphModel(doc,'auto',schedule)
  assert.deepEqual(model.byId.get('outcome:gate').at,[schedule.outcome.breakNorm,barrier.at[1]])
  let time=0
  const {drawer,get}=setup(doc,{getSchedule:()=>schedule,getTime:()=>time,getDuration:()=>doc.duration})
  for(const [i,s] of doc.shots.entries()){
    time=s.at[0]*doc.duration
    drawer.sync()
    const result=get('.ngMap [data-node-id="outcome:gate"]')
    assert.equal(Boolean(result),i+1===26,'Unexpected outcome visibility in shot '+(i+1))
    if(result){
      assert.match(result.textContent,/BREAK.*35\.13s/)
      assert.equal(result.closest('.ngLane').querySelector('.ngAction').dataset.nodeId,'actor:'+barrier.as)
    }
    if(i+1===4||i+1===6)assert.equal(get('.ngMap [data-node-id="actor:'+barrier.as+'"]'),null)
  }
  drawer.dispose()
})

for(const [sceneName,caster,attack,target] of [
  ['archmage-gothic-duel','ivory_mage','opening_golden_beam','witch_hex_shield'],
  ['meadow-aqueduct-duel','dusk_mage','prism_barrage','ivory_absorb_hex']
]){
  test(sceneName+' maps every camera cut, preserves contacts and holds the timing editor open',()=>{
    const file=new URL('../scenes/'+sceneName+'.scene.json',import.meta.url)
    const doc=JSON.parse(readFileSync(file,'utf8'))
    let time=0
    const {drawer,get}=setup(doc,{getTime:()=>time,getDuration:()=>doc.duration,onSeek:t=>{time=t}})
    assert.equal(get('[data-ng="tab:shot"]').getAttribute('aria-pressed'),'true')
    assert.equal(document.querySelectorAll('.ngCuts button').length,doc.shots.length)
    assert.equal(get('.ngMap [data-node-id="actor:'+attack+'"]'),null)
    get('[data-ng="shot:1"]').click()
    assert.equal(time,doc.shots[1].at[0]*doc.duration)
    get('.ngCuts [data-ng="cut:3"]').click()
    const node=get('.ngAction[data-node-id="actor:'+attack+'"]')
    const row=node.closest('.ngLane')
    assert.match(row.querySelector('.ngSource [data-node-id="actor:'+caster+'"]').textContent,/staff orb/)
    assert.ok(row.querySelector('.ngTarget [data-node-id="actor:'+target+'"]'))
    node.click()
    assert.equal(time,doc.shots[3].at[0]*doc.duration)
    get('[data-ng="timing:actor:'+attack+'"]').click()
    const form=get('.ngEdit')
    for(const [i,s] of doc.shots.entries()){
      time=s.at[0]*doc.duration
      drawer.sync()
      assert.equal(get('.ngCuts [aria-current="true"]').dataset.ng,'cut:'+i)
      assert.ok(get('.ngLens .ngAction[data-node-id="camera:postfx"]'))
      assert.ok(get('.ngEdit')===form)
      const active=doc.actors.filter(a=>!a.rig&&(!a.at||a.at[0]<s.at[1]&&a.at[1]>s.at[0]))
      assert.equal(document.querySelectorAll('.ngAction[data-node-id^="actor:"]').length,active.length)
    }
    get('[data-ng="tab:all"]').click()
    assert.equal(get('.ngShotNav').hidden,true)
    for(const a of doc.actors)assert.ok(get('.ngMap [data-node-id="actor:'+a.as+'"]'))
    get('[data-ng="tab:scene"]').click()
    assert.equal(get('.ngCenter .ngNode').dataset.nodeId,'actor:'+attack)
    drawer.dispose()
  })
}
