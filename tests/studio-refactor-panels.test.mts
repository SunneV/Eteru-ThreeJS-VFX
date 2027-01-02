import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {savedList} from '../src/ui/studioLibrary.js'
import {createSpellReview,studies} from '../src/ui/spellReview.js'
import {createDebugDrawer} from '../src/ui/debug.js'
import {preferences,sessionPreferences} from '../src/ui/preferences.js'
import {resolveLiveEndpoints} from '../src/ui/liveBridge.js'

function install(t,key,descriptor){
  const before=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,...descriptor})
  t.after(()=>{
    if(before)Object.defineProperty(globalThis,key,before)
    else delete globalThis[key]
  })
}

test('storage fallback works with blocked getter, quota, broken JSON and non-array favorites',t=>{
  install(t,'sessionStorage',{get(){throw Error('Storage disabled')}})
  assert.equal(sessionPreferences.write('list',['x']),false)
  assert.equal(sessionPreferences.read('list','fallback'),'fallback')
  const store=new Map([['broken','{'],['wrong','"invalid"']])
  install(t,'localStorage',{value:{
    getItem:key=>store.get(key)??null,
    setItem(key,value){if(key==='full')throw Error('Quota');store.set(key,value)}
  }})
  assert.equal(preferences.read('absent',12),12)
  assert.equal(preferences.read('broken',false),false)
  assert.deepEqual([...preferences.readSet('wrong')],[])
  assert.equal(preferences.write('full',true),false)
  assert.equal(preferences.write('list',['a','b','b']),true)
  assert.deepEqual([...preferences.readSet('list')],['a','b'])
  assert.deepEqual(resolveLiveEndpoints('?relay=not-a-url'),resolveLiveEndpoints())
})

test('debug refresh retains focus targets, reads one diagnostic snapshot and updates text only',t=>{
  const {document}=parseHTML('<main></main>')
  install(t,'document',{value:document})
  const get=selector=>document.querySelector(selector)
  const hostile='<img src="unexpected" />'
  let snapshots=0,diagnostics=null
  const layers=[{as:hostile,active:true,u:.25},{as:'muted',active:true,muted:true,u:.5}]
  const sockets=[],flags={}
  const stage={
    getSceneInstance:()=>({layers,getDiagnostics(){snapshots++;return diagnostics}}),
    getRendererInfo:()=>({render:{calls:7,triangles:5555}})
  }
  const drawer=createDebugDrawer({
    stageEl:get('main'),getStage:()=>stage,getFps:()=>60,
    debugGizmos:{flags,setFlags:patch=>Object.assign(flags,patch),getReadout:()=>({sockets})}
  })
  t.after(()=>drawer.dispose())
  drawer.setOpen(true)
  const control=get('[data-dbg="gizmo:anchors"]')
  const chip=get('.dbgChip')
  assert.equal(chip.textContent,hostile+' (25%)')
  assert.equal(get('.dbgStats b').textContent,'60')
  assert.match(get('.dbgStats').textContent,/5,555/)
  assert.equal(snapshots,1)
  layers[0].u=.77
  sockets.push({name:hostile,position:[1,2,3]})
  control.click()
  assert.equal(snapshots,2)
  assert.equal(get('[data-dbg="gizmo:anchors"]'),control)
  assert.equal(get('.dbgChip'),chip)
  assert.equal(chip.textContent,hostile+' (77%)')
  assert.equal(control.classList.contains('active'),true)
  assert.equal(get('.dbgList b').textContent,hostile)
  assert.equal(get('.dbgList code').textContent,'[1, 2, 3]')
  sockets.length=0
  diagnostics={activeActors:[],tDisplay:2,tSim:1,timeWarpRate:2,firedEvents:[{type:'hit',actor:hostile,t:1}]}
  drawer.refresh()
  assert.equal(snapshots,3)
  assert.match(get('.dbgList').textContent,/Enable Anchors/)
  assert.equal(get('.dbgChips').textContent,'No active layers')
  assert.equal(get('.dbgList:last-child b').textContent,hostile+'.hit')
  assert.equal(get('img'),null)
  drawer.dispose()
  control.click()
  assert.equal(snapshots,3)
  assert.equal(get('#debugDrawer'),null)
})

test('saved projects only display the latest request for the same query and escape identifiers',async()=>{
  const {document}=parseHTML('<section id="creativeShelf"><span class="crLibraryCount"></span><main></main></section>')
  const grid=document.querySelector('main')
  const requests=[]
  const projects={list:()=>new Promise(resolve=>requests.push(resolve))}
  const first=savedList(grid,projects,'')
  const second=savedList(grid,projects,'')
  const id='n" autofocus data-injected="1'
  const name='<img src="unexpected" />'
  const current=[{id,doc:{name,layers:{length:name},duration:1},updated:123}]
  requests[1](current)
  await second
  const row=grid.firstElementChild
  assert.equal(row.querySelector('b').textContent,name)
  assert.equal(row.querySelector('button').dataset.cr,'loadProject:'+id)
  assert.equal(row.querySelector('[data-injected],img'),null)
  requests[0]([])
  await first
  assert.equal(grid.firstElementChild,row)
  assert.equal(document.querySelector('span').textContent,'1 / 1')
  const third=savedList(grid,projects,'')
  requests[2](current)
  await third
  assert.equal(grid.firstElementChild,row)
  const late=savedList(grid,projects,'')
  grid.remove()
  requests[3]([])
  await late
  assert.equal(grid.firstElementChild,row)
})

test('spell review keeps verdict buttons mounted while filtering and unbinds handlers on teardown',t=>{
  const {document}=parseHTML('<html><body><aside id="spellReview"></aside></body></html>')
  const root=document.querySelector('aside')
  let selected,writes=0
  install(t,'document',{value:document})
  install(t,'localStorage',{value:{getItem(){},setItem(){writes++}}})
  const review=createSpellReview({root,choose:id=>{selected=id},notify:assert.fail})
  review.open(studies[0].id)
  const find=s=>root.querySelector(s)
  const first=find('[data-study]')
  const second=find('[data-study="1"]')
  const vote=find('[data-vote="ok"]')
  const filter=value=>find('select').onchange({target:{value}})
  vote.click()
  assert.equal(find('[data-study]'),first)
  assert.equal(first.lastElementChild.dataset.status,'ok')
  assert.equal(find('output').textContent,'1 / '+studies.length)
  filter('pending')
  assert.equal(find('[data-study]'),second)
  filter('revise')
  assert.equal(find('.studyList p').textContent,'No spells in this filter.')
  filter('all')
  assert.equal(find('[data-study]'),first)
  assert.equal(find('[data-study="1"]'),second)
  second.click()
  assert.equal(selected,studies[1].id)
  review.sync(selected)
  assert.equal(second.getAttribute('aria-pressed'),'true')
  review.dispose()
  review.dispose()
  vote.click()
  assert.equal(writes,1)
  assert.equal(find('select').onchange,null)
  assert.equal(find('textarea').oninput,null)
})
