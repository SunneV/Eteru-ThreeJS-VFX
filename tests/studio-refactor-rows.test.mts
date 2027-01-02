import {mockRect} from './lib/layout.mjs'
import {createNodeGraphDrawer} from '../src/ui/nodeGraph.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {defaultState} from '../src/api/state.js'
import {createLibrary} from '../src/ui/library.js'
import {escapeHtml} from '../src/ui/dom.js'
import {createSequencer} from '../src/ui/sequencer.js'

test('sequencer cancels an active drag and removes all input bindings on remount and dispose',()=>{
  const {window,document}=parseHTML('<main></main><aside></aside>')
  const first=document.querySelector('main'),second=document.querySelector('aside')
  const drag=[],previews=[],add=[]
  const raw={level:'composition',layers:[{as:'core',at:[.1,.5]}]}
  const seq=createSequencer({onAddLayer:()=>add.push(1),onDragging:v=>drag.push(v),onPreviewDoc:doc=>previews.push(doc)})
  seq.mount(first)
  seq.setData({doc:{raw}})
  first.querySelector('.nleTrackCanvas').getBoundingClientRect=()=>mockRect(0,0,500,0)
  const send=(el,type,x)=>el.dispatchEvent(Object.assign(new window.Event(type,{bubbles:true}),{
    pointerId:22,button:0,clientX:x,clientY:100
  }))
  send(first.querySelector('.nleClip'),'pointerdown',100)
  send(first,'pointermove',190)
  assert.deepEqual(drag,[true])
  seq.mount(second)
  seq.mount(second)
  assert.deepEqual(drag,[true,false])
  assert.deepEqual(previews.at(-1),raw)
  first.querySelector<HTMLElement>('.nleAddBtn').click()
  assert.equal(add.length,0)
  second.querySelector<HTMLElement>('.nleAddBtn').click()
  assert.equal(add.length,1)
  seq.dispose()
  seq.dispose()
  second.querySelector<HTMLElement>('.nleAddBtn').click()
  assert.equal(add.length,1)
  assert.equal(seq.rows.length,0)
})

test('single track edits keep other controls and events mounted, with a full refresh on reorder',()=>{
  const {document}=parseHTML('<main></main>')
  const host=document.querySelector('main')
  const seq=createSequencer({getSelectedLayer:()=>'layer-1'})
  seq.mount(host)
  const raw={level:'composition',duration:4,layers:Array.from({length:12},(_,i)=>{const value={
    as:'layer-'+i,at:[0,1],effect:{events:[{at:.4,type:'spark'}]}
  };return value as typeof value & {mute?:boolean}})}
  const show=()=>seq.setData({doc:{raw}})
  show()
  seq.sync(1.6,4)
  const first=host.querySelector('.nleHeadRow')
  const pin=host.querySelector('.nleDiamond')
  assert.ok(pin.classList.contains('firing'))
  raw.layers[1].mute=true
  raw.layers[2].mute=true
  show()
  assert.equal(host.querySelector('.nleHeadRow'),first)
  assert.equal(host.querySelector('.nleDiamond'),pin)
  assert.equal(host.querySelectorAll('.nleLaneRow.muted').length,2)
  assert.equal(host.querySelector<HTMLElement>('.nleHeadRow.selected .nleRowSelect').dataset.nle,'select:layer-1')
  seq.sync(2.5,4)
  assert.equal(host.querySelector('.nleDiamond.firing'),null)
  raw.layers.reverse()
  show()
  assert.notEqual(host.querySelector('.nleHeadRow'),first)
  assert.equal(host.querySelector<HTMLElement>('.nleRowSelect').dataset.nle,'select:layer-11')
  seq.dispose()
})

