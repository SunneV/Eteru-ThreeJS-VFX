import '../src/runtime.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {presetList} from '../src/ui/studioLibrary.js'
import {paletteMarkup,bindPalette} from '../src/ui/paletteEditor.js'
import {escapeHtml,updateMarkup} from '../src/ui/dom.js'
import {createTimeline} from '../src/ui/timeline.js'
import {defaultState} from '../src/api/state.js'
import {btn} from '../src/ui/editorButtons.js'

test('visible preset buttons survive small scrolls and empty filters detach both handlers',()=>{
  const {document,window}=parseHTML('<main></main>')
  const grid=document.querySelector('main')
  Object.defineProperty(grid,'clientHeight',{value:310})
  const rows=Array.from({length:400},(_,i)=>({id:i,name:'<img>',short:'preset-'+i,colors:['#000000','#aabbcc']}))
  const sample={mount(){}}
  presetList(grid,rows,sample)
  const find=n=>grid.querySelector('[aria-posinset="'+n+'"]')
  const kept=find(23) as HTMLElement
  assert.equal(kept.title,'<img>')
  assert.equal(grid.querySelector('img'),null)
  assert.equal(grid.querySelectorAll('.crPresetRow').length,34)
  grid.scrollTop=31*16
  grid.onscroll(new Event('scroll'))
  assert.equal(find(23),kept)
  assert.equal(find(1),null)
  assert.ok(find(40))
  kept.dispatchEvent(Object.assign(new window.Event('keydown',{bubbles:true}),{key:'End'}))
  assert.ok(find(400))
  assert.equal((find(400) as HTMLElement).dataset.cr,'addPreset:399')
  presetList(grid,[rows[9],rows[10]],sample)
  assert.equal(grid.querySelectorAll('.crPresetRow').length,2)
  assert.equal((find(1) as HTMLElement).dataset.cr,'addPreset:9')
  presetList(grid,[],sample)
  assert.equal(grid.onscroll,null)
  assert.equal(grid.onkeydown,null)
  assert.equal(grid.querySelector('.crVirtual'),null)
})

test('palette drags retain pin nodes and commit exactly once',()=>{
  const {document,window}=parseHTML('<main></main>')
  const host=document.querySelector('main')
  let colors=['#521510','#ed9203','#ffeeac']
  host.innerHTML=paletteMarkup(colors)
  const commits=[]
  const bindings=bindPalette(host,{read:()=>colors,preview:next=>{colors=next},commit:before=>commits.push(before)})
  const pins=[...host.querySelectorAll('.palettePins i')]
  const hue=host.querySelector<HTMLInputElement>('[data-hue]')
  for(const angle of [40,60,80,100]){
    hue.value=String(angle)
    hue.dispatchEvent(new window.Event('input',{bubbles:true}))
  }
  hue.dispatchEvent(new window.Event('change',{bubbles:true}))
  assert.equal(commits.length,1)
  assert.deepEqual(commits[0],['#521510','#ed9203','#ffeeac'])
  for(const [index,pin] of pins.entries()){
    assert.equal(host.querySelectorAll('.palettePins i')[index],pin)
    assert.equal((pin as HTMLElement).style.getPropertyValue('--shade'),colors[index])
  }
  bindings.dispose()
})

test('timeline updates keep unchanged slots, remove old grips and keep camera keys independent',()=>{
  const {document}=parseHTML('<html><body><main></main></body></html>')
  globalThis.document=document
  const get=selector=>document.querySelector(selector)
  const state=defaultState(4767)
  const hud=get('main')
  const timeline=createTimeline({hud,btn,esc:escapeHtml,state:()=>state,change(){},retime(){},seek(){},play(){},notify(){}})
  hud.innerHTML=timeline.template()
  timeline.connect()
  timeline.rebuild(state,state.duration)
  const slot=get('#effectsLane .slot')
  const count=document.querySelectorAll('.phaseGrip').length
  assert.ok(count>0)
  for(let i=0;i<5;i++)timeline.rebuild({...state,wind:i},state.duration)
  assert.equal(get('#effectsLane .slot'),slot)
  assert.equal(document.querySelectorAll('.phaseGrip').length,count)
  const cameraTrack={keys:[{at:.2},{at:.5}]}
  for(let i=0;i<5;i++)timeline.rebuild(state,4,{level:'composition',name:'A',cameraTrack})
  assert.equal(document.querySelectorAll('.phaseGrip').length,0)
  assert.equal(document.querySelectorAll('.crCameraKey').length,2)
  timeline.rebuild(state,state.duration)
  assert.equal(document.querySelectorAll('.crCameraKey').length,0)
  assert.equal(document.querySelectorAll('.phaseGrip').length,count)
})

test('unchanged controls stay mounted and can be restored after another workspace takes ownership',()=>{
  const {document}=parseHTML('<main></main>')
  const host=document.querySelector('main')
  const text='<button>speed</button>'
  assert.equal(updateMarkup(host,text),true)
  const button=host.firstElementChild
  assert.equal(updateMarkup(host,text),false)
  assert.equal(host.firstElementChild,button)
  host.innerHTML='<button>other</button>'
  assert.equal(updateMarkup(host,text),true)
  assert.equal(host.textContent,'speed')
})
