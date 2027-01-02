import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {createActorPreview} from '../src/ui/actorPreview.js'
import {createEditorDialogs} from '../src/ui/editorDialogs.js'
import {createEditorStatus} from '../src/ui/editorStartup.js'
import {createEditorExports} from '../src/ui/editorExports.js'
import {mountHud} from '../src/ui/editorHud.js'
import {btn} from '../src/ui/editorButtons.js'
import {icon} from '../src/ui/icons.js'
import {escapeHtml} from '../src/ui/dom.js'

function temporary(t,key,value){
  const before=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{
    if(before)Object.defineProperty(globalThis,key,before)
    else delete globalThis[key]
  })
}

test('actor selection distinguishes practice and equipment from persistent preferences',t=>{
  const saved=new Map()
  temporary(t,'localStorage',{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)})
  const state=defaultState(266)
  const query=new URLSearchParams('actor=sumi&weapon=katana&distance=37&scenario=passive')
  const preview=createActorPreview(state,query)
  const calls=[]
  const stage={setPreviewActor(...args){calls.push(args)}}
  preview.initialize(stage,state)
  assert.deepEqual(calls.pop(),['sumi',24,'katana','passive'])
  preview.apply(stage,true)
  assert.deepEqual(calls.pop(),['sumi',24,'katana','solo'])
  preview.enable(false,false)
  preview.apply(stage)
  assert.deepEqual(calls.pop(),['off',24,'katana','passive'])
  assert.equal(preview.choose(state,'motion','unknown'),false)
  assert.equal(preview.choose(state,'equip','unknown'),false)
  assert.equal(preview.choose(state,'distance','NaN'),false)
  assert.equal(saved.size,0)
  preview.enable(true)
  assert.equal(preview.choose(state,'motion','actor'),true)
  assert.equal(preview.scenario,'solo')
  assert.equal(preview.choose(state,'encounter','passive'),true)
  assert.equal(preview.mode,'auto')
  assert.equal(preview.choose(state,'distance','16'),true)
  const resumed=createActorPreview(state,new URLSearchParams())
  resumed.initialize(stage,state)
  assert.deepEqual(calls.pop(),['auto',16,null,'auto'])
  preview.resetFor(defaultState(1001))
  preview.apply(stage)
  assert.deepEqual(calls.pop(),['auto',16,null,'passive'])
})

test('volley target and arrow changes keep aim, formation and equipment compatible',()=>{
  const state=defaultState(1001)
  const preview=createActorPreview(state,new URLSearchParams('actor=auto'))
  preview.choose(state,'encounter','crowd')
  assert.deepEqual(preview.volley({...state,aim:'formation'},'target','glass'),
    {patch:{target:'glass',aim:'focus'},refresh:true})
  assert.equal(preview.scenario,'solo')
  assert.deepEqual(preview.volley({...state,pattern:'line',count:1},'arrow','hawk'),
    {patch:{arrow:'hawk',pattern:'bow'},refresh:false})
  assert.equal(preview.volley(state,'pattern','toString'),null)
  assert.equal(preview.volley(state,'constructor','invalid'),null)
})

test('modal focus wraps, work locks dismissal, and changing dialogs releases the previous one',()=>{
  const {document}=parseHTML('<main><aside id="notice"></aside><div><section></section></div><menu></menu></main>')
  let focus=0,stops=0,working=false
  Object.defineProperty(document,'activeElement',{value:{focus(){focus++}}})
  const curtain=document.querySelector('div'),dialog=document.querySelector('section'),released=[]
  const dialogs=createEditorDialogs({
    curtain,dialog,menu:document.querySelector('menu'),sound:{stop(){stops++}},pic:()=>'',toast:assert.fail,
    release:modal=>released.push(modal),read:()=>({working})
  })
  dialogs.showModal('about','<img>','info','<button>Last</button>','','<svg>')
  assert.equal(dialog.querySelector('h2').textContent,'<img> <svg>')
  assert.equal(dialog.querySelector('h2 img,h2 svg'),null)
  assert.equal(document.querySelector<HTMLElement>('#notice').hidden,true)
  const buttons=dialog.querySelectorAll('button')
  let wrapped=false
  buttons[0].focus=()=>{wrapped=true}
  dialogs.modalKey({key:'Tab',target:buttons[1],preventDefault(){}})
  assert.equal(wrapped,true)
  working=true
  dialogs.closeModal()
  assert.equal(dialogs.modal,'about')
  assert.equal(curtain.hidden,false)
  dialogs.showModal('catalog','Catalog','layers','<p>Text</p>')
  working=false
  dialogs.closeModal()
  assert.deepEqual(released,['','about','catalog'])
  assert.equal(curtain.hidden,true)
  assert.equal(dialog.childNodes.length,0)
  assert.equal(stops,2)
  assert.equal(focus,1)
})