test('sequencer can skip unchanged revisions while retaining support for mutable external documents',()=>{
  const {document}=parseHTML('<main></main>')
  const host=document.querySelector('main')
  let reads=0
  const layers:import('../src/core/editorPorts.js').EditableLayer[]=[{as:'core',at:[.1,.5]}]
  const raw={level:'composition',get layers(){reads++;return layers},beats:[{id:'one',label:'One',at:.4}]}
  const seq=createSequencer()
  seq.mount(host)
  seq.setData({doc:{raw},revision:1})
  const before=reads
  const first=host.querySelector('.nleClip')
  for(let i=0;i<100;i++)seq.setData({doc:{raw},revision:1})
  assert.equal(reads,before)
  assert.equal(host.querySelector('.nleClip'),first)
  layers[0].at[0]=.2
  seq.setData({doc:{raw},revision:2})
  assert.equal(parseFloat(host.querySelector<HTMLElement>('.nleClip').style.left),20)
  raw.beats[0].label='Two'
  seq.setData({doc:{raw}})
  assert.equal(host.querySelector('.nleBeatPin b').textContent,'Two')
  layers[0].mute=true
  seq.setData({doc:{raw}})
  assert.equal(host.querySelector('.nleLaneRow').classList.contains('muted'),true)
  seq.dispose()
})

test('filtering reuses catalog buttons, updates their metadata and detaches listeners on dispose',()=>{
  const {window,document}=parseHTML('<html><body><main></main></body></html>')
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:900})
  const dialog=document.querySelector('main'),state=defaultState()
  const library=createLibrary({
    dialog,btn:(a,html,tip,cls='',attrs='')=>'<button data-act="'+a+'" class="'+cls+'" '+attrs+'>'+html+'</button>',
    showModal:(_type,_title,_icon,html)=>{dialog.innerHTML='<span class="count"></span>'+html},
    esc:escapeHtml,artFor:()=>'gem',getCurrent:()=>({state,fav:new Set(),recent:[]})
  })
  library.catalog(false)
  const input=dialog.querySelector<HTMLInputElement>('#query')
  const search=query=>{
    input.value=query
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  const first=dialog.querySelector<HTMLElement>('.resultsSpace .listRow')
  assert.ok(first)
  search('#4601')
  assert.equal(dialog.querySelector('.resultsSpace .listRow'),first)
  assert.equal(first.dataset.act,'id:4601')
  assert.equal(dialog.querySelectorAll('.resultsSpace .listRow').length,1)
  search('#4767')
  assert.equal(first.dataset.act,'id:4767')
  search('zzzzzzzzzzzzzzzz')
  assert.equal(dialog.querySelector('.resultsSpace'),null)
  search('')
  assert.equal(dialog.querySelector('.resultsSpace .listRow'),first)
  library.dispose()
  search('#4601')
  assert.equal(dialog.querySelector('.resultsSpace'),null)
  assert.deepEqual(library.currentResults(),[])
})

test('graph index preserves focus targets across mute, timing, rename, reordering and removal',()=>{
  const {document}=parseHTML('<main></main>')
  globalThis.document=document
  const get=selector=>document.querySelector(selector)
  let raw:import('../src/core/editorPorts.js').Project={level:'composition',name:'Project',duration:4,layers:[{as:'core',at:[.1,.5]},{as:'side:one',at:[.25,.8]}]}
  const graph=createNodeGraphDrawer({
    stageEl:get('main'),getDoc:()=>({raw}),getRevision:()=>raw,getTime:()=>0
  })
  graph.setOpen(true)
  const item=get('.ngItem[data-node-id="layer:side:one"]')
  const core=get('.ngItem[data-node-id="layer:core"]')
  item.click()
  const details=get('.ngFooter button')
  graph.refresh()
  assert.equal(get('.ngFooter button'),details)
  raw={...raw,layers:[{...raw.layers[1],mute:true,at:[.4,.8]},raw.layers[0],{as:'new'}]}
  graph.refresh()
  assert.equal(get('.ngItem[data-node-id="layer:side:one"]'),item)
  assert.equal(get('.ngItem[data-node-id="layer:core"]'),core)
  assert.equal(get('.ngItem'),item)
  assert.equal(item.getAttribute('aria-current'),'true')
  assert.match(item.textContent,/Muted/)
  assert.equal(item.querySelector('time').textContent,'1.60s')
  raw={...raw,layers:[{as:'renamed'},raw.layers[0]]}
  graph.refresh()
  assert.equal(core.parentNode,null)
  assert.equal(get('.ngItem[data-node-id="layer:renamed"] b').textContent,'renamed')
  assert.equal(get('.ngItem[data-node-id="layer:side:one"]'),item)
  graph.dispose()
})