test('closing the editor detaches retry and export handlers and ignores late failures',t=>{
  const {document}=parseHTML('<div><aside></aside><section></section></div>')
  const notice=document.querySelector('aside'),loader=document.querySelector('section')
  const status=createEditorStatus(notice,loader)
  t.after(()=>status.dispose())
  const errors=t.mock.method(console,'error',()=>{})
  status.toast('<img>')
  assert.equal(notice.childElementCount,0)
  assert.equal(notice.textContent,'<img>')
  let saves=0
  status.fail(Error('startup'),()=>saves++)
  const retry=loader.querySelector<HTMLElement>('#retry'),pack=loader.querySelector<HTMLElement>('#pack')
  pack.click()
  assert.equal(saves,1)
  status.dispose()
  assert.equal(retry.onclick,null)
  assert.equal(pack.onclick,null)
  status.toast('late')
  status.fail(Error('late'))
  assert.equal(notice.textContent,'<img>')
  assert.equal(errors.mock.callCount(),1)
})

test('comparison restores preview state after each snapshot and stops when the modal closes',async t=>{
  const {document}=parseHTML('<main><section></section></main>')
  const dialog=document.querySelector('section'),state={...defaultState(2),repeat:false}
  const calls=[]
  let invalidated=0,frames=0
  const stage={
    configure(settings){calls.push(settings)},
    capture(time,width,height,transparent){
      assert.deepEqual([time,width,height,transparent],[4.2,540,332,false])
      return document.createElement('canvas')
    },
    invalidate(){invalidated++}
  }
  temporary(t,'requestAnimationFrame',fn=>{if(++frames===3)dialog.replaceChildren();fn()})
  const media=createEditorExports({
    dialog,btn,icon,esc:escapeHtml,read:()=>({state,stage,time:11}),
    closeModal(){},sound:{},timeline:{},positionInCycle:()=>11,syncHud(){},toast(){},setWorking(){},setPlayback(){},resetClock(){},
    showModal(type,title,image,html){dialog.innerHTML=html}
  })
  t.after(()=>media.dispose())
  await media.compare(true,10)
  assert.deepEqual(calls,[{...state,lod:'0'},state,{...state,lod:'1'},state])
  assert.equal(invalidated,2)
  stage.capture=()=>{throw Error('capture interrupted')}
  await assert.rejects(media.compare(true,10),/capture interrupted/)
  assert.equal(calls.at(-1),state)
  assert.equal(invalidated,3)
})

test('the compass applies both azimuth and heading and rebinds when the HUD remounts',t=>{
  const {document}=parseHTML('<html><body><main id="stage"><div></div></main></body></html>')
  temporary(t,'document',document)
  const hud=document.querySelector('div'),stage={azimuth:()=>Math.PI/2}
  const options={pic:()=>'',timeline:{template:()=>'',connect(){}},liveBridge:{}}
  const update=mountHud(hud,options)
  update(stage,10)
  assert.equal(hud.querySelector<HTMLElement>('#rose').style.transform,'rotate(90deg)')
  assert.equal(hud.querySelector<HTMLElement>('#needle').style.transform,'rotate(100deg)')
  update(stage,-30)
  assert.equal(hud.querySelector<HTMLElement>('#needle').style.transform,'rotate(60deg)')
  mountHud(hud,options)(stage,-30)
  assert.equal(hud.querySelector<HTMLElement>('#needle').style.transform,'rotate(60deg)')
  assert.equal(document.querySelectorAll('#creatorMark').length,1)
})
